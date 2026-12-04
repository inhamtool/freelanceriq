import json
import re
import uuid
from datetime import datetime
from typing import Dict, Any, List, Optional

# Import extraction helpers directly from knowledge.build_knowledge to ensure serializer parity
from knowledge.build_knowledge import (
    extract_platforms,
    extract_technologies,
    extract_industries,
    extract_services,
    extract_benefits,
    extract_call_to_actions,
    compute_text_analysis,
    calculate_readability_score,
    compute_reviews_summary,
    parse_list,
    STOP_WORDS
)
from utils.helper import setup_logger
from config import config

logger = setup_logger(__name__, config.log_level)

def safe_int(value: Any) -> int:
    """Safely cast value to integer, handling strings with suffix or non-digit text."""
    if value is None:
        return 0
    if isinstance(value, (int, float)):
        return int(value)
    s = str(value).strip().lower().replace(',', '')
    if not s:
        return 0
    
    # Check for 'k' / 'k+' suffix (e.g. 1k+ reviews)
    k_match = re.search(r'([0-9]+(?:\.[0-9]+)?)\s*k', s)
    if k_match:
        try:
            return int(float(k_match.group(1)) * 1000)
        except ValueError:
            pass
            
    match = re.search(r'\d+', s)
    if match:
        try:
            return int(match.group(0))
        except ValueError:
            return 0
    return 0

def safe_float(value: Any) -> float:
    """Safely cast value to float, extracting numeric parts from formatted strings."""
    if value is None:
        return 0.0
    if isinstance(value, (int, float)):
        return float(value)
    s = str(value).strip().replace(',', '')
    if not s:
        return 0.0
    match = re.search(r'[0-9]+(?:\.[0-9]+)?', s)
    if match:
        try:
            return float(match.group(0))
        except ValueError:
            return 0.0
    return 0.0

def extract_skills(raw_skills: Any) -> List[str]:
    """Helper to extract skills from raw JSON list of dicts or list of strings."""
    if not raw_skills:
        return []
    if isinstance(raw_skills, list):
        skills = []
        for sk in raw_skills:
            if isinstance(sk, dict) and sk.get("name"):
                skills.append(sk["name"])
            elif isinstance(sk, str):
                skills.append(sk)
        return skills
    return parse_list(raw_skills)

