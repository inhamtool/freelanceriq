"""
Database queries module for retrieving Fiverr gig information.
Uses batched queries to prevent N+1 issues.
"""
from typing import Any, List, Dict, Tuple, Optional
from database.postgres import PostgreSQLClient
from utils.helper import setup_logger
from config import config

logger = setup_logger(__name__, config.log_level)
db_client = PostgreSQLClient()

def get_gig_count() -> int:
    """
    Gets total count of gigs in public.gigs.

    Returns:
        int: Count of gigs.
    """
    query = "SELECT COUNT(*) as count FROM public.gigs;"
    try:
        res = db_client.fetch_one(query)
        return res["count"] if res else 0
    except Exception as e:
        logger.error(f"Error fetching gig count: {e}")
        return 0

def fetch_gigs_paginated(limit: int, offset: int) -> List[Dict[str, Any]]:
    """
    Fetches a batch of gigs from public.gigs.

    Args:
        limit (int): Number of gigs to fetch.
        offset (int): Offset from start.

    Returns:
        List[Dict[str, Any]]: List of gig records.
    """
    query = """
        SELECT gig_id, fiverr_gig_id, gig_url, seller_id, title, description_full, category, subcategory, tags,
               faq_pairs, faq_count, orders_in_queue, total_reviews, avg_rating, repeat_buyer_percent, 
               top_positive_phrases, top_negative_phrases, title_keyword_list, search_keyword, niche_tag, raw_json
        FROM public.gigs
        ORDER BY gig_id
        LIMIT %s OFFSET %s;
    """
    return db_client.fetch_all(query, (limit, offset))

def fetch_sellers_for_batch(seller_ids: List[str]) -> Dict[str, Dict[str, Any]]:
    """
    Fetches sellers for a list of seller_ids in a single query.

    Args:
        seller_ids (List[str]): List of seller UUIDs/Strings.

    Returns:
        Dict[str, Dict[str, Any]]: Dict mapping seller_id -> seller dictionary.
    """
    if not seller_ids:
        return {}
    
    query = """
        SELECT seller_id, seller_username, seller_display_name, seller_level, country, languages, skills,
               certifications, education, response_time_hours, response_rate_percent, online_status, 
               total_reviews_on_profile, avg_rating_profile, total_gigs_count
        FROM public.sellers 
        WHERE seller_id = ANY(%s::uuid[]);
    """
    try:
        results = db_client.fetch_all(query, (seller_ids,))
        # Map by seller_id for O(1) retrieval
        return {str(row["seller_id"]): row for row in results}
    except Exception as e:
        logger.error(f"Error fetching sellers batch: {e}")
        raise

def fetch_packages_for_batch(gig_ids: List[str]) -> Dict[str, List[Dict[str, Any]]]:
    """
    Fetches all packages for a batch of gig_ids in a single query.

    Args:
        gig_ids (List[str]): List of gig UUIDs/Strings.

    Returns:
        Dict[str, List[Dict[str, Any]]]: Dict mapping gig_id -> list of packages.
    """
    if not gig_ids:
        return {}
    
    query = """
        SELECT gig_id, tier, package_label, price_usd, delivery_days, features, revisions 
        FROM public.gig_packages 
        WHERE gig_id = ANY(%s::uuid[])
        ORDER BY price_usd ASC;
    """
    try:
        results = db_client.fetch_all(query, (gig_ids,))
        
        # Initialize dictionary map
        mapping: Dict[str, List[Dict[str, Any]]] = {str(gid): [] for gid in gig_ids}
        for row in results:
            gid_str = str(row["gig_id"])
            if gid_str in mapping:
                mapping[gid_str].append(row)
        return mapping
    except Exception as e:
        logger.error(f"Error fetching packages batch: {e}")
        raise

def fetch_extras_for_batch(gig_ids: List[str]) -> Dict[str, List[Dict[str, Any]]]:
    """
    Fetches all extras for a batch of gig_ids in a single query.

    Args:
        gig_ids (List[str]): List of gig UUIDs/Strings.

    Returns:
        Dict[str, List[Dict[str, Any]]]: Dict mapping gig_id -> list of extras.
    """
    if not gig_ids:
        return {}
        
    query = """
        SELECT gig_id, extra_name, extra_price_usd 
        FROM public.gig_extras 
        WHERE gig_id = ANY(%s::uuid[])
        ORDER BY extra_price_usd ASC;
    """
    try:
        results = db_client.fetch_all(query, (gig_ids,))
        
        mapping: Dict[str, List[Dict[str, Any]]] = {str(gid): [] for gid in gig_ids}
        for row in results:
            gid_str = str(row["gig_id"])
            if gid_str in mapping:
                mapping[gid_str].append(row)
        return mapping
    except Exception as e:
        logger.error(f"Error fetching extras batch: {e}")
        raise

def fetch_reviews_for_batch(gig_ids: List[str]) -> Dict[str, List[Dict[str, Any]]]:
    """
    Fetches reviews for a batch of gig_ids in a single query.

    Args:
        gig_ids (List[str]): List of gig UUIDs/Strings.

    Returns:
        Dict[str, List[Dict[str, Any]]]: Dict mapping gig_id -> list of reviews.
    """
    if not gig_ids:
        return {}
        
    query = """
        SELECT gig_id, reviewer_name, rating, review_text, review_date, seller_response_text 
        FROM public.reviews 
        WHERE gig_id = ANY(%s::uuid[]);
    """
    try:
        results = db_client.fetch_all(query, (gig_ids,))
        
        mapping: Dict[str, List[Dict[str, Any]]] = {str(gid): [] for gid in gig_ids}
        for row in results:
            gid_str = str(row["gig_id"])
            if gid_str in mapping:
                mapping[gid_str].append(row)
        return mapping
    except Exception as e:
        logger.error(f"Error fetching reviews batch: {e}")
        raise

def fetch_all_benchmarks() -> List[Dict[str, Any]]:
    """
    Fetches all benchmarks to allow caching.

    Returns:
        List[Dict[str, Any]]: List of all category benchmarks.
    """
    query = """
        SELECT category, subcategory, top10_avg_price_basic, top10_avg_price_standard, top10_avg_price_premium, 
               top10_avg_rating, top10_avg_delivery_days, top10_common_tags 
        FROM public.category_benchmarks;
    """
    try:
        return db_client.fetch_all(query)
    except Exception as e:
        logger.error(f"Error fetching all category benchmarks: {e}")
        return []

# SQL Query constants for knowledge builder upsert
UPSERT_KNOWLEDGE_QUERY = """
    INSERT INTO ai.gig_knowledge (
        knowledge_id, gig_id, seller_id, category, subcategory, knowledge_json, created_at, updated_at
    )
    VALUES (%s, %s, %s, %s, %s, %s, NOW(), NOW())
    ON CONFLICT (gig_id) DO UPDATE SET
        seller_id = EXCLUDED.seller_id,
        category = EXCLUDED.category,
        subcategory = EXCLUDED.subcategory,
        knowledge_json = EXCLUDED.knowledge_json,
        updated_at = NOW();
"""

CHECK_EXISTING_KNOWLEDGE_QUERY = """
    SELECT gig_id, knowledge_json FROM ai.gig_knowledge WHERE gig_id = ANY(%s::uuid[]);
"""

