import asyncio
import socket
from typing import List, Dict, Any
from utils.logger import WSLogger

class PortScanner:
    def __init__(self, target: str, websocket=None):
        self.target = target
        self.websocket = websocket
        self.open_ports = []
        self.services = {}
        self.total_ports = 0
        self.scanned_ports = 0

    async def _send_log(self, message: str):
        if self.websocket:
            try:
                await self.websocket.send_text(message)
            except Exception:
                pass

    async def _send_progress(self):
        if self.websocket and self.total_ports > 0:
            import json
            pct = int((self.scanned_ports / self.total_ports) * 100)
            try:
                await self.websocket.send_text(json.dumps({
                    "type": "progress",
                    "percent": pct,
                    "scanned": self.scanned_ports,
                    "total": self.total_ports
                }))
            except Exception:
                pass

    def _parse_ports(self, port_str: str) -> List[int]:
        ports = []
        for p in port_str.split(','):
            p = p.strip()
            if '-' in p:
                start, end = map(int, p.split('-'))
                ports.extend(range(start, min(end + 1, 65536)))
            else:
                ports.append(int(p))
        return sorted(set(ports))

    async def _grab_banner(self, host: str, port: int, timeout: float = 1.5) -> str:
        """Attempt to grab a service banner"""
        try:
            reader, writer = await asyncio.wait_for(
                asyncio.open_connection(host, port), timeout=timeout
            )
            # Send HTTP request for port 80/443/8080
            if port in (80, 8080, 8443):
                writer.write(b"HEAD / HTTP/1.0\r\nHost: " + host.encode() + b"\r\n\r\n")
                await writer.drain()
            elif port == 22:
                pass  # SSH sends banner automatically
            banner_data = await asyncio.wait_for(reader.read(1024), timeout=1.0)
            writer.close()
            await writer.wait_closed()
            return banner_data.decode('utf-8', errors='ignore').strip()[:200]
        except Exception:
            return ""

    async def scan_port_tcp(self, port: int, timeout: float = 1.0, grab_banner: bool = True):
        try:
            reader, writer = await asyncio.wait_for(
                asyncio.open_connection(self.target, port), timeout=timeout
            )
            writer.close()
            await writer.wait_closed()

            try:
                service = socket.getservbyport(port, "tcp")
            except OSError:
                service = "unknown"

            banner = ""
            if grab_banner:
                banner = await self._grab_banner(self.target, port, timeout=1.0)

            self.open_ports.append(port)
            self.services[str(port)] = {
                "name": service,
                "version": "unknown",
                "banner": banner[:100] if banner else ""
            }
            self.scanned_ports += 1
            await self._send_log(WSLogger.open_port(port, service.upper()))
            await self._send_progress()
            return True
        except (asyncio.TimeoutError, ConnectionRefusedError, OSError):
            self.scanned_ports += 1
            await self._send_progress()
            return False

    async def run_tcp_scan(self, ports: str, speed: str = "fast"):
        port_list = self._parse_ports(ports)
        self.total_ports = len(port_list)

        await self._send_log(WSLogger.info(f"Resolving target {self.target}..."))
        try:
            target_ip = socket.gethostbyname(self.target)
            await self._send_log(WSLogger.info(f"Target resolved → {target_ip}"))
            
            # Simple check to see if target is reachable
            try:
                await self._send_log(WSLogger.info(f"Checking if {target_ip} is alive..."))
                # Use a small timeout to see if we can reach common ports
                is_alive = False
                for p in [80, 443, 53]:
                    try:
                        _, writer = await asyncio.wait_for(asyncio.open_connection(target_ip, p), timeout=2.0)
                        writer.close()
                        await writer.wait_closed()
                        is_alive = True
                        break
                    except:
                        continue
                
                if not is_alive:
                    await self._send_log(WSLogger.error(f"Host {target_ip} appears down or blocking probes. Proceeding anyway..."))
                else:
                    await self._send_log(WSLogger.info(f"Host {target_ip} is UP."))
            except Exception:
                pass
                
            self.target = target_ip
        except socket.gaierror:
            await self._send_log(WSLogger.error(f"Failed to resolve {self.target}. Check your internet or target name."))
            return None

        timeout_map = {"normal": 2.5, "fast": 1.5, "insane": 0.8}
        concurrency_map = {"normal": 30, "fast": 100, "insane": 250}
        timeout = timeout_map.get(speed, 1.5)
        concurrency = concurrency_map.get(speed, 100)

        await self._send_log(WSLogger.info(f"Starting TCP scan — {self.total_ports} ports | concurrency={concurrency} | timeout={timeout}s"))

        sem = asyncio.Semaphore(concurrency)
        grab = speed != "insane"

        async def scan_with_sem(port):
            async with sem:
                await self.scan_port_tcp(port, timeout, grab_banner=grab)

        await asyncio.gather(*[scan_with_sem(p) for p in port_list])
        await self._send_log(WSLogger.info(f"Scan complete. {len(self.open_ports)} open port(s) found on {self.target}"))

        return {
            "target": self.target,
            "open_ports": sorted(self.open_ports),
            "services": self.services,
            "total_scanned": self.total_ports,
        }


def calculate_risk_score(open_ports: List[int], vulnerabilities: List[Dict]) -> Dict:
    """Calculate a 0-100 risk score with breakdown"""
    score = 0
    factors = []

    # Base score from number of open ports
    port_score = min(len(open_ports) * 3, 30)
    score += port_score
    if port_score > 0:
        factors.append({"factor": "Open Ports", "contribution": port_score, "detail": f"{len(open_ports)} ports exposed"})

    # High-risk ports
    critical_ports = {21: "FTP", 23: "Telnet", 445: "SMB", 3389: "RDP", 1433: "MSSQL", 3306: "MySQL", 27017: "MongoDB"}
    high_risk_ports = {80: "HTTP", 8080: "HTTP-Alt", 25: "SMTP", 110: "POP3", 143: "IMAP"}

    crit_found = [f"{critical_ports[p]}/{p}" for p in open_ports if p in critical_ports]
    high_found = [f"{high_risk_ports[p]}/{p}" for p in open_ports if p in high_risk_ports]

    if crit_found:
        crit_score = min(len(crit_found) * 15, 40)
        score += crit_score
        factors.append({"factor": "Critical Services", "contribution": crit_score, "detail": ", ".join(crit_found)})

    if high_found:
        high_score = min(len(high_found) * 5, 20)
        score += high_score
        factors.append({"factor": "High-Risk Services", "contribution": high_score, "detail": ", ".join(high_found)})

    # Vulnerability score
    if vulnerabilities:
        vuln_score = min(len(vulnerabilities) * 10, 10)
        score += vuln_score
        factors.append({"factor": "Known Vulnerabilities", "contribution": vuln_score, "detail": f"{len(vulnerabilities)} detected"})

    score = min(score, 100)

    if score >= 70:
        level = "CRITICAL"
        color = "#ff003c"
    elif score >= 45:
        level = "HIGH"
        color = "#f97316"
    elif score >= 25:
        level = "MEDIUM"
        color = "#eab308"
    else:
        level = "LOW"
        color = "#00ff41"

    return {"score": score, "level": level, "color": color, "factors": factors}
