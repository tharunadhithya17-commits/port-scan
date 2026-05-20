import asyncio
import socket

async def test_scan():
    target = '127.0.0.1'
    ports = [5173, 8000, 80, 443]
    print(f"Testing local scan on {target}...")
    for port in ports:
        try:
            reader, writer = await asyncio.wait_for(
                asyncio.open_connection(target, port), timeout=1.0
            )
            print(f"[OPEN] Port {port}")
            writer.close()
            await writer.wait_closed()
        except Exception as e:
            print(f"[CLOSED] Port {port}: {type(e).__name__}")

if __name__ == "__main__":
    asyncio.run(test_scan())
