# TransitMint FastAPI + SQLite Backend

Lightweight REST API backed by SQLite (`transitmint.db`) for the TransitMint Expo mobile app.

## Setup & Run

```powershell
cd backend
python -m pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

- Health check: `http://127.0.0.1:8000/health`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`
- Android Emulator URL (default in mobile app): `http://10.0.2.2:8000`
- For a physical phone on Wi-Fi, set `EXPO_PUBLIC_API_URL=http://<YOUR_PC_IP>:8000` before running Expo.
