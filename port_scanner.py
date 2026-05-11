#!/usr/bin/env python3
"""
NetProbe - Advanced Port Scanner (Nmap-style)
Features: TCP/UDP scan, banner grabbing, service detection, OS fingerprinting hints, HTML/JSON report
Usage: python3 port_scanner.py <target> [options]
"""

import socket
import sys

if sys.stdout.encoding.lower() != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except AttributeError:
        pass

import json
import argparse
import threading
import time
import struct
import random
import os
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor, as_completed
from collections import defaultdict

# ─── Common service database ──────────────────────────────────────────────────
SERVICE_DB = {
    20: "FTP-Data", 21: "FTP", 22: "SSH", 23: "Telnet", 25: "SMTP",
    53: "DNS", 67: "DHCP", 68: "DHCP", 69: "TFTP", 80: "HTTP",
    110: "POP3", 111: "RPCBind", 119: "NNTP", 123: "NTP", 135: "MSRPC",
    137: "NetBIOS-NS", 138: "NetBIOS-DGM", 139: "NetBIOS-SSN",
    143: "IMAP", 161: "SNMP", 162: "SNMP-Trap", 194: "IRC",
    389: "LDAP", 443: "HTTPS", 445: "SMB", 465: "SMTPS",
    512: "rexec", 513: "rlogin", 514: "rsh/syslog", 515: "LPD",
    548: "AFP", 554: "RTSP", 587: "SMTP-Submission", 631: "IPP",
    636: "LDAPS", 873: "rsync", 902: "VMware", 993: "IMAPS",
    995: "POP3S", 1080: "SOCKS", 1194: "OpenVPN", 1433: "MSSQL",
    1521: "Oracle-DB", 1723: "PPTP", 2049: "NFS", 2181: "ZooKeeper",
    2375: "Docker", 2376: "Docker-TLS", 3000: "Dev-Server",
    3306: "MySQL", 3389: "RDP", 4000: "Dev-Server", 4444: "Metasploit",
    5000: "Flask/UPnP", 5432: "PostgreSQL", 5900: "VNC",
    5985: "WinRM-HTTP", 5986: "WinRM-HTTPS", 6379: "Redis",
    6443: "Kubernetes-API", 7001: "WebLogic", 8000: "HTTP-Alt",
    8008: "HTTP-Alt", 8080: "HTTP-Proxy", 8088: "HTTP-Alt",
    8443: "HTTPS-Alt", 8888: "Jupyter", 9000: "PHP-FPM/Portainer",
    9090: "Prometheus", 9200: "Elasticsearch", 9300: "Elasticsearch-Cluster",
    9418: "Git", 10250: "Kubelet", 11211: "Memcached",
    27017: "MongoDB", 27018: "MongoDB", 50000: "SAP",
}

# Banner probe payloads per service
BANNER_PROBES = {
    "HTTP":    b"GET / HTTP/1.0\r\nHost: target\r\n\r\n",
    "HTTPS":   b"GET / HTTP/1.0\r\nHost: target\r\n\r\n",
    "FTP":     b"",
    "SSH":     b"",
    "SMTP":    b"EHLO scanner\r\n",
    "POP3":    b"",
    "IMAP":    b"",
    "MySQL":   b"",
    "default": b"\r\n",
}

# ─── Colors ───────────────────────────────────────────────────────────────────
class C:
    RED    = "\033[91m"
    GREEN  = "\033[92m"
    YELLOW = "\033[93m"
    BLUE   = "\033[94m"
    CYAN   = "\033[96m"
    WHITE  = "\033[97m"
    BOLD   = "\033[1m"
    DIM    = "\033[2m"
    RESET  = "\033[0m"

def cprint(color, msg):
    print(f"{color}{msg}{C.RESET}")

# ─── DNS resolution ───────────────────────────────────────────────────────────
def resolve_target(target):
    try:
        ip = socket.gethostbyname(target)
        hostname = target if target != ip else None
        try:
            hostname = socket.gethostbyaddr(ip)[0]
        except Exception:
            pass
        return ip, hostname
    except socket.gaierror as e:
        cprint(C.RED, f"[!] Could not resolve {target}: {e}")
        raise Exception(f"Could not resolve target {target}: {e}")

