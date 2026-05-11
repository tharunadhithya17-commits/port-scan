# CyberScanner X

A professional, AI-powered cybersecurity dashboard featuring an advanced port scanner, reconnaissance toolkit, and vulnerability assessment engine wrapped in a fully animated cyberpunk UI.

## Features

- **Advanced Port Scanner**: Async TCP scanner with customizable speeds.
- **Service Detection**: Native banner grabbing.
- **Reconnaissance**: DNS enumeration, WHOIS lookup, Geolocation intel.
- **Vulnerability Checks**: Automated basic risk assessment for open ports.
- **Live Terminal**: Real-time WebSocket streaming of scan progress.
- **Hacker UI**: Matrix rain background, glassmorphism components, neon effects.

## Tech Stack

- **Frontend**: React (Vite), Tailwind CSS, Recharts, Framer Motion, Socket.IO Client.
- **Backend**: FastAPI, Python 3.11, WebSockets, SQLAlchemy, SQLite.

## How to Run Locally

### Using Docker Compose (Recommended)

1. Ensure Docker and Docker Compose are installed.
2. Run the stack:
   ```bash
   docker-compose up --build
   ```
3. Open `http://localhost:5173` in your browser.
4. The API is available at `http://localhost:8000`.

### Manual Setup

**Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Security Note

This tool is designed for educational purposes and authorized penetration testing only. Do not use this tool against targets without explicit permission.
