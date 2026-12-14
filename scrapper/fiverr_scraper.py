"""Standalone Fiverr scraper extracted from the Freelancer Profile Analyzer app."""

import json
import random
import time
from datetime import datetime
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup

HEADERS_POOL = [
    {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Referer": "https://www.google.com/",
    },
    {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15",
        "Accept-Language": "en-GB,en;q=0.9",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Referer": "https://www.google.com/",
    },
    {
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.8",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    },
]

LANGUAGE_NAMES = {
    "EN": "English",
    "UR": "Urdu",
    "HI": "Hindi",
    "ES": "Spanish",
    "FR": "French",
    "DE": "German",
    "PT": "Portuguese",
    "AR": "Arabic",
    "ZH": "Chinese",
    "JA": "Japanese",
    "KO": "Korean",
    "IT": "Italian",
    "RU": "Russian",
    "TR": "Turkish",
    "BN": "Bengali",
}


def get_headers(attempt: int = 0) -> dict:
    headers = HEADERS_POOL[attempt % len(HEADERS_POOL)].copy()
    headers.update({
        "Accept-Encoding": "gzip, deflate, br",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        "Sec-Fetch-Site": "none",
        "Sec-Fetch-Mode": "navigate",
        "Sec-Fetch-User": "?1",
        "Sec-Fetch-Dest": "document",
    })
    return headers


def safe_text(el, default="N/A"):
    return el.get_text(strip=True) if el else default


def normalize_fiverr_url(url: str) -> str:
    try:
        if not url.startswith("http"):
            url = "https://" + url
        parsed = urlparse(url)
        if "fiverr.com" not in parsed.netloc.lower():
            return url
        path = parsed.path.strip("/")
        parts = [part for part in path.split("/") if part]
        if len(parts) >= 2 and parts[0].lower() in ("users", "sellers"):
            return f"https://www.fiverr.com/{parts[1]}"
        if len(parts) >= 1 and parts[0]:
            return f"https://www.fiverr.com/{parts[0]}"
        return url
    except Exception:
        return url


def normalize_fiverr_gig_url(url: str) -> str:
    try:
        if not url.startswith("http"):
            url = "https://" + url
        parsed = urlparse(url)
        if "fiverr.com" not in parsed.netloc.lower():
            return url
        path = parsed.path.strip("/")
        parts = [part for part in path.split("/") if part]
        if not parts:
            return url
        if parts[0].lower() in ("users", "sellers") and len(parts) >= 3:
            return f"https://www.fiverr.com/{'/'.join(parts[1:])}"
        return f"https://www.fiverr.com/{'/'.join(parts)}"
    except Exception:
        return url


def is_fiverr_gig_url(url: str) -> bool:
    reserved = {
        "sellers", "services", "categories", "jobs", "support", "login", "signup",
        "messages", "orders", "collections", "search", "learn", "business",
        "dashboard", "payments", "offers", "subscriptions", "notifications",
        "settings", "users", "gigs",
    }
    try:
        if not url.startswith("http"):
            url = "https://" + url
        parsed = urlparse(url)
        if "fiverr.com" not in parsed.netloc.lower():
            return False
        parts = [part for part in parsed.path.strip("/").split("/") if part]
        if len(parts) < 2:
            return False
        if parts[0].lower() == "users":
            return len(parts) >= 3 and parts[2].lower() not in reserved
        return parts[0].lower() not in reserved and parts[1].lower() not in reserved
    except Exception:
        return False


def is_valid_fiverr_profile_url(url: str) -> bool:
    reserved_paths = {
        "sellers", "services", "categories", "jobs", "support", "login", "signup",
        "messages", "orders", "collections", "search", "learn", "business",
        "dashboard", "payments", "offers", "subscriptions", "notifications",
        "settings", "users"
    }
    try:
        if not url.startswith("http"):
            url = "https://" + url
        parsed = urlparse(url)
        if "fiverr.com" not in parsed.netloc.lower():
            return False
        path = parsed.path.strip("/")
        parts = [part for part in path.split("/") if part]
        if not parts:
            return False
        if parts[0].lower() == "users":
            return len(parts) >= 2 and parts[1].lower() not in reserved_paths
        return parts[0].lower() not in reserved_paths
    except Exception:
        return False


def fetch_page(url: str, retries=5, platform: str = None):
    for attempt in range(retries):
        try:
            time.sleep(random.uniform(1.0, 2.5))
            resp = requests.get(url, headers=get_headers(attempt), timeout=15, allow_redirects=True)
            if resp.status_code == 403:
                platform_name = platform.title() if platform else 'The site'
                raise requests.HTTPError(
                    f"{platform_name} blocked the automated request.",
                    response=resp,
                )
            resp.raise_for_status()
            return resp
        except requests.HTTPError as e:
            if (e.response is not None and e.response.status_code == 403) or attempt == retries - 1:
                raise e
            time.sleep(2 ** attempt)
        except requests.RequestException as e:
            if attempt == retries - 1:
                raise e
            time.sleep(2 ** attempt)
    raise requests.RequestException("Failed to fetch page after multiple retries.")


def _create_session_from_response(resp: requests.Response, referer: str) -> requests.Session:
    session = requests.Session()
    session.headers.update(get_headers())
    session.cookies.update(resp.cookies)
    session.headers["Referer"] = referer
    session.headers["Accept"] = "application/json"
    return session


def _format_timestamp_ms(value) -> str | None:
    if not value:
        return None
    try:
        ts = int(value)
        if ts > 1_000_000_000_000:
            ts //= 1000
        return datetime.fromtimestamp(ts).strftime("%b %Y")
    except (TypeError, ValueError, OSError):
        return None


def _format_timestamp_iso(value) -> str | None:
    if not value:
        return None
    if isinstance(value, str):
        return value
    try:
        ts = int(value)
        if ts > 1_000_000_000_000:
            ts //= 1000
        return datetime.fromtimestamp(ts).strftime("%Y-%m-%d")
    except (TypeError, ValueError, OSError):
        return None


def _title_case_level(level: str) -> str:
    if not level:
        return "N/A"
    return level.replace("_", " ").title()


def _format_language(lang: dict) -> dict:
    code = (lang.get("code") or "").upper()
    level_raw = lang.get("level") or ""
    name = LANGUAGE_NAMES.get(code, code)
    return {
        "code": code,
        "name": name,
        "level": _title_case_level(level_raw),
        "level_raw": level_raw,
        "text": f"{name} ({_title_case_level(level_raw)})" if level_raw else name,
    }


def _format_hourly_rate(hourly_rate) -> tuple[str, int | None]:
    if hourly_rate is None:
        return "N/A", None
    if isinstance(hourly_rate, dict):
        amount = hourly_rate.get("priceInCents") or hourly_rate.get("amountInCents") or hourly_rate.get("price")
        if isinstance(amount, (int, float)):
            cents = int(amount)
            return f"${cents / 100:.2f}", cents
        return "N/A", None
    if isinstance(hourly_rate, (int, float)):
        cents = int(hourly_rate)
        if cents > 1000:
            return f"${cents / 100:.2f}", cents
        return f"${cents:.2f}", cents
    return str(hourly_rate), None


def _format_seller_level(seller_level) -> tuple[str, str | None]:
    if isinstance(seller_level, dict):
        name = seller_level.get("name", "N/A")
        return name, seller_level.get("slug") or seller_level.get("name")
    if isinstance(seller_level, str):
        return seller_level.replace("_", " ").title(), seller_level
    return "N/A", None


def _extract_nodes(container) -> list:
    if isinstance(container, list):
        return container
    if isinstance(container, dict):
        return container.get("nodes") or []
    return []


def _parse_gig(gig: dict, username: str) -> dict:
    gig_url = gig.get("gig_url") or ""
    if gig_url and not gig_url.startswith("http"):
        gig_url = f"https://www.fiverr.com{gig_url}"

    images = []
    for asset in gig.get("assets") or []:
        if isinstance(asset, dict):
            url = asset.get("cloud_img_main_gig") or asset.get("url")
            if url:
                images.append(url)

    seller_rating = gig.get("seller_rating") or {}
    metadata = {}
    for item in gig.get("metadata") or []:
        if isinstance(item, dict):
            metadata[item.get("type", "unknown")] = item.get("value") or []

    return {
        "gig_id": gig.get("gig_id"),
        "title": gig.get("title", "N/A"),
        "slug": gig.get("cached_slug"),
        "url": gig_url,
        "status": gig.get("status"),
        "rating": gig.get("buying_review_rating") or seller_rating.get("score") or 0,
        "reviews": gig.get("buying_review_rating_count") or seller_rating.get("count") or 0,
        "price_usd": gig.get("price_i"),
        "packages_count": gig.get("num_of_packages"),
        "category_id": gig.get("category_id"),
        "sub_category_id": gig.get("sub_category_id"),
        "nested_sub_category_id": gig.get("nested_sub_category_id"),
        "is_pro": gig.get("is_pro", False),
        "is_featured": gig.get("is_featured", False),
        "extra_fast": gig.get("extra_fast", False),
        "has_recurring_option": gig.get("has_recurring_option", False),
        "offer_consultation": gig.get("offer_consultation", False),
        "hourly_rate_cents": gig.get("hourly_rate"),
        "images": images,
        "metadata": metadata,
        "seller_level": gig.get("seller_level"),
        "seller_name": gig.get("seller_name") or username,
    }


def _parse_review(review: dict) -> dict:
    seller_response = review.get("seller_response") or {}
    return {
        "id": review.get("id"),
        "rating": review.get("value"),
        "comment": review.get("comment"),
        "comment_language": review.get("comment_language"),
        "reviewer": review.get("username"),
        "reviewer_country": review.get("reviewer_country"),
        "reviewer_country_code": review.get("reviewer_country_code"),
        "reviewer_image": review.get("user_image_url"),
        "created_at": review.get("created_at"),
        "order_duration": review.get("order_duration"),
        "order_price_range_usd": review.get("order_price_range_usd"),
        "gig_id": review.get("gig_id"),
        "gig_slug": review.get("gig_slug"),
        "repeat_buyer": review.get("repeat_buyer", False),
        "is_business": review.get("is_business", False),
        "seller_response": seller_response.get("comment") if isinstance(seller_response, dict) else None,
        "seller_response_at": seller_response.get("created_at") if isinstance(seller_response, dict) else None,
    }


def _parse_portfolio_project(project: dict) -> dict:
    items = []
    for node in _extract_nodes((project.get("items") or {})):
        attachment = (node or {}).get("attachment") or {}
        items.append({
            "id": node.get("id") if isinstance(node, dict) else None,
            "preview_url": attachment.get("previewUrl"),
            "media_url": attachment.get("mediaUrl"),
            "content_type": attachment.get("contentType"),
            "metadata": attachment.get("metadata"),
        })

    preview_url = items[0]["preview_url"] if items else None
    return {
        "id": project.get("id"),
        "title": project.get("title"),
        "description": project.get("description"),
        "source": project.get("source"),
        "duration": project.get("duration"),
        "price": project.get("price"),
        "industries": project.get("industries") or [],
        "sub_category_ids": project.get("subCategoryIds") or [],
        "started_at": _format_timestamp_iso(project.get("projectStartedAt")),
        "preview_url": preview_url,
        "items": items,
        "items_count": len(items),
    }


def _fetch_portfolio_data(session: requests.Session, username: str) -> dict:
    portfolio = {"total_count": 0, "projects": [], "first_project": None}
    intro_video = {"url": None, "has_video": False, "attachment": None}
    full_name = None

    try:
        seller_resp = session.get(
            f"https://www.fiverr.com/portfolio/api/sellers/{username}",
            timeout=15,
        )
        if seller_resp.status_code == 200:
            seller_payload = seller_resp.json()
            user = seller_payload.get("user") or {}
            full_name = user.get("fullName")
            video = seller_payload.get("introVideo") or {}
            attachment = video.get("attachment")
            video_url = None
            if isinstance(attachment, dict):
                video_url = attachment.get("url") or attachment.get("mediaUrl") or attachment.get("previewUrl")
            elif isinstance(video, dict):
                video_url = video.get("url")
            intro_video = {
                "url": video_url,
                "has_video": bool(video_url),
                "attachment": attachment,
            }
    except (requests.RequestException, json.JSONDecodeError, TypeError):
        pass

    try:
        portfolio_resp = session.get(
            f"https://www.fiverr.com/portfolio/api/sellers/{username}/portfolio",
            timeout=15,
        )
        if portfolio_resp.status_code == 200:
            portfolio_payload = portfolio_resp.json()
            projects = [
                _parse_portfolio_project(project)
                for project in portfolio_payload.get("projects") or []
                if isinstance(project, dict)
            ]
            first_project_raw = portfolio_payload.get("firstProject")
            portfolio = {
                "total_count": portfolio_payload.get("totalProjects") or len(projects),
                "projects": projects,
                "first_project": _parse_portfolio_project(first_project_raw) if isinstance(first_project_raw, dict) else None,
            }
    except (requests.RequestException, json.JSONDecodeError, TypeError):
        pass

    return {"portfolio": portfolio, "intro_video": intro_video, "full_name": full_name}


def _compute_profile_strength(profile_bits: dict) -> dict:
    checks = [
        ("display_name", "Display name", bool(profile_bits.get("display_name") and profile_bits.get("display_name") != "N/A")),
        ("description", "About section", bool(profile_bits.get("description") and profile_bits.get("description") != "N/A")),
        ("avatar", "Profile photo", bool(profile_bits.get("avatar_url"))),
        ("languages", "Languages", bool(profile_bits.get("languages"))),
        ("skills", "Skills", bool(profile_bits.get("skills"))),
        ("hourly_rate", "Hourly rate", profile_bits.get("hourly_rate") not in (None, "N/A")),
        ("portfolio", "Portfolio", (profile_bits.get("portfolio_count") or 0) > 0),
        ("work_experience", "Work experience", bool(profile_bits.get("work_experiences"))),
        ("education", "Education", bool(profile_bits.get("education"))),
        ("certifications", "Certifications", bool(profile_bits.get("certifications"))),
        ("gigs", "Active gigs", (profile_bits.get("total_gigs") or 0) > 0),
        ("intro_video", "Intro video", profile_bits.get("intro_video_has") is True),
    ]
    completed = [name for _, name, done in checks if done]
    missing = [name for _, name, done in checks if not done]
    score = len(completed)
    total = len(checks)
    return {
        "score": score,
        "max": total,
        "display": f"{score}/{total}",
        "completed_items": completed,
        "missing_items": missing,
    }


def scrape_fiverr(url: str) -> dict:
    url = normalize_fiverr_url(url)
    if not is_valid_fiverr_profile_url(url):
        raise ValueError("Invalid Fiverr seller profile URL. Use a seller profile like https://www.fiverr.com/username.")

    username = urlparse(url).path.strip("/").split("/")[0]
    resp = fetch_page(url, platform='fiverr')
    soup = BeautifulSoup(resp.text, "html.parser")
    session = _create_session_from_response(resp, url)

    name = "N/A"
    display_name = "N/A"
    full_name = None
    headline = "N/A"
    level = "N/A"
    level_raw = None
    rating = "N/A"
    rating_score = None
    reviews_count = "N/A"
    reviews_total = 0
    languages = []
    skills = []
    gigs = []
    certifications = []
    education = []
    work_experiences = []
    online_presences = []
    professional_presences = []
    notable_clients = []
    testimonials = []
    courses = []
    gig_categories = []
    reviews = []
    review_summary = {}
    description = "N/A"
    response_time = "N/A"
    response_time_hours = None
    member_since = "N/A"
    joined_at = None
    country = "N/A"
    country_code = None
    timezone = None
    hourly_rate = "N/A"
    hourly_rate_cents = None
    hourly_eligible = False
    avatar_url = None
    profile_background_image = None
    verified = False
    is_pro = False
    is_highly_responsive = False
    is_active = True
    is_agency = False
    is_on_vacation = False
    vacation = None
    approved_gigs_count = 0
    portfolio_count = 0
    portfolio = {"total_count": 0, "projects": [], "first_project": None}
    intro_video = {"url": None, "has_video": False, "attachment": None}
    total_gigs = 0
    user_id = None
    achievement_level = None

    try:
        script = soup.find('script', id='perseus-initial-props')
        if script and script.string:
            data = json.loads(script.string)
            seller = data.get('seller', {}) or {}
            user_data = seller.get('user', {}) or {}
            profile_data = user_data.get('profile', {}) or {}
            address_data = user_data.get('address', {}) or {}
            localization = user_data.get('localization', {}) or {}

            user_id = user_data.get('id')
            username = user_data.get('name') or username
            display_name = profile_data.get('displayName') or user_data.get('name') or "N/A"
            name = display_name
            headline = seller.get('oneLinerTitle') or display_name
            description = seller.get('description') or "N/A"
            country = address_data.get('countryName', 'N/A')
            country_code = address_data.get('countryCode')
            timezone = localization.get('timezone')
            avatar_url = user_data.get('profileImageUrl')
            profile_background_image = seller.get('profileBackgroundImage')
            hourly_rate, hourly_rate_cents = _format_hourly_rate(seller.get('hourlyRate'))
            hourly_eligible = bool(((seller.get('benefits') or {}).get('hourly') or {}).get('eligible'))
            verified = seller.get('isVerified', False)
            is_pro = seller.get('isPro', False)
            is_highly_responsive = seller.get('isHighlyResponsive', False)
            is_active = seller.get('isActive', True)
            is_agency = bool(seller.get('isSelfIdentifiedAsAgency'))
            is_on_vacation = seller.get('isOnVacation', False)
            vacation = seller.get('vacation')
            approved_gigs_count = seller.get('approvedGigsCount', 0) or 0
            portfolio_count = (seller.get('portfolios') or {}).get('totalCount', 0) or 0
            notable_clients = seller.get('notableClients') or []
            achievement_level = seller.get('achievementLevel')
            gigs_raw = data.get('gigsData', []) or []
            total_gigs = len(gigs_raw)

            joined_at = user_data.get('joinedAt')
            if joined_at:
                member_since = datetime.fromtimestamp(joined_at).strftime('%b %Y')

            languages = [
                _format_language(lang)
                for lang in user_data.get('languages', []) or []
                if isinstance(lang, dict)
            ]

            for skill in seller.get('activeStructuredSkills') or []:
                if skill and skill.get('name'):
                    level_raw_skill = skill.get('level') or ''
                    skills.append({
                        "id": skill.get('id'),
                        "name": skill.get('name'),
                        "level": _title_case_level(level_raw_skill),
                        "level_raw": level_raw_skill,
                        "verified": skill.get('verified', False),
                    })

            for cert in seller.get('certifications') or []:
                if not isinstance(cert, dict):
                    continue
                certifications.append({
                    "name": cert.get('certificationName') or cert.get('name'),
                    "issuer": cert.get('receivedFrom'),
                    "year": cert.get('year'),
                })

            for edu in seller.get('activeEducations') or []:
                if not isinstance(edu, dict):
                    continue
                degree_title = edu.get('degreeTitle') or edu.get('degree')
                degree_field = edu.get('degree')
                education.append({
                    "school": edu.get('school'),
                    "degree_title": degree_title,
                    "degree_field": degree_field if degree_field != degree_title else None,
                    "year": edu.get('toYear') or edu.get('fromYear'),
                    "from_year": edu.get('fromYear'),
                    "to_year": edu.get('toYear'),
                    "country": edu.get('countryCode'),
                    "text": " ".join(
                        part for part in [
                            edu.get('school'),
                            f"{degree_title} {degree_field}".strip() if degree_field and degree_field != degree_title else degree_title,
                            str(edu.get('toYear') or edu.get('fromYear') or ''),
                            edu.get('countryCode'),
                        ] if part
                    ),
                })

            for item in _extract_nodes(seller.get('workExperiences')):
                if not isinstance(item, dict):
                    continue
                company = item.get('company', {})
                company_name = company.get('name') if isinstance(company, dict) else company
                start = _format_timestamp_ms(item.get('startDate'))
                end = _format_timestamp_ms(item.get('endDate'))
                duration = f"{start} - {end}" if start and end else (f"{start} - Present" if start and item.get('currentJob') else start)
                work_experiences.append({
                    "company": company_name,
                    "company_id": company.get('id') if isinstance(company, dict) else None,
                    "company_logo": company.get('logo') if isinstance(company, dict) else None,
                    "company_status": company.get('status') if isinstance(company, dict) else None,
                    "title": item.get('title') or item.get('position'),
                    "description": item.get('description'),
                    "employment_type": _title_case_level(item.get('employmentType') or ''),
                    "employment_type_raw": item.get('employmentType'),
                    "current_job": item.get('currentJob', False),
                    "start_date": start,
                    "end_date": end,
                    "duration": duration,
                    "skills": item.get('skills') or [],
                })

            for presence in seller.get('onlinePresences') or []:
                if isinstance(presence, dict):
                    online_presences.append({
                        "platform": presence.get('name') or presence.get('platform') or presence.get('type'),
                        "url": presence.get('url') or presence.get('link'),
                    })

            for presence in seller.get('professionalPresences') or []:
                if isinstance(presence, dict):
                    professional_presences.append({
                        "platform": presence.get('name') or presence.get('platform') or presence.get('type'),
                        "url": presence.get('url') or presence.get('link'),
                    })

            for testimonial in seller.get('testimonials') or []:
                if isinstance(testimonial, dict):
                    testimonials.append(testimonial)

            for course in _extract_nodes(seller.get('courses')):
                if isinstance(course, dict):
                    courses.append(course)

            for category in seller.get('gigCategories') or []:
                if isinstance(category, dict):
                    gig_categories.append(category)

            gigs = [_parse_gig(gig, username) for gig in gigs_raw if isinstance(gig, dict)]

            seller_rating = seller.get('rating', {}) or {}
            if seller_rating:
                rating_score = seller_rating.get('score')
                rating = f"{rating_score}" if rating_score is not None else "N/A"
                reviews_total = seller_rating.get('count') or 0
                reviews_count = f"{reviews_total} reviews"

            level, level_raw = _format_seller_level(seller.get('sellerLevel'))

            response_data = seller.get('responseTime') or {}
            if isinstance(response_data, dict) and response_data.get('inHours') is not None:
                response_time_hours = response_data.get('inHours')
                response_time = f"{response_time_hours} hours"

            intro_video_data = seller.get('introVideo') or {}
            if isinstance(intro_video_data, dict) and intro_video_data.get('url'):
                intro_video = {
                    "url": intro_video_data.get('url'),
                    "has_video": True,
                    "attachment": intro_video_data,
                }

            buying_reviews = ((data.get('reviewsData') or {}).get('buying_reviews') or {})
            reviews = [
                _parse_review(review)
                for review in buying_reviews.get('reviews') or []
                if isinstance(review, dict)
            ]
            star_summary = buying_reviews.get('star_summary') or {}
            review_summary = {
                "average": buying_reviews.get('average_valuation') or rating_score,
                "total_count": buying_reviews.get('total_count') or reviews_total,
                "has_more": buying_reviews.get('has_next', False),
                "breakdown": buying_reviews.get('breakdown') or [],
                "communication": star_summary.get('communication_valuation'),
                "quality_of_delivery": star_summary.get('quality_of_delivery_valuation'),
                "value_for_money": star_summary.get('value_for_money_valuation'),
            }

    except (json.JSONDecodeError, AttributeError, TypeError):
        pass

    portfolio_data = _fetch_portfolio_data(session, username)
    if portfolio_data.get("full_name"):
        full_name = portfolio_data["full_name"]
    if portfolio_data.get("portfolio", {}).get("projects"):
        portfolio = portfolio_data["portfolio"]
        portfolio_count = portfolio.get("total_count") or len(portfolio.get("projects") or [])
    if portfolio_data.get("intro_video"):
        intro_video = portfolio_data["intro_video"]

    if name == "N/A":
        name = safe_text(soup.select_one("h1"))
        display_name = name

    if not skills and soup.select('[class*="skill"]'):
        for el in soup.select('[class*="skill"]'):
            t = el.get_text(strip=True)
            if t and 2 < len(t) < 50:
                skills.append({"name": t, "level": "N/A", "level_raw": None, "verified": False})

    languages_text = ", ".join(lang["name"] for lang in languages) if languages else "N/A"
    skill_names = [skill["name"] if isinstance(skill, dict) else skill for skill in skills]

    profile_strength = _compute_profile_strength({
        "display_name": display_name,
        "description": description,
        "avatar_url": avatar_url,
        "languages": languages,
        "skills": skills,
        "hourly_rate": hourly_rate,
        "portfolio_count": portfolio_count,
        "work_experiences": work_experiences,
        "education": education,
        "certifications": certifications,
        "total_gigs": total_gigs,
        "intro_video_has": intro_video.get("has_video"),
    })

    return {
        "platform": "Fiverr",
        "url": url,
        "username": username,
        "user_id": user_id,
        "name": name,
        "display_name": display_name,
        "full_name": full_name,
        "headline": headline,
        "tagline": headline,
        "level": level,
        "level_raw": level_raw,
        "achievement_level": achievement_level,
        "member_since": member_since,
        "joined_at": joined_at,
        "rating": rating,
        "rating_score": rating_score,
        "reviews_count": reviews_count,
        "reviews_total": reviews_total,
        "languages": languages,
        "languages_text": languages_text,
        "skills": skills,
        "skill_names": skill_names,
        "gigs": gigs,
        "total_gigs": total_gigs,
        "description": description,
        "about": description,
        "response_time": response_time,
        "response_time_hours": response_time_hours,
        "country": country,
        "country_code": country_code,
        "timezone": timezone,
        "hourly_rate": hourly_rate,
        "hourly_rate_cents": hourly_rate_cents,
        "hourly_eligible": hourly_eligible,
        "avatar_url": avatar_url,
        "avatar": avatar_url,
        "profile_background_image": profile_background_image,
        "verified": verified,
        "is_pro": is_pro,
        "is_highly_responsive": is_highly_responsive,
        "is_active": is_active,
        "is_agency": is_agency,
        "on_vacation": is_on_vacation,
        "vacation": vacation,
        "approved_gigs_count": approved_gigs_count,
        "portfolio_count": portfolio_count,
        "portfolio": portfolio,
        "intro_video": intro_video,
        "certifications": certifications,
        "education": education,
        "work_experiences": work_experiences,
        "online_presences": online_presences,
        "professional_presences": professional_presences,
        "notable_clients": notable_clients,
        "testimonials": testimonials,
        "courses": courses,
        "gig_categories": gig_categories,
        "reviews": reviews,
        "review_summary": review_summary,
        "profile_strength": profile_strength,
    }


LANGUAGE_LEVEL_NUMERIC = {
    1: "Basic",
    2: "Conversational",
    3: "Fluent",
    4: "Native Or Bilingual",
}


def _html_to_text(html_content: str) -> str:
    if not html_content:
        return ""
    return BeautifulSoup(html_content, "html.parser").get_text("\n", strip=True)


def _format_price_cents(cents) -> str | None:
    if cents is None:
        return None
    try:
        return f"${int(cents) / 100:.2f}"
    except (TypeError, ValueError):
        return None


def _format_duration_hours(hours) -> str | None:
    if hours is None:
        return None
    try:
        h = int(hours)
        if h >= 24 and h % 24 == 0:
            days = h // 24
            return f"{days} day{'s' if days != 1 else ''}"
        return f"{h} hour{'s' if h != 1 else ''}"
    except (TypeError, ValueError):
        return None


def _format_proficient_language(lang: dict) -> dict:
    code = (lang.get("name") or "").upper()
    level_num = lang.get("level")
    level_name = LANGUAGE_LEVEL_NUMERIC.get(level_num, str(level_num))
    name = LANGUAGE_NAMES.get(code, code.title())
    return {
        "code": code,
        "name": name,
        "level": level_name,
        "level_num": level_num,
        "text": f"{name} ({level_name})",
    }


def _parse_gig_gallery(gallery_data: dict) -> tuple[list, list]:
    images = []
    gallery_items = []
    for entry in gallery_data.get("slides") or []:
        slide = (entry or {}).get("slide") or {}
        media = slide.get("media") or {}
        image_url = slide.get("src") or media.get("medium") or media.get("original")
        item = {
            "name": slide.get("name"),
            "url": image_url,
            "thumbnail": slide.get("thumbnail") or media.get("small"),
            "original": media.get("original"),
            "attachment_id": slide.get("attachmentId"),
            "filename": slide.get("filename"),
            "is_work_sample": slide.get("isWorkSample", False),
            "type": "pdf" if slide.get("typePdf") else ("image" if slide.get("typeImage") else "unknown"),
            "pdf_pages": media.get("pages") or [],
        }
        gallery_items.append(item)
        if image_url:
            images.append(image_url)
        for page_url in media.get("pages") or []:
            if page_url not in images:
                images.append(page_url)
    return images, gallery_items


def _parse_gig_package(pkg: dict) -> dict:
    features = []
    for feature in pkg.get("features") or []:
        if not isinstance(feature, dict):
            continue
        features.append({
            "name": feature.get("name"),
            "label": feature.get("label"),
            "included": feature.get("included", False),
            "type": feature.get("type"),
            "value": feature.get("value"),
            "price_cents": feature.get("price"),
            "price": _format_price_cents(feature.get("price")),
        })

    custom_extras = []
    for extra in pkg.get("customExtras") or []:
        if not isinstance(extra, dict):
            continue
        custom_extras.append({
            "title": extra.get("title") or extra.get("name"),
            "description": extra.get("description"),
            "price_cents": extra.get("price"),
            "price": _format_price_cents(extra.get("price")),
            "duration_hours": extra.get("duration"),
            "duration": _format_duration_hours(extra.get("duration")),
        })

    extra_fast = pkg.get("extraFast") or {}
    return {
        "id": pkg.get("id"),
        "name": pkg.get("title", "Package"),
        "title": pkg.get("title", "Package"),
        "description": (pkg.get("description") or "").strip(),
        "price_cents": pkg.get("price"),
        "price": _format_price_cents(pkg.get("price")),
        "duration_hours": pkg.get("duration"),
        "delivery_days": _format_duration_hours(pkg.get("duration")),
        "revisions": pkg.get("revisions"),
        "features": features,
        "feature_labels": [f["label"] for f in features if f.get("label")],
        "extra_fast": {
            "included": extra_fast.get("included", False),
            "duration_hours": extra_fast.get("duration"),
            "duration": _format_duration_hours(extra_fast.get("duration")),
            "price_cents": extra_fast.get("price"),
            "price": _format_price_cents(extra_fast.get("price")),
        } if extra_fast else None,
        "custom_extras": custom_extras,
    }


def _parse_gig_metadata(description_data: dict) -> list:
    metadata = []
    for attr in description_data.get("metadataAttributes") or []:
        if not isinstance(attr, dict):
            continue
        selected = []
        for option in attr.get("options") or []:
            if isinstance(option, dict):
                selected.append({
                    "value": option.get("value"),
                    "label": option.get("label"),
                })
        metadata.append({
            "name": attr.get("name"),
            "alias": (attr.get("metadata") or {}).get("alias"),
            "selected": selected,
        })
    return metadata


def _parse_gig_seller_block(seller_data: dict, seller_card: dict, overview_seller: dict) -> dict:
    user_data = seller_data.get("user") or {}
    username = user_data.get("name") or overview_seller.get("username") or "N/A"
    profile_data = user_data.get("profile") or {}
    display_name = profile_data.get("displayName") or username
    profile_image = user_data.get("profileImage") or {}
    avatar_url = user_data.get("profileImageUrl")
    if not avatar_url and isinstance(profile_image, dict):
        preview = profile_image.get("previewUrl") or {}
        avatar_url = preview.get("url") if isinstance(preview, dict) else None
    if not avatar_url:
        avatar_url = seller_card.get("profilePhoto") or overview_seller.get("profilePhoto")

    languages = [_format_language(lang) for lang in user_data.get("languages") or [] if isinstance(lang, dict)]
    if not languages:
        languages = [
            _format_proficient_language(lang)
            for lang in seller_card.get("proficientLanguages") or overview_seller.get("proficientLanguages") or []
            if isinstance(lang, dict)
        ]

    seller_level, seller_level_raw = _format_seller_level(seller_data.get("sellerLevel"))
    rating_data = seller_data.get("rating") or {}
    if not rating_data:
        rating_data = {
            "score": seller_card.get("rating"),
            "count": seller_card.get("ratingsCount"),
        }
    response_hours = None
    response_data = seller_data.get("responseTime") or {}
    if isinstance(response_data, dict):
        response_hours = response_data.get("inHours")
    if response_hours is None:
        response_hours = seller_card.get("responseTime")

    skills = []
    for skill in seller_data.get("activeStructuredSkills") or []:
        if skill and skill.get("name"):
            level_raw_skill = skill.get("level") or ""
            skills.append({
                "id": skill.get("id"),
                "name": skill.get("name"),
                "level": _title_case_level(level_raw_skill),
                "level_raw": level_raw_skill,
            })

    hourly_rate, hourly_rate_cents = _format_hourly_rate(seller_data.get("hourlyRate"))

    return {
        "username": username,
        "display_name": display_name,
        "full_name": user_data.get("fullName"),
        "user_id": seller_data.get("id") or user_data.get("id"),
        "avatar_url": avatar_url,
        "avatar": avatar_url,
        "headline": seller_data.get("oneLinerTitle") or seller_card.get("oneLiner"),
        "description": seller_data.get("description") or seller_card.get("description"),
        "country_code": (user_data.get("address") or {}).get("countryCode") or seller_card.get("countryCode") or overview_seller.get("countryCode"),
        "languages": languages,
        "languages_text": ", ".join(lang["name"] for lang in languages) if languages else "N/A",
        "level": seller_level,
        "level_raw": seller_level_raw,
        "rating": rating_data.get("score"),
        "rating_text": f"{rating_data.get('score')}" if rating_data.get("score") is not None else "N/A",
        "reviews_total": rating_data.get("count") or 0,
        "response_time_hours": response_hours,
        "response_time": f"{response_hours} hours" if response_hours is not None else "N/A",
        "orders_completed": seller_data.get("completedOrdersCount"),
        "member_since": datetime.fromtimestamp(user_data.get("joinedAt")).strftime("%b %Y") if user_data.get("joinedAt") else None,
        "verified": seller_data.get("isVerified", False),
        "is_pro": seller_data.get("isPro", False),
        "is_highly_responsive": seller_data.get("isHighlyResponsive", False),
        "on_vacation": seller_data.get("isOnVacation", False),
        "hourly_rate": hourly_rate,
        "hourly_rate_cents": hourly_rate_cents,
        "skills": skills,
        "portfolio_count": (seller_data.get("portfolios") or {}).get("totalCount", 0),
        "url": f"https://www.fiverr.com/{username}" if username != "N/A" else None,
    }


def _compute_gig_completeness(gig_bits: dict) -> dict:
    checks = [
        ("title", "Gig title", bool(gig_bits.get("title") and gig_bits.get("title") != "N/A")),
        ("description", "Description", len(gig_bits.get("description") or "") >= 100),
        ("gallery", "Gallery images", (gig_bits.get("gallery_count") or 0) >= 1),
        ("packages", "Pricing packages", (gig_bits.get("packages_count") or 0) >= 1),
        ("faqs", "FAQ section", (gig_bits.get("faqs_count") or 0) >= 1),
        ("tags", "Search tags", (gig_bits.get("tags_count") or 0) >= 1),
        ("metadata", "Gig metadata", bool(gig_bits.get("metadata"))),
        ("video", "Promo video", gig_bits.get("has_video") is True),
        ("reviews", "Buyer reviews", (gig_bits.get("reviews_total") or 0) > 0),
        ("extras", "Package extras", (gig_bits.get("extras_count") or 0) > 0),
    ]
    completed = [name for _, name, done in checks if done]
    missing = [name for _, name, done in checks if not done]
    score = len(completed)
    total = len(checks)
    return {
        "score": score,
        "max": total,
        "display": f"{score}/{total}",
        "completed_items": completed,
        "missing_items": missing,
    }


def scrape_fiverr_gig(url: str, html: str | None = None) -> dict:
    """Scrape a Fiverr gig page and extract comprehensive gig details."""
    url = normalize_fiverr_gig_url(url)
    if not is_fiverr_gig_url(url):
        raise ValueError("Invalid Fiverr gig URL. Use a gig URL like https://www.fiverr.com/username/gig-slug.")

    if html is None:
        html_text = fetch_page(url, retries=1, platform='fiverr').text
    else:
        if not isinstance(html, str) or not html.strip() or len(html.encode("utf-8")) > 5 * 1024 * 1024:
            raise ValueError("Provide a non-empty Fiverr gig HTML file of at most 5 MB.")
        html_text = html
    soup = BeautifulSoup(html_text, "html.parser")
    if html is not None:
        canonical = soup.find("link", rel="canonical")
        og_url = soup.find("meta", property="og:url")
        page_url = (canonical.get("href") if canonical else None) or (og_url.get("content") if og_url else None)
        if not page_url or not is_fiverr_gig_url(page_url) or normalize_fiverr_gig_url(page_url) != url:
            raise ValueError("The saved HTML must be for the same Fiverr gig URL. Save the opened gig page and try again.")

    title = "N/A"
    description = "N/A"
    description_html = "N/A"
    images = []
    gallery = []
    tags = []
    tag_details = []
    metadata = []
    packages = []
    recurring_options = []
    extras = []
    faqs = []
    reviews = []
    review_summary = {}
    seller_gigs = []
    more_services = []
    other_gig_ids = []
    portfolio = {"total_count": 0, "projects": []}
    seo = {}
    video = None

    gig_id = None
    gig_status = None
    encrypted_gig_id = None
    category = {}
    sub_category = {}
    nested_sub_category = {}
    price = "N/A"
    price_cents = None
    price_high_cents = None
    currency = "USD"
    delivery_time = "N/A"
    rating = "N/A"
    rating_score = None
    reviews_count = "N/A"
    reviews_total = 0
    orders_in_queue = 0
    seller = {}

    try:
        script = soup.find('script', id='perseus-initial-props')
        if script and script.string:
            data = json.loads(script.string)
            general = data.get("general") or {}
            description_data = data.get("description") or {}
            gallery_data = data.get("gallery") or {}
            faq_data = data.get("faq") or {}
            packages_data = data.get("packages") or {}
            tags_data = data.get("tags") or {}
            overview = data.get("overview") or {}
            overview_gig = overview.get("gig") or {}
            overview_seller = overview.get("seller") or {}
            overview_categories = overview.get("categories") or {}
            seller_data = data.get("seller") or {}
            seller_card = data.get("sellerCard") or {}
            reviews_data = data.get("reviews") or {}
            portfolio_data = data.get("portfolio") or {}
            seo_data = data.get("seo") or {}
            open_graph = data.get("openGraph") or {}
            more_services_data = data.get("moreServices") or {}
            other_gigs_data = data.get("otherGigs") or {}
            custom_order = data.get("customOrder") or {}
            top_nav = data.get("topNav") or {}

            gig_id = general.get("gigId") or overview_gig.get("id")
            gig_status = general.get("gigStatus")
            encrypted_gig_id = general.get("encryptedGigId")
            title = general.get("gigTitle") or overview_gig.get("title") or top_nav.get("gigTitle") or "N/A"
            orders_in_queue = overview_gig.get("ordersInQueue") or 0

            category = {
                "id": general.get("categoryId"),
                "name": general.get("categoryName") or (overview_categories.get("category") or {}).get("name"),
                "slug": general.get("categorySlug") or (overview_categories.get("category") or {}).get("slug"),
            }
            sub_category = {
                "id": general.get("subCategoryId"),
                "name": general.get("subCategoryName") or (overview_categories.get("subCategory") or {}).get("name"),
                "slug": general.get("subCategorySlug") or (overview_categories.get("subCategory") or {}).get("slug"),
            }
            nested_sub_category = {
                "id": general.get("nestedSubCategoryId"),
                "name": (overview_categories.get("nestedSubCategory") or {}).get("name"),
                "slug": general.get("nestedSubCategorySlug") or (overview_categories.get("nestedSubCategory") or {}).get("slug"),
            }

            description_html = description_data.get("content") or open_graph.get("description") or "N/A"
            description = _html_to_text(description_html) if description_html != "N/A" else "N/A"
            metadata = _parse_gig_metadata(description_data)

            images, gallery = _parse_gig_gallery(gallery_data)
            video = open_graph.get("video")

            for pkg in packages_data.get("packageList") or []:
                if isinstance(pkg, dict):
                    parsed_pkg = _parse_gig_package(pkg)
                    packages.append(parsed_pkg)
                    extras.extend(parsed_pkg.get("custom_extras") or [])

            recurring_options = packages_data.get("recurringOptions") or []

            if packages:
                price_cents = packages[0].get("price_cents")
                price = packages[0].get("price") or "N/A"
                delivery_time = packages[0].get("delivery_days") or "N/A"

            schema_offers = ((seo_data.get("schemaMarkup") or {}).get("gigOffers") or {})
            if schema_offers:
                currency = schema_offers.get("currency") or currency
                if schema_offers.get("lowPrice"):
                    price = f"${schema_offers.get('lowPrice')}"
                if schema_offers.get("highPrice"):
                    price_high_cents = int(float(schema_offers.get("highPrice")) * 100)

            for tag in tags_data.get("tagsGigList") or []:
                if isinstance(tag, dict):
                    tag_details.append({
                        "name": tag.get("name"),
                        "slug": tag.get("slug"),
                        "classification": tag.get("formattedClassification"),
                    })
                    if tag.get("name"):
                        tags.append(tag.get("name"))

            for item in faq_data.get("questionsAndAnswers") or []:
                if isinstance(item, dict):
                    faqs.append({
                        "question": item.get("question"),
                        "answer": (item.get("answer") or "").strip(),
                    })

            gig_rating = overview_gig.get("rating")
            gig_reviews_count = overview_gig.get("ratingsCount")
            if gig_rating is not None:
                rating_score = gig_rating
                rating = f"{gig_rating}"
            reviews_total = reviews_data.get("total_count")
            if reviews_total is None:
                reviews_total = gig_reviews_count or 0
            reviews_count = f"{reviews_total} reviews" if reviews_total else "0 reviews"

            reviews = [
                _parse_review(review)
                for review in reviews_data.get("reviews") or []
                if isinstance(review, dict)
            ]
            star_summary = reviews_data.get("star_summary") or {}
            review_summary = {
                "average": reviews_data.get("average_valuation") or rating_score,
                "total_count": reviews_total,
                "has_more": reviews_data.get("has_next", False),
                "breakdown": reviews_data.get("breakdown") or [],
                "communication": star_summary.get("communication_valuation"),
                "quality_of_delivery": star_summary.get("quality_of_delivery_valuation"),
                "value_for_money": star_summary.get("value_for_money_valuation"),
            }

            seller = _parse_gig_seller_block(seller_data, seller_card, overview_seller)

            projects = []
            for project in portfolio_data.get("portfolioProjects") or []:
                if isinstance(project, dict):
                    projects.append({
                        "id": project.get("id"),
                        "title": project.get("title"),
                        "preview_url": project.get("item"),
                        "items_count": project.get("totalCount"),
                    })
            portfolio = {
                "total_count": portfolio_data.get("projectsCount") or len(projects),
                "projects": projects,
                "slug": portfolio_data.get("slug"),
            }

            seo = {
                "title": seo_data.get("title"),
                "description": seo_data.get("description"),
                "schema": seo_data.get("schemaMarkup"),
                "image": (seo_data.get("schemaMarkup") or {}).get("gigImage"),
            }

            username = seller.get("username") or top_nav.get("sellerName") or "seller"
            for service in more_services_data.get("otherNestedSubCategoryGigs") or []:
                if not isinstance(service, dict):
                    continue
                slug = service.get("serviceSlug")
                more_services.append({
                    "title": service.get("serviceTypeName"),
                    "slug": slug,
                    "url": f"https://www.fiverr.com/{username}/{slug}" if slug else None,
                    "price_cents": service.get("startPrice"),
                    "price": _format_price_cents(service.get("startPrice")),
                    "sub_category_id": service.get("serviceSubcategoryId"),
                    "nested_sub_category_id": service.get("serviceNestedSubcategoryId"),
                })

            other_gig_ids = other_gigs_data.get("gigIds") or []
            for service in more_services:
                seller_gigs.append({
                    "title": service.get("title"),
                    "url": service.get("url"),
                    "price": service.get("price"),
                    "price_cents": service.get("price_cents"),
                })

    except (json.JSONDecodeError, AttributeError, TypeError):
        pass

    if title == "N/A":
        title = safe_text(soup.select_one("h1"))

    if html is not None and (not gig_id or title == "N/A"):
        raise ValueError("The saved page contains no recognizable gig data. Save the gig page after it has loaded.")

    gig_completeness = _compute_gig_completeness({
        "title": title,
        "description": description,
        "gallery_count": len(gallery),
        "packages_count": len(packages),
        "faqs_count": len(faqs),
        "tags_count": len(tags),
        "metadata": metadata,
        "has_video": bool(video),
        "reviews_total": reviews_total,
        "extras_count": len(extras),
    })

    seller_username = seller.get("username", "N/A")
    return {
        "type": "gig",
        "platform": "Fiverr",
        "url": url,
        "gig_id": gig_id,
        "encrypted_gig_id": encrypted_gig_id,
        "status": gig_status,
        "title": title,
        "description": description,
        "description_html": description_html,
        "category": category,
        "sub_category": sub_category,
        "nested_sub_category": nested_sub_category,
        "images": images,
        "gallery": gallery,
        "video": video,
        "tags": tags,
        "tag_details": tag_details,
        "metadata": metadata,
        "packages": packages,
        "recurring_options": recurring_options,
        "price": price,
        "price_cents": price_cents,
        "price_high_cents": price_high_cents,
        "currency": currency,
        "delivery_time": delivery_time,
        "rating": rating,
        "rating_score": rating_score,
        "reviews_count": reviews_count,
        "reviews_total": reviews_total,
        "orders_in_queue": orders_in_queue,
        "extras": extras,
        "faqs": faqs,
        "reviews": reviews,
        "review_summary": review_summary,
        "portfolio": portfolio,
        "seo": seo,
        "more_services": more_services,
        "other_gig_ids": other_gig_ids,
        "seller_gigs": seller_gigs,
        "gig_completeness": gig_completeness,
        "seller": seller.get("display_name", "N/A"),
        "seller_username": seller_username,
        "seller_display_name": seller.get("display_name"),
        "seller_full_name": seller.get("full_name"),
        "seller_url": seller.get("url"),
        "seller_avatar": seller.get("avatar_url"),
        "seller_rating": seller.get("rating_text", "N/A"),
        "seller_rating_score": seller.get("rating"),
        "seller_level": seller.get("level", "N/A"),
        "seller_country": seller.get("country_code", "N/A"),
        "seller_country_code": seller.get("country_code"),
        "seller_languages": [lang.get("text") for lang in seller.get("languages") or []],
        "seller_languages_detail": seller.get("languages") or [],
        "seller_location": seller.get("country_code", "N/A"),
        "seller_story": seller.get("headline", "N/A"),
        "seller_headline": seller.get("headline"),
        "seller_description": seller.get("description"),
        "seller_verified": seller.get("verified", False),
        "seller_pro": seller.get("is_pro", False),
        "seller_response_time": seller.get("response_time", "N/A"),
        "seller_orders_completed": seller.get("orders_completed", "N/A"),
        "seller_member_since": seller.get("member_since"),
        "seller_skills": seller.get("skills") or [],
        "seller_hourly_rate": seller.get("hourly_rate"),
        "seller_portfolio_count": seller.get("portfolio_count", 0),
        "seller_info": seller,
    }


def scrape_fiverr_category(url: str, page_number: int = 1) -> list[dict]:
    """Scrape all gig URLs and metadata from a category, search, or niche page."""
    from urllib.parse import urlparse, parse_qs
    
    # Try parsing page number from URL if page_number is default
    if page_number == 1:
        try:
            parsed_url = urlparse(url)
            queries = parse_qs(parsed_url.query)
            if "page" in queries:
                page_number = int(queries["page"][0])
        except Exception:
            pass
            
    resp = fetch_page(url, platform='fiverr')
    soup = BeautifulSoup(resp.text, "html.parser")
    
    script = soup.find('script', id='perseus-initial-props')
    if not script or not script.string:
        raise ValueError("Could not find listings page payload script id='perseus-initial-props'")
        
    data = json.loads(script.string)
    display_data = data.get("displayData") or {}
    category = display_data.get("categoryName") or "N/A"
    subcategory = display_data.get("subCategoryName") or "N/A"
    category_name = display_data.get("name") or subcategory or category
    
    # Search page fallback
    if category == "N/A" and subcategory == "N/A":
        try:
            parsed_url = urlparse(url)
            queries = parse_qs(parsed_url.query)
            if "query" in queries:
                query_val = queries["query"][0].title()
                category_name = query_val
                subcategory = query_val
                category = "Search"
        except Exception:
            pass
            
    items = data.get("items") or []
    if not items:
        raw_listing_data = data.get("rawListingData") or {}
        items = raw_listing_data.get("gigs") or []
        
    gigs = []
    for index, item in enumerate(items):
        if not isinstance(item, dict):
            continue
            
        gig_path = item.get("gig_url") or item.get("url")
        if not gig_path and item.get("cached_slug") and item.get("seller_name"):
            gig_path = f"/{item['seller_name']}/{item['cached_slug']}"
            
        if not gig_path:
            continue
            
        if not gig_path.startswith("http"):
            gig_url = f"https://www.fiverr.com{gig_path}"
        else:
            gig_url = gig_path
            
        # Clean URL query params
        gig_url = gig_url.split("?")[0]
        
        pos = item.get("pos")
        if pos is None:
            pos = index
            
        gigs.append({
            "gig_url": gig_url,
            "category": category,
            "subcategory": subcategory,
            "category_name": category_name,
            "rank_page": page_number,
            "rank_position": pos + 1,
            "scraped": False,
            "harvested_at": time.time()
        })
        
    return gigs


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Standalone Fiverr scraper")
    parser.add_argument("url", help="Fiverr seller profile or gig URL")
    args = parser.parse_args()

    if is_fiverr_gig_url(args.url):
        result = scrape_fiverr_gig(args.url)
    else:
        result = scrape_fiverr(args.url)
    print(json.dumps(result, indent=2, ensure_ascii=False))
