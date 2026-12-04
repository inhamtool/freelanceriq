from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
import json
from database.postgres import PostgreSQLClient
from utils.helper import setup_logger
from config import config

logger = setup_logger(__name__, config.log_level)

class SimilarGig(BaseModel):
    """Pydantic model representing a similar competitor gig retrieved from the database."""
    gig_id: str = Field(..., description="The unique UUID of the gig")
    seller_id: str = Field(..., description="The unique UUID of the seller")
    category: str = Field(..., description="The primary category of the gig")
    subcategory: str = Field(..., description="The subcategory of the gig")
    knowledge_json: Dict[str, Any] = Field(..., description="The structured knowledge graph details")
    similarity_score: float = Field(..., description="Cosine similarity score (1 - cosine distance)")

    @classmethod
    def from_db_row(cls, row: Dict[str, Any]) -> "SimilarGig":
        """Constructs a SimilarGig from a database row, parsing knowledge_json if necessary."""
        k_json = row.get("knowledge_json")
        if isinstance(k_json, str):
            try:
                k_json = json.loads(k_json)
            except Exception as e:
                logger.error(f"Failed to parse knowledge_json string for gig {row.get('gig_id')}: {e}")
                k_json = {}
        
        return cls(
            gig_id=str(row.get("gig_id") or ""),
            seller_id=str(row.get("seller_id") or ""),
            category=row.get("category") or "",
            subcategory=row.get("subcategory") or "",
            knowledge_json=k_json if isinstance(k_json, dict) else {},
            similarity_score=float(row.get("similarity_score") or 0.0)
        )

class VectorSearchService:
    """Service to execute pgvector similarity search against the gig_knowledge table."""

    def __init__(self) -> None:
        self.db_client = PostgreSQLClient()

    def search_similar_gigs(
        self,
        embedding: List[float],
        limit: int = 20,
        exclude_gig_id: Optional[str] = None,
        category: Optional[str] = None,
        subcategory: Optional[str] = None
    ) -> List[SimilarGig]:
        """
        Executes a pgvector similarity search using cosine distance and returns SimilarGig objects.
        
        Args:
            embedding (List[float]): The 768-dimensional query embedding vector.
            limit (int): The number of matching competitor gigs to return (default: 20).
            exclude_gig_id (Optional[str]): Optional gig ID to exclude from search results.
            category (Optional[str]): Optional category to filter competitor gigs by.
            subcategory (Optional[str]): Optional subcategory to filter competitor gigs by.
            
        Returns:
            List[SimilarGig]: List of matching gigs containing knowledge_json and similarity score.
        """
        if not embedding or len(embedding) != 768:
            logger.error(f"Invalid embedding dimension. Expected 768, got {len(embedding) if embedding else 0}")
            raise ValueError("Embedding must be a 768-dimensional float list.")

        # Convert embedding float list to string format '[v1, v2, ...]' for pgvector input conversion
        vector_str = str(embedding)
        
        # Build query dynamically
        query_parts = [
            "SELECT gig_id, seller_id, category, subcategory, knowledge_json,",
            "       (1.0 - (embedding <=> %s::vector)) AS similarity_score",
            "FROM ai.gig_knowledge",
            "WHERE embedding IS NOT NULL"
        ]
        params = [vector_str]

        if exclude_gig_id:
            import uuid
            try:
                uuid.UUID(str(exclude_gig_id))
                query_parts.append("AND gig_id != %s::uuid")
                params.append(str(exclude_gig_id))
            except ValueError:
                # If not a valid UUID, it can't match any UUID in the table, so skip the exclusion filter
                pass

        if category:
            query_parts.append("AND category = %s")
            params.append(category)

        if subcategory:
            query_parts.append("AND subcategory = %s")
            params.append(subcategory)

        # Order by cosine distance ascending (closest first)
        query_parts.append("ORDER BY embedding <=> %s::vector")
        params.append(vector_str)

        query_parts.append("LIMIT %s")
        params.append(limit)

        query = "\n".join(query_parts)
        
        logger.info(
            f"Executing pgvector similarity search (limit: {limit}, "
            f"exclude_gig_id: {exclude_gig_id}, category: {category}, subcategory: {subcategory})..."
        )
        
        try:
            results = self.db_client.fetch_all(query, tuple(params))
            logger.info(f"Similarity search retrieved {len(results)} matching gigs.")
            return [SimilarGig.from_db_row(row) for row in results]
        except Exception as e:
            logger.error(f"Failed to execute vector similarity search: {e}", exc_info=True)
            raise

    def search_similar_profiles(
        self,
        embedding: List[float],
        limit: int = 20,
        exclude_url: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Executes a pgvector similarity search against linkedin_profiles using cosine distance.
        """
        if not embedding or len(embedding) != 768:
            logger.error(f"Invalid embedding dimension. Expected 768, got {len(embedding) if embedding else 0}")
            raise ValueError("Embedding must be a 768-dimensional float list.")

        vector_str = str(embedding)
        query_parts = [
            "SELECT id, linkedin_url, full_name, headline, location, summary,",
            "       experience, education, skills, certifications, followers, connections,",
            "       (1.0 - (embedding <=> %s::vector)) AS similarity_score",
            "FROM linkedin_profiles",
            "WHERE embedding IS NOT NULL"
        ]
        params = [vector_str]

        if exclude_url:
            query_parts.append("AND linkedin_url != %s")
            params.append(exclude_url)

        query_parts.append("ORDER BY embedding <=> %s::vector ASC")
        params.append(vector_str)

        query_parts.append("LIMIT %s")
        params.append(limit)

        query = "\n".join(query_parts)

        try:
            results = self.db_client.fetch_all(query, tuple(params))
            logger.info(f"LinkedIn vector search retrieved {len(results)} matching profiles.")
            return results
        except Exception as e:
            logger.warning(f"LinkedIn vector similarity search fallback (DB not available or empty): {e}")
            return []

