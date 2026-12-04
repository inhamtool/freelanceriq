"""
Serializer module for converting SQL database rows and consolidation JSONs.
Specifically provides text-formatting methods for document embeddings.
"""
import json
from typing import Any, List, Dict, Optional

def parse_list(val: Any) -> List[Any]:
    """
    Safely parses database fields into a Python list.
    Handles PostgreSQL text/varchar arrays, JSON/JSONB arrays, and comma-separated strings.

    Args:
        val (Any): Input object from database row.

    Returns:
        List[Any]: Structured list of elements.
    """
    if val is None:
        return []
    if isinstance(val, list):
        return val
    if isinstance(val, str):
        val_stripped = val.strip()
        if not val_stripped:
            return []
        # Check if it looks like a JSON array
        if val_stripped.startswith("[") and val_stripped.endswith("]"):
            try:
                return json.loads(val_stripped)
            except json.JSONDecodeError:
                pass
        # Check if it looks like a PostgreSQL array representation, e.g. {tag1,tag2}
        if val_stripped.startswith("{") and val_stripped.endswith("}"):
            items = val_stripped[1:-1].split(",")
            return [item.strip().replace('"', '') for item in items if item.strip()]
        
        # Fallback to splitting by comma
        return [item.strip() for item in val_stripped.split(",") if item.strip()]
    
    return [str(val)]


