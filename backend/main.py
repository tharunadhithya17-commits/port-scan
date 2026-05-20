from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from typing import Dict
import asyncio
import json

from models import database, schemas
from services.scanner import PortScanner, calculate_risk_score
from services.recon import ReconModule
from services.vulnerability import VulnerabilityScanner
from utils.logger import WSLogger

database.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="CyberScanner X API v2")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, client_id: str):
        await websocket.accept()
        self.active_connections[client_id] = websocket

    def disconnect(self, client_id: str):
        self.active_connections.pop(client_id, None)

manager = ConnectionManager()

# ── WebSocket: Port Scanner ───────────────────────────────────────────────────
@app.websocket("/ws/scan/{client_id}")
async def websocket_scan(websocket: WebSocket, client_id: str):
    await manager.connect(websocket, client_id)
    try:
        while True:
            data = await websocket.receive_text()
            request = json.loads(data)

            target = request.get("target", "").strip()
            ports  = request.get("ports", "1-1000")
            speed  = request.get("speed", "fast")

            if not target:
                await websocket.send_text(WSLogger.error("No target specified."))
                continue

            await websocket.send_text(WSLogger.info(f"Initialized scan for target: {target}"))

            scanner = PortScanner(target, websocket)
            results = await scanner.run_tcp_scan(ports, speed)

            if results:
                vuln_scanner = VulnerabilityScanner()
                vulns = vuln_scanner.check_vulnerabilities(results["open_ports"], results["services"])
                results["vulnerabilities"] = vulns

                risk = calculate_risk_score(results["open_ports"], vulns)
                results["risk"] = risk

                await websocket.send_text(json.dumps({"type": "result", "data": results}))

    except WebSocketDisconnect:
        manager.disconnect(client_id)
    except Exception as e:
        try:
            await websocket.send_text(WSLogger.error(f"Fatal error: {str(e)}"))
        except Exception:
            pass
        manager.disconnect(client_id)

# ── WebSocket: Subdomain Finder ───────────────────────────────────────────────
@app.websocket("/ws/subdomains/{client_id}")
async def websocket_subdomains(websocket: WebSocket, client_id: str):
    await manager.connect(websocket, client_id)
    try:
        data = await websocket.receive_text()
        request = json.loads(data)
        domain = request.get("domain", "").strip()

        if not domain:
            await websocket.send_text(json.dumps({"type": "error", "message": "No domain provided"}))
            return

        recon = ReconModule(domain)
        subdomains = await recon.find_subdomains(websocket)

        await websocket.send_text(json.dumps({"type": "subdomain_complete", "results": subdomains, "total": len(subdomains)}))
    except WebSocketDisconnect:
        manager.disconnect(client_id)
    except Exception as e:
        try:
            await websocket.send_text(json.dumps({"type": "error", "message": str(e)}))
        except Exception:
            pass

# ── REST: Recon ───────────────────────────────────────────────────────────────
@app.post("/api/recon")
async def perform_recon(req: schemas.ReconRequest):
    recon = ReconModule(req.domain)
    result = await recon.run_all()
    return result

# ── REST: Risk Score ──────────────────────────────────────────────────────────
@app.post("/api/risk")
async def get_risk_score(payload: dict):
    open_ports = payload.get("open_ports", [])
    vulns = payload.get("vulnerabilities", [])
    return calculate_risk_score(open_ports, vulns)

@app.get("/")
def read_root():
    return {"message": "CyberScanner X API v2 — Online", "status": "OPERATIONAL"}
