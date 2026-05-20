import json
from datetime import datetime

class WSLogger:
    @staticmethod
    def format_log(level: str, message: str) -> str:
        timestamp = datetime.utcnow().strftime("%H:%M:%S")
        return json.dumps({
            "type": "log",
            "level": level,
            "timestamp": timestamp,
            "message": message
        })

    @staticmethod
    def info(msg: str):
        return WSLogger.format_log("INFO", msg)

    @staticmethod
    def open_port(port: int, service: str):
        return WSLogger.format_log("OPEN", f"Port {port} {service}")

    @staticmethod
    def closed_port(port: int):
        return WSLogger.format_log("CLOSED", f"Port {port}")

    @staticmethod
    def error(msg: str):
        return WSLogger.format_log("ERROR", msg)
