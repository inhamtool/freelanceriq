"""Start the local development stack. Stop with Ctrl+C."""
import os
import shutil
import socket
import subprocess
import sys
import time
from http.client import HTTPConnection, HTTPException
from pathlib import Path

root = Path(__file__).resolve().parent
host = "127.0.0.1"
node = shutil.which("node")
if not node:
    sys.exit("Install Node.js 24 or newer.")
services = [
    (3000, "upwork scrapper", [node, "server.js"]),
    (8000, ".", [sys.executable, "-m", "uvicorn", "app.main:app", "--host", host, "--port", "8000"]),
    (5000, ".", [sys.executable, "-m", "flask", "--app", "scrapper.app:app", "run", "--no-debugger", "--no-reload", "--host", host, "--port", "5000"]),
    (5173, "frontend", [node, "node_modules/vite/bin/vite.js", "--host", host, "--port", "5173", "--strictPort"]),
    (5180, "admin-preview", [node, "server.mjs"]),
]

def listening(port):
    with socket.socket() as sock:
        sock.settimeout(0.2)
        status = sock.connect_ex((host, port))
        if status in (10013, 13):
            sys.exit("Local network access denied. Run from a normal PowerShell terminal.")
        return status == 0

def control_center_running():
    """Recognize this project's separately started dashboard without taking ownership."""
    conn = HTTPConnection(host, 5180, timeout=2)
    try:
        conn.request("GET", "/dashbord")
        response = conn.getresponse()
        page = (root / "admin-preview" / "public" / "index.html").read_bytes()
        return response.status == 200 and response.read(len(page) + 1) == page
    except (OSError, HTTPException):
        return False
    finally:
        conn.close()

if listening(5180) and control_center_running():
    print("Using the running FreelancerIQ Control Center on port 5180.")
    services = [service for service in services if service[0] != 5180]
busy = [port for port, _, _ in services if listening(port)]
if busy:
    sys.exit(f"Already in use: {busy}. Stop the previous project servers first.")
children = {}
try:
    for port, folder, command in services:
        env = os.environ.copy()
        if port == 3000:
            env["PORT"] = "3000"
        if port == 5180:
            env["ADMIN_PREVIEW_PORT"] = str(port)
        if port == 5173:
            env.update(VITE_API_BASE_URL="http://127.0.0.1:5000",
                       VITE_AUTH_API_BASE_URL="http://127.0.0.1:8000")
        children[port] = subprocess.Popen(command, cwd=root/folder, env=env)
    pending = set(children)
    deadline = time.monotonic() + 90
    while True:
        for port, child in children.items():
            if child.poll() is not None:
                sys.exit(f"Service on port {port} exited. Check the output above.")
        if pending:
            pending = {port for port in pending if not listening(port)}
            if pending and time.monotonic() > deadline:
                sys.exit(f"Startup timed out on ports {sorted(pending)}.")
            if not pending:
                print("Open http://127.0.0.1:5173/ or http://127.0.0.1:5180/dashbord  (Ctrl+C to stop)", flush=True)
                if "--check" in sys.argv:
                    break
        time.sleep(1)
except KeyboardInterrupt:
    print("Stopping local services.")
finally:
    for child in children.values():
        if child.poll() is None:
            if os.name == "nt":
                subprocess.run(["taskkill.exe", "/PID", str(child.pid), "/T", "/F"],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if child.poll() is None:
                child.terminate()
    for child in children.values():
        child.wait()
