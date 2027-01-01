"""Authentication service for the Azure frontend, hosted on Render."""
import os
import re
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.api.v1.auth import router

origin = os.environ["FRONTEND_ORIGIN"].strip().rstrip("/")
if not re.fullmatch(r"https://[a-z0-9.-]+\.azurestaticapps\.net", origin):
    raise RuntimeError("Set FRONTEND_ORIGIN to your Azure Static Web Apps HTTPS origin")
if len(os.environ.get("JWT_SECRET", "")) < 32:
    raise RuntimeError("Configure a fresh JWT_SECRET of at least 32 characters")

app = FastAPI()
app.include_router(router, prefix="/api/v1/auth")


@app.middleware("http")
async def restrict_browser_requests(request: Request, call_next):
    if request.method in {"POST", "PUT", "PATCH", "DELETE"} and request.headers.get("origin") != origin:
        return JSONResponse({"detail": "Untrusted origin"}, status_code=403)
    response = await call_next(request)
    for i, (name, value) in enumerate(response.raw_headers):
        if name == b"set-cookie" and value.startswith(b"access_token="):
            cookie = re.sub(b"(?i)samesite=lax", b"SameSite=None", value)
            response.raw_headers[i] = (name, cookie + b"; Secure")
    return response


app.add_middleware(CORSMiddleware, allow_origins=[origin], allow_credentials=True,
                   allow_methods=["GET", "POST"], allow_headers=["Content-Type", "Authorization"])
