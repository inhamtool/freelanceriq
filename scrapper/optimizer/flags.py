"""Compute optimization flags from processed gig data."""


def compute_flags(data: dict) -> list[str]:
    flags = []

    if (data.get("description_word_count") or 0) < 150:
        flags.append("description_too_short")
    if not data.get("has_video"):
        flags.append("no_video")
    if (data.get("faq_count") or 0) < 3:
        flags.append("missing_faq")
    if not data.get("tags_match_title"):
        flags.append("tags_dont_match_title")
    if (data.get("image_count") or 0) < 3:
        flags.append("low_image_count")
    response_hours = (data.get("seller") or {}).get("response_time_hours")
    if response_hours is not None and response_hours > 24:
        flags.append("slow_response_time")
    if data.get("price_tier") == "budget":
        flags.append("price_below_market")
    if (data.get("seller") or {}).get("portfolio_items_count", 0) == 0:
        flags.append("no_portfolio")
    if (data.get("gig_metadata_score") or 0) < 50:
        flags.append("low_metadata_score")

    return flags
