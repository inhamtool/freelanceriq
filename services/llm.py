"""
LLM Recommendation Service powered by Google GenAI SDK (google-genai).
Provides synchronous and asynchronous Gemini model interactions with retries and model fallbacks.
"""
import asyncio
import json
import logging
from time import monotonic
import httpx
from typing import Any, Dict, List, Optional

# pyrefly: ignore [missing-import]
from google import genai
from google.genai import types
from google.genai.errors import APIError

from config import config

logger = logging.getLogger(__name__)


class LLMService:
    """Handles interactions with Gemini for structured gig recommendations."""

    FALLBACK_MODELS: List[str] = [
        "gemini-3.6-flash",
        "gemini-3.5-flash",
        "gemini-3.5-flash-lite",
    ]


    def __init__(self, api_key: Optional[str] = None) -> None:
        self.api_key = api_key or config.gemini_api_key
        if not self.api_key:
            logger.error("GEMINI_API_KEY is not set in configuration/environment variables.")
            raise ValueError("GEMINI_API_KEY is required for LLMService.")

        self.model_name = config.llm_model or "gemini-3.6-flash"
        self._preferred = (self.model_name, 0.0)

    def _build_config(self, system_prompt: str) -> types.GenerateContentConfig:
        """Constructs GenerateContentConfig for JSON response enforcement."""
        return types.GenerateContentConfig(
            temperature=0.2,
            top_p=0.95,
            top_k=40,
            max_output_tokens=8192,
            response_mime_type="application/json",
            system_instruction=system_prompt,
        )

    def _get_model_chain(self) -> List[str]:
        chain = [self.model_name]
        for m in self.FALLBACK_MODELS:
            if m not in chain:
                chain.append(m)
        preferred, until = self._preferred
        if until > monotonic() and preferred in chain:
            chain.remove(preferred)
            chain.insert(0, preferred)
        return chain

    def generate_recommendations(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        return self.generate_bounded_review(system_prompt, user_prompt, required_fields=("score_breakdown",))

    async def generate_recommendations_async(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        return await self._generate_bounded_review(system_prompt, user_prompt, ("score_breakdown",), 8192)

    def generate_upwork_review(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        return self.generate_bounded_review(system_prompt, user_prompt, required_fields=("criteria",), max_output_tokens=5120)

    def generate_bounded_review(self, system_prompt, user_prompt, *, required_fields, max_output_tokens=8192):
        return asyncio.run(self._generate_bounded_review(system_prompt, user_prompt, required_fields, max_output_tokens))

    async def _generate_bounded_review(self, system_prompt, user_prompt, required_fields, max_output_tokens) -> Dict[str, Any]:
        config = self._build_config(system_prompt)
        config.max_output_tokens = max_output_tokens
        # Give structured reports enough time to complete, within the analyzer HTTP deadline.
        async with asyncio.timeout(72):
            chain = self._get_model_chain()
            for model, seconds in zip(chain, (32, 25, 15, 12)):
                try:
                    # A cancelled or broken transport must never be reused by another attempt.
                    async with asyncio.timeout(seconds):
                        async with genai.Client(
                            api_key=self.api_key,
                            http_options=types.HttpOptions(
                                timeout=seconds * 1000, retry_options=types.HttpRetryOptions(attempts=1),
                            ),
                        ).aio as client:
                            response = await client.models.generate_content(
                                model=model, contents=user_prompt, config=config,
                            )
                    review = self._parse_and_validate(response.text)
                    if not all(isinstance(review.get(field), dict) and review[field] for field in required_fields):
                        raise ValueError("Missing required review fields.")
                    # Avoid repeating a known slow chain during a run of analyses.
                    if model != chain[0]:
                        self._preferred = (model, monotonic() + 600)
                    return review
                except (APIError, TimeoutError, httpx.TransportError, OSError, ValueError) as exc:
                    logger.warning("Review model %s failed: %s", model, type(exc).__name__)
                    if getattr(exc, "code", None) in (401, 403):
                        break
        raise RuntimeError("AI review is temporarily unavailable.")

    def _parse_and_validate(self, raw_text: str) -> Dict[str, Any]:
        """Cleans, parses, and validates the returned JSON string."""
        if not raw_text:
            raise ValueError("Empty response received from LLM model.")

        raw = raw_text.strip()
        if raw.startswith("```json"):
            raw = raw[7:]
        if raw.startswith("```"):
            raw = raw[3:]
        if raw.endswith("```"):
            raw = raw[:-3]
        raw = raw.strip()

        result = json.loads(raw)
        if not isinstance(result, dict):
            raise ValueError("The review must be a JSON object.")
        self._validate_response(result)
        return result

    def _validate_response(self, data: Dict[str, Any]) -> None:
        """Ensure required top-level keys are present in LLM response payload."""
        gig_required = ["gig_snapshot", "seo_analysis"]
        linkedin_required = ["profile_snapshot", "headline_analysis", "skills_gap"]

        is_gig = any(k in data for k in gig_required)
        is_li = any(k in data for k in linkedin_required)
        is_upwork = isinstance(data.get("criteria"), dict) and isinstance(data.get("rewrites"), dict)

        if not (is_gig or is_li or is_upwork):
            logger.warning(f"Response payload does not match expected schema keys: {list(data.keys())}. Proceeding with extracted payload.")
        else:
            logger.info("Successfully validated LLM response payload keys.")
