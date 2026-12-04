from datetime import datetime, timezone

from fiverr_scraper import normalize_fiverr_gig_url, normalize_fiverr_url, scrape_fiverr, scrape_fiverr_gig

from optimizer.connection import get_connection
from optimizer.derived_fields import compute_derived_fields, merge_scraped_data
from optimizer.flags import compute_flags
from optimizer.storage import FiverrStorageService


def _count_stored_fields(data: dict) -> int:
    count = 0
    for key, value in data.items():
        if key in {"raw_gig", "packages_raw", "extras_raw", "review_rows"}:
            continue
        if value not in (None, "", [], {}):
            count += 1
    count += len(data.get("packages") or [])
    count += len(data.get("extras") or [])
    count += len(data.get("review_rows") or [])
    return count


def _pricing_summary(packages: list[dict]) -> dict:
    summary = {}
    for pkg in packages:
        tier = pkg.get("tier")
        if tier and pkg.get("price_usd") is not None:
            summary[tier] = float(pkg["price_usd"])
    return summary


def run_full_pipeline(
    gig_url: str,
    search_keyword: str | None = None,
    rank_position: int | None = None,
    page_number: int | None = None,
) -> dict:
    gig_url = normalize_fiverr_gig_url(gig_url)

    gig = scrape_fiverr_gig(gig_url)
    profile = None
    seller_username = gig.get("seller_username")
    if seller_username:
        try:
            profile = scrape_fiverr(normalize_fiverr_url(f"https://www.fiverr.com/{seller_username}"))
        except Exception:
            profile = None

    raw = merge_scraped_data(gig, profile)
    raw["search_keyword"] = search_keyword
    raw["gig_rank_position"] = rank_position
    raw["gig_page_number"] = page_number

    with get_connection() as conn:
        storage = FiverrStorageService(conn)
        median = storage.get_category_median_basic(raw.get("category"), raw.get("subcategory"))
        processed = compute_derived_fields(raw, category_median_basic=median)

        seller_id = storage.upsert_seller(processed["seller"])
        gig_id = storage.upsert_gig(processed, seller_id)
        storage.replace_packages(gig_id, processed.get("packages") or [])
        storage.replace_extras(gig_id, processed.get("extras") or [])
        storage.upsert_reviews(gig_id, processed.get("review_rows") or [])
        storage.update_category_benchmarks(processed.get("category"), processed.get("subcategory"))

        flags = compute_flags(processed)
        fields_stored = _count_stored_fields(processed)

        return {
            "success": True,
            "gig_id": str(gig_id),
            "seller_id": str(seller_id),
            "summary": {
                "gig_title": processed.get("title"),
                "description_word_count": processed.get("description_word_count"),
                "seller_username": processed["seller"].get("seller_username"),
                "seller_level": processed["seller"].get("seller_level"),
                "metadata_score": processed.get("gig_metadata_score"),
                "avg_rating": processed.get("avg_rating"),
                "total_reviews": processed.get("total_reviews"),
                "has_video": processed.get("has_video"),
                "pricing": _pricing_summary(processed.get("packages") or []),
                "tags": processed.get("tags") or [],
                "top_positive_phrases": processed.get("top_positive_phrases") or [],
                "top_negative_phrases": processed.get("top_negative_phrases") or [],
                "flags": flags,
            },
            "fields_stored": fields_stored,
            "scraped_at": datetime.now(timezone.utc).isoformat(),
        }
