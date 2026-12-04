"""
Database initialization script for LinkedInIQ.
Creates the required linkedin_profiles table with vector embedding column.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from database.connection import connection_manager
from services.embedding import EmbeddingService
from utils.helper import setup_logger
from config import config

logger = setup_logger(__name__, config.log_level)

def init_db():
    logger.info("Checking embedding dimension...")
    emb_service = EmbeddingService()
    dummy_vec = emb_service.generate_embedding("dimension check")
    dim = len(dummy_vec)
    logger.info(f"Determined embedding dimension: {dim}")

    create_table_sql = f"""
    CREATE TABLE IF NOT EXISTS linkedin_profiles (
        id            BIGSERIAL PRIMARY KEY,
        linkedin_url  TEXT UNIQUE NOT NULL,
        full_name     TEXT,
        headline      TEXT,
        location      TEXT,
        summary       TEXT,
        experience    JSONB,
        education     JSONB,
        skills        JSONB,
        certifications JSONB,
        followers     INTEGER,
        connections   INTEGER,
        raw_json      JSONB NOT NULL,
        embedding     vector({dim}),
        is_cohort     BOOLEAN DEFAULT FALSE,
        fetched_at    TIMESTAMPTZ DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS li_profiles_embedding_idx
    ON linkedin_profiles USING hnsw (embedding vector_cosine_ops);
    """

    with connection_manager.connection_context() as conn:
        with conn.cursor() as cur:
            cur.execute("CREATE EXTENSION IF NOT EXISTS vector;")
            cur.execute(create_table_sql)
            logger.info("Successfully created linkedin_profiles table and index.")

if __name__ == "__main__":
    init_db()