def serialize_gig_knowledge(
    gig: Dict[str, Any],
    seller: Optional[Dict[str, Any]],
    packages: List[Dict[str, Any]],
    extras: List[Dict[str, Any]],
    reviews: List[Dict[str, Any]],
    benchmark: Optional[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Legacy helper function converting query rows into the structured nested dictionary representation.
    Ensures backwards compatibility if needed.
    """
    # 1. Format Seller Details
    seller_dict = {}
    if seller:
        seller_dict = {
            "seller_id": str(seller.get("seller_id", "")) or "",
            "name": seller.get("name", "") or "",
            "level": seller.get("level", "") or "",
            "country": seller.get("country", "") or "",
            "languages": parse_list(seller.get("languages")),
            "skills": parse_list(seller.get("skills"))
        }

    # 2. Format Packages
    packages_list = []
    for pkg in packages:
        packages_list.append({
            "tier": pkg.get("tier", "") or "",
            "price": float(pkg["price"]) if pkg.get("price") is not None else 0.0,
            "delivery": int(pkg["delivery"]) if pkg.get("delivery") is not None else 0,
            "features": parse_list(pkg.get("features"))
        })

    # 3. Format Extras
    extras_list = []
    for ext in extras:
        extras_list.append({
            "title": ext.get("title", "") or "",
            "price": float(ext["price"]) if ext.get("price") is not None else 0.0
        })

    # 4. Format Reviews
    reviews_list = []
    for rev in reviews:
        reviews_list.append({
            "rating": float(rev["rating"]) if rev.get("rating") is not None else 0.0,
            "text": rev.get("text", "") or ""
        })

    # 5. Format Benchmark
    benchmark_dict = {}
    if benchmark:
        benchmark_dict = {
            "average_price": float(benchmark["average_price"]) if benchmark.get("average_price") is not None else 0.0,
            "average_rating": float(benchmark["average_rating"]) if benchmark.get("average_rating") is not None else 0.0,
            "common_tags": parse_list(benchmark.get("common_tags"))
        }

    # 6. Assemble Knowledge JSON Document
    knowledge = {
        "gig": {
            "gig_id": str(gig.get("gig_id", "")) or "",
            "seller_id": str(gig.get("seller_id", "")) or "",
            "title": gig.get("title", "") or "",
            "description": gig.get("description", "") or "",
            "category": gig.get("category", "") or "",
            "subcategory": gig.get("subcategory", "") or "",
            "tags": parse_list(gig.get("tags"))
        },
        "seller": seller_dict,
        "packages": packages_list,
        "extras": extras_list,
        "reviews": reviews_list,
        "benchmark": benchmark_dict
    }

    return knowledge


def serialize_to_text(knowledge_json: Dict[str, Any]) -> str:
    """
    Serializes a knowledge JSON document into a clean, human-readable plain text format
    for generating embeddings.

    Args:
        knowledge_json (Dict[str, Any]): The merged knowledge JSON document.

    Returns:
        str: A formatted plain text representation of the gig data.
    """
    lines = []

    # Helper to check if value exists
    def is_val(v) -> bool:
        if v is None:
            return False
        if isinstance(v, (list, dict, str)) and not v:
            return False
        return True

    # 1. Gig Profile
    gig = knowledge_json.get("gig") or {}
    if gig:
        lines.append("Gig Information:")
        for key in ["title", "description", "category", "subcategory"]:
            val = gig.get(key)
            if is_val(val):
                lines.append(f"  {key.replace('_', ' ').title()}: {str(val).strip()}")
        
        # Lists
        for list_key in ["tags", "benefits", "call_to_actions", "services", "technologies", "platforms", "industries"]:
            items = gig.get(list_key)
            if isinstance(items, list) and items:
                lines.append(f"  {list_key.replace('_', ' ').title()}:")
                for item in items:
                    lines.append(f"    - {str(item).strip()}")
                    
        # FAQs
        faqs = gig.get("faqs")
        if isinstance(faqs, list) and faqs:
            lines.append("  FAQs:")
            for faq in faqs:
                if isinstance(faq, dict) and faq.get("question") and faq.get("answer"):
                    lines.append(f"    Q: {faq['question']}")
                    lines.append(f"    A: {faq['answer']}")

        # Title Analysis
        ta = gig.get("title_analysis") or {}
        if ta:
            lines.append("  Title Analysis:")
            lines.append(f"    Word Count: {ta.get('word_count', 0)}")
            lines.append(f"    Character Count: {ta.get('character_count', 0)}")
            if ta.get("top_keywords"):
                lines.append(f"    Top Keywords: {', '.join(ta['top_keywords'])}")

        # Description Analysis
        da = gig.get("description_analysis") or {}
        if da:
            lines.append("  Description Analysis:")
            lines.append(f"    Word Count: {da.get('word_count', 0)}")
            lines.append(f"    Character Count: {da.get('character_count', 0)}")
            lines.append(f"    Readability: {da.get('readability', '')}")
            if da.get("top_keywords"):
                lines.append(f"    Top Keywords: {', '.join(da['top_keywords'])}")

        # SEO Analysis
        sa = gig.get("seo_analysis") or {}
        if sa:
            lines.append("  SEO Analysis:")
            lines.append(f"    Keyword in Title: {sa.get('keyword_in_title', False)}")
            lines.append(f"    Keyword in Description: {sa.get('keyword_in_description', False)}")
            lines.append(f"    Keyword in Tags: {sa.get('keyword_in_tags', False)}")
            lines.append(f"    Title Keyword Coverage: {sa.get('title_keyword_coverage', 0.0)}")
            lines.append(f"    Description Keyword Coverage: {sa.get('description_keyword_coverage', 0.0)}")

        # Statistics
        stats = gig.get("statistics") or {}
        if stats:
            lines.append("  Statistics:")
            lines.append(f"    Rating: {stats.get('rating', 0.0)}")
            lines.append(f"    Reviews Count: {stats.get('reviews_count', 0)}")
            lines.append(f"    Orders In Queue: {stats.get('orders_in_queue', 0)}")

    # 2. Seller Profile
    seller = knowledge_json.get("seller") or {}
    if seller:
        lines.append("Seller Information:")
        prof = seller.get("profile") or {}
        if prof:
            for key in ["username", "display_name", "country", "level", "member_since", "response_time", "hourly_rate", "description"]:
                val = prof.get(key)
                if is_val(val):
                    lines.append(f"  Seller {key.replace('_', ' ').title()}: {str(val).strip()}")
        
        # Skills & Education
        for list_key in ["skills", "languages", "achievements", "education"]:
            items = seller.get(list_key)
            if isinstance(items, list) and items:
                lines.append(f"  Seller {list_key.capitalize()}:")
                for item in items:
                    lines.append(f"    - {str(item).strip()}")

        # Performance
        perf = seller.get("performance") or {}
        if perf:
            lines.append("  Seller Performance:")
            lines.append(f"    Rating: {perf.get('rating', 0.0)}")
            lines.append(f"    Reviews: {perf.get('reviews', 0)}")
            lines.append(f"    Orders Completed: {perf.get('orders_completed', 0)}")
            lines.append(f"    Repeat Buyers Rate: {perf.get('repeat_buyers', 0.0)}")

    # 3. Packages
    pkgs = knowledge_json.get("packages") or {}
    if pkgs:
        lines.append("Pricing Packages:")
        sumry = pkgs.get("summary") or {}
        if sumry:
            lines.append("  Summary:")
            lines.append(f"    Price Range: {sumry.get('lowest_price', 0.0)} USD - {sumry.get('highest_price', 0.0)} USD (Average: {sumry.get('average_price', 0.0)} USD)")
            lines.append(f"    Average Delivery: {sumry.get('average_delivery', 0.0)} days")
            lines.append(f"    Total Packages: {sumry.get('total_packages', 0)}")
            if sumry.get("common_features"):
                lines.append(f"    Common Features: {', '.join(sumry['common_features'])}")
        
        for tier in ["basic", "standard", "premium"]:
            p = pkgs.get(tier) or {}
            if p:
                lines.append(f"  {tier.capitalize()} Package:")
                lines.append(f"    Title: {p.get('title', '')}")
                lines.append(f"    Description: {p.get('description', '')}")
                lines.append(f"    Price: {p.get('price', 0.0)} USD")
                lines.append(f"    Delivery Time: {p.get('delivery_days', 0)} days")
                lines.append(f"    Revisions: {p.get('revisions', 0)}")
                feats = p.get("features")
                if isinstance(feats, list) and feats:
                    lines.append("    Features:")
                    for f in feats:
                        lines.append(f"      - {str(f).strip()}")

    # 4. Extras
    extras = knowledge_json.get("extras") or {}
    if extras and extras.get("names"):
        lines.append("Gig Extras:")
        names = extras.get("names") or []
        prices = extras.get("prices") or []
        delivery = extras.get("delivery") or []
        for i in range(len(names)):
            price_str = f" - {prices[i]} USD" if i < len(prices) else ""
            deliv_str = f" (+{delivery[i]} days)" if i < len(delivery) and delivery[i] else ""
            lines.append(f"  - {names[i]}{price_str}{deliv_str}")

    # 5. Reviews
    revs = knowledge_json.get("reviews") or {}
    if revs:
        lines.append("Buyer Reviews:")
        sumry = revs.get("summary") or {}
        if sumry:
            lines.append("  Summary:")
            lines.append(f"    Average Rating: {sumry.get('average_rating', 0.0)}")
            lines.append(f"    Total Reviews: {sumry.get('total_reviews', 0)}")
            lines.append(f"    Positive Percentage: {sumry.get('positive_percentage', 0.0)}%")
            lines.append(f"    Repeat Buyers: {sumry.get('repeat_buyers', 0)}")
            if sumry.get("strengths"):
                lines.append(f"    Strengths: {', '.join(sumry['strengths'])}")
            if sumry.get("complaints"):
                lines.append(f"    Complaints: {', '.join(sumry['complaints'])}")
        
        recent = revs.get("recent_reviews")
        if isinstance(recent, list) and recent:
            lines.append("  Recent Feedback:")
            for r in recent[:5]:  # limit to 5 in embedding text for brevity
                reviewer = r.get("reviewer_name") or "Anonymous"
                rating = r.get("rating")
                text = r.get("review_text") or ""
                lines.append(f"    - [{reviewer}] Rating: {rating} | {text.strip()}")

    # 6. Category Benchmark
    bench = knowledge_json.get("benchmark") or {}
    if bench:
        lines.append("Category Benchmarks:")
        lines.append(f"  Average Category Price: {bench.get('average_price', 0.0)} USD")
        lines.append(f"  Average Category Rating: {bench.get('average_rating', 0.0)}")
        tags = bench.get("common_tags")
        if isinstance(tags, list) and tags:
            lines.append(f"  Common Category Tags: {', '.join(tags)}")
        feats = bench.get("top_features")
        if isinstance(feats, list) and feats:
            lines.append(f"  Top Category Features: {', '.join(feats)}")

    # 7. Metadata
    meta = knowledge_json.get("embedding_metadata") or {}
    if meta:
        lines.append("Embedding Metadata:")
        lines.append(f"  Version: {meta.get('embedding_version', 'v2')}")
        lines.append(f"  Serializer: {meta.get('serializer_version', 'v2')}")

    return "\n".join(lines)


# Backwards compatibility alias
serialize_knowledge_for_embedding = serialize_to_text
