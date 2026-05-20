from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class UserBase(BaseModel):
    username: str

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class ScanRequest(BaseModel):
    target: str
    scan_type: str = "tcp" # tcp, udp, syn
    ports: str = "1-1000"
    speed: str = "fast"

class ScanResult(BaseModel):
    target: str
    open_ports: List[int]
    services: Dict[str, Any]
    os_detection: Optional[str] = None
    vulnerabilities: Optional[List[Dict[str, str]]] = None

class ReconRequest(BaseModel):
    domain: str

class ReconResult(BaseModel):
    domain: str
    ip: Optional[str] = None
    whois: Optional[Dict[str, Any]] = None
    dns_records: Optional[Dict[str, List[str]]] = None
    subdomains: Optional[List[str]] = None
    geoip: Optional[Dict[str, Any]] = None
