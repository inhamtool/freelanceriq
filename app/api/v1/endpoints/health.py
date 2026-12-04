"""
Health Check and System Diagnostics Endpoint.
"""
from fastapi import APIRouter, status
from pydantic import BaseModel
from database.queries import get_gig_count
from app.core.config import settings

router = APIRouter()


class HealthCheckResponse(BaseModel):
    status: str
    app_name: str
    version: str
    environment: str
    database_connected: bool
    total_gigs_indexed: int


@router.get("/health", response_model=HealthCheckResponse, status_code=status.HTTP_200_OK, summary="Health Check")
async def check_health():
    """
    Checks backend connectivity, database status, and returns health metadata.
    """
    db_connected = False
    gig_count = 0
    try:
        gig_count = get_gig_count()
        db_connected = True
    except Exception:
        db_connected = False

    return HealthCheckResponse(
        status="healthy" if db_connected else "degraded",
        app_name=settings.app_name,
        version=settings.app_version,
        environment=settings.environment,
        database_connected=db_connected,
        total_gigs_indexed=gig_count,
    )
