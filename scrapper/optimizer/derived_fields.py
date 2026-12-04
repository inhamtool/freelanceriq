"""Compute derived / NLP fields from scraped gig + seller data."""

import re
from collections import Counter
from datetime import datetime, timedelta

STOPWORDS = {
    "a", "an", "the", "and", "or", "of", "in", "to", "for", "with", "on", "at", "by",
    "from", "is", "are", "was", "were", "be", "been", "being", "have", "has", "had",
    "do", "does", "did", "will", "would", "could", "should", "may", "might", "must",
    "i", "you", "he", "she", "it", "we", "they", "my", "your", "our", "their", "this",
    "that", "these", "those", "as", "if", "but", "so", "not", "no", "yes", "all", "any",
    "can", "just", "get", "make", "use", "using", "via", "up", "out", "about", "into",
}


def _words(text: str) -> list[str]:
    if not text:
        return []
    return re.findall(r"[a-zA-Z0-9']+", text.lower())


def _meaningful_words(text: str) -> list[str]:
    return [w for w in _words(text) if w not in STOPWORDS and len(w) > 2]


def _word_count(text: str) -> int:
    return len(_words(text))


def _sentiment(text: str) -> float:
    if not text:
        return 0.0
    try:
        from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
        return SentimentIntensityAnalyzer().polarity_scores(text)["compound"]
    except ImportError:
        positive = len(re.findall(r"\b(great|excellent|amazing|good|fast|professional|perfect|love|recommend)\b", text.lower()))
        negative = len(re.findall(r"\b(bad|slow|poor|terrible|disappoint|worst|never|late)\b", text.lower()))
        total = positive + negative
        if total == 0:
            return 0.0
        return (positive - negative) / total


def _tone_score(text: str) -> float:
    compound = _sentiment(text)
    return round((compound + 1) / 2, 4)


def _keyword_density(text: str, limit: int = 20) -> dict:
    words = _meaningful_words(text)
    if not words:
        return {}
    total = len(words)
    counts = Counter(words)
    return {word: round(count / total, 4) for word, count in counts.most_common(limit)}


def _tags_match(text: str, tags: list[str]) -> bool:
    if not text or not tags:
        return False
    haystack = text.lower()
    for tag in tags:
        for part in _meaningful_words(tag):
            if part in haystack:
                return True
    return False


def _extract_phrases(reviews: list[dict], min_rating: int, max_rating: int, limit: int = 10) -> list[str]:
    phrases = []
    for review in reviews:
        rating = review.get("rating")
        if rating is None or rating < min_rating or rating > max_rating:
            continue
        text = review.get("comment") or review.get("review_text") or ""
        for chunk in re.split(r"[.!?\n]", text):
            chunk = chunk.strip()
            if 3 <= len(chunk.split()) <= 8:
                phrases.append(chunk.lower())
    counts = Counter(phrases)
    return [p for p, _ in counts.most_common(limit)]


def _parse_review_date(value) -> datetime | None:
    if not value:
        return None
    if isinstance(value, datetime):
        return value
    for fmt in ("%Y-%m-%d", "%Y-%m-%dT%H:%M:%S", "%b %Y", "%B %Y"):
        try:
            return datetime.strptime(str(value)[:19], fmt)
        except ValueError:
            continue
    return None


def _normalize_seller_level(level: str | None) -> str | None:
    if not level:
        return None
    level = level.lower()
    if "pro" in level:
        return "Pro"
    if "top" in level:
        return "Top Rated"
    if "two" in level or "level 2" in level or "level_two" in level:
        return "Level 2"
    if "one" in level or "level 1" in level or "level_one" in level:
        return "Level 1"
    if "new" in level:
        return "New Seller"
    return None


def _package_tier(index: int, total: int) -> str:
    if total == 1:
        return "basic"
    if total == 2:
        return "basic" if index == 0 else "premium"
    return ["basic", "standard", "premium"][min(index, 2)]


def _parse_delivery_days(label: str | None) -> int | None:
    if not label:
        return None
    match = re.search(r"(\d+)", str(label))
    return int(match.group(1)) if match else None


