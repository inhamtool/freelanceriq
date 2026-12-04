"""
Pipeline coordinator for building the Fiverr Gig knowledge graph and storing it in ai.gig_knowledge.
"""
import uuid
import json
import re
from datetime import datetime
from typing import Dict, List, Any, Optional, Tuple

from config import config
from database.connection import connection_manager
from database.postgres import PostgreSQLClient
from database.queries import (
    get_gig_count,
    fetch_gigs_paginated,
    fetch_sellers_for_batch,
    fetch_packages_for_batch,
    fetch_extras_for_batch,
    fetch_reviews_for_batch,
    fetch_all_benchmarks
)
from utils.helper import setup_logger, safe_json_dumps
from knowledge.serializer import serialize_to_text

logger = setup_logger(__name__, config.log_level)
db_client = PostgreSQLClient()

# Try to import SQL query constants from queries, otherwise fall back to local definitions
try:
    from database.queries import UPSERT_KNOWLEDGE_QUERY, CHECK_EXISTING_KNOWLEDGE_QUERY
except ImportError:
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


STOP_WORDS = {
    "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", "aren't", "as", "at",
    "be", "because", "been", "before", "being", "below", "between", "both", "but", "by", "can't", "cannot", "could",
    "couldn't", "did", "didn't", "do", "does", "doesn't", "doing", "don't", "down", "during", "each", "few", "for",
    "from", "further", "had", "hadn't", "has", "hasn't", "have", "haven't", "having", "he", "he'd", "he'll", "he's",
    "her", "here", "here's", "hers", "herself", "him", "himself", "his", "how", "how's", "i", "i'd", "i'll", "i'm",
    "i've", "if", "in", "into", "is", "isn't", "it", "it's", "its", "itself", "let's", "me", "more", "most", "mustn't",
    "my", "myself", "no", "nor", "not", "of", "off", "on", "once", "only", "or", "other", "ought", "our", "ours",
    "ourselves", "out", "over", "own", "same", "shan't", "she", "she'd", "she'll", "she's", "should", "shouldn't",
    "so", "some", "such", "than", "that", "that's", "the", "their", "theirs", "them", "themselves", "then", "there",
    "there's", "these", "they", "they'd", "they'll", "they're", "they've", "this", "those", "through", "to", "too",
    "under", "until", "up", "very", "was", "wasn't", "we", "we'd", "we'll", "we're", "we've", "were", "weren't",
    "what", "what's", "when", "when's", "where", "where's", "which", "while", "who", "who's", "whom", "why",
    "why's", "with", "won't", "would", "wouldn't", "you", "you'd", "you'll", "you're", "you've", "your", "yours",
    "yourself", "yourselves", "will", "would", "shall", "should", "can", "could", "may", "might", "must", "us",
    "our", "ours", "we", "i", "you", "he", "she", "it", "they", "me", "him", "her", "them", "my", "your", "his",
    "its", "our", "their", "mine", "yours", "hers", "ours", "theirs"
}

def clean_text(text: str) -> str:
    if not text:
        return ""
    return re.sub(r'<[^>]*>', ' ', text)

def count_syllables(word: str) -> int:
    word = word.lower().strip()
    if not word:
        return 0
    while len(word) > 0 and not word[-1].isalpha():
        word = word[:-1]
    if not word:
        return 0
    vowels = "aeiouy"
    count = 0
    if word[0] in vowels:
        count += 1
    for index in range(1, len(word)):
        if word[index] in vowels and word[index - 1] not in vowels:
            count += 1
    if word.endswith("e"):
        count -= 1
    if count <= 0:
        count = 1
    return count

def calculate_readability_score(text: str) -> str:
    if not text:
        return "N/A"
    cleaned = clean_text(text)
    sentences = re.split(r'[.!?]+', cleaned)
    sentences = [s.strip() for s in sentences if s.strip()]
    num_sentences = len(sentences) or 1
    words = re.findall(r'\b\w+\b', cleaned.lower())
    num_words = len(words) or 1
    num_syllables = sum(count_syllables(w) for w in words)
    
    score = 206.835 - 1.015 * (num_words / num_sentences) - 84.6 * (num_syllables / num_words)
    if score >= 90:
        return "Very Easy"
    elif score >= 80:
        return "Easy"
    elif score >= 70:
        return "Fairly Easy"
    elif score >= 60:
        return "Standard"
    elif score >= 50:
        return "Fairly Difficult"
    elif score >= 30:
        return "Difficult"
    else:
        return "Very Confusing"

def compute_text_analysis(text: str) -> Dict[str, Any]:
    if not text:
        return {
            "word_count": 0,
            "character_count": 0,
            "keywords": [],
            "keyword_density": {},
            "top_keywords": []
        }
    cleaned = clean_text(text)
    all_words = re.findall(r'\b\w+\b', cleaned.lower())
    word_count = len(all_words)
    char_count = len(text)
    
    keywords_all = [w for w in all_words if w not in STOP_WORDS and len(w) > 1 and not w.isdigit()]
    from collections import Counter
    counts = Counter(keywords_all)
    
    keyword_density = {}
    if word_count > 0:
        for word, count in counts.items():
            keyword_density[word] = round(count / word_count, 4)
            
    top_keywords_sorted = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    top_keywords = [w for w, c in top_keywords_sorted]
    
    return {
        "word_count": word_count,
        "character_count": char_count,
        "keywords": list(counts.keys()),
        "keyword_density": keyword_density,
        "top_keywords": top_keywords[:15]
    }

