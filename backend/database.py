import json
import sqlite3
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent / "transitmint.db"


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS refrigerators (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                location TEXT NOT NULL,
                type TEXT NOT NULL,
                currentTempC REAL NOT NULL,
                targetMinC REAL NOT NULL,
                targetMaxC REAL NOT NULL,
                humidityPct INTEGER NOT NULL,
                doorOpen INTEGER NOT NULL DEFAULT 0,
                lastUpdated TEXT NOT NULL,
                status TEXT NOT NULL,
                historyJson TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS temperature_logs (
                id TEXT PRIMARY KEY,
                unitId TEXT NOT NULL,
                unitName TEXT NOT NULL,
                tempC REAL NOT NULL,
                recordedAt TEXT NOT NULL,
                dateLabel TEXT NOT NULL,
                timeLabel TEXT NOT NULL,
                note TEXT NOT NULL,
                status TEXT NOT NULL,
                classificationReason TEXT
            );

            CREATE TABLE IF NOT EXISTS alerts (
                id TEXT PRIMARY KEY,
                unitId TEXT NOT NULL,
                unitName TEXT NOT NULL,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                severity TEXT NOT NULL,
                tempC REAL NOT NULL,
                timestamp TEXT NOT NULL,
                acknowledged INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS safety_rules (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                unitTypesJson TEXT NOT NULL,
                warningBufferC REAL NOT NULL,
                criticalBufferC REAL NOT NULL,
                dangerZoneMinC REAL,
                dangerZoneMaxC REAL,
                enabled INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS activity_events (
                id TEXT PRIMARY KEY,
                category TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                actor TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                severity TEXT NOT NULL
            );
            """
        )

        # Seed default records once when database is empty
        count = conn.execute("SELECT COUNT(*) FROM refrigerators").fetchone()[0]
        if count == 0:
            seed_units = [
                ("ref-1", "Reefer Van #04", "Route B · North Corridor", "Transit Reefer", 3.4, 2.0, 5.0, 68, 0, "Just now", "optimal", json.dumps([3.2, 3.1, 3.5, 3.6, 3.3, 3.2, 3.4])),
                ("ref-2", "Walk-in Cooler A", "Central Depot · Bay 2", "Walk-in Cooler", 7.8, 2.0, 6.0, 74, 1, "1 min ago", "warning", json.dumps([4.2, 4.6, 5.1, 5.8, 6.4, 7.2, 7.8])),
                ("ref-3", "Deep Freeze Unit 1", "Warehouse East · Zone C", "Cold Storage", -11.2, -20.0, -16.0, 42, 0, "30s ago", "critical", json.dumps([-18.1, -17.4, -16.2, -14.8, -13.5, -12.0, -11.2])),
                ("ref-4", "Pharma Chiller 2", "Cold Lab · Floor 1", "Display Chiller", 4.1, 2.0, 8.0, 55, 0, "2 min ago", "optimal", json.dumps([4.0, 4.2, 4.3, 4.1, 3.9, 4.0, 4.1])),
            ]
            conn.executemany(
                "INSERT INTO refrigerators VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
                seed_units,
            )

        if conn.execute("SELECT COUNT(*) FROM temperature_logs").fetchone()[0] == 0:
            seed_logs = [
                ("log-1", "ref-3", "Deep Freeze Unit 1", -11.2, "2026-12-31T11:40:00", "2026-12-31", "11:40", "Compressor running loud; maintenance notified.", "critical", "4.8°C above max target (-16°C)."),
                ("log-2", "ref-2", "Walk-in Cooler A", 7.8, "2026-12-31T11:32:00", "2026-12-31", "11:32", "Restocking delivery in progress, door briefly open.", "warning", "1.8°C above target range (6°C)."),
                ("log-3", "ref-1", "Reefer Van #04", 3.4, "2026-12-31T09:15:00", "2026-12-31", "09:15", "Morning pre-departure inspection passed.", "optimal", "Compliant with HACCP Chilled Foods (2°C–5°C)."),
            ]
            conn.executemany(
                "INSERT INTO temperature_logs VALUES (?,?,?,?,?,?,?,?,?,?)",
                seed_logs,
            )

        if conn.execute("SELECT COUNT(*) FROM alerts").fetchone()[0] == 0:
            seed_alerts = [
                ("alt-1", "ref-3", "Deep Freeze Unit 1", "High Temperature Excursion", "Current reading (-11.2°C) is 4.8°C above max threshold (-16.0°C).", "critical", -11.2, "2 min ago", 0),
                ("alt-2", "ref-2", "Walk-in Cooler A", "Door Left Open", "Door sensor open for 6 minutes; internal temperature rising.", "warning", 7.8, "6 min ago", 0),
                ("alt-3", "ref-1", "Reefer Van #04", "Defrost Cycle Completed", "Unit returned to normal operating range (3.4°C).", "info", 3.4, "42 min ago", 1),
            ]
            conn.executemany("INSERT INTO alerts VALUES (?,?,?,?,?,?,?,?,?)", seed_alerts)

        if conn.execute("SELECT COUNT(*) FROM safety_rules").fetchone()[0] == 0:
            seed_rules = [
                ("rule-chilled", "HACCP Chilled Foods", json.dumps(["Walk-in Cooler", "Transit Reefer", "Display Chiller"]), 0.0, 3.0, 5.0, 60.0, 1),
                ("rule-frozen", "HACCP Deep Freeze", json.dumps(["Cold Storage"]), 0.5, 3.0, -12.0, None, 1),
            ]
            conn.executemany("INSERT INTO safety_rules VALUES (?,?,?,?,?,?,?,?)", seed_rules)

        if conn.execute("SELECT COUNT(*) FROM activity_events").fetchone()[0] == 0:
            seed_events = [
                ("act-init-1", "system", "SQLite Database Initialized", "TransitMint backend connected with seed cold-chain data.", "System", "2026-12-31 · 08:00", "info"),
            ]
            conn.executemany("INSERT INTO activity_events VALUES (?,?,?,?,?,?,?)", seed_events)

        conn.commit()


def row_to_unit(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "location": row["location"],
        "type": row["type"],
        "currentTempC": row["currentTempC"],
        "targetMinC": row["targetMinC"],
        "targetMaxC": row["targetMaxC"],
        "humidityPct": row["humidityPct"],
        "doorOpen": bool(row["doorOpen"]),
        "lastUpdated": row["lastUpdated"],
        "status": row["status"],
        "historyC": json.loads(row["historyJson"]),
    }


def row_to_rule(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "unitTypes": json.loads(row["unitTypesJson"]),
        "warningBufferC": row["warningBufferC"],
        "criticalBufferC": row["criticalBufferC"],
        "dangerZoneMinC": row["dangerZoneMinC"],
        "dangerZoneMaxC": row["dangerZoneMaxC"],
        "enabled": bool(row["enabled"]),
    }


def row_to_alert(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "unitId": row["unitId"],
        "unitName": row["unitName"],
        "title": row["title"],
        "message": row["message"],
        "severity": row["severity"],
        "tempC": row["tempC"],
        "timestamp": row["timestamp"],
        "acknowledged": bool(row["acknowledged"]),
    }