def parse_raw_gig_to_knowledge(raw_json: Dict[str, Any], benchmark_row: Optional[Dict[str, Any]] = None, search_keyword: Optional[str] = None) -> Dict[str, Any]:
    """
    Parses a raw scraped Fiverr gig JSON (from the scraper) and converts it into the
    unified `knowledge_json` format matching the format produced by the indexer.
    
    Args:
        raw_json (Dict[str, Any]): The scraped Fiverr gig JSON.
        benchmark_row (Optional[Dict[str, Any]]): The category benchmark record fetched from DB if available.
        search_keyword (Optional[str]): Optional keyword used for SEO analysis.
        
    Returns:
        Dict[str, Any]: Consolidated knowledge JSON.
    """
    # 1. Base Gig Details
    title = raw_json.get("title") or ""
    desc_text = raw_json.get("description") or raw_json.get("description_full") or ""
    raw_cat = raw_json.get("category") or ""
    category = raw_cat.get("name") if isinstance(raw_cat, dict) else str(raw_cat)
    
    raw_subcat = raw_json.get("sub_category") or raw_json.get("subcategory") or ""
    subcategory = raw_subcat.get("name") if isinstance(raw_subcat, dict) else str(raw_subcat)
    tags_list = parse_list(raw_json.get("tags"))
    faqs = raw_json.get("faqs") or []
    
    # Run the exact same heuristics to get lists
    # Note: build_knowledge extract_technologies expects (gig, desc, tags, packages, metadata)
    metadata_list = raw_json.get("metadata") or []
    raw_packages = raw_json.get("packages") or []
    
    # We construct raw packages features list for extract_technologies
    packages_feat_list = []
    for rp in raw_packages:
        if isinstance(rp, dict):
            features = []
            for f in rp.get("features", []):
                if isinstance(f, dict) and f.get("included") is True and f.get("label"):
                    features.append(f["label"])
                elif isinstance(f, str):
                    features.append(f)
            packages_feat_list.append({"features": features})
            
    platforms_list = extract_platforms({}, desc_text, tags_list, metadata_list)
    technologies_list = extract_technologies({}, desc_text, tags_list, packages_feat_list, metadata_list)
    industries_list = extract_industries({}, desc_text, tags_list, metadata_list)
    services_list = extract_services({}, desc_text, packages_feat_list)
    benefits_list = extract_benefits({}, desc_text)
    cta_list = extract_call_to_actions({}, desc_text)
    
    # Text Analysis
    title_analysis = compute_text_analysis(title)
    description_analysis = compute_text_analysis(desc_text)
    description_analysis["readability"] = calculate_readability_score(desc_text)
    
    # SEO Analysis
    search_kw = search_keyword or raw_json.get("search_keyword") or ""
    search_kw_clean = search_kw.strip().lower()
    if not search_kw_clean:
        niche = raw_json.get("niche_tag") or ""
        if niche:
            search_kw_clean = niche.strip().lower()
        elif description_analysis.get("top_keywords"):
            search_kw_clean = description_analysis["top_keywords"][0]
            
    keyword_in_title = False
    keyword_in_description = False
    keyword_in_tags = False
    title_keyword_coverage = 0.0
    description_keyword_coverage = 0.0

    if search_kw_clean:
        keyword_in_title = search_kw_clean in title.lower()
        keyword_in_description = search_kw_clean in desc_text.lower()
        keyword_in_tags = search_kw_clean in [t.lower() for t in tags_list] or any(search_kw_clean in t.lower() for t in tags_list)

        target_tokens = [t for t in re.findall(r'\b\w+\b', search_kw_clean) if t not in STOP_WORDS]
        if target_tokens:
            title_tokens = set(re.findall(r'\b\w+\b', title.lower()))
            desc_tokens = set(re.findall(r'\b\w+\b', desc_text.lower()))

            matched_title = sum(1 for t in target_tokens if t in title_tokens)
            title_keyword_coverage = round(matched_title / len(target_tokens), 4)

            matched_desc = sum(1 for t in target_tokens if t in desc_tokens)
            description_keyword_coverage = round(matched_desc / len(target_tokens), 4)

    seo_analysis = {
        "title_length": len(title),
        "description_length": len(desc_text),
        "tag_count": len(tags_list),
        "keyword_in_title": keyword_in_title,
        "keyword_in_description": keyword_in_description,
        "keyword_in_tags": keyword_in_tags,
        "title_keyword_coverage": title_keyword_coverage,
        "description_keyword_coverage": description_keyword_coverage
    }
    
    # Statistics
    statistics_data = {
        "views": safe_int(raw_json.get("views")),
        "orders_in_queue": safe_int(raw_json.get("orders_in_queue")),
        "reviews_count": safe_int(raw_json.get("reviews_count") or raw_json.get("reviews_total")),
        "rating": safe_float(raw_json.get("rating") or raw_json.get("rating_score")),
        "favorites": safe_int(raw_json.get("favorites"))
    }
    
    # Assemble gig section
    gig_data = {
        "gig_id": str(raw_json.get("gig_id") or uuid.uuid4()),
        "title": title,
        "category": category,
        "subcategory": subcategory,
        "description": desc_text,
        "tags": tags_list,
        "faqs": faqs,
        "benefits": benefits_list,
        "call_to_actions": cta_list,
        "services": services_list,
        "technologies": technologies_list,
        "platforms": platforms_list,
        "industries": industries_list,
        "title_analysis": title_analysis,
        "description_analysis": description_analysis,
        "seo_analysis": seo_analysis,
        "statistics": statistics_data
    }
    
    # 2. Seller Details
    resp_time_str = raw_json.get("seller_response_time") or ""
    if isinstance(resp_time_str, int):
        resp_time_str = f"{resp_time_str} hours"
        
    seller_data = {
        "profile": {
            "seller_id": str(raw_json.get("seller_id") or ""),
            "username": raw_json.get("seller_username") or raw_json.get("seller") or "",
            "display_name": raw_json.get("seller_display_name") or raw_json.get("seller") or "",
            "country": raw_json.get("seller_country") or "",
            "level": raw_json.get("seller_level") or "",
            "member_since": raw_json.get("seller_member_since") or "",
            "response_time": str(resp_time_str),
            "hourly_rate": str(raw_json.get("seller_hourly_rate") or ""),
            "description": raw_json.get("seller_description") or ""
        },
        "skills": extract_skills(raw_json.get("seller_skills")),
        "languages": parse_list(raw_json.get("seller_languages")),
        "achievements": parse_list(raw_json.get("certifications")),
        "education": parse_list(raw_json.get("education")),
        "performance": {
            "rating": safe_float(raw_json.get("seller_rating_score") or raw_json.get("seller_rating")) or None,
            "reviews": safe_int(raw_json.get("reviews_count") or raw_json.get("reviews_total")),
            "orders_completed": safe_int(raw_json.get("seller_orders_completed")),
            "repeat_buyers": safe_float(raw_json.get("repeat_buyer_percent"))
        }
    }
    
    # 3. Package Details (Basic, Standard, Premium)
    tiers = dict.fromkeys(('basic', 'standard', 'premium'))
    custom_packages = []
    
    for r_pkg in raw_packages:
        if not isinstance(r_pkg, dict):
            continue
        label = (r_pkg.get("tier") or r_pkg.get("name") or r_pkg.get("title") or "").strip().lower()
        tier = label if label in tiers else {"pro": "premium", "gold": "premium", "platinum": "premium"}.get(label)
        
        # Clean price
        price_usd = safe_float(r_pkg.get("price_cents")) / 100 or safe_float(r_pkg.get("price"))
        
        # Parse features
        pkg_features = []
        for f in r_pkg.get("features") or []:
            if isinstance(f, dict) and f.get("included") is True and f.get("label"):
                pkg_features.append(f["label"].strip())
            elif isinstance(f, str):
                pkg_features.append(f.strip())
                
        delivery_days = safe_int(r_pkg.get("delivery_days"))
        revisions = safe_int(r_pkg.get("revisions"))
        
        pkg_details = {
            "title": r_pkg.get("title") or r_pkg.get("name") or "",
            "description": r_pkg.get("description") or "",
            "price": price_usd if price_usd > 0 else None,
            "delivery_days": delivery_days or None,
            "revisions": revisions,
            "features": pkg_features,
            "feature_count": len(pkg_features) if isinstance(r_pkg.get("features"), list) and r_pkg["features"] else None,
            "included_services": pkg_features
        }
        
        if tier and tiers[tier] is None:
            tiers[tier] = pkg_details
        elif not tier:
            custom_packages.append(pkg_details)

    free_tiers = (tier for tier, package in tiers.items() if package is None)
    for tier, package in zip(free_tiers, custom_packages):
        tiers[tier] = package
    pkg_basic, pkg_standard, pkg_premium = (package or {} for package in tiers.values())

    # Complete Summary
    prices = [p["price"] for p in [pkg_basic, pkg_standard, pkg_premium] if p and p.get("price") is not None]
    deliveries = [p["delivery_days"] for p in [pkg_basic, pkg_standard, pkg_premium] if p and p.get("delivery_days") is not None]
    feats_lists = [set(p["features"]) for p in [pkg_basic, pkg_standard, pkg_premium] if p and p.get("features")]
    common_features = list(set.intersection(*feats_lists)) if feats_lists else []
    
    pkg_summary = {
        "lowest_price": min(prices) if prices else 0.0,
        "highest_price": max(prices) if prices else 0.0,
        "average_price": round(sum(prices) / len(prices), 2) if prices else 0.0,
        "average_delivery": round(sum(deliveries) / len(deliveries), 2) if deliveries else 0.0,
        "total_packages": sum(1 for p in [pkg_basic, pkg_standard, pkg_premium] if p),
        "common_features": common_features
    }
    
    packages_data = {
        "summary": pkg_summary,
        "basic": pkg_basic,
        "standard": pkg_standard,
        "premium": pkg_premium
    }
    
    # 4. Extras Details
    extras_list = []
    for rx in raw_json.get("extras") or []:
        if not isinstance(rx, dict):
            continue
        price_val = 0.0
        if rx.get("price_cents") is not None:
            price_val = safe_float(rx["price_cents"]) / 100.0
        elif rx.get("price") is not None:
            try:
                price_val = safe_float(str(rx["price"]).replace("$", "").replace(",", "").strip())
            except ValueError:
                price_val = 0.0
                
        ext_delivery_days = 0
        duration_str = rx.get("duration") or ""
        match = re.search(r'(\d+)\s*day', duration_str, re.IGNORECASE)
        if match:
            ext_delivery_days = safe_int(match.group(1))
        else:
            match_hr = re.search(r'(\d+)\s*hour', duration_str, re.IGNORECASE)
            if match_hr:
                ext_delivery_days = safe_int(match_hr.group(1)) // 24 or 1
                
        extras_list.append({
            "name": rx.get("name") or rx.get("title") or "Extra Addon",
            "price": price_val,
            "delivery": ext_delivery_days
        })
        
    extras_data = {
        "total_extras": len(extras_list),
        "names": [e["name"] for e in extras_list],
        "prices": [e["price"] for e in extras_list],
        "delivery": [e["delivery"] for e in extras_list]
    }
    
    # 5. Reviews Details
    reviews_list = []
    for rev in raw_json.get("reviews") or []:
        if not isinstance(rev, dict):
            continue
        reviews_list.append({
            "reviewer_name": rev.get("reviewer", {}).get("username") if isinstance(rev.get("reviewer"), dict) else str(rev.get("reviewer") or "Anonymous"),
            "rating": safe_float(rev.get("rating")),
            "review_text": rev.get("comment") or rev.get("review_text") or "",
            "review_date": str(rev.get("created_at")) if rev.get("created_at") else "",
            "seller_response": rev.get("seller_response") or ""
        })
        
    reviews_summary = compute_reviews_summary(reviews_list, gig_data)
    reviews_data = {
        "summary": reviews_summary,
        "recent_reviews": reviews_list
    }
    
    # 6. Benchmark details mapping
    benchmark_data = {
        "average_price": 0.0,
        "average_rating": 0.0,
        "common_tags": [],
        "category_average": 0.0,
        "category_rating": 0.0,
        "top_features": []
    }
    if benchmark_row:
        benchmark_data = {
            "average_price": safe_float(benchmark_row.get("top10_avg_price_basic")),
            "average_rating": safe_float(benchmark_row.get("top10_avg_rating")),
            "common_tags": parse_list(benchmark_row.get("top10_common_tags")),
            "category_average": safe_float(benchmark_row.get("top10_avg_price_basic")),
            "category_rating": safe_float(benchmark_row.get("top10_avg_rating")),
            "top_features": parse_list(benchmark_row.get("top10_title_patterns"))
        }
        
    # 7. Metadata
    embedding_metadata = {
        "embedding_version": "v2",
        "serializer_version": "v2",
        "created_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat()
    }
    
    # Unified JSON Knowledge Representation
    knowledge_json = {
        "gig": gig_data,
        "seller": seller_data,
        "packages": packages_data,
        "extras": extras_data,
        "reviews": reviews_data,
        "benchmark": benchmark_data,
        "embedding_metadata": embedding_metadata
    }
    
    return knowledge_json