def normalize_name(name: str) -> str:
    n = name.strip()
    low = n.lower()
    mapping = {
        "whatsapp": "WhatsApp",
        "shopify": "Shopify",
        "wordpress": "WordPress",
        "facebook": "Facebook",
        "instagram": "Instagram",
        "youtube": "YouTube",
        "linkedin": "LinkedIn",
        "tiktok": "TikTok",
        "pinterest": "Pinterest",
        "github": "GitHub",
        "dialogflow": "Dialogflow",
        "manychat": "ManyChat",
        "javascript": "JavaScript",
        "typescript": "TypeScript",
        "nodejs": "Node.js",
        "fastapi": "FastAPI",
        "mongodb": "MongoDB",
        "mysql": "MySQL",
        "postgresql": "PostgreSQL",
        "sqlite": "SQLite",
        "openai": "OpenAI",
        "chatgpt": "ChatGPT",
        "langchain": "LangChain",
        "deepseek": "DeepSeek",
        "pytorch": "PyTorch",
        "tensorflow": "TensorFlow",
        "css": "CSS",
        "html": "HTML",
        "aws": "AWS",
        "sql": "SQL",
        "api": "API",
        "apis": "APIs"
    }
    return mapping.get(low, n)

def extract_metadata_by_pattern(metadata, pattern_list, exclude_pattern=None):
    extracted = []
    if not isinstance(metadata, list):
        return extracted
    for m in metadata:
        if not isinstance(m, dict):
            continue
        name = (m.get("name") or "").lower()
        alias = (m.get("alias") or "").lower()
        if exclude_pattern and (exclude_pattern in name or exclude_pattern in alias):
            continue
        matches = any(pat in name or pat in alias for pat in pattern_list)
        if matches:
            selected = m.get("selected") or []
            for item in selected:
                if isinstance(item, dict) and item.get("label"):
                    extracted.append(normalize_name(item["label"]))
    return list(set(extracted))

def extract_platforms(gig: dict, desc: str, tags: list, metadata: list) -> list:
    platforms = extract_metadata_by_pattern(metadata, ["platform", "aggregator"])
    common_platforms = ["whatsapp", "telegram", "discord", "facebook", "messenger", "instagram", "youtube", "shopify", "wordpress", "squarespace", "wix", "webflow", "linkedin", "tiktok", "pinterest", "zoom", "skype", "slack"]
    desc_lower = desc.lower()
    for plat in common_platforms:
        if re.search(r'\b' + re.escape(plat) + r'\b', desc_lower):
            platforms.append(normalize_name(plat))
    for tag in tags:
        tag_str = str(tag).lower()
        if tag_str in common_platforms:
            platforms.append(normalize_name(tag_str))
    return list(sorted(set(platforms)))

def extract_technologies(gig: dict, desc: str, tags: list, packages: list, metadata: list) -> list:
    tech_patterns = ["engine", "language", "framework", "tool", "software", "plugin", "expertise", "technology", "ai_tool", "skills"]
    technologies = extract_metadata_by_pattern(metadata, tech_patterns, exclude_pattern="industry")
    common_techs = ["python", "javascript", "nodejs", "react", "typescript", "html", "css", "mongodb", "mysql", "postgresql", "sql", "aws", "docker", "kubernetes", "langchain", "llama", "chatgpt", "openai", "claude", "deepseek", "selenium", "playwright", "django", "flask", "fastapi", "git", "github", "dialogflow", "wati", "manychat", "figma", "photoshop", "illustrator", "wordpress", "shopify"]
    desc_lower = desc.lower()
    for tech in common_techs:
        if re.search(r'\b' + re.escape(tech) + r'\b', desc_lower):
            technologies.append(normalize_name(tech))
    for tag in tags:
        tag_str = str(tag).lower()
        if tag_str in common_techs:
            technologies.append(normalize_name(tag_str))
    for pkg in packages:
        pkg_feats = pkg.get("features") or []
        for feat in pkg_feats:
            for tech in common_techs:
                if re.search(r'\b' + re.escape(tech) + r'\b', str(feat).lower()):
                    technologies.append(normalize_name(tech))
    return list(sorted(set(technologies)))

def extract_industries(gig: dict, desc: str, tags: list, metadata: list) -> list:
    industries = extract_metadata_by_pattern(metadata, ["industry"])
    common_industries = ["healthcare", "real estate", "ecommerce", "retail", "education", "finance", "banking", "marketing", "gaming", "hospitality", "coaching", "fitness", "legal", "insurance", "entertainment", "travel", "sports", "automotive", "construction", "nonprofit", "beauty", "fashion"]
    desc_lower = desc.lower()
    for ind in common_industries:
        if re.search(r'\b' + re.escape(ind) + r'\b', desc_lower):
            industries.append(ind.capitalize())
    for tag in tags:
        tag_str = str(tag).lower()
        if tag_str in common_industries:
            industries.append(tag_str.capitalize())
    return list(sorted(set(industries)))

