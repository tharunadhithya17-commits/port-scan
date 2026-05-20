import asyncio
import socket
import dns.resolver
import whois
import httpx
from typing import Dict, Any, List

import os

DEFAULT_SUBDOMAINS = [
    "www", "mail", "ftp", "api", "dev", "admin", "vpn", "smtp", "pop",
    "imap", "ns1", "ns2", "mx", "app", "portal", "remote", "stage",
    "beta", "test", "cdn", "static", "media", "assets", "blog", "shop",
    "support", "help", "status", "monitor", "dashboard", "panel", "cpanel",
    "webmail", "autodiscover", "autoconfig", "git", "gitlab", "jenkins", "ci"
]

def load_wordlist():
    path = os.path.join(os.path.dirname(__file__), "subdomain_wordlist")
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                # Read lines, strip whitespace and common symbols like $
                subs = []
                for line in f:
                    s = line.strip().rstrip("$")
                    if s and len(s) < 64:
                        subs.append(s)
                    if len(subs) >= 10000: # Safety limit for performance
                        break
                return subs if subs else DEFAULT_SUBDOMAINS
        except Exception:
            return DEFAULT_SUBDOMAINS
    return DEFAULT_SUBDOMAINS

SUBDOMAINS = load_wordlist()

class ReconModule:
    def __init__(self, domain: str):
        self.domain = domain
        self.ip = None

    def resolve_ip(self):
        try:
            self.ip = socket.gethostbyname(self.domain)
            return self.ip
        except Exception:
            return None

    def get_dns_records(self) -> Dict[str, list]:
        records = {}
        for qtype in ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME', 'SOA']:
            try:
                answers = dns.resolver.resolve(self.domain, qtype, lifetime=5)
                records[qtype] = [str(r) for r in answers]
            except Exception:
                records[qtype] = []
        return records

    def get_whois(self) -> Dict[str, Any]:
        try:
            w = whois.whois(self.domain)
            result = {}
            for k, v in dict(w).items():
                if v is None:
                    continue
                if hasattr(v, 'isoformat'):
                    result[k] = str(v)
                elif isinstance(v, list):
                    result[k] = [str(i) for i in v if i is not None]
                else:
                    result[k] = str(v)
            return result
        except Exception:
            return {}

    async def get_geoip(self) -> Dict[str, Any]:
        if not self.ip:
            self.resolve_ip()
        if not self.ip:
            return {}
        try:
            async with httpx.AsyncClient(timeout=5) as client:
                response = await client.get(f"http://ip-api.com/json/{self.ip}")
                return response.json()
        except Exception:
            return {}

    async def find_subdomains(self, websocket=None) -> List[Dict[str, str]]:
        """Brute-force subdomain enumeration via DNS"""
        found = []
        sem = asyncio.Semaphore(50) # Increased for wordlist performance

        async def check_sub(sub):
            async with sem:
                fqdn = f"{sub}.{self.domain}"
                try:
                    # Use a fast executor for blocking DNS calls
                    loop = asyncio.get_event_loop()
                    ip = await loop.run_in_executor(None, socket.gethostbyname, fqdn)
                    res = {"subdomain": fqdn, "ip": ip, "status": "ACTIVE"}
                    found.append(res)
                    if websocket:
                        import json
                        await websocket.send_text(json.dumps({
                            "type": "subdomain",
                            "subdomain": fqdn,
                            "ip": ip
                        }))
                except Exception:
                    pass

        # Scan in chunks if list is very large
        tasks = [check_sub(s) for s in SUBDOMAINS]
        await asyncio.gather(*tasks)
        return sorted(found, key=lambda x: x["subdomain"])

    async def run_all(self):
        self.resolve_ip()
        return {
            "domain": self.domain,
            "ip": self.ip,
            "dns_records": self.get_dns_records(),
            "whois": self.get_whois(),
            "geoip": await self.get_geoip()
        }
