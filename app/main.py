"""
FastAPI Application Entry Point & Lifecycle Management.
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.core.config import settings
from app.core.exceptions import (
    BaseAppException, app_exception_handler, generic_exception_handler
)
from app.api.v1.router import api_router
from database.connection import connection_manager
from utils.helper import setup_logger

logger = setup_logger(__name__, settings.log_level)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan context manager for database connection pool management.
    """
    logger.info("Initializing PostgreSQL Connection Pool for FastAPI Engine...")
    try:
        connection_manager.initialize_pool()
    except Exception as e:
        logger.warning(f"Database connection pool initialization warning: {e}")

    yield

    logger.info("Closing PostgreSQL Connection Pool...")
    try:
        connection_manager.close_all()
    except Exception as e:
        logger.error(f"Error during pool cleanup: {e}")


def create_application() -> FastAPI:
    """
    Application factory for constructing the enterprise FastAPI instance.
    """
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Production-Grade RAG Backend Engine for Fiverr Gig Analysis & Recommendations",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url=f"{settings.api_v1_prefix}/openapi.json",
        lifespan=lifespan,
    )

    # Configure CORS Middleware
    origins = ["http://localhost:5173", "http://127.0.0.1:5173"] + [o for o in settings.cors_origins if o != "*"]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


    # Register Exception Handlers
    app.add_exception_handler(BaseAppException, app_exception_handler)
    app.add_exception_handler(Exception, generic_exception_handler)

    # Include Versioned API Routes
    app.include_router(api_router, prefix=settings.api_v1_prefix)

    # Mount static files directory if frontend static assets exist
    scrapper_dir = Path(__file__).resolve().parents[1] / "scrapper"
    if scrapper_dir.exists():
        app.mount("/static", StaticFiles(directory=str(scrapper_dir)), name="static")

    return app


app = create_application()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=settings.debug)
