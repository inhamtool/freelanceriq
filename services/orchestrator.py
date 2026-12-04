import asyncio
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime

import httpx
from tenacity import retry, stop_after_attempt, wait_exponential

from services.embedding import EmbeddingService
from services.vector_search import VectorSearchService
from services.context_builder import ContextBuilderService
from services.prompt_builder import PromptBuilderService
from services.llm import LLMService
from services.parser import Parser

logger = logging.getLogger(__name__)


class AnalysisOrchestrator:
    """
    Orchestrates the full analysis pipeline.
    Connects the scraper, parser, embedding generation, vector similarity search,
    context compilation, prompt formatting, and Gemini LLM recommendation services.
    """

    SCRAPER_URL = "http://127.0.0.1:5000/api/analyze"

    def __init__(self, scraper_func=None) -> None:
        """
        Initialize the orchestrator.

        Args:
            scraper_func: Optional direct scraper python function (e.g. `scrape_fiverr_gig`)
                           to call directly when running inside the Flask app,
                           preventing recursive self-HTTP calls.
        """
        self.scraper_func = scraper_func
        self.embedding_service = EmbeddingService()
        self.vector_search = VectorSearchService()
        self.context_builder = ContextBuilderService()
        self.prompt_builder = PromptBuilderService()
        self.llm = LLMService()
        self.parser = Parser()
        self.http_client = httpx.AsyncClient(timeout=30.0)

    async def analyze(self, url: str, captured_gig: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Execute the complete analysis workflow asynchronously.
        """
        logger.info(f"RAG Orchestrator: Starting analysis pipeline for URL: {url}")

        # 1. Fetch/Scrape raw gig details (using local callback or HTTP fallback)
        raw_gig = captured_gig if captured_gig is not None else await self._scrape_gig(url)

        # 2. Extract inner gig dict if scraped response contains meta wrapper
        # The Flask app scraper endpoint returns {'data': gig, 'analysis': ..., 'type': 'gig'}
        if isinstance(raw_gig, dict) and "data" in raw_gig:
            raw_gig = raw_gig["data"]

        # 3. Validate and parse the raw gig details using Parser
        parsed_gig = await asyncio.to_thread(self.parser.parse, raw_gig)

        # 4. Serialize searchable text for embedding
        searchable_text = self._serialize_gig_for_embedding(parsed_gig)

        # 5. Generate embedding for current gig
        try:
            embedding = await self.embedding_service.generate_embedding_async(searchable_text)
        except Exception:
            embedding = await asyncio.to_thread(
                self.embedding_service.generate_embedding,
                searchable_text
            )

        # 6. Retrieve top 20 similar gigs from the vector database
        # Exclude current gig from candidates if a gig_id is already assigned/tracked
        current_gig_id = parsed_gig.get("gig", {}).get("gig_id")
        competitors = await asyncio.to_thread(
            self.vector_search.search_similar_gigs,
            embedding=embedding,
            limit=20,
            exclude_gig_id=current_gig_id
        )

        # 7. Compile market context insights from cohorts
        market_context = await asyncio.to_thread(
            self.context_builder.build_context,
            current_gig=parsed_gig,
            competitors=competitors
        )

        # 8. Build prompt representations (system & user prompts)
        prompts = await asyncio.to_thread(
            self.prompt_builder.build_prompts,
            current_gig=parsed_gig,
            context=market_context
        )

        # 9. Send prompts to Gemini for recommendations
        try:
            recommendations = await self.llm.generate_recommendations_async(
                system_prompt=prompts["system_prompt"],
                user_prompt=prompts["user_prompt"]
            )
        except Exception:
            recommendations = await asyncio.to_thread(
                self.llm.generate_recommendations,
                system_prompt=prompts["system_prompt"],
                user_prompt=prompts["user_prompt"]
            )

        self._apply_captured_metrics(recommendations, parsed_gig, market_context)

        # 10. Enrich output payload with metadata
        recommendations["_metadata"] = {
            "target_url": url,
            "competitor_count": len(competitors),
            "timestamp": datetime.utcnow().isoformat(),
        }

        # Keep a reference to the parsed raw gig so frontend can display both raw data and AI insights
        return {
            "gig": raw_gig,
            "analysis": recommendations
        }

    @staticmethod
    def _apply_captured_metrics(analysis: Dict[str, Any], gig: Dict[str, Any], context: Dict[str, Any]) -> None:
        packages = gig["packages"]
        benchmarks = context.get("pricing_summary") or {}
        pricing = {}
        tiers = ("basic", "standard", "premium")
        for tier in tiers:
            price = packages[tier].get("price")
            benchmark = benchmarks.get(f"{tier}_tier") or {}
            median = benchmark.get("median")
            difference = round((price / median - 1) * 100, 1) if price and median else None
            pricing[f"{tier}_price"] = price
            pricing[f"{tier}_vs_median_pct"] = difference
            if tier == "basic":
                pricing.update(
                    market_min=benchmark.get("min") or None,
                    market_max=benchmark.get("max") or None,
                    market_median=median,
                    position=None if difference is None else "Below median" if difference < 0 else
                    "Above median" if difference > 0 else "At median",
                )
        analysis["pricing_analysis"] = pricing
        snapshot = analysis.get("gig_snapshot") or {}
        snapshot["starting_price"] = packages["summary"]["lowest_price"] or None
        snapshot["basic_delivery_days"] = packages["basic"].get("delivery_days")
        seller_rating = gig["seller"]["performance"].get("rating")
        snapshot["rating"] = seller_rating
        analysis["gig_snapshot"] = snapshot
        if seller_rating is None:
            signals = analysis.get("seller_signals") or {}
            signals["rating_vs_market"] = "Seller rating unavailable"
            analysis["seller_signals"] = signals

        breakdown = analysis.get("score_breakdown") or {}
        weights = {"seo": 25, "pricing": 25, "packages": 20, "description": 20, "seller_signals": 10}
        if not any(pricing[f"{tier}_vs_median_pct"] is not None for tier in tiers):
            breakdown["pricing"] = None
        if not any(packages[tier].get("feature_count") is not None for tier in tiers):
            breakdown["packages"] = None
        available = {
            key: value for key in weights
            if type(value := breakdown.get(key)) in (int, float) and 0 <= value <= 100
        }
        coverage = sum(weights[key] for key in available)
        analysis["score_breakdown"] = dict.fromkeys(weights) | available
        analysis["score_coverage"] = coverage
        analysis["overall_score"] = round(sum(available[key] * weights[key] for key in available) / coverage) if coverage else None

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=1, max=10))
    async def _scrape_gig(self, url: str) -> Dict[str, Any]:
        """
        Retrieves gig details. Calls local Python scraper function directly if available,
        otherwise makes an HTTP POST request to the external scraper endpoint.
        """
        if self.scraper_func:
            logger.info("RAG Orchestrator: Invoking local scraper function callback.")
            try:
                # Scraper function is synchronous, run in thread
                res = await asyncio.to_thread(self.scraper_func, url)
                if not res:
                    raise ValueError("Local scraper function returned empty response.")
                return res
            except Exception as e:
                logger.error(f"RAG Orchestrator: Local scraper callback failed: {e}", exc_info=True)
                raise

        logger.info(f"RAG Orchestrator: Sending HTTP POST request to external scraper: {self.SCRAPER_URL}")
        try:
            response = await self.http_client.post(
                self.SCRAPER_URL,
                json={"url": url},
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            logger.error(f"RAG Orchestrator: Scraper service error {e.response.status_code}: {e.response.text}")
            raise RuntimeError(f"Scraper service failed: {e.response.text}")
        except Exception as e:
            logger.error(f"RAG Orchestrator: Scraper HTTP request failed: {e}", exc_info=True)
            raise

    def _serialize_gig_for_embedding(self, gig: Dict[str, Any]) -> str:
        """
        Extract key descriptive fields and join them to form searchable text content.
        """
        parts = []
        gig_details = gig.get("gig") or {}
        parts.append(gig_details.get("title", ""))
        parts.append(gig_details.get("description", ""))
        
        tags = gig_details.get("tags", [])
        if isinstance(tags, list):
            parts.extend(tags)
            
        packages = gig.get("packages", {})
        for tier in ["basic", "standard", "premium"]:
            pkg = packages.get(tier) or {}
            parts.append(pkg.get("title", ""))
            features = pkg.get("features") or []
            if isinstance(features, list):
                parts.extend(features)
                
        return " ".join(filter(None, parts))