def extract_services(gig: dict, desc: str, packages: list) -> list:
    services = []
    bullets = []
    lines = desc.split('\n')
    for line in lines:
        line_clean = line.strip()
        if re.match(r'^[\-\*\u2022\u2714\u25aa\u25fe\u25fc\u25fb\u25f8\u25f9\u25fa\u25cb\u25cf\u25d8\u25e6o▪•✔✔\u2713▪▫][\s\w]', line_clean) or re.match(r'^\d+[\.\)]\s', line_clean):
            bullet_text = re.sub(r'^[\-\*\u2022\u2714\u25aa\u25fe\u25fc\u25fb\u25f8\u25f9\u25fa\u25cb\u25cf\u25d8\u25e6o▪•✔✔\u2713▪▫\s\d\.\)]+', '', line_clean).strip()
            if bullet_text and len(bullet_text) > 3:
                bullets.append(bullet_text)
                
    offer_bullets = []
    current_section = ""
    for line in lines:
        line_clean = line.strip()
        if not line_clean:
            continue
        if any(h in line_clean.lower() for h in ["what i offer", "my services", "services include", "what you get", "what i do", "what you'll get", "our services"]):
            current_section = "services"
        elif any(h in line_clean.lower() for h in ["why choose", "why me", "reasons to hire", "why hire"]):
            current_section = "benefits"
        elif line_clean.endswith(":") and len(line_clean) < 50:
            current_section = "other"
            
        if line_clean.startswith(("-", "*", "•", "✔", "▪", "o")) or re.match(r'^\d+[\.\)]\s', line_clean):
            clean_bullet = re.sub(r'^[\-\*\u2022\u2714\u25aa\u25fe\u25fc\u25fb\u25f8\u25f9\u25fa\u25cb\u25cf\u25d8\u25e6o▪•✔✔\u2713▪▫\s\d\.\)]+', '', line_clean).strip()
            if clean_bullet:
                if current_section == "services":
                    offer_bullets.append(clean_bullet)
                    
    services = offer_bullets
    if not services:
        for pkg in packages:
            services.extend(parse_list(pkg.get("features")))
        if not services and bullets:
            services = bullets[:6]
    return list(sorted(set([s.strip() for s in services if s.strip()])))

def extract_benefits(gig: dict, desc: str) -> list:
    benefits = []
    bullets = []
    lines = desc.split('\n')
    for line in lines:
        line_clean = line.strip()
        if re.match(r'^[\-\*\u2022\u2714\u25aa\u25fe\u25fc\u25fb\u25f8\u25f9\u25fa\u25cb\u25cf\u25d8\u25e6o▪•✔✔\u2713▪▫][\s\w]', line_clean) or re.match(r'^\d+[\.\)]\s', line_clean):
            bullet_text = re.sub(r'^[\-\*\u2022\u2714\u25aa\u25fe\u25fc\u25fb\u25f8\u25f9\u25fa\u25cb\u25cf\u25d8\u25e6o▪•✔✔\u2713▪▫\s\d\.\)]+', '', line_clean).strip()
            if bullet_text and len(bullet_text) > 3:
                bullets.append(bullet_text)
                
    benefit_bullets = []
    current_section = ""
    for line in lines:
        line_clean = line.strip()
        if not line_clean:
            continue
        if any(h in line_clean.lower() for h in ["why choose", "why me", "reasons to hire", "why hire", "benefits"]):
            current_section = "benefits"
        elif any(h in line_clean.lower() for h in ["what i offer", "my services", "services include", "what you get"]):
            current_section = "services"
        elif line_clean.endswith(":") and len(line_clean) < 50:
            current_section = "other"
            
        if line_clean.startswith(("-", "*", "•", "✔", "▪", "o")) or re.match(r'^\d+[\.\)]\s', line_clean):
            clean_bullet = re.sub(r'^[\-\*\u2022\u2714\u25aa\u25fe\u25fc\u25fb\u25f8\u25f9\u25fa\u25cb\u25cf\u25d8\u25e6o▪•✔✔\u2713▪▫\s\d\.\)]+', '', line_clean).strip()
            if clean_bullet:
                if current_section == "benefits":
                    benefit_bullets.append(clean_bullet)
                    
    benefits = benefit_bullets
    if not benefits:
        for b in bullets:
            if any(k in b.lower() for k in ["delivery", "support", "satisfaction", "revision", "response", "quality", "refund", "experience", "expert", "guaranteed"]):
                benefits.append(b)
    if not benefits:
        benefits = ["High Quality Work", "Fast Delivery", "Professional Communication"]
    return list(sorted(set([b.strip() for b in benefits if b.strip()])))

def extract_call_to_actions(gig: dict, desc: str) -> list:
    ctas = []
    cta_patterns = [
        r"(order now|order today)",
        r"(contact me|contact us|get in touch|message me|send me a message|reach out)",
        r"(feel free to ask|feel free to contact|let's discuss|let's talk)",
        r"(hire me|let's get started|place your order|check my other gigs)"
    ]
    sentences = re.split(r'[.!?]+', desc)
    for sent in sentences:
        sent_clean = sent.strip()
        if not sent_clean:
            continue
        for pat in cta_patterns:
            if re.search(pat, sent_clean.lower()):
                ctas.append(sent_clean)
                break
    ctas = list(set([c.strip() for c in ctas if len(c.strip()) > 5]))
    if not ctas:
        ctas = ["Please contact me before placing an order to discuss your requirements!"]
    return ctas

