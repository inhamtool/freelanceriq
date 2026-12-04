"""
Centralized API v1 Router.
"""
from fastapi import APIRouter
from app.api.v1.endpoints import analyze, harvest, health
from app.api.v1 import auth

api_router = APIRouter()

api_router.include_router(health.router, tags=["Health"])
api_router.include_router(analyze.router, tags=["RAG Analysis"])
api_router.include_router(harvest.router, tags=["Harvesting Queue"])
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])

