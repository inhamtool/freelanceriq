from statistics import median
from typing import List, Dict, Any
from collections import Counter
import re
from utils.helper import setup_logger
from config import config
from services.vector_search import SimilarGig

logger = setup_logger(__name__, config.log_level)

class ContextBuilderService:
    """Service to aggregate competitor cohort insights and build a compressed market RAG context."""

    def build_context(self, current_gig: Dict[str, Any], competitors: List[SimilarGig]) -> Dict[str, Any]:
        """
        Processes the current gig and competitor gigs to construct a highly compressed,
        token-optimized intelligence context.
        
        Args:
            current_gig (Dict[str, Any]): The current gig details in normalized knowledge_json format.
            competitors (List[SimilarGig]): List of similar competitor gigs retrieved from VectorSearchService.
            
        Returns:
            Dict[str, Any]: Structured 10-key compressed AI context.
        """
        if not competitors:
            logger.warning("No competitors provided to build context. Returning empty summaries.")
            return self._empty_context()

        # Unpack knowledge dicts
        comp_knowledges = [comp.knowledge_json for comp in competitors]

        # Extract current gig texts for missing-keyword checks
        curr_gig_data = current_gig.get("gig") or {}
        curr_title = (curr_gig_data.get("title") or "").lower()
        curr_desc = (curr_gig_data.get("description") or "").lower()
        curr_tags = [t.lower() for t in curr_gig_data.get("tags") or []]

        # 1. Market Summary
        market_summary = self._build_market_summary(comp_knowledges)

        # 2. Pricing Summary
        pricing_summary = self._build_pricing_summary(comp_knowledges)

        # 3. Keyword Summary
        keyword_summary = self._build_keyword_summary(comp_knowledges, curr_title, curr_desc, curr_tags)

        # 4. Seller Summary
        seller_summary = self._build_seller_summary(comp_knowledges)

        # 5. SEO Summary
        seo_summary = self._build_seo_summary(comp_knowledges)

        # 6. Review Summary
        review_summary = self._build_review_summary(comp_knowledges)

        # 7. Best Practices
        best_practices = self._build_best_practices(comp_knowledges)

        # 8. Common Mistakes
        common_mistakes = self._build_common_mistakes(comp_knowledges)

        # 9. FAQ Summary
        faq_summary = self._build_faq_summary(comp_knowledges)

        # 10. Package Summary
        package_summary = self._build_package_summary(comp_knowledges)

        compressed_context = {
            "market_summary": market_summary,
            "pricing_summary": pricing_summary,
            "keyword_summary": keyword_summary,
            "seller_summary": seller_summary,
            "seo_summary": seo_summary,
            "review_summary": review_summary,
            "best_practices": best_practices,
            "common_mistakes": common_mistakes,
            "faq_summary": faq_summary,
            "package_summary": package_summary
        }

        logger.info("Successfully completed building compressed market context.")
        return compressed_context

    def _build_market_summary(self, cohorts: List[Dict[str, Any]]) -> Dict[str, Any]:
        ratings = []
        reviews_counts = []
        queues = []
        categories = set()
        subcategories = set()
        platforms = []
        technologies = []
        industries = []

        for c in cohorts:
            gig = c.get("gig") or {}
            stats = gig.get("statistics") or {}
            
            if stats.get("rating") is not None:
                ratings.append(float(stats["rating"]))
            if stats.get("reviews_count") is not None:
                reviews_counts.append(int(stats["reviews_count"]))
            if stats.get("orders_in_queue") is not None:
                queues.append(int(stats["orders_in_queue"]))
                
            if gig.get("category"):
                categories.add(gig["category"])
            if gig.get("subcategory"):
                subcategories.add(gig["subcategory"])
                
            platforms.extend(gig.get("platforms") or [])
            technologies.extend(gig.get("technologies") or [])
            industries.extend(gig.get("industries") or [])

        return {
            "cohort_size": len(cohorts),
            "average_rating": round(sum(ratings) / len(ratings), 2) if ratings else 5.0,
            "average_reviews_count": round(sum(reviews_counts) / len(reviews_counts), 1) if reviews_counts else 0,
            "avg_orders_in_queue": round(sum(queues) / len(queues), 1) if queues else 0,
            "max_orders_in_queue": max(queues) if queues else 0,
            "dominant_categories": list(categories),
            "dominant_subcategories": list(subcategories),
            "common_platforms": [item[0] for item in Counter(platforms).most_common(5)],
            "common_technologies": [item[0] for item in Counter(technologies).most_common(8)],
            "common_industries": [item[0] for item in Counter(industries).most_common(5)]
        }

    def _build_pricing_summary(self, cohorts: List[Dict[str, Any]]) -> Dict[str, Any]:
        basic_prices = []
        standard_prices = []
        premium_prices = []
        lowest_prices = []
        highest_prices = []
        avg_prices = []
        extra_prices = []

        for c in cohorts:
            pkgs = c.get("packages") or {}
            pkg_sum = pkgs.get("summary") or {}
            
            # Extract package prices
            for tier, lst in [("basic", basic_prices), ("standard", standard_prices), ("premium", premium_prices)]:
                p_val = pkgs.get(tier, {}).get("price")
                if p_val is not None and float(p_val) > 0:
                    lst.append(float(p_val))
            
            if pkg_sum.get("lowest_price") is not None:
                lowest_prices.append(float(pkg_sum["lowest_price"]))
            if pkg_sum.get("highest_price") is not None:
                highest_prices.append(float(pkg_sum["highest_price"]))
            if pkg_sum.get("average_price") is not None:
                avg_prices.append(float(pkg_sum["average_price"]))

            extras = c.get("extras") or {}
            for price in extras.get("prices") or []:
                if price is not None and float(price) > 0:
                    extra_prices.append(float(price))

        return {
            "basic_tier": {
                "min": min(basic_prices) if basic_prices else 0.0,
                "max": max(basic_prices) if basic_prices else 0.0,
                "median": median(basic_prices) if basic_prices else None,
                "avg": round(sum(basic_prices) / len(basic_prices), 2) if basic_prices else 0.0
            },
            "standard_tier": {
                "min": min(standard_prices) if standard_prices else 0.0,
                "max": max(standard_prices) if standard_prices else 0.0,
                "median": median(standard_prices) if standard_prices else None,
                "avg": round(sum(standard_prices) / len(standard_prices), 2) if standard_prices else 0.0
            },
            "premium_tier": {
                "min": min(premium_prices) if premium_prices else 0.0,
                "max": max(premium_prices) if premium_prices else 0.0,
                "median": median(premium_prices) if premium_prices else None,
                "avg": round(sum(premium_prices) / len(premium_prices), 2) if premium_prices else 0.0
            },
            "market_averages": {
                "avg_lowest_price": round(sum(lowest_prices) / len(lowest_prices), 2) if lowest_prices else 0.0,
                "avg_highest_price": round(sum(highest_prices) / len(highest_prices), 2) if highest_prices else 0.0,
                "avg_package_average": round(sum(avg_prices) / len(avg_prices), 2) if avg_prices else 0.0,
                "avg_extra_price": round(sum(extra_prices) / len(extra_prices), 2) if extra_prices else 0.0
            }
        }

    def _build_keyword_summary(
        self,
        cohorts: List[Dict[str, Any]],
        curr_title: str,
        curr_desc: str,
        curr_tags: List[str]
    ) -> Dict[str, Any]:
        tags = []
        title_keywords = []
        desc_keywords = []

        for c in cohorts:
            gig = c.get("gig") or {}
            tags.extend(gig.get("tags") or [])
            title_keywords.extend(gig.get("title_analysis", {}).get("top_keywords") or [])
            desc_keywords.extend(gig.get("description_analysis", {}).get("top_keywords") or [])

        # Count frequencies
        top_tags = [item[0] for item in Counter(tags).most_common(12)]
        top_titles = [item[0] for item in Counter(title_keywords).most_common(15)]
        top_descs = [item[0] for item in Counter(desc_keywords).most_common(15)]

        # Find missing keywords: words appearing in competitor titles/tags but missing in current gig
        missing_keywords = []
        competitor_common_keywords = set(top_tags[:6] + top_titles[:8])
        for kw in competitor_common_keywords:
            kw_clean = kw.lower().strip()
            if not kw_clean:
                continue
            if kw_clean not in curr_title and kw_clean not in curr_desc and kw_clean not in curr_tags:
                missing_keywords.append(kw_clean)

        return {
            "top_competitor_tags": top_tags,
            "top_title_keywords": top_titles,
            "top_description_keywords": top_descs,
            "missing_keywords_in_current_gig": missing_keywords
        }

    def _build_seller_summary(self, cohorts: List[Dict[str, Any]]) -> Dict[str, Any]:
        levels = []
        countries = []
        response_times = []
        seller_ratings = []
        orders_completed = []
        repeat_buyer_rates = []
        skills = []

        for c in cohorts:
            seller = c.get("seller") or {}
            prof = seller.get("profile") or {}
            perf = seller.get("performance") or {}
            
            if prof.get("level"):
                levels.append(prof["level"])
            if prof.get("country"):
                countries.append(prof["country"])
                
            # Parse response time (e.g. "2 hours" -> 2)
            rt = prof.get("response_time") or ""
            match = re.search(r'(\d+)', rt)
            if match:
                response_times.append(int(match.group(1)))

            if perf.get("rating") is not None:
                seller_ratings.append(float(perf["rating"]))
            if perf.get("orders_completed") is not None and perf["orders_completed"] > 0:
                orders_completed.append(int(perf["orders_completed"]))
            if perf.get("repeat_buyers") is not None:
                repeat_buyer_rates.append(float(perf["repeat_buyers"]))
                
            skills.extend(seller.get("skills") or [])

        level_dist = dict(Counter(levels))
        country_dist = [item[0] for item in Counter(countries).most_common(5)]
        top_skills = [item[0] for item in Counter(skills).most_common(8)]

        return {
            "level_distribution": level_dist,
            "top_countries": country_dist,
            "avg_response_time_hours": round(sum(response_times) / len(response_times), 1) if response_times else 0,
            "avg_seller_rating": round(sum(seller_ratings) / len(seller_ratings), 2) if seller_ratings else 5.0,
            "avg_orders_completed": int(sum(orders_completed) / len(orders_completed)) if orders_completed else 0,
            "avg_repeat_buyer_rate_percent": round(sum(repeat_buyer_rates) / len(repeat_buyer_rates), 2) if repeat_buyer_rates else 0.0,
            "common_seller_skills": top_skills
        }

    def _build_seo_summary(self, cohorts: List[Dict[str, Any]]) -> Dict[str, Any]:
        title_lengths = []
        desc_lengths = []
        tag_counts = []
        kw_in_title_count = 0
        kw_in_desc_count = 0
        kw_in_tags_count = 0
        title_coverage = []
        desc_coverage = []
        readabilities = []

        for c in cohorts:
            gig = c.get("gig") or {}
            seo = gig.get("seo_analysis") or {}
            desc_analysis = gig.get("description_analysis") or {}
            
            if seo.get("title_length"):
                title_lengths.append(int(seo["title_length"]))
            if seo.get("description_length"):
                desc_lengths.append(int(seo["description_length"]))
            if seo.get("tag_count"):
                tag_counts.append(int(seo["tag_count"]))
                
            if seo.get("keyword_in_title"):
                kw_in_title_count += 1
            if seo.get("keyword_in_description"):
                kw_in_desc_count += 1
            if seo.get("keyword_in_tags"):
                kw_in_tags_count += 1
                
            if seo.get("title_keyword_coverage") is not None:
                title_coverage.append(float(seo["title_keyword_coverage"]))
            if seo.get("description_keyword_coverage") is not None:
                desc_coverage.append(float(seo["description_keyword_coverage"]))
                
            if desc_analysis.get("readability"):
                readabilities.append(desc_analysis["readability"])

        total = len(cohorts)
        return {
            "avg_title_length_chars": int(sum(title_lengths) / len(title_lengths)) if title_lengths else 0,
            "avg_description_length_chars": int(sum(desc_lengths) / len(desc_lengths)) if desc_lengths else 0,
            "avg_tag_count": round(sum(tag_counts) / len(tag_counts), 1) if tag_counts else 0,
            "keyword_in_title_percent": round((kw_in_title_count / total) * 100, 1) if total > 0 else 0.0,
            "keyword_in_description_percent": round((kw_in_desc_count / total) * 100, 1) if total > 0 else 0.0,
            "keyword_in_tags_percent": round((kw_in_tags_count / total) * 100, 1) if total > 0 else 0.0,
            "avg_title_keyword_coverage": round(sum(title_coverage) / len(title_coverage), 2) if title_coverage else 0.0,
            "avg_description_keyword_coverage": round(sum(desc_coverage) / len(desc_coverage), 2) if desc_coverage else 0.0,
            "readability_distribution": dict(Counter(readabilities))
        }

    def _build_review_summary(self, cohorts: List[Dict[str, Any]]) -> Dict[str, Any]:
        strengths = []
        complaints = []

        for c in cohorts:
            rev = c.get("reviews") or {}
            summary = rev.get("summary") or {}
            
            strengths.extend(summary.get("strengths") or [])
            complaints.extend(summary.get("complaints") or [])

        return {
            "top_competitor_strengths": [item[0] for item in Counter(strengths).most_common(6)],
            "top_competitor_complaints": [item[0] for item in Counter(complaints).most_common(6)]
        }

    def _build_best_practices(self, cohorts: List[Dict[str, Any]]) -> Dict[str, Any]:
        # Filter high performing competitor gigs (rating >= 4.8 and orders in queue > avg or rating = 5.0 and reviews_count > median)
        high_performers = []
        queues = [int((c.get("gig") or {}).get("statistics", {}).get("orders_in_queue") or 0) for c in cohorts]
        avg_queue = sum(queues) / len(queues) if queues else 0

        for c in cohorts:
            gig = c.get("gig") or {}
            stats = gig.get("statistics") or {}
            rating = float(stats.get("rating") or 0.0)
            queue = int(stats.get("orders_in_queue") or 0)
            
            if rating >= 4.8 and (queue >= avg_queue or queue > 2):
                high_performers.append(c)

        # Fallback to top rated if list is empty
        if not high_performers:
            high_performers = sorted(
                cohorts, 
                key=lambda x: (float((x.get("gig") or {}).get("statistics", {}).get("rating") or 0.0), 
                               int((x.get("gig") or {}).get("statistics", {}).get("orders_in_queue") or 0)), 
                reverse=True
            )[:5]

        # Deduce best practices
        bp_titles = [g.get("gig", {}).get("title") for g in high_performers if g.get("gig", {}).get("title")]
        bp_tags = []
        bp_features = []
        bp_prices = []

        for hp in high_performers:
            hp_gig = hp.get("gig") or {}
            bp_tags.extend(hp_gig.get("tags") or [])
            
            pkgs = hp.get("packages") or {}
            basic_p = pkgs.get("basic", {}).get("price")
            if basic_p:
                bp_prices.append(float(basic_p))
                
            for tier in ["basic", "standard", "premium"]:
                bp_features.extend(pkgs.get(tier, {}).get("features") or [])

        return {
            "high_performer_count": len(high_performers),
            "suggested_title_formulas": bp_titles[:3],
            "common_high_performer_tags": [item[0] for item in Counter(bp_tags).most_common(5)],
            "common_high_performer_features": [item[0] for item in Counter(bp_features).most_common(6)],
            "avg_high_performer_starting_price": round(sum(bp_prices) / len(bp_prices), 2) if bp_prices else 0.0,
            "proven_elements": [
                "Detailed package feature checklist sets clear buyer expectations.",
                "Mentioning target frameworks/platforms directly in the title and description.",
                "Using bullet points and clear call-to-actions at the end of descriptions."
            ]
        }

    def _build_common_mistakes(self, cohorts: List[Dict[str, Any]]) -> Dict[str, Any]:
        # Gigs with low ratings, or zero orders in queue with high prices, or common complaints
        struggling = []
        for c in cohorts:
            gig = c.get("gig") or {}
            stats = gig.get("statistics") or {}
            rating = float(stats.get("rating") or 5.0)
            queue = int(stats.get("orders_in_queue") or 0)
            
            if rating < 4.7 or (queue == 0 and rating < 4.9):
                struggling.append(c)

        if not struggling:
            # Fallback to lowest performers by rating and reviews
            struggling = sorted(
                cohorts,
                key=lambda x: (float((x.get("gig") or {}).get("statistics", {}).get("rating") or 5.0),
                               int((x.get("gig") or {}).get("statistics", {}).get("reviews_count") or 0))
            )[:5]

        mistakes_features = []
        mistake_prices = []
        for st in struggling:
            pkgs = st.get("packages") or {}
            basic_p = pkgs.get("basic", {}).get("price")
            if basic_p:
                mistake_prices.append(float(basic_p))
            for tier in ["basic", "standard", "premium"]:
                mistakes_features.extend(pkgs.get(tier, {}).get("features") or [])

        return {
            "struggling_gigs_count": len(struggling),
            "common_mistake_features": [item[0] for item in Counter(mistakes_features).most_common(4)],
            "avg_struggling_starting_price": round(sum(mistake_prices) / len(mistake_prices), 2) if mistake_prices else 0.0,
            "observations_to_avoid": [
                "Unusually long delivery times for basic services (e.g. 5+ days for simple setup).",
                "Extremely short descriptions (<400 characters) that fail to build buyer trust.",
                "Vague or missing package feature listings, causing buyer uncertainty.",
                "Lack of targeted search keywords in description and tags."
            ]
        }

    def _build_faq_summary(self, cohorts: List[Dict[str, Any]]) -> Dict[str, Any]:
        faq_counts = []
        faq_items = []

        for c in cohorts:
            gig = c.get("gig") or {}
            faqs = gig.get("faqs") or []
            faq_counts.append(len(faqs))
            
            for f in faqs:
                if isinstance(f, dict) and f.get("question"):
                    faq_items.append(f["question"])

        # Deduplicate/extract top questions
        top_questions = [item[0] for item in Counter(faq_items).most_common(8)]

        return {
            "avg_faq_count": round(sum(faq_counts) / len(faq_counts), 1) if faq_counts else 0,
            "top_competitor_faq_questions": top_questions
        }

    def _build_package_summary(self, cohorts: List[Dict[str, Any]]) -> Dict[str, Any]:
        basic_delivery = []
        standard_delivery = []
        premium_delivery = []

        basic_revs = []
        standard_revs = []
        premium_revs = []

        basic_feats = []
        standard_feats = []
        premium_feats = []
        
        extra_names = []

        for c in cohorts:
            pkgs = c.get("packages") or {}
            
            # Basic Tier
            basic = pkgs.get("basic") or {}
            if basic.get("delivery_days"):
                basic_delivery.append(int(basic["delivery_days"]))
            if basic.get("revisions") is not None:
                basic_revs.append(int(basic["revisions"]))
            basic_feats.extend(basic.get("features") or [])

            # Standard Tier
            standard = pkgs.get("standard") or {}
            if standard.get("delivery_days"):
                standard_delivery.append(int(standard["delivery_days"]))
            if standard.get("revisions") is not None:
                standard_revs.append(int(standard["revisions"]))
            standard_feats.extend(standard.get("features") or [])

            # Premium Tier
            premium = pkgs.get("premium") or {}
            if premium.get("delivery_days"):
                premium_delivery.append(int(premium["delivery_days"]))
            if premium.get("revisions") is not None:
                premium_revs.append(int(premium["revisions"]))
            premium_feats.extend(premium.get("features") or [])

            # Extras
            ext = c.get("extras") or {}
            extra_names.extend(ext.get("names") or [])

        return {
            "basic_tier": {
                "avg_delivery_days": round(sum(basic_delivery) / len(basic_delivery), 1) if basic_delivery else 0,
                "avg_revisions": round(sum(basic_revs) / len(basic_revs), 1) if basic_revs else 0,
                "common_features": [item[0] for item in Counter(basic_feats).most_common(6)]
            },
            "standard_tier": {
                "avg_delivery_days": round(sum(standard_delivery) / len(standard_delivery), 1) if standard_delivery else 0,
                "avg_revisions": round(sum(standard_revs) / len(standard_revs), 1) if standard_revs else 0,
                "common_features": [item[0] for item in Counter(standard_feats).most_common(6)]
            },
            "premium_tier": {
                "avg_delivery_days": round(sum(premium_delivery) / len(premium_delivery), 1) if premium_delivery else 0,
                "avg_revisions": round(sum(premium_revs) / len(premium_revs), 1) if premium_revs else 0,
                "common_features": [item[0] for item in Counter(premium_feats).most_common(6)]
            },
            "common_upsell_extras": [item[0] for item in Counter(extra_names).most_common(5)]
        }

    def _empty_context(self) -> Dict[str, Any]:
        """Returns a structured template dictionary in case of missing competitor cohorts."""
        empty_stats = {"min": 0.0, "max": 0.0, "avg": 0.0}
        empty_tier = {"avg_delivery_days": 0, "avg_revisions": 0, "common_features": []}
        return {
            "market_summary": {
                "cohort_size": 0, "average_rating": 5.0, "average_reviews_count": 0,
                "avg_orders_in_queue": 0, "max_orders_in_queue": 0, "dominant_categories": [],
                "dominant_subcategories": [], "common_platforms": [], "common_technologies": [], "common_industries": []
            },
            "pricing_summary": {
                "basic_tier": empty_stats, "standard_tier": empty_stats, "premium_tier": empty_stats,
                "market_averages": {"avg_lowest_price": 0.0, "avg_highest_price": 0.0, "avg_package_average": 0.0, "avg_extra_price": 0.0}
            },
            "keyword_summary": {
                "top_competitor_tags": [], "top_title_keywords": [], "top_description_keywords": [],
                "missing_keywords_in_current_gig": []
            },
            "seller_summary": {
                "level_distribution": {}, "top_countries": [], "avg_response_time_hours": 0,
                "avg_seller_rating": 5.0, "avg_orders_completed": 0, "avg_repeat_buyer_rate_percent": 0.0, "common_seller_skills": []
            },
            "seo_summary": {
                "avg_title_length_chars": 0, "avg_description_length_chars": 0, "avg_tag_count": 0,
                "keyword_in_title_percent": 0.0, "keyword_in_description_percent": 0.0, "keyword_in_tags_percent": 0.0,
                "avg_title_keyword_coverage": 0.0, "avg_description_keyword_coverage": 0.0, "readability_distribution": {}
            },
            "review_summary": {
                "top_competitor_strengths": [], "top_competitor_complaints": []
            },
            "best_practices": {
                "high_performer_count": 0, "suggested_title_formulas": [], "common_high_performer_tags": [],
                "common_high_performer_features": [], "avg_high_performer_starting_price": 0.0, "proven_elements": []
            },
            "common_mistakes": {
                "struggling_gigs_count": 0, "common_mistake_features": [], "avg_struggling_starting_price": 0.0, "observations_to_avoid": []
            },
            "faq_summary": {
                "avg_faq_count": 0, "top_competitor_faq_questions": []
            },
            "package_summary": {
                "basic_tier": empty_tier, "standard_tier": empty_tier, "premium_tier": empty_tier, "common_upsell_extras": []
            }
        }