# ─── Banner grabbing ──────────────────────────────────────────────────────────
def grab_banner(ip, port, timeout=2.0):
    service = SERVICE_DB.get(port, "unknown").upper()
    probe = BANNER_PROBES.get(service, BANNER_PROBES["default"])
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(timeout)
            s.connect((ip, port))
            if probe:
                s.send(probe)
            banner = s.recv(1024)
            banner = banner.decode("utf-8", errors="replace").strip()
            # Extract first meaningful line
            lines = [l.strip() for l in banner.splitlines() if l.strip()]
            return lines[0][:120] if lines else ""
    except Exception:
        return ""

# ─── Service version detection ────────────────────────────────────────────────
def detect_service_version(banner, port):
    """Parse common banner patterns to extract version info."""
    if not banner:
        return SERVICE_DB.get(port, "unknown"), ""

    banner_lower = banner.lower()
    service = SERVICE_DB.get(port, "unknown")
    version = ""

    patterns = [
        ("SSH",     ["ssh-", "openssh"],         lambda b: b.split("\n")[0]),
        ("Apache",  ["apache/", "apache "],       lambda b: b.split(" ")[1] if len(b.split())>1 else ""),
        ("nginx",   ["nginx/", "nginx "],         lambda b: b.split("nginx/")[1].split()[0] if "nginx/" in b.lower() else ""),
        ("MySQL",   ["mysql", "mariadb"],         lambda b: b[4:].split("\x00")[0] if len(b)>4 else ""),
        ("FTP",     ["220 ", "vsftpd", "proftpd"],lambda b: b),
        ("SMTP",    ["220 ", "postfix", "exim"],  lambda b: b),
        ("Redis",   ["+pong", "redis"],           lambda b: "Redis"),
    ]

    for svc, keywords, extractor in patterns:
        if any(k in banner_lower for k in keywords):
            service = svc
            try:
                version = extractor(banner)[:60]
            except Exception:
                version = ""
            break

    return service, version

# ─── OS fingerprinting (TTL-based hint) ───────────────────────────────────────
def os_hint_from_ttl(ip):
    """Send a ping-like packet and guess OS from TTL (requires root for raw sockets)."""
    try:
        # Use subprocess ping for portability
        import subprocess
        result = subprocess.run(
            ["ping", "-c", "1", "-W", "1", ip],
            capture_output=True, text=True, timeout=3
        )
        output = result.stdout
        for token in output.split():
            if "ttl=" in token.lower():
                ttl = int(token.lower().replace("ttl=", ""))
                if ttl <= 64:
                    return f"Linux/Unix (TTL={ttl})"
                elif ttl <= 128:
                    return f"Windows (TTL={ttl})"
                else:
                    return f"Network Device (TTL={ttl})"
    except Exception:
        pass
    return "Unknown"

# ─── TCP port scan ────────────────────────────────────────────────────────────
def scan_tcp_port(ip, port, timeout=1.0, grab_banners=True):
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(timeout)
            result = s.connect_ex((ip, port))
            if result == 0:
                banner = grab_banner(ip, port, timeout) if grab_banners else ""
                service, version = detect_service_version(banner, port)
                return {
                    "port":    port,
                    "state":   "open",
                    "proto":   "tcp",
                    "service": service,
                    "version": version,
                    "banner":  banner,
                }
    except Exception:
        pass
    return None

# ─── UDP port scan (basic) ────────────────────────────────────────────────────
def scan_udp_port(ip, port, timeout=2.0):
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.settimeout(timeout)
            s.sendto(b"\x00", (ip, port))
            try:
                data, _ = s.recvfrom(1024)
                return {
                    "port":    port,
                    "state":   "open",
                    "proto":   "udp",
                    "service": SERVICE_DB.get(port, "unknown"),
                    "version": "",
                    "banner":  data.decode("utf-8", errors="replace")[:80],
                }
            except socket.timeout:
                # No ICMP unreachable = possibly open|filtered
                return {
                    "port":    port,
                    "state":   "open|filtered",
                    "proto":   "udp",
                    "service": SERVICE_DB.get(port, "unknown"),
                    "version": "",
                    "banner":  "",
                }
    except Exception:
        pass
    return None

# ─── Port range parser ────────────────────────────────────────────────────────
def parse_ports(port_str):
    ports = set()
    for part in port_str.split(","):
        part = part.strip()
        if "-" in part:
            start, end = part.split("-", 1)
            ports.update(range(int(start), int(end) + 1))
        else:
            ports.add(int(part))
    return sorted(ports)

