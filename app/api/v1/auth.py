"""
Authentication API Endpoints (FastAPI)
Includes signup, login, me, logout, rate-limiting, and get_current_user dependency.
"""
import time
from typing import Dict, List, Optional
import psycopg2
from psycopg2.errors import UniqueViolation
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.core.config import settings
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token
)
from app.schemas.auth import SignupRequest, LoginRequest, UserResponse
from database.connection import connection_manager
from utils.helper import setup_logger

logger = setup_logger(__name__, settings.log_level)
router = APIRouter()
security_bearer = HTTPBearer(auto_error=False)

# In-memory rate limiting dictionary: { client_ip: [timestamp1, timestamp2, ...] }
login_attempts: Dict[str, List[float]] = {}
RATE_LIMIT_MAX_ATTEMPTS = 10
RATE_LIMIT_WINDOW_SECONDS = 600  # 10 minutes

def check_login_rate_limit(request: Request):
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    attempts = login_attempts.get(client_ip, [])
    # Filter attempts inside time window
    valid_attempts = [t for t in attempts if now - t < RATE_LIMIT_WINDOW_SECONDS]
    if len(valid_attempts) >= RATE_LIMIT_MAX_ATTEMPTS:
        logger.warning(f"Rate limit exceeded for IP: {client_ip}")
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many attempts. Try again later."
        )
    valid_attempts.append(now)
    login_attempts[client_ip] = valid_attempts

def get_token_from_request(request: Request, bearer_auth: Optional[HTTPAuthorizationCredentials] = None) -> Optional[str]:
    # 1. Cookie primary
    token = request.cookies.get("access_token")
    if token:
        return token
    # 2. Bearer header fallback
    if bearer_auth and bearer_auth.credentials:
        return bearer_auth.credentials
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        return auth_header.split(" ", 1)[1]
    return None

def get_current_user(
    request: Request,
    bearer_auth: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer)
) -> UserResponse:
    token = get_token_from_request(request, bearer_auth)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )
    
    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )
    
    user_id = payload["sub"]
    
    with connection_manager.connection_context() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, email, full_name, role, is_active, created_at FROM users WHERE id = %s;",
                (user_id,)
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="User not found"
                )
            
            id_, email, full_name, role, is_active, created_at = row
            if not is_active:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Account is deactivated."
                )
            
            return UserResponse(
                id=str(id_),
                email=email,
                full_name=full_name,
                role=role,
                is_active=is_active,
                created_at=created_at
            )

@router.post("/signup", response_model=UserResponse)
def signup(req: SignupRequest, response: Response):
    hashed_pwd = hash_password(req.password)
    
    try:
        with connection_manager.connection_context() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO users (email, full_name, password_hash)
                    VALUES (%s, %s, %s)
                    RETURNING id, email, full_name, role, is_active, created_at;
                    """,
                    (req.email, req.full_name, hashed_pwd)
                )
                row = cur.fetchone()
                id_, email, full_name, role, is_active, created_at = row
    except (UniqueViolation, psycopg2.IntegrityError) as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists."
        )
    except psycopg2.Error as e:
        if "unique" in str(e).lower() or "users_email_key" in str(e):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists."
            )
        logger.error(f"Database error during signup: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )

    user_resp = UserResponse(
        id=str(id_),
        email=email,
        full_name=full_name,
        role=role,
        is_active=is_active,
        created_at=created_at
    )
    
    token = create_access_token(user_id=user_resp.id, email=user_resp.email, role=user_resp.role)
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        samesite="lax",
        path="/",
        max_age=settings.access_token_expire_hours * 3600
    )
    
    return user_resp

@router.post("/login", response_model=UserResponse)
def login(req: LoginRequest, request: Request, response: Response):
    check_login_rate_limit(request)
    
    with connection_manager.connection_context() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, email, full_name, password_hash, role, is_active, created_at FROM users WHERE email = %s;",
                (req.email,)
            )
            row = cur.fetchone()

    # Generic error for invalid email or wrong password to prevent user enumeration
    if not row:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    id_, email, full_name, db_password_hash, role, is_active, created_at = row

    if not verify_password(req.password, db_password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    if not is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated."
        )

    user_resp = UserResponse(
        id=str(id_),
        email=email,
        full_name=full_name,
        role=role,
        is_active=is_active,
        created_at=created_at
    )

    token = create_access_token(user_id=user_resp.id, email=user_resp.email, role=user_resp.role)
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        samesite="lax",
        path="/",
        max_age=settings.access_token_expire_hours * 3600
    )

    return user_resp

@router.get("/me", response_model=UserResponse)
def me(current_user: UserResponse = Depends(get_current_user)):
    return current_user

@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(
        key="access_token",
        path="/",
        httponly=True,
        samesite="lax"
    )
    response.set_cookie(
        key="access_token",
        value="",
        httponly=True,
        samesite="lax",
        path="/",
        max_age=0
    )
    return {"success": True}
