"""
Pydantic schemas for Gig input request payloads and raw gig models.
"""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, HttpUrl


class AnalyzeGigRequest(BaseModel):
    """Payload for POST /api/v1/analyze."""
    url: str = Field(..., description="Fiverr Gig or Profile URL to scrape and analyze", example="https://www.fiverr.com/username/gig-title")
    limit: Optional[int] = Field(20, ge=5, le=50, description="Number of competitor gigs to search in pgvector")
    search_keyword: Optional[str] = Field(None, description="Target search keyword for SEO analysis")


class HarvestGigsRequest(BaseModel):
    """Payload for POST /api/v1/harvest."""
    urls: List[str] = Field(..., description="List of Fiverr category URLs to harvest gigs from")
    target_count: int = Field(100, ge=1, le=1000, description="Maximum number of gigs to harvest")


class HarvestGigsResponse(BaseModel):
    """Response model for /api/v1/harvest."""
    success: bool
    harvested_count: int
    db_stored: bool
    gigs: List[Dict[str, Any]]