# ─── Top N common ports ───────────────────────────────────────────────────────
TOP_100_PORTS = [
    21,22,23,25,53,80,110,111,119,123,135,139,143,161,194,
    389,443,445,465,512,513,514,515,548,554,587,631,636,
    873,993,995,1080,1194,1433,1521,1723,2049,2181,2375,
    2376,3000,3306,3389,4000,4444,5000,5432,5900,5985,
    5986,6379,6443,7001,8000,8008,8080,8088,8443,8888,
    9000,9090,9200,9300,9418,10250,11211,27017,50000
]

# ─── HTML Report generator ────────────────────────────────────────────────────
def generate_html_report(scan_data):
    target   = scan_data["target"]
    ip       = scan_data["ip"]
    hostname = scan_data.get("hostname", ip)
    os_hint  = scan_data.get("os_hint", "Unknown")
    scan_time= scan_data["scan_time"]
    duration = scan_data["duration"]
    results  = scan_data["results"]
    open_ports = [r for r in results if r["state"] == "open"]

    rows = ""
    for r in sorted(results, key=lambda x: x["port"]):
        state_color = {
            "open":          "#22c55e",
            "open|filtered": "#f59e0b",
        }.get(r["state"], "#6b7280")

        rows += f"""
        <tr>
          <td class="port">{r['port']}/{r['proto']}</td>
          <td><span class="badge" style="background:{state_color}20;color:{state_color};border:1px solid {state_color}40">{r['state']}</span></td>
          <td class="svc">{r['service']}</td>
          <td class="ver">{r['version']}</td>
          <td class="banner">{r['banner']}</td>
        </tr>"""

    risk_items = ""
    risky = {4444:"Metasploit backdoor",23:"Telnet (plaintext)",512:"rexec (dangerous)",
              513:"rlogin (dangerous)",514:"rsh (dangerous)",2375:"Docker API (unauthenticated)"}
    for r in open_ports:
        if r["port"] in risky:
            risk_items += f'<li>⚠ Port <b>{r["port"]}</b> ({r["service"]}): {risky[r["port"]]}</li>'

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>NetProbe Scan Report — {target}</title>
<style>
  *{{box-sizing:border-box;margin:0;padding:0}}
  body{{font-family:'Segoe UI',system-ui,sans-serif;background:#0f172a;color:#e2e8f0;min-height:100vh}}
  .header{{background:linear-gradient(135deg,#1e293b 0%,#0f172a 100%);padding:2rem 3rem;border-bottom:1px solid #1e3a5f}}
  .logo{{font-size:1.8rem;font-weight:700;color:#38bdf8;letter-spacing:-0.5px}}
  .logo span{{color:#64748b}}
  .subtitle{{color:#64748b;font-size:0.85rem;margin-top:4px}}
  .container{{max-width:1100px;margin:0 auto;padding:2rem 3rem}}
  .meta-grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1rem;margin-bottom:2rem}}
  .meta-card{{background:#1e293b;border:1px solid #1e3a5f;border-radius:10px;padding:1.25rem}}
  .meta-label{{font-size:0.7rem;text-transform:uppercase;letter-spacing:1px;color:#475569;margin-bottom:6px}}
  .meta-value{{font-size:1.1rem;font-weight:600;color:#f1f5f9}}
  .meta-sub{{font-size:0.8rem;color:#64748b;margin-top:2px}}
  .section-title{{font-size:1rem;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;margin-bottom:1rem}}
  table{{width:100%;border-collapse:collapse;background:#1e293b;border-radius:12px;overflow:hidden;border:1px solid #1e3a5f}}
  thead tr{{background:#0f172a;color:#64748b;font-size:0.72rem;text-transform:uppercase;letter-spacing:1px}}
  th,td{{padding:0.75rem 1rem;text-align:left}}
  tbody tr{{border-top:1px solid #1e293b}}
  tbody tr:hover{{background:#162032}}
  .port{{font-family:monospace;color:#38bdf8;font-weight:600}}
  .badge{{font-size:0.72rem;font-weight:600;padding:3px 10px;border-radius:999px;white-space:nowrap}}
  .svc{{color:#a78bfa;font-weight:500}}
  .ver{{color:#94a3b8;font-size:0.85rem}}
  .banner{{font-family:monospace;font-size:0.75rem;color:#64748b;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}
  .risk-box{{background:#1e293b;border:1px solid #dc262640;border-radius:10px;padding:1.25rem;margin-top:1.5rem}}
  .risk-box h3{{color:#f87171;margin-bottom:0.75rem;font-size:0.95rem}}
  .risk-box ul{{padding-left:1rem;color:#fca5a5;font-size:0.88rem;line-height:2}}
  .no-risk{{color:#22c55e;font-size:0.88rem}}
  .stat{{display:inline-block;background:#0f172a;border-radius:8px;padding:4px 12px;font-size:0.78rem;color:#94a3b8;margin:0 4px 8px 0}}
  .stat b{{color:#f1f5f9}}
  footer{{text-align:center;color:#334155;font-size:0.75rem;padding:2rem;border-top:1px solid #1e293b}}
</style>
</head>
<body>
<div class="header">
  <div class="logo">Net<span>Probe</span></div>
  <div class="subtitle">Advanced Port Scanner — Scan Report</div>
</div>
<div class="container">
  <div class="meta-grid">
    <div class="meta-card">
      <div class="meta-label">Target</div>
      <div class="meta-value">{target}</div>
      <div class="meta-sub">{ip}</div>
    </div>
    <div class="meta-card">
      <div class="meta-label">Hostname</div>
      <div class="meta-value">{hostname or "N/A"}</div>
    </div>
    <div class="meta-card">
      <div class="meta-label">OS Hint</div>
      <div class="meta-value" style="font-size:0.95rem">{os_hint}</div>
    </div>
    <div class="meta-card">
      <div class="meta-label">Open Ports</div>
      <div class="meta-value" style="color:#22c55e">{len(open_ports)}</div>
      <div class="meta-sub">of {len(results)} scanned</div>
    </div>
    <div class="meta-card">
      <div class="meta-label">Scan Time</div>
      <div class="meta-value" style="font-size:0.88rem">{scan_time}</div>
      <div class="meta-sub">Duration: {duration:.1f}s</div>
    </div>
  </div>

  <div class="section-title">Open Ports</div>
  <table>
    <thead>
      <tr><th>Port</th><th>State</th><th>Service</th><th>Version</th><th>Banner</th></tr>
    </thead>
    <tbody>
      {rows if rows else '<tr><td colspan="5" style="text-align:center;color:#475569;padding:2rem">No open ports found</td></tr>'}
    </tbody>
  </table>

  <div class="risk-box">
    <h3>⚠ Security Observations</h3>
    {"<ul>" + risk_items + "</ul>" if risk_items else '<p class="no-risk">✓ No high-risk services detected on open ports.</p>'}
  </div>
</div>
<footer>Generated by NetProbe | {scan_time} | For authorized testing only</footer>
</body>
</html>"""
    return html

# ─── Main scanner ─────────────────────────────────────────────────────────────
def run_scan(args, progress_callback=None):
    target = args.target
    ip, hostname = resolve_target(target)

    # Port list
    if args.ports:
        ports = parse_ports(args.ports)
    elif args.all_ports:
        ports = list(range(1, 65536))
    elif args.top:
        ports = TOP_100_PORTS[:args.top]
    else:
        ports = TOP_100_PORTS

    threads    = args.threads
    timeout    = args.timeout
    no_banner  = args.no_banner
    udp        = args.udp

    # ── Header ──
    print()
    cprint(C.CYAN + C.BOLD, "╔══════════════════════════════════════════════════╗")
    cprint(C.CYAN + C.BOLD, "║         NetProbe — Advanced Port Scanner         ║")
    cprint(C.CYAN + C.BOLD, "╚══════════════════════════════════════════════════╝")
    print()
    cprint(C.WHITE, f"  Target   : {C.YELLOW}{target}{C.WHITE} ({ip})")
    if hostname and hostname != target:
        cprint(C.WHITE, f"  Hostname : {C.YELLOW}{hostname}")
    cprint(C.WHITE, f"  Ports    : {len(ports)} ports")
    cprint(C.WHITE, f"  Threads  : {threads}")
    cprint(C.WHITE, f"  Timeout  : {timeout}s")
    cprint(C.WHITE, f"  Protocol : TCP{' + UDP' if udp else ''}")
    print()

    # OS hint
    cprint(C.DIM, "  [*] Gathering OS hints via TTL...")
    os_guess = os_hint_from_ttl(ip)
    cprint(C.WHITE, f"  OS Hint  : {C.YELLOW}{os_guess}")
    print()
    cprint(C.DIM, f"  [*] Starting scan at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print()

    results    = []
    lock       = threading.Lock()
    start_time = time.time()
    scanned    = [0]
    total      = len(ports)

    def progress(done, total):
        pct = done / total * 100
        bar = "█" * int(pct / 5) + "░" * (20 - int(pct / 5))
        print(f"\r  [{bar}] {pct:5.1f}%  {done}/{total}", end="", flush=True)
        if progress_callback:
            progress_callback(done, total)

    # TCP scan
    with ThreadPoolExecutor(max_workers=threads) as exe:
        futures = {exe.submit(scan_tcp_port, ip, p, timeout, not no_banner): p for p in ports}
        for f in as_completed(futures):
            res = f.result()
            with lock:
                scanned[0] += 1
                progress(scanned[0], total)
                if res:
                    results.append(res)

    # UDP scan (subset)
    if udp:
        udp_ports = [53, 67, 68, 69, 123, 161, 162, 514, 1194]
        print()
        cprint(C.DIM, "\n  [*] Running UDP scan on common ports...")
        for p in udp_ports:
            res = scan_udp_port(ip, p, timeout)
            if res:
                results.append(res)

    duration = time.time() - start_time
    print()
    print()

    # ── Results ──
    open_results = [r for r in results if "open" in r["state"]]
    open_results.sort(key=lambda x: x["port"])

    if open_results:
        cprint(C.GREEN + C.BOLD, f"  ┌── {len(open_results)} Open Port(s) Found ──────────────────────────────")
        print(f"  │  {'PORT':<12} {'STATE':<16} {'SERVICE':<18} {'VERSION/BANNER'}")
        cprint(C.DIM, f"  │  {'─'*12} {'─'*16} {'─'*18} {'─'*30}")
        for r in open_results:
            state_col = C.GREEN if r["state"] == "open" else C.YELLOW
            info = r["version"] or r["banner"] or ""
            print(
                f"  │  {C.CYAN}{r['port']}/{r['proto']:<8}{C.RESET}"
                f"  {state_col}{r['state']:<14}{C.RESET}"
                f"  {C.WHITE}{r['service']:<18}{C.RESET}"
                f"  {C.DIM}{info[:50]}{C.RESET}"
            )
        cprint(C.GREEN + C.BOLD, "  └─────────────────────────────────────────────────────")
    else:
        cprint(C.YELLOW, "  [!] No open ports found in the scanned range.")

    print()
    cprint(C.DIM, f"  Scan completed in {duration:.2f}s")
    print()

    # ── Prepare scan data for export ──
    scan_data = {
        "target":    target,
        "ip":        ip,
        "hostname":  hostname,
        "os_hint":   os_guess,
        "scan_time": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "duration":  duration,
        "results":   open_results,
    }

    # JSON report
    if args.json:
        fname = args.json
        with open(fname, "w") as f:
            json.dump(scan_data, f, indent=2)
        cprint(C.GREEN, f"  [+] JSON report saved → {fname}")

    # HTML report
    if args.html:
        fname = args.html
        with open(fname, "w") as f:
            f.write(generate_html_report(scan_data))
        cprint(C.GREEN, f"  [+] HTML report saved → {fname}")

    return scan_data

# ─── CLI ──────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(
        prog="netprobe",
        description="NetProbe — Nmap-style Advanced Port Scanner",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python3 port_scanner.py 192.168.1.1
  python3 port_scanner.py scanme.nmap.org -p 22,80,443,8080
  python3 port_scanner.py 10.0.0.1 -p 1-1000 --threads 200
  python3 port_scanner.py target.com --top 50 --html report.html
  python3 port_scanner.py 192.168.1.1 --all-ports --no-banner
  python3 port_scanner.py 192.168.1.1 --udp --json results.json

⚠  Use only on systems you own or have written permission to test.
        """
    )
    parser.add_argument("target", help="Target IP or hostname")
    parser.add_argument("-p", "--ports", help="Port range e.g. 22,80,443 or 1-1024")
    parser.add_argument("-A", "--all-ports", action="store_true", help="Scan all 65535 ports")
    parser.add_argument("--top", type=int, default=None, metavar="N", help="Scan top N common ports (default: 65)")
    parser.add_argument("-T", "--threads", type=int, default=150, help="Thread count (default: 150)")
    parser.add_argument("--timeout", type=float, default=1.0, help="Socket timeout in seconds (default: 1.0)")
    parser.add_argument("--no-banner", action="store_true", help="Skip banner grabbing (faster)")
    parser.add_argument("--udp", action="store_true", help="Also scan common UDP ports")
    parser.add_argument("--json", metavar="FILE", help="Save JSON report to FILE")
    parser.add_argument("--html", metavar="FILE", help="Save HTML report to FILE")
    args = parser.parse_args()
    run_scan(args)

if __name__ == "__main__":
    main()