def extract_extra_delivery_days(extra_name: str, price_usd: float, raw_json_extras: list) -> int:
    if isinstance(raw_json_extras, list) and price_usd:
        for rx in raw_json_extras:
            if not isinstance(rx, dict):
                continue
            rx_price = rx.get("price_cents")
            if rx_price is not None and abs(float(rx_price) / 100.0 - price_usd) < 0.01:
                duration_str = rx.get("duration") or ""
                match = re.search(r'(\d+)\s*day', duration_str, re.IGNORECASE)
                if match:
                    return int(match.group(1))
                match_hr = re.search(r'(\d+)\s*hour', duration_str, re.IGNORECASE)
                if match_hr:
                    return int(match_hr.group(1)) // 24 or 1
    return 0

def parse_package_details(gig_pkg: dict, raw_json_pkgs: list) -> dict:
    tier = (gig_pkg.get("tier") or "").strip().lower()
    raw_pkg = None
    if isinstance(raw_json_pkgs, list):
        for r_pkg in raw_json_pkgs:
            if not isinstance(r_pkg, dict):
                continue
            r_name = (r_pkg.get("name") or r_pkg.get("title") or "").strip().lower()
            if r_name == tier or (tier == "premium" and r_name == "pro") or (tier == "basic" and r_name == "basic") or (tier == "standard" and r_name == "standard"):
                raw_pkg = r_pkg
                break
        if not raw_pkg and len(raw_json_pkgs) == 3:
            if tier == "basic":
                raw_pkg = raw_json_pkgs[0]
            elif tier == "standard":
                raw_pkg = raw_json_pkgs[1]
            elif tier == "premium" or tier == "pro":
                raw_pkg = raw_json_pkgs[2]
                
    desc = ""
    included_services = []
    if raw_pkg and isinstance(raw_pkg, dict):
        desc = raw_pkg.get("description") or ""
        raw_feats = raw_pkg.get("features") or []
        if isinstance(raw_feats, list):
            for rf in raw_feats:
                if isinstance(rf, dict) and rf.get("included") is True and rf.get("label"):
                    included_services.append(rf["label"].strip())
                    
    features = parse_list(gig_pkg.get("features"))
    if not included_services:
        included_services = features
        
    return {
        "title": gig_pkg.get("package_label") or gig_pkg.get("tier", "").capitalize() or "",
        "description": desc,
        "price": float(gig_pkg["price_usd"]) if gig_pkg.get("price_usd") is not None else 0.0,
        "delivery_days": int(gig_pkg["delivery_days"]) if gig_pkg.get("delivery_days") is not None else 0,
        "revisions": int(gig_pkg["revisions"]) if gig_pkg.get("revisions") is not None else 0,
        "features": features,
        "feature_count": len(features),
        "included_services": included_services
    }

def compute_reviews_summary(reviews_list: List[Dict[str, Any]], gig: Dict[str, Any]) -> Dict[str, Any]:
    ratings = [r.get("rating") for r in reviews_list if r.get("rating") is not None]
    total_reviews = len(ratings)
    
    if total_reviews == 0:
        avg_rating = float(gig.get("avg_rating")) if gig.get("avg_rating") is not None else 0.0
        total_reviews = int(gig.get("total_reviews")) if gig.get("total_reviews") is not None else 0
        pos_pct = 100.0 if avg_rating >= 4.0 else 0.0
        repeat_buyers_val = float(gig.get("repeat_buyer_percent")) if gig.get("repeat_buyer_percent") is not None else 0.0
    else:
        avg_rating = round(sum(ratings) / total_reviews, 2)
        pos_count = sum(1 for r in ratings if r >= 4.0)
        pos_pct = round((pos_count / total_reviews) * 100.0, 2)
        
        names = [r.get("reviewer_name") for r in reviews_list if r.get("reviewer_name")]
        from collections import Counter
        name_counts = Counter(names)
        repeat_count = sum(1 for name, count in name_counts.items() if count > 1)
        repeat_buyers_val = repeat_count if repeat_count > 0 else (float(gig.get("repeat_buyer_percent")) if gig.get("repeat_buyer_percent") is not None else 0.0)

    review_texts = [r.get("review_text") or "" for r in reviews_list if r.get("review_text")]
    review_words = []
    for text in review_texts:
        review_words.extend([w.lower() for w in re.findall(r'\b\w+\b', text) if w.lower() not in STOP_WORDS])
    
    from collections import Counter
    word_counts = Counter(review_words)
    common_keywords = [w for w, c in word_counts.most_common(10)]
    
    strengths = parse_list(gig.get("top_positive_phrases"))
    if not strengths:
        strengths = []
        for r in reviews_list:
            if r.get("rating") == 5 and r.get("review_text"):
                sents = [s.strip() for s in re.split(r'[.!?]+', r["review_text"]) if s.strip()]
                if sents:
                    strengths.append(sents[0])
        strengths = list(set(strengths))[:5]
        
    complaints = parse_list(gig.get("top_negative_phrases"))
    if not complaints:
        complaints = []
        for r in reviews_list:
            if r.get("rating") is not None and r["rating"] <= 3.0 and r.get("review_text"):
                sents = [s.strip() for s in re.split(r'[.!?]+', r["review_text"]) if s.strip()]
                if sents:
                    complaints.append(sents[0])
        complaints = list(set(complaints))[:5]
        
    if not strengths:
        strengths = ["Excellent service quality"]
    if not complaints:
        complaints = ["No significant complaints reported"]
        
    return {
        "average_rating": avg_rating,
        "total_reviews": total_reviews,
        "positive_percentage": pos_pct,
        "repeat_buyers": repeat_buyers_val,
        "common_keywords": common_keywords,
        "strengths": strengths,
        "complaints": complaints
    }


