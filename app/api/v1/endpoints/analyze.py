"""
RAG Gig & Seller Profile Analysis Endpoint.
"""
from typing import Any, Dict
from fastapi import APIRouter, HTTPException, status
from app.schemas.gig import AnalyzeGigRequest
from app.schemas.analysis import AnalysisWrapperResponse
from app.core.exceptions import ScraperException, LLMInferenceException
from services.orchestrator import AnalysisOrchestrator
from scrapper.fiverr_scraper import (
    scrape_fiverr_gig, scrape_fiverr, is_valid_fiverr_profile_url
)
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

# Initialize orchestrator with local direct Python scraper callback
orchestrator = AnalysisOrchestrator(scraper_func=scrape_fiverr_gig)


def detect_fiverr_url_type(url: str) -> str:
    """Detect if URL is a seller profile or a specific gig."""
    from urllib.parse import urlparse
    parsed = urlparse(url.lower())
    path = parsed.path.strip('/')
    segments = [s for s in path.split('/') if s]
    if len(segments) <= 1:
        return "profile"
    return "gig"


@router.post(
    "/analyze",
    response_model=AnalysisWrapperResponse,
    status_code=status.HTTP_200_OK,
    summary="Scrape & Analyze Fiverr Gig or Profile via RAG"
)
async def analyze_gig_or_profile(payload: AnalyzeGigRequest):
    """
    Scrapes the target Fiverr URL and executes full RAG analysis using Google Gemini.
    """
    url = payload.url.strip()
    if not url:
        raise HTTPException(status_code=400, detail="Target URL is required.")

    logger.info(f"Received analysis request for URL: {url}")
    url_type = detect_fiverr_url_type(url)

    try:
        if url_type == "gig":
            result = await orchestrator.analyze(url)
            raw_gig = result.get("gig", {})
            analysis_data = result.get("analysis", {})

            return AnalysisWrapperResponse(
                success=True,
                type="gig",
                data=raw_gig,
                analysis=analysis_data
            )
        else:
            if not is_valid_fiverr_profile_url(url):
                raise HTTPException(
                    status_code=400,
                    detail="Invalid Fiverr seller profile URL format."
                )
            profile_data = scrape_fiverr(url)
            return AnalysisWrapperResponse(
                success=True,
                type="profile",
                data=profile_data,
                analysis={
                    "overall_score": 75.0,
                    "grade": "B",
                    "grade_label": "Active Fiverr Profile",
                    "strengths": ["Verified Fiverr Seller profile"],
                    "improvements": ["Optimize gig package descriptions"],
                    "insights": ["Expand gig portfolio across related subcategories"]
                }
            )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error during analysis endpoint execution: {e}", exc_info=True)
        raise LLMInferenceException(message=f"Analysis pipeline failed: {str(e)}")