class Parser:
    """
    Class wrapper for the gig parser.
    Handles benchmark caching and exposes the parse method expected by the orchestrator.
    """

    def __init__(self) -> None:
        self.benchmarks_cache: Dict[Tuple[str, str], Dict[str, Any]] = {}
        self.loaded: bool = False

    def _load_benchmarks(self) -> None:
        """Loads all benchmarks from database and caches them in memory."""
        if self.loaded:
            return
        logger.info("Parser: Caching category benchmarks in memory...")
        try:
            from database.queries import fetch_all_benchmarks
            all_benchmarks = fetch_all_benchmarks()
            for bench in all_benchmarks:
                cat = (bench.get("category") or "").strip().lower()
                subcat = (bench.get("subcategory") or "").strip().lower()
                self.benchmarks_cache[(cat, subcat)] = bench
            self.loaded = True
            logger.info(f"Parser: Cached {len(self.benchmarks_cache)} benchmarks.")
        except Exception as e:
            logger.error(f"Parser: Failed to cache category benchmarks: {e}", exc_info=True)

    def _get_benchmark(self, category: str, subcategory: str) -> Optional[Dict[str, Any]]:
        """Retrieves a cached benchmark row for the given category/subcategory."""
        self._load_benchmarks()
        cat_key = (category or "").strip().lower()
        subcat_key = (subcategory or "").strip().lower()

        # Try exact category + subcategory match
        if (cat_key, subcat_key) in self.benchmarks_cache:
            return self.benchmarks_cache[(cat_key, subcat_key)]

        # Try category-only match (with empty subcategory)
        if (cat_key, "") in self.benchmarks_cache:
            return self.benchmarks_cache[(cat_key, "")]

        return None

    def parse(self, raw_json: Dict[str, Any], search_keyword: Optional[str] = None) -> Dict[str, Any]:
        """Parses a raw scraped gig dict into structured knowledge representation."""
        raw_cat = raw_json.get("category") or ""
        category = raw_cat.get("name") if isinstance(raw_cat, dict) else str(raw_cat)
        
        raw_subcat = raw_json.get("sub_category") or raw_json.get("subcategory") or ""
        subcategory = raw_subcat.get("name") if isinstance(raw_subcat, dict) else str(raw_subcat)
        
        benchmark_row = self._get_benchmark(category, subcategory)
        return parse_raw_gig_to_knowledge(
            raw_json=raw_json,
            benchmark_row=benchmark_row,
            search_keyword=search_keyword
        )

