import json
from contextlib import asynccontextmanager
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from database import get_connection, init_db, row_to_alert, row_to_rule, row_to_unit


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="TransitMint Cold-Chain API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RefrigeratorPayload(BaseModel):
    id: str
    name: str
    location: str
    type: str
    currentTempC: float
    targetMinC: float
    targetMaxC: float
    humidityPct: int
    doorOpen: bool = False
    lastUpdated: str = "Just now"
    status: str = "optimal"
    historyC: list[float] = []


class TempLogPayload(BaseModel):
    id: str
    unitId: str
    unitName: str
    tempC: float
    recordedAt: str
    dateLabel: str
    timeLabel: str
    note: str
    status: str
    classificationReason: Optional[str] = None


class SafetyRulePatch(BaseModel):
    warningBufferC: Optional[float] = None
    criticalBufferC: Optional[float] = None
    dangerZoneMinC: Optional[float] = None
    dangerZoneMaxC: Optional[float] = None
    enabled: Optional[bool] = None


class AlertPayload(BaseModel):
    id: str
    unitId: str
    unitName: str
    title: str
    message: str
    severity: str
    tempC: float
    timestamp: str
    acknowledged: bool = False


class ActivityPayload(BaseModel):
    id: str
    category: str
    title: str
    description: str
    actor: str
    timestamp: str
    severity: str = "info"


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "database": "sqlite"}


@app.get("/api/bootstrap")
def bootstrap() -> dict[str, object]:
    with get_connection() as conn:
        units = [row_to_unit(r) for r in conn.execute("SELECT * FROM refrigerators").fetchall()]
        logs = [dict(r) for r in conn.execute("SELECT * FROM temperature_logs ORDER BY recordedAt DESC").fetchall()]
        alerts = [row_to_alert(r) for r in conn.execute("SELECT * FROM alerts ORDER BY rowid DESC").fetchall()]
        rules = [row_to_rule(r) for r in conn.execute("SELECT * FROM safety_rules").fetchall()]
        activity = [dict(r) for r in conn.execute("SELECT * FROM activity_events ORDER BY rowid DESC").fetchall()]
    return {
        "refrigerators": units,
        "tempLogs": logs,
        "alerts": alerts,
        "safetyRules": rules,
        "activityEvents": activity,
    }


@app.get("/api/refrigerators")
def list_refrigerators() -> list[dict]:
    with get_connection() as conn:
        return [row_to_unit(r) for r in conn.execute("SELECT * FROM refrigerators").fetchall()]


@app.post("/api/refrigerators")
def create_refrigerator(payload: RefrigeratorPayload) -> dict:
    with get_connection() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO refrigerators VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                payload.id,
                payload.name,
                payload.location,
                payload.type,
                payload.currentTempC,
                payload.targetMinC,
                payload.targetMaxC,
                payload.humidityPct,
                int(payload.doorOpen),
                payload.lastUpdated,
                payload.status,
                json.dumps(payload.historyC),
            ),
        )
        conn.commit()
    return payload.model_dump()