def _parse_price_usd(value) -> float | None:
    if value is None:
        return None
    if isinstance(value, (int, float)):
        cents_like = value > 1000
        return round(value / 100, 2) if cents_like and value == int(value) else round(float(value), 2)
    match = re.search(r"([0-9]+(?:\.[0-9]+)?)", str(value).replace(",", ""))
    return float(match.group(1)) if match else None


def _parse_revisions(value) -> int | None:
    if value is None:
        return None
    if isinstance(value, dict):
        value = value.get("value")
    if isinstance(value, (int, float)):
        return int(value)
    if isinstance(value, str):
        val_str = value.lower().strip()
        if "unlimited" in val_str:
            return -1
        match = re.search(r"(\d+)", val_str)
        if match:
            return int(match.group(1))
    return None



def merge_scraped_data(gig: dict, profile: dict | None = None) -> dict:
    """Combine gig scrape + optional profile scrape into one raw object."""
    seller_info = gig.get("seller_info") or {}
    profile = profile or {}

    seller_username = gig.get("seller_username") or seller_info.get("username") or profile.get("username")
    tags = gig.get("tags") or []
    faqs = gig.get("faqs") or []
    reviews = gig.get("reviews") or []
    packages = gig.get("packages") or []
    gallery = gig.get("gallery") or []
    images = gig.get("images") or []

    skills = []
    for skill in (profile.get("skills") or seller_info.get("skills") or []):
        if isinstance(skill, dict):
            skills.append(skill.get("name"))
        elif skill:
            skills.append(str(skill))

    languages = profile.get("languages_text") or ", ".join(
        lang.get("name") for lang in (profile.get("languages") or []) if isinstance(lang, dict)
    )

    certifications = [
        f"{c.get('name', '')} ({c.get('issuer', '')})".strip()
        for c in (profile.get("certifications") or [])
        if isinstance(c, dict)
    ]
    education = [
        f"{e.get('school', '')} - {e.get('degree_title', '')}".strip(" -")
        for e in (profile.get("education") or [])
        if isinstance(e, dict)
    ]

    member_since_year = None
    if profile.get("member_since"):
        match = re.search(r"(20\d{2}|19\d{2})", str(profile.get("member_since")))
        if match:
            member_since_year = int(match.group(1))

    thumbnail_url = None
    if gallery and isinstance(gallery[0], dict):
        thumbnail_url = gallery[0].get("thumbnail") or gallery[0].get("url")
    elif images:
        thumbnail_url = images[0]

    return {
        "gig_url": gig.get("url"),
        "fiverr_gig_id": gig.get("gig_id"),
        "title": gig.get("title"),
        "description_full": gig.get("description"),
        "faq_pairs": faqs,
        "tags": tags,
        "category": (gig.get("category") or {}).get("name"),
        "subcategory": (gig.get("sub_category") or {}).get("name"),
        "niche_tag": (gig.get("nested_sub_category") or {}).get("name"),
        "packages_raw": packages,
        "extras_raw": gig.get("extras") or [],
        "image_count": len(gallery) or len(images),
        "has_video": bool(gig.get("video")),
        "thumbnail_url": thumbnail_url,
        "is_featured": bool(gig.get("is_featured")),
        "is_pro": bool(gig.get("seller_pro") or profile.get("is_pro")),
        "orders_in_queue": gig.get("orders_in_queue") or 0,
        "total_reviews": gig.get("reviews_total") or len(reviews),
        "avg_rating": gig.get("rating_score") or gig.get("rating"),
        "reviews": reviews,
        "search_keyword": gig.get("search_keyword"),
        "gig_rank_position": gig.get("gig_rank_position"),
        "gig_page_number": gig.get("gig_page_number"),
        "raw_gig": gig,
        "seller": {
            "seller_username": seller_username,
            "seller_display_name": gig.get("seller_display_name") or profile.get("display_name"),
            "seller_level": _normalize_seller_level(gig.get("seller_level") or profile.get("level")),
            "member_since_year": member_since_year,
            "country": profile.get("country") or gig.get("seller_country"),
            "languages": [l.strip() for l in languages.split(",") if l.strip()] if languages else [],
            "profile_photo_url": gig.get("seller_avatar") or profile.get("avatar_url"),
            "profile_photo_present": bool(gig.get("seller_avatar") or profile.get("avatar_url")),
            "bio_text": profile.get("description") or gig.get("seller_description"),
            "skills": [s for s in skills if s],
            "certifications": certifications,
            "education": education,
            "portfolio_items_count": profile.get("portfolio_count") or gig.get("seller_portfolio_count") or 0,
            "video_intro_present": bool((profile.get("intro_video") or {}).get("has_video")),
            "response_time_hours": profile.get("response_time_hours") or seller_info.get("response_time_hours"),
            "total_reviews_on_profile": profile.get("reviews_total") or 0,
            "avg_rating_profile": profile.get("rating_score") or profile.get("rating"),
            "total_gigs_count": profile.get("total_gigs") or 0,
        },
    }


