"""
Embedding Service powered by Google GenAI SDK (google-genai).
Provides synchronous and asynchronous text embedding vector generation.
"""
import logging
from typing import List, Optional
# pyrefly: ignore [missing-import]
from google import genai
from google.genai import types
from google.genai.errors import APIError
from config import config
from utils.helper import setup_logger
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

logger = setup_logger(__name__, config.log_level)


class EmbeddingService:
    """Service to generate embeddings using Google GenAI SDK (gemini-embedding-2)."""

    def __init__(self, api_key: Optional[str] = None) -> None:
        self.api_key = api_key or config.gemini_api_key
        if not self.api_key:
            logger.error("GEMINI_API_KEY is not set in configuration/environment variables.")
            raise ValueError("GEMINI_API_KEY is required for EmbeddingService.")
        
        logger.info("Initializing Google GenAI client for EmbeddingService...")
        try:
            self.client = genai.Client(api_key=self.api_key)
        except Exception as e:
            logger.critical(f"Failed to initialize GenAI SDK client: {e}")
            raise
            
        self.model = config.embedding_model
        self.dimension = 768

    @retry(
        stop=stop_after_attempt(5),
        wait=wait_exponential(multiplier=2, min=1, max=10),
        retry=retry_if_exception_type((APIError, Exception)),
        reraise=True,
        before_sleep=lambda retry_state: logger.warning(
            f"Embedding generation attempt failed. Retrying in {retry_state.next_action.sleep:.2f} seconds..."
        )
    )
    def generate_embedding(self, text: str) -> List[float]:
        """
        Generates a 768-dimensional embedding vector for the given text document synchronously.
        """
        if not text or not text.strip():
            logger.error("Attempted to generate embedding for empty or whitespace-only text.")
            raise ValueError("Text content cannot be empty for embedding generation.")
            
        logger.debug(f"Requesting embedding from model: {self.model} (text length: {len(text)})")
        config_dict = {"output_dimensionality": self.dimension}
        
        try:
            response = self.client.models.embed_content(
                model=self.model,
                contents=text,
                config=config_dict
            )
            
            if response and response.embeddings:
                return response.embeddings[0].values
            else:
                raise RuntimeError("Response from Google GenAI API missing embeddings values.")
                
        except APIError as e:
            logger.error(f"Google GenAI API Error during embedding: {e}")
            raise
        except Exception as e:
            logger.error(f"Unexpected error during embedding generation: {e}")
            raise

    def generate_embedding_once(self, text: str, timeout_ms: int) -> List[float]:
        response = self.client.models.embed_content(
            model=self.model,
            contents=text,
            config=types.EmbedContentConfig(
                output_dimensionality=self.dimension,
                http_options=types.HttpOptions(
                    timeout=timeout_ms, retry_options=types.HttpRetryOptions(attempts=1),
                ),
            ),
        )
        if not response.embeddings or not response.embeddings[0].values:
            raise RuntimeError("Embedding response did not contain values.")
        return response.embeddings[0].values

    async def generate_embedding_async(self, text: str) -> List[float]:
        """
        Generates a 768-dimensional embedding vector asynchronously.
        """
        if not text or not text.strip():
            raise ValueError("Text content cannot be empty for embedding generation.")

        logger.debug(f"Requesting async embedding from model: {self.model}")
        config_dict = {"output_dimensionality": self.dimension}

        try:
            response = await self.client.aio.models.embed_content(
                model=self.model,
                contents=text,
                config=config_dict
            )
            if response and response.embeddings:
                return response.embeddings[0].values
            else:
                raise RuntimeError("Response from Google GenAI API missing embeddings values.")
        except Exception as e:
            logger.error(f"Async embedding generation failed: {e}")
            raise