@app.put("/api/refrigerators/{unit_id}")
def update_refrigerator(unit_id: str, payload: RefrigeratorPayload) -> dict:
    with get_connection() as conn:
        cur = conn.execute(
            """
            UPDATE refrigerators
            SET name=?, location=?, type=?, currentTempC=?, targetMinC=?, targetMaxC=?,
                humidityPct=?, doorOpen=?, lastUpdated=?, status=?, historyJson=?
            WHERE id=?
            """,
            (
                payload.name,
                payload.location,
                payload.type,
                payload.currentTempC,
                payload.targetMinC,
                payload.targetMaxC,
                payload.humidityPct,
                int(payload.doorOpen),
                payload.lastUpdated,
                payload.status,
                json.dumps(payload.historyC),
                unit_id,
            ),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Refrigerator not found")
        # Keep unit name consistent across linked logs and alerts
        conn.execute(
            "UPDATE temperature_logs SET unitName=? WHERE unitId=?",
            (payload.name, unit_id),
        )
        conn.execute(
            "UPDATE alerts SET unitName=? WHERE unitId=?",
            (payload.name, unit_id),
        )
        conn.commit()
    return payload.model_dump()


@app.delete("/api/refrigerators/{unit_id}")
def delete_refrigerator(unit_id: str) -> dict[str, bool]:
    with get_connection() as conn:
        conn.execute("DELETE FROM refrigerators WHERE id=?", (unit_id,))
        conn.execute("DELETE FROM alerts WHERE unitId=?", (unit_id,))
        conn.execute("DELETE FROM temperature_logs WHERE unitId=?", (unit_id,))
        conn.commit()
    return {"deleted": True}


@app.post("/api/logs")
def create_log(payload: TempLogPayload) -> dict:
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO temperature_logs VALUES (?,?,?,?,?,?,?,?,?,?)",
            (
                payload.id,
                payload.unitId,
                payload.unitName,
                payload.tempC,
                payload.recordedAt,
                payload.dateLabel,
                payload.timeLabel,
                payload.note,
                payload.status,
                payload.classificationReason,
            ),
        )
        row = conn.execute("SELECT historyJson FROM refrigerators WHERE id=?", (payload.unitId,)).fetchone()
        if row:
            hist = json.loads(row["historyJson"])
            hist = (hist + [payload.tempC])[-7:]
            conn.execute(
                "UPDATE refrigerators SET currentTempC=?, status=?, lastUpdated=?, historyJson=? WHERE id=?",
                (payload.tempC, payload.status, payload.timeLabel, json.dumps(hist), payload.unitId),
            )
        conn.commit()
    return payload.model_dump()


@app.post("/api/alerts")
def create_alert(payload: AlertPayload) -> dict:
    with get_connection() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO alerts VALUES (?,?,?,?,?,?,?,?,?)",
            (
                payload.id,
                payload.unitId,
                payload.unitName,
                payload.title,
                payload.message,
                payload.severity,
                payload.tempC,
                payload.timestamp,
                int(payload.acknowledged),
            ),
        )
        conn.commit()
    return payload.model_dump()


@app.post("/api/alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: str) -> dict[str, bool]:
    with get_connection() as conn:
        conn.execute("UPDATE alerts SET acknowledged=1 WHERE id=?", (alert_id,))
        conn.commit()
    return {"acknowledged": True}


@app.put("/api/rules/{rule_id}")
def update_rule(rule_id: str, patch: SafetyRulePatch) -> dict:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM safety_rules WHERE id=?", (rule_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Rule not found")
        current = row_to_rule(row)
        data = patch.model_dump(exclude_unset=True)
        current.update(data)
        conn.execute(
            """
            UPDATE safety_rules
            SET warningBufferC=?, criticalBufferC=?, dangerZoneMinC=?, dangerZoneMaxC=?, enabled=?
            WHERE id=?
            """,
            (
                current["warningBufferC"],
                current["criticalBufferC"],
                current["dangerZoneMinC"],
                current["dangerZoneMaxC"],
                int(current["enabled"]),
                rule_id,
            ),
        )
        conn.commit()
    return current


@app.post("/api/rules/reset")
def reset_rules() -> list[dict]:
    defaults = [
        ("rule-chilled", "HACCP Chilled Foods", json.dumps(["Walk-in Cooler", "Transit Reefer", "Display Chiller"]), 0.0, 3.0, 5.0, 60.0, 1),
        ("rule-frozen", "HACCP Deep Freeze", json.dumps(["Cold Storage"]), 0.5, 3.0, -12.0, None, 1),
    ]
    with get_connection() as conn:
        conn.execute("DELETE FROM safety_rules")
        conn.executemany("INSERT INTO safety_rules VALUES (?,?,?,?,?,?,?,?)", defaults)
        conn.commit()
        return [row_to_rule(r) for r in conn.execute("SELECT * FROM safety_rules").fetchall()]


@app.post("/api/activity")
def create_activity(payload: ActivityPayload) -> dict:
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO activity_events VALUES (?,?,?,?,?,?,?)",
            (
                payload.id,
                payload.category,
                payload.title,
                payload.description,
                payload.actor,
                payload.timestamp,
                payload.severity,
            ),
        )
        conn.commit()
    return payload.model_dump()
