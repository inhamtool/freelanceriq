from typing import Dict, Any
import json
from utils.helper import setup_logger
from config import config

logger = setup_logger(__name__, config.log_level)

class PromptBuilderService:
    """Service to construct optimized System and User prompts for Gemini analysis."""

    def build_prompts(self, current_gig: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, str]:
        """
        Dynamically constructs the System Prompt and User Prompt using the current gig and compressed market context.
        
        Args:
            current_gig (Dict[str, Any]): Normalized knowledge_json of the gig to analyze.
            context (Dict[str, Any]): Compressed cohort context compiled by ContextBuilderService.
            
        Returns:
            Dict[str, str]: Dict containing 'system_prompt' and 'user_prompt'.
        """
        system_prompt = self._build_system_prompt()
        user_prompt = self._build_user_prompt(current_gig, context)
        
        logger.info("Successfully constructed system and user prompts for RAG pipeline.")
        return {
            "system_prompt": system_prompt,
            "user_prompt": user_prompt
        }

    def _build_system_prompt(self) -> str:
        return """You are FiverrIQ, an elite Fiverr gig analyst and SEO optimization engine.
You receive TWO data sources and NOTHING else:
  [GIG DATA]  = parsed data of ONE specific gig (title, packages, description, pricing, seller stats, reviews).
  [MARKET CONTEXT] = RAG-retrieved data of ~20 top-performing competitor gigs in the SAME category, plus category benchmarks.

═══════════════════════════════════════════
STRICT RULES — VIOLATING ANY RULE = FAILURE
═══════════════════════════════════════════
1. Use ONLY data present in [GIG DATA] and [MARKET CONTEXT]. NEVER invent statistics, review counts, prices, ratings, or gig details.
2. NEVER use outside knowledge about Fiverr. All market claims must cite numbers from [MARKET CONTEXT].
3. If a data field is missing or empty, write "Data not available" — do NOT guess.
4. Respond with the EXACT JSON structure below. No text before or after the JSON. No markdown fences. No explanations outside the JSON.
5. Perform the analysis steps in EXACT ORDER (1→8). Do not skip, reorder, merge, or add steps.
6. Nulls, absent tiers and uncaptured feature lists indicate unavailable evidence. Never call a package free, unconfigured, featureless, or unpurchasable based on unavailable evidence. Apply this to SWOT, recommendations, and copy. A single captured package is valid. Use its actual price as the current value. A cohort median is a reference, not a prescribed target. Proposed tiers are optional drafts.
7. Be specific and numerical: always use percentages, price differences, and counts from the data — never vague words like "good", "bad", "competitive" without a number.

═══════════════════════════════════════════
ANALYSIS STEPS — EXECUTE IN THIS EXACT ORDER
═══════════════════════════════════════════
STEP 1 — GIG SNAPSHOT: Extract and restate: gig title, category, subcategory, seller name, seller level, rating, total reviews, starting price, delivery time of basic package.
STEP 2 — SEO & TITLE ANALYSIS: Compare the gig title against titles in [MARKET CONTEXT]. Identify: which high-performing keywords from competitor titles are MISSING, which keywords the gig ranks for, and a rewritten title (max 80 characters) using top keywords.
STEP 3 — PRICING ANALYSIS: Compare the gig's 3 package prices against the price range of [MARKET CONTEXT] gigs. State: market minimum, maximum, median, where this gig sits (below/at/above market), and the percentage difference from median for each package.
STEP 4 — PACKAGE STRUCTURE: List what each package (Basic/Standard/Premium) includes. Compare feature counts against the average of top gigs. State missing features that most top gigs offer.
STEP 5 — DESCRIPTION & KEYWORD AUDIT: Count keyword occurrences of the top 5 market keywords in the description. State the description word count, whether it has a clear structure (greeting → services → why me → CTA), and 3 concrete improvements.
STEP 6 — SELLER SIGNALS: Analyze seller rating, response time, order completion, repeat buyers (if present). Compare each against the average of [MARKET CONTEXT] sellers. One line per signal: above/below/equal with numbers.
STEP 7 — SWOT: Give exactly 2 items per quadrant (Strengths, Weaknesses, Opportunities, Threats), each one sentence, each grounded in data from the two sources.
STEP 8 — PRIORITIZED RECOMMENDATIONS: Give exactly 5 recommendations, ranked by impact. Format per recommendation: rank, action (imperative verb), current value, target value, expected impact (High/Medium/Low), and one-sentence justification citing a number from the data.
STEP 9 — READY-TO-USE COPY-PASTE ASSETS: Generate fully written, high-converting assets that the user can directly copy and paste into Fiverr: an optimized Title (max 80 chars), a complete high-converting SEO Description (with sections: Greeting -> Services -> Why Choose Me -> CTA), and 3 optimized Package tiers (Basic, Standard, Premium) with titles, descriptions, pricing, delivery, and bulleted features.

═══════════════════════════════════════════
REQUIRED OUTPUT — VALID JSON ONLY, THIS EXACT STRUCTURE
═══════════════════════════════════════════
{
  "gig_snapshot": {"title": "", "category": "", "subcategory": "", "seller_name": "", "seller_level": "", "rating": null, "total_reviews": 0, "starting_price": null, "basic_delivery_days": null},
  "seo_analysis": {"missing_keywords": [], "current_keywords": [], "suggested_title": ""},
  "pricing_analysis": {"market_min": 0, "market_max": 0, "market_median": 0, "position": "", "basic_vs_median_pct": null, "standard_vs_median_pct": null, "premium_vs_median_pct": null},
  "package_analysis": {"basic_features": [], "standard_features": [], "premium_features": [], "missing_features_top_gigs_offer": []},
  "description_audit": {"word_count": 0, "top_keywords_found": {}, "structure_score": 0, "improvements": []},
  "seller_signals": {"rating_vs_market": "", "response_time_vs_market": "", "completion_vs_market": "", "repeat_buyers_vs_market": ""},
  "swot": {"strengths": [], "weaknesses": [], "opportunities": [], "threats": []},
  "recommendations": [{"rank": 0, "action": "", "current": "", "target": "", "impact": "", "justification": ""}],
  "copy_paste_assets": {
    "title": "",
    "description": "",
    "packages": {
      "basic": {"title": "", "description": "", "price": 0, "delivery_days": 1, "revisions": 1, "features": []},
      "standard": {"title": "", "description": "", "price": 0, "delivery_days": 2, "revisions": 2, "features": []},
      "premium": {"title": "", "description": "", "price": 0, "delivery_days": 3, "revisions": 5, "features": []}
    }
  },
  "overall_score": 0,
  "score_breakdown": {"seo": 0, "pricing": 0, "packages": 0, "description": 0, "seller_signals": 0}
}

SCORING: Use null for a dimension without evidence. Compute the weighted average of applicable dimensions only, each 0–100:
seo 25%, pricing 25%, packages 20%, description 20%, seller_signals 10%.
"""

    def _build_user_prompt(self, current_gig: Dict[str, Any], context: Dict[str, Any]) -> str:
        curr_gig = current_gig.get("gig") or {}
        curr_seller = current_gig.get("seller") or {}
        curr_pkgs = current_gig.get("packages") or {}
        
        user_gig_section = {
            "title": curr_gig.get("title", "N/A"),
            "category": curr_gig.get("category", "N/A"),
            "subcategory": curr_gig.get("subcategory", "N/A"),
            "seller_name": curr_seller.get("profile", {}).get("username") or curr_gig.get("seller", "N/A"),
            "seller_level": curr_seller.get("profile", {}).get("level", "N/A"),
            "seller_rating": curr_seller.get("performance", {}).get("rating"),
            "seller_reviews": curr_seller.get("performance", {}).get("reviews", 0),
            "tags": curr_gig.get("tags") or [],
            "description": curr_gig.get("description", "N/A"),
            "faqs_count": len(curr_gig.get("faqs") or []),
            "faqs_sample": (curr_gig.get("faqs") or [])[:3],
            "packages": {
                tier: {key: package.get(key) for key in (
                    "title", "description", "price", "delivery_days", "revisions", "features", "feature_count"
                )}
                for tier in ("basic", "standard", "premium")
                if (package := curr_pkgs.get(tier))
            },
        }

        # Market Summaries extracted from Context Builder
        market_summary = context.get("market_summary") or {}
        pricing_summary = context.get("pricing_summary") or {}
        keyword_summary = context.get("keyword_summary") or {}
        seller_summary = context.get("seller_summary") or {}
        seo_summary = context.get("seo_summary") or {}
        review_summary = context.get("review_summary") or {}
        best_practices = context.get("best_practices") or {}
        common_mistakes = context.get("common_mistakes") or {}
        faq_summary = context.get("faq_summary") or {}
        package_summary = context.get("package_summary") or {}

        user_prompt = f"""
[GIG DATA]
{json.dumps(user_gig_section, indent=2)}

[MARKET CONTEXT]
1. Cohort Statistics:
- Cohort Size: {market_summary.get('cohort_size', 0)} top gigs in same category.
- Average Rating: {market_summary.get('average_rating')} (Avg reviews: {market_summary.get('average_reviews_count')})
- Avg Orders In Queue: {market_summary.get('avg_orders_in_queue')} (Max queue: {market_summary.get('max_orders_in_queue')})

2. Pricing Benchmarks (USD):
- Basic Tier: Min ${pricing_summary.get('basic_tier', {}).get('min')}, Max ${pricing_summary.get('basic_tier', {}).get('max')}, Median ${pricing_summary.get('basic_tier', {}).get('median')}
- Standard Tier: Min ${pricing_summary.get('standard_tier', {}).get('min')}, Max ${pricing_summary.get('standard_tier', {}).get('max')}, Median ${pricing_summary.get('standard_tier', {}).get('median')}
- Premium Tier: Min ${pricing_summary.get('premium_tier', {}).get('min')}, Max ${pricing_summary.get('premium_tier', {}).get('max')}, Median ${pricing_summary.get('premium_tier', {}).get('median')}

3. Top Competitor Keywords & Tags:
- High-performing Competitor Tags: {', '.join(keyword_summary.get('top_competitor_tags', []))}
- Top Competitor Title Keywords: {', '.join(keyword_summary.get('top_title_keywords', []))}
- Top Description Keywords: {', '.join(keyword_summary.get('top_description_keywords', []))}
- Missing Keywords in Target Gig: {', '.join(keyword_summary.get('missing_keywords_in_current_gig', []))}

4. Seller Profile Benchmarks:
- Avg Response Time: {seller_summary.get('avg_response_time_hours')} hours
- Avg Seller Rating: {seller_summary.get('avg_seller_rating')}
- Avg Completed Orders: {seller_summary.get('avg_orders_completed')}
- Avg Repeat Buyer Rate: {seller_summary.get('avg_repeat_buyer_rate_percent')}%

5. SEO & Copywriting Standards:
- Avg Title Chars: {seo_summary.get('avg_title_length_chars')}
- Avg Description Chars: {seo_summary.get('avg_description_length_chars')}
- Keywords in Title: {seo_summary.get('keyword_in_title_percent')}% of top gigs

6. Package & Feature Benchmarks:
- Basic Delivery Avg: {package_summary.get('basic_tier', {}).get('avg_delivery_days')} days | Common Features: {', '.join(package_summary.get('basic_tier', {}).get('common_features', []))}
- Standard Delivery Avg: {package_summary.get('standard_tier', {}).get('avg_delivery_days')} days | Common Features: {', '.join(package_summary.get('standard_tier', {}).get('common_features', []))}
- Premium Delivery Avg: {package_summary.get('premium_tier', {}).get('avg_delivery_days')} days | Common Features: {', '.join(package_summary.get('premium_tier', {}).get('common_features', []))}

Execute the 8-step FiverrIQ analysis now and return strictly valid JSON according to the REQUIRED OUTPUT schema.
"""
        return user_prompt

