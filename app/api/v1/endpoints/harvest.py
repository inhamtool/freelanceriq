"""
Gig Dataset Harvesting & Scraping Queue Endpoint.
"""
import asyncio
from fastapi import APIRouter, status, HTTPException
from app.schemas.gig import HarvestGigsRequest, HarvestGigsResponse
from scrapper.fiverr_scraper import scrape_fiverr_category
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post(
    "/harvest",
    response_model=HarvestGigsResponse,
    status_code=status.HTTP_200_OK,
    summary="Batch Harvest Gigs from Category URLs"
)
async def harvest_category_gigs(payload: HarvestGigsRequest):
    """
    Harvests gig URLs across provided category search pages.
    """
    if not payload.urls:
        raise HTTPException(status_code=400, detail="At least one category URL is required.")

    all_gigs = []
    total_harvested = 0

    for cat_url in payload.urls:
        if total_harvested >= payload.target_count:
            break
        try:
            gigs = await asyncio.to_thread(scrape_fiverr_category, cat_url, 1)
            for gig in gigs:
                all_gigs.append(gig)
                total_harvested += 1
                if total_harvested >= payload.target_count:
                    break
        except Exception as e:
            logger.warning(f"Harvesting failed for URL {cat_url}: {e}")

    return HarvestGigsResponse(
        success=True,
        harvested_count=len(all_gigs),
        db_stored=False,
        gigs=all_gigs
    )