class KnowledgeBuilder:
    """Builds and updates the consolidated gig knowledge records in PostgreSQL."""

    def __init__(self) -> None:
        self.benchmarks_cache: Dict[Tuple[str, str], Dict[str, Any]] = {}
        self.batch_size = 100  # Commit/batch every 100 records as required

    def load_benchmarks(self) -> None:
        """Loads all benchmarks from database and caches them in memory."""
        logger.info("Caching category benchmarks in memory...")
        try:
            all_benchmarks = fetch_all_benchmarks()
            for bench in all_benchmarks:
                # Cache keys are normalized to lowercase trimmed strings
                cat = (bench.get("category") or "").strip().lower()
                subcat = (bench.get("subcategory") or "").strip().lower()
                self.benchmarks_cache[(cat, subcat)] = bench
            logger.info(f"Cached {len(self.benchmarks_cache)} benchmarks.")
        except Exception as e:
            logger.error(f"Failed to cache category benchmarks: {e}", exc_info=True)

    def get_benchmark(self, category: str, subcategory: str) -> Optional[Dict[str, Any]]:
        """
        Finds benchmark in cache, matching by category and subcategory.

        Args:
            category (str): Category string.
            subcategory (str): Subcategory string.

        Returns:
            Optional[Dict[str, Any]]: Benchmark row if found, otherwise None.
        """
        cat_key = (category or "").strip().lower()
        subcat_key = (subcategory or "").strip().lower()

        # Try exact category + subcategory match
        if (cat_key, subcat_key) in self.benchmarks_cache:
            return self.benchmarks_cache[(cat_key, subcat_key)]

        # Try category-only match (with empty subcategory)
        if (cat_key, "") in self.benchmarks_cache:
            return self.benchmarks_cache[(cat_key, "")]

        return None

    def build(self, limit: Optional[int] = None, gig_id: Optional[str] = None) -> Dict[str, int]:
        """
        Runs the entire knowledge build pipeline.
        Consolidates gigs, sellers, packages, extras, reviews, and benchmarks.
        Upserts consolidated JSON into ai.gig_knowledge.

        Args:
            limit (Optional[int]): If provided, only process the first N gigs.
            gig_id (Optional[str]): If provided, only process this specific gig.

        Returns:
            Dict[str, int]: Summary stats with processed, inserted, updated, and failed counts.
        """
        logger.info("Starting Fiverr Gig Knowledge Build pipeline...")
        
        # 1. Load benchmarks
        self.load_benchmarks()

        # 2. Get total gigs count
        total_gigs = get_gig_count()
        
        total_processed = 0
        total_inserted = 0
        total_updated = 0
        total_failed = 0

        # Define loop range and targets based on optional filters
        if gig_id:
            loop_range = [0]
            limit_target = 1
            self.total_target_display = 1
            logger.info(f"Targeting specific gig_id: {gig_id}")
        else:
            limit_target = limit if limit is not None else total_gigs
            loop_range = list(range(0, limit_target, self.batch_size))
            self.total_target_display = limit_target
            logger.info(f"Targeting total gigs to process: {self.total_target_display} (Total in database: {total_gigs})")

        if total_gigs == 0 and not gig_id:
            logger.info("No gigs found to process. Execution finished.")
            return {
                "processed": 0,
                "inserted": 0,
                "updated": 0,
                "failed": 0
            }

        # 3. Batch loop
        for offset in loop_range:
            logger.info(f"Fetching gig batch (offset: {offset}, limit: {self.batch_size})...")
            gigs_batch = []
            try:
                if gig_id:
                    query = """
                        SELECT gig_id, fiverr_gig_id, gig_url, seller_id, title, description_full, category, subcategory, tags,
                               faq_pairs, faq_count, orders_in_queue, total_reviews, avg_rating, repeat_buyer_percent, 
                               top_positive_phrases, top_negative_phrases, title_keyword_list, search_keyword, niche_tag, raw_json
                        FROM public.gigs 
                        WHERE gig_id = %s;
                    """
                    gig_record = db_client.fetch_one(query, (gig_id,))
                    gigs_batch = [gig_record] if gig_record else []
                    # Update target display dynamically to 1 or 0
                    self.total_target_display = len(gigs_batch)
                else:
                    current_batch_limit = min(self.batch_size, limit_target - offset)
                    gigs_batch = fetch_gigs_paginated(current_batch_limit, offset)

                if not gigs_batch:
                    break

                # Extract IDs for batch queries
                gig_ids = [str(gig["gig_id"]) for gig in gigs_batch]
                seller_ids = list({str(gig["seller_id"]) for gig in gigs_batch if gig.get("seller_id")})

                # Batch fetch related data from other tables to prevent N+1 queries
                sellers_map = fetch_sellers_for_batch(seller_ids)
                packages_map = fetch_packages_for_batch(gig_ids)
                extras_map = fetch_extras_for_batch(gig_ids)
                reviews_map = fetch_reviews_for_batch(gig_ids)

                # Check which knowledge records already exist in this batch to log accurate metrics
                existing_gig_ids = set()
                existing_gig_ids = set()
                existing_knowledge_map = {}
                try:
                    existing_rows = db_client.fetch_all(CHECK_EXISTING_KNOWLEDGE_QUERY, (gig_ids,))
                    existing_gig_ids = {str(row["gig_id"]) for row in existing_rows}
                    existing_knowledge_map = {str(row["gig_id"]): row["knowledge_json"] for row in existing_rows}
                except Exception as check_err:
                    logger.warning(f"Could not pre-fetch existing knowledge records for statistics: {check_err}")

                # Build knowledge documents & upsert parameters
                batch_records_params = []
                batch_inserted = 0
                batch_updated = 0

                for gig in gigs_batch:
                    g_id_str = str(gig["gig_id"])
                    s_id_str = str(gig["seller_id"]) if gig.get("seller_id") else None

                    # Gather matching items from batch mappings
                    seller = sellers_map.get(s_id_str) if s_id_str else None
                    packages = packages_map.get(g_id_str, [])
                    extras = extras_map.get(g_id_str, [])
                    reviews = reviews_map.get(g_id_str, [])
                    benchmark = self.get_benchmark(gig.get("category", ""), gig.get("subcategory", ""))

                    # Extract metadata from raw_json
                    raw_json_data = {}
                    if gig.get("raw_json"):
                        rj = gig["raw_json"]
                        if isinstance(rj, str):
                            try:
                                rj = json.loads(rj)
                            except:
                                rj = {}
                        if isinstance(rj, dict):
                            raw_json_data = rj

                    metadata_list = raw_json_data.get("metadata") or []
                    desc_text = gig.get("description_full") or ""
                    tags_list = parse_list(gig.get("tags"))

                    # Extract lists using heuristics
                    platforms_list = extract_platforms(gig, desc_text, tags_list, metadata_list)
                    technologies_list = extract_technologies(gig, desc_text, tags_list, packages, metadata_list)
                    industries_list = extract_industries(gig, desc_text, tags_list, metadata_list)
                    services_list = extract_services(gig, desc_text, packages)
                    benefits_list = extract_benefits(gig, desc_text)
                    cta_list = extract_call_to_actions(gig, desc_text)

                    # Text analyses
                    title_analysis = compute_text_analysis(gig.get("title") or "")
                    description_analysis = compute_text_analysis(desc_text)
                    description_analysis["readability"] = calculate_readability_score(desc_text)

                    # SEO analysis
                    search_keyword = gig.get("search_keyword") or ""
                    search_kw_clean = search_keyword.strip().lower()
                    if not search_kw_clean:
                        niche = gig.get("niche_tag") or ""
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
                        keyword_in_title = search_kw_clean in (gig.get("title") or "").lower()
                        keyword_in_description = search_kw_clean in desc_text.lower()
                        keyword_in_tags = search_kw_clean in [t.lower() for t in tags_list] or any(search_kw_clean in t.lower() for t in tags_list)

                        target_tokens = [t for t in re.findall(r'\b\w+\b', search_kw_clean) if t not in STOP_WORDS]
                        if target_tokens:
                            title_tokens = set(re.findall(r'\b\w+\b', (gig.get("title") or "").lower()))
                            desc_tokens = set(re.findall(r'\b\w+\b', desc_text.lower()))

                            matched_title = sum(1 for t in target_tokens if t in title_tokens)
                            title_keyword_coverage = round(matched_title / len(target_tokens), 4)

                            matched_desc = sum(1 for t in target_tokens if t in desc_tokens)
                            description_keyword_coverage = round(matched_desc / len(target_tokens), 4)

                    seo_analysis = {
                        "title_length": len(gig.get("title") or ""),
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
                        "views": 0,
                        "orders_in_queue": int(gig["orders_in_queue"]) if gig.get("orders_in_queue") is not None else 0,
                        "reviews_count": int(gig["total_reviews"]) if gig.get("total_reviews") is not None else 0,
                        "rating": float(gig["avg_rating"]) if gig.get("avg_rating") is not None else 0.0,
                        "favorites": 0
                    }

                    # Schema: gig
                    gig_data = {
                        "gig_id": g_id_str,
                        "title": gig.get("title") or "",
                        "category": gig.get("category") or "",
                        "subcategory": gig.get("subcategory") or "",
                        "description": desc_text,
                        "tags": tags_list,
                        "faqs": gig.get("faq_pairs") or [],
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

                    # Schema: seller
                    seller_data = {
                        "profile": {
                            "seller_id": "",
                            "username": "",
                            "display_name": "",
                            "country": "",
                            "level": "",
                            "member_since": "",
                            "response_time": "",
                            "hourly_rate": "",
                            "description": ""
                        },
                        "skills": [],
                        "languages": [],
                        "achievements": [],
                        "education": [],
                        "performance": {
                            "rating": 0,
                            "reviews": 0,
                            "orders_completed": 0,
                            "repeat_buyers": 0
                        }
                    }

                    if seller:
                        resp_time_str = ""
                        if seller.get("response_time_hours") is not None:
                            resp_time_str = f"{seller['response_time_hours']} hours"
                        elif raw_json_data.get("seller_response_time"):
                            resp_time_str = str(raw_json_data["seller_response_time"])

                        hourly_rate_str = ""
                        if raw_json_data.get("seller_hourly_rate"):
                            hourly_rate_str = str(raw_json_data["seller_hourly_rate"])

                        orders_completed_val = 0
                        if raw_json_data.get("seller_orders_completed") is not None:
                            orders_completed_val = int(raw_json_data["seller_orders_completed"])

                        repeat_buyers_val = 0.0
                        if gig.get("repeat_buyer_percent") is not None:
                            repeat_buyers_val = float(gig["repeat_buyer_percent"])

                        seller_data = {
                            "profile": {
                                "seller_id": str(seller["seller_id"]),
                                "username": seller.get("seller_username") or "",
                                "display_name": seller.get("seller_display_name") or "",
                                "country": seller.get("country") or "",
                                "level": seller.get("seller_level") or "",
                                "member_since": str(seller.get("member_since_year")) if seller.get("member_since_year") else "",
                                "response_time": resp_time_str,
                                "hourly_rate": hourly_rate_str,
                                "description": seller.get("bio_text") or raw_json_data.get("seller_description") or ""
                            },
                            "skills": parse_list(seller.get("skills")),
                            "languages": parse_list(seller.get("languages")),
                            "achievements": parse_list(seller.get("certifications")),
                            "education": parse_list(seller.get("education")),
                            "performance": {
                                "rating": float(seller["avg_rating_profile"]) if seller.get("avg_rating_profile") is not None else 0.0,
                                "reviews": int(seller["total_reviews_on_profile"]) if seller.get("total_reviews_on_profile") is not None else 0,
                                "orders_completed": orders_completed_val,
                                "repeat_buyers": repeat_buyers_val
                            }
                        }

                    # Schema: packages
                    pkg_basic = {}
                    pkg_standard = {}
                    pkg_premium = {}
                    raw_json_pkgs = raw_json_data.get("packages")

                    for pkg in packages:
                        parsed_pkg = parse_package_details(pkg, raw_json_pkgs)
                        tier = (pkg.get("tier") or "").strip().lower()
                        if tier == "basic":
                            pkg_basic = parsed_pkg
                        elif tier == "standard":
                            pkg_standard = parsed_pkg
                        elif tier in ["premium", "pro"]:
                            pkg_premium = parsed_pkg

                    # Compute packages summary
                    prices = [p.get("price") for p in [pkg_basic, pkg_standard, pkg_premium] if p and p.get("price") is not None]
                    deliveries = [p.get("delivery_days") for p in [pkg_basic, pkg_standard, pkg_premium] if p and p.get("delivery_days") is not None]
                    all_features = []
                    feats_lists = []
                    for p in [pkg_basic, pkg_standard, pkg_premium]:
                        if p and p.get("features"):
                            all_features.extend(p["features"])
                            feats_lists.append(set(p["features"]))
                    all_features = list(sorted(set(all_features)))
                    common_features = list(set.intersection(*feats_lists)) if feats_lists else []

                    lowest_price = min(prices) if prices else 0.0
                    highest_price = max(prices) if prices else 0.0
                    average_price = round(sum(prices) / len(prices), 2) if prices else 0.0
                    average_delivery = round(sum(deliveries) / len(deliveries), 2) if deliveries else 0.0

                    pkg_summary = {
                        "lowest_price": lowest_price,
                        "highest_price": highest_price,
                        "average_price": average_price,
                        "average_delivery": average_delivery,
                        "total_packages": sum(1 for p in [pkg_basic, pkg_standard, pkg_premium] if p),
                        "common_features": common_features
                    }

                    packages_data = {
                        "summary": pkg_summary,
                        "basic": pkg_basic,
                        "standard": pkg_standard,
                        "premium": pkg_premium
                    }

                    # Schema: extras
                    extras_list = []
                    raw_json_extras = raw_json_data.get("extras")
                    for ext in extras:
                        price = float(ext["extra_price_usd"]) if ext.get("extra_price_usd") is not None else 0.0
                        extras_list.append({
                            "name": ext.get("extra_name") or "",
                            "price": price,
                            "delivery": extract_extra_delivery_days(ext.get("extra_name") or "", price, raw_json_extras)
                        })

                    extras_data = {
                        "total_extras": len(extras_list),
                        "names": [e["name"] for e in extras_list],
                        "prices": [e["price"] for e in extras_list],
                        "delivery": [e["delivery"] for e in extras_list]
                    }

                    # Schema: reviews
                    reviews_list = []
                    for rev in reviews:
                        reviews_list.append({
                            "reviewer_name": rev.get("reviewer_name") or "",
                            "rating": float(rev["rating"]) if rev.get("rating") is not None else 0.0,
                            "review_text": rev.get("review_text") or "",
                            "review_date": str(rev["review_date"]) if rev.get("review_date") else "",
                            "seller_response": rev.get("seller_response_text") or ""
                        })

                    reviews_summary = compute_reviews_summary(reviews_list, gig)
                    reviews_data = {
                        "summary": reviews_summary,
                        "recent_reviews": reviews_list
                    }

                    # Schema: benchmark
                    benchmark_data = {
                        "average_price": 0.0,
                        "average_rating": 0.0,
                        "common_tags": [],
                        "category_average": 0.0,
                        "category_rating": 0.0,
                        "top_features": []
                    }
                    if benchmark:
                        benchmark_data = {
                            "average_price": float(benchmark["top10_avg_price_basic"]) if benchmark.get("top10_avg_price_basic") is not None else 0.0,
                            "average_rating": float(benchmark["top10_avg_rating"]) if benchmark.get("top10_avg_rating") is not None else 0.0,
                            "common_tags": parse_list(benchmark.get("top10_common_tags")),
                            "category_average": float(benchmark["top10_avg_price_basic"]) if benchmark.get("top10_avg_price_basic") is not None else 0.0,
                            "category_rating": float(benchmark["top10_avg_rating"]) if benchmark.get("top10_avg_rating") is not None else 0.0,
                            "top_features": parse_list(benchmark.get("top10_title_patterns"))
                        }

                    # embedding_metadata timing preservation
                    existing_knowledge = existing_knowledge_map.get(g_id_str)
                    created_at_time = datetime.now().isoformat()
                    if existing_knowledge:
                        if isinstance(existing_knowledge, str):
                            try:
                                existing_knowledge = json.loads(existing_knowledge)
                            except:
                                pass
                        if isinstance(existing_knowledge, dict):
                            old_created = existing_knowledge.get("embedding_metadata", {}).get("created_at")
                            if old_created:
                                created_at_time = old_created

                    embedding_metadata = {
                        "embedding_version": "v2",
                        "serializer_version": "v2",
                        "created_at": created_at_time,
                        "updated_at": datetime.now().isoformat()
                    }

                    # Build required unified structure
                    knowledge_json = {
                        "gig": gig_data,
                        "seller": seller_data,
                        "packages": packages_data,
                        "extras": extras_data,
                        "reviews": reviews_data,
                        "benchmark": benchmark_data,
                        "embedding_metadata": embedding_metadata
                    }

                    # Build embedding text and append
                    embedding_text = serialize_to_text(knowledge_json)
                    knowledge_json["embedding_text"] = embedding_text

                    # Prep parameters for database insert
                    knowledge_id = str(uuid.uuid4())
                    json_str = safe_json_dumps(knowledge_json)

                    batch_records_params.append((
                        knowledge_id,
                        g_id_str,
                        s_id_str,
                        gig_data["category"],
                        gig_data["subcategory"],
                        json_str
                    ))

                    if g_id_str in existing_gig_ids:
                        batch_updated += 1
                    else:
                        batch_inserted += 1

                # Execute batch inside transaction block
                try:
                    db_client.execute_many(UPSERT_KNOWLEDGE_QUERY, batch_records_params)
                    
                    total_inserted += batch_inserted
                    total_updated += batch_updated
                    total_processed += len(gigs_batch)
                    
                    if total_processed % 1000 == 0 or total_processed == self.total_target_display:
                        logger.info(
                            f"Processing Gig {total_processed} / {self.total_target_display} - "
                            f"Batch Stats -> Inserted: {batch_inserted}, Updated: {batch_updated}, Failed: 0 | "
                            f"Total Stats -> Inserted: {total_inserted}, Updated: {total_updated}, Failed: {total_failed}"
                        )
                except Exception as batch_exec_err:
                    # Rollback occurs automatically in the postgres execute_many transaction context
                    logger.error(
                        f"Database upsert failed for batch at offset {offset}. Transaction rolled back. "
                        f"Error: {batch_exec_err}",
                        exc_info=True
                    )
                    batch_failed = len(gigs_batch)
                    total_failed += batch_failed
                    total_processed += batch_failed
                    
                    if total_processed % 1000 == 0 or total_processed == self.total_target_display:
                        logger.info(
                            f"Processing Gig {total_processed} / {self.total_target_display} - "
                            f"Batch Stats -> Inserted: 0, Updated: 0, Failed: {batch_failed} | "
                            f"Total Stats -> Inserted: {total_inserted}, Updated: {total_updated}, Failed: {total_failed}"
                        )

            except Exception as batch_prep_err:
                logger.error(f"Failed preparing gig batch at offset {offset}. Error: {batch_prep_err}", exc_info=True)
                batch_len = len(gigs_batch) if gigs_batch else min(self.batch_size, limit_target - offset)
                total_failed += batch_len
                total_processed += batch_len

        logger.info(
            f"Knowledge Builder Completed. "
            f"Total Processed: {total_processed}, Inserted: {total_inserted}, "
            f"Updated: {total_updated}, Failed: {total_failed}"
        )

        return {
            "processed": total_processed,
            "inserted": total_inserted,
            "updated": total_updated,
            "failed": total_failed
        }
