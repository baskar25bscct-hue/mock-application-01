# TransitMint

> **Platform:** Android (React Native + Expo + TypeScript) & FastAPI + SQLite Backend  
> **Latest Release:** `v1.0.0` — [apk/transitmint-1.0.0.apk](apk/transitmint-1.0.0.apk) (`40.92 MB`)  
> **Status:** Completed & Installed on `Transitmint_API_37` Emulator

---

## Description

**TransitMint** is a cold-chain refrigerator monitoring mobile app built to **record temperature readings and flag food-safety risks** before spoilage occurs.  
It serves cold-storage operators, transit reefer teams, and administrators who need fast manual logging, clear HACCP threshold checks, and reliable offline-first operation.  
Users can add, view, edit, search, and filter refrigerator units, record temperature readings with date, time, and inspection notes, and immediately see risk classifications (`Optimal`, `Warning`, `Critical`).  
Whenever a reading crosses a configurable food-safety rule or danger zone, TransitMint displays a pre-save unsafe warning dialog, raises an active alert, and sends a high-priority local mobile notification.  
Built-in analytics visualize trends, averages, volatility, and compliance rates, while previous readings can be filtered and exported to **PDF** and **Excel (`.xlsx`)** reports.  
The app runs offline out of the box and syncs automatically with the included **FastAPI + SQLite** backend when running.

---

## Outcome

- **Records Temperature Readings:** Operators can log readings with unit, `°C` value, date, time, and notes, and review/filter all previous readings in History.
- **Flags Risks Instantly:** Configurable HACCP food-safety rules classify every reading, highlight unsafe inputs in real time, show a pre-save warning with recommended corrective action, raise alerts, and push mobile notifications.
- **Full Audit & Reporting:** Tracks user actions and system changes in the Admin Activity Log, and exports filtered compliance reports to **PDF** and **Excel (`.xlsx`)**.
- **Verified Android Deliverable:** Built, signature-verified (`apksigner verify`), and launched on the `Transitmint_API_37` Android emulator (`com.transitmint.app`).

---

## Technology Used

| Category | Technology / Tool |
|---|---|
| **Mobile Framework** | React Native (`0.88.2`), Expo (`~58.1.5`), TypeScript (`~6.0.3`, strict) |
| **Security & Auth** | `expo-secure-store` (Android Keystore), `expo-crypto` (salted SHA-256 hashing), RBAC (`admin` / `user`) |
| **Notifications & Export** | `expo-notifications`, `expo-print`, `expo-sharing`, `expo-file-system`, `xlsx` (SheetJS) |
| **UI & Design** | Custom Light / Dark design system, `@expo/vector-icons`, `react-native-safe-area-context` |
| **Backend & Database** | Python `3.12`, FastAPI, Uvicorn, SQLite (`backend/transitmint.db`) |
| **Testing & Verification** | `tsc --noEmit`, `py_compile`, CRUD & propagation smoke tests, `apksigner verify`, Android Emulator |

---

## Key Features

- **Splash, Onboarding & Secure Auth:** Animated splash screen, 3-slide onboarding, strict registration validation, password strength checklist, salted SHA-256 hashing, encrypted sessions, and logout.
- **Role-Based Permissions (RBAC):** Distinct `Administrator` and `Regular User` permissions across unit management, safety rules, sensor simulator, and audit log.
- **Cold-Chain Dashboard:** Live refrigerator cards, fleet average temp, active alert banner, status/type/door filters, live search, and direct **`Edit`** button on every unit card.
- **Temperature Recording & Risk Flagging:** Manual logging (date, time, notes), configurable HACCP food-safety rules, pre-save unsafe temperature warnings with corrective actions, alerts feed with acknowledgment, and high-priority Android notifications.
- **Sensor Simulator & Analytics:** One-tap mock telemetry (`Random`, `Warning`, `Critical`, `Batch`), trend bar charts, min/max/average KPIs, status distribution bar, and unit averages comparison.
- **History, Reports & Audit Trail:** Multi-filter reading history, downloadable **PDF** and **Excel (`.xlsx`)** exports, and an Admin-only Activity Log.
- **FastAPI + SQLite Sync:** Automatic `/api/bootstrap` loading and mutation sync with `API LIVE` / `OFFLINE` status indicator and full offline resilience.

---

## Project Structure

```text
.
├── transitmint/            # React Native + Expo + TypeScript mobile app
│   ├── App.tsx             # App flow, RBAC guards, API sync & state
│   ├── src/components/     # BottomNav, PassCard, TempSparkline, Modals (Form, Detail, LogTemp, SafetyRules, Warning)
│   ├── src/data/           # Cold-chain seed data
│   ├── src/models/         # TypeScript domain models
│   ├── src/screens/        # Splash, Onboarding, Auth, Dashboard, Analytics, History, Activity
│   ├── src/services/       # authService, safetyRules, sensorSimulator, notificationService, activityLog, pdf/excel, apiClient
│   └── src/theme/          # Light & dark theme tokens
├── backend/                # FastAPI + SQLite REST API
│   ├── database.py         # SQLite schema & seed data
│   ├── main.py             # API endpoints with CORS & update propagation
│   └── requirements.txt    # Python dependencies
├── apk/
│   └── transitmint-1.0.0.apk   # Signed standalone Android release APK (40.92 MB)
└── README.md
```

---

## Getting Started

### Run the FastAPI + SQLite Backend
```powershell
cd backend
python -m pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
- API Docs: `http://127.0.0.1:8000/docs`
- Android Emulator URL: `http://10.0.2.2:8000` (default)

### Install & Run the Android APK
```powershell
# Start emulator (if not already running)
& "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -avd Transitmint_API_37

# Install APK
adb install -r "apk\transitmint-1.0.0.apk"

# Launch app
adb shell monkey -p com.transitmint.app -c android.intent.category.LAUNCHER 1
```

### Run Expo in Development Mode
```powershell
cd transitmint
npm.cmd run typecheck
npm.cmd run android
```