def compute_derived_fields(raw: dict, category_median_basic: float | None = None) -> dict:
    title = raw.get("title") or ""
    description = raw.get("description_full") or ""
    tags = raw.get("tags") or []
    faqs = raw.get("faq_pairs") or []
    reviews = raw.get("reviews") or []
    seller = raw.get("seller") or {}

    title_keywords = list(dict.fromkeys(_meaningful_words(title)))[:15]
    title_word_count = _word_count(title)
    description_word_count = _word_count(description)
    description_has_bullets = bool(re.search(r"(^|\n)\s*([•\-\*]|\d+\.)\s", description, re.M))

    tags_match_title = _tags_match(title, tags)
    tags_match_desc = _tags_match(description, tags)

    packages = []
    for index, pkg in enumerate(raw.get("packages_raw") or []):
        tier = _package_tier(index, len(raw.get("packages_raw") or []))
        price = _parse_price_usd(pkg.get("price_cents") or pkg.get("price"))
        delivery_days = _parse_delivery_days(pkg.get("delivery_days") or pkg.get("delivery_label"))
        revisions = _parse_revisions(pkg.get("revisions"))
        features = pkg.get("feature_labels") or [
            f.get("label") for f in (pkg.get("features") or []) if isinstance(f, dict) and f.get("label")
        ]
        packages.append({
            "tier": tier,
            "package_label": pkg.get("title") or pkg.get("name"),
            "price_usd": price,
            "delivery_days": delivery_days,
            "revisions": revisions,
            "features": features,
            "word_count": _word_count(pkg.get("description") or ""),
            "is_most_popular": bool(pkg.get("is_most_popular")),
        })

    extras = []
    for extra in raw.get("extras_raw") or []:
        extras.append({
            "extra_name": extra.get("title") or extra.get("extra_name"),
            "extra_price_usd": _parse_price_usd(extra.get("price_cents") or extra.get("price")),
        })

    review_rows = []
    rating_dist = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0}
    review_lengths = []
    response_lengths = []
    sentiments = []
    recent_cutoff = datetime.utcnow() - timedelta(days=90)
    recent_count = 0

    for review in reviews:
        rating = review.get("rating")
        if rating is not None:
            bucket = max(1, min(5, int(rating)))
            rating_dist[bucket] += 1
        text = review.get("comment") or review.get("review_text") or ""
        review_lengths.append(_word_count(text))
        sentiment = _sentiment(text)
        sentiments.append(sentiment)
        response = review.get("seller_response") or review.get("seller_response_text") or ""
        if response:
            response_lengths.append(_word_count(response))
        review_date = _parse_review_date(review.get("created_at") or review.get("review_date"))
        if review_date and review_date >= recent_cutoff:
            recent_count += 1
        review_rows.append({
            "reviewer_name": review.get("reviewer") or review.get("reviewer_name") or "Anonymous",
            "rating": rating,
            "review_text": text,
            "review_date": review_date.date() if review_date else None,
            "seller_response_text": response or None,
            "seller_responded": bool(response),
            "sentiment_score": sentiment,
        })

    total_reviews = len(review_rows) or raw.get("total_reviews") or 0
    bio_text = seller.get("bio_text") or ""
    bio_word_count = _word_count(bio_text)
    bio_has_keywords = any(k in bio_text.lower() for k in title_keywords)
    bio_tone_score = _tone_score(bio_text)

    metadata_score = 0
    if raw.get("has_video"):
        metadata_score += 20
    if total_reviews >= 10:
        metadata_score += 15
    if description_word_count >= 200:
        metadata_score += 10
    if len(tags) == 5:
        metadata_score += 10
    if len(faqs) >= 3:
        metadata_score += 10
    avg_rating_raw = raw.get("avg_rating")
    try:
        avg_rating = float(avg_rating_raw) if avg_rating_raw not in (None, "N/A", "") else None
    except (TypeError, ValueError):
        avg_rating = None
    raw["avg_rating"] = avg_rating
    if avg_rating is not None and avg_rating >= 4.5:
        metadata_score += 10
    if raw.get("image_count", 0) >= 3:
        metadata_score += 5
    if description_has_bullets:
        metadata_score += 5
    if raw.get("is_featured") or raw.get("is_choice_badge"):
        metadata_score += 5
    if seller.get("video_intro_present"):
        metadata_score += 5
    metadata_score = min(metadata_score, 100)

    thumbnail_quality = 0
    if raw.get("thumbnail_url"):
        thumbnail_quality += 2
    if raw.get("image_count", 0) >= 3:
        thumbnail_quality += 2
    thumbnail_quality = min(thumbnail_quality, 10)

    basic_price = next((p["price_usd"] for p in packages if p["tier"] == "basic" and p["price_usd"]), None)
    std_price = next((p["price_usd"] for p in packages if p["tier"] == "standard" and p["price_usd"]), None)
    prem_price = next((p["price_usd"] for p in packages if p["tier"] == "premium" and p["price_usd"]), None)

    price_ratio_std_basic = round(std_price / basic_price, 2) if basic_price and std_price else None
    price_ratio_prem_std = round(prem_price / std_price, 2) if prem_price and std_price else None

    price_tier = None
    if basic_price and category_median_basic:
        if basic_price < category_median_basic * 0.6:
            price_tier = "budget"
        elif basic_price > category_median_basic * 1.4:
            price_tier = "premium"
        else:
            price_tier = "mid"

    seller["bio_word_count"] = bio_word_count
    seller["bio_has_keywords"] = bio_has_keywords
    seller["bio_tone_score"] = bio_tone_score
    seller["skills_count"] = len(seller.get("skills") or [])

    return {
        **raw,
        "title_word_count": title_word_count,
        "title_keyword_list": title_keywords,
        "description_word_count": description_word_count,
        "description_has_bullets": description_has_bullets,
        "description_keyword_density": _keyword_density(description),
        "faq_count": len(faqs),
        "tags_count": len(tags),
        "tags_match_title": tags_match_title,
        "tags_match_desc": tags_match_desc,
        "gig_metadata_score": metadata_score,
        "thumbnail_quality_score": thumbnail_quality,
        "thumbnail_has_text": None,
        "thumbnail_has_face": None,
        "rating_dist_5": rating_dist[5],
        "rating_dist_4": rating_dist[4],
        "rating_dist_3": rating_dist[3],
        "rating_dist_2": rating_dist[2],
        "rating_dist_1": rating_dist[1],
        "avg_review_length_words": round(sum(review_lengths) / len(review_lengths), 2) if review_lengths else None,
        "top_positive_phrases": _extract_phrases(review_rows, 4, 5),
        "top_negative_phrases": _extract_phrases(review_rows, 1, 3),
        "sentiment_score": round(sum(sentiments) / len(sentiments), 4) if sentiments else None,
        "recency_score": round(recent_count / total_reviews, 4) if total_reviews else 0,
        "seller_responds_to_reviews": any(r.get("seller_responded") for r in review_rows),
        "avg_seller_response_len": int(sum(response_lengths) / len(response_lengths)) if response_lengths else None,
        "price_tier": price_tier,
        "price_ratio_std_basic": price_ratio_std_basic,
        "price_ratio_prem_std": price_ratio_prem_std,
        "packages": packages,
        "extras": extras,
        "review_rows": review_rows,
        "seller": seller,
    }
