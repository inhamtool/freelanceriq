"""
Database migration script for User Authentication System.
Creates the 'users' table and pgcrypto extension.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from database.connection import connection_manager
from utils.helper import setup_logger
from config import config

logger = setup_logger(__name__, config.log_level)

def migrate_auth():
    logger.info("Starting authentication database migration...")
    
    create_users_table_sql = """
    CREATE EXTENSION IF NOT EXISTS "pgcrypto";

    CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email TEXT UNIQUE NOT NULL,
        full_name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    /*
    -- RESERVED FOR FUTURE PER-USER ANALYSIS HISTORY:
    CREATE TABLE IF NOT EXISTS analysis_history (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        platform TEXT NOT NULL, -- 'fiverr', 'linkedin', 'upwork'
        query_text TEXT,
        result_json JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_analysis_history_user_id ON analysis_history(user_id);
    */
    """

    with connection_manager.connection_context() as conn:
        with conn.cursor() as cur:
            cur.execute(create_users_table_sql)
            logger.info("Successfully created users table and pgcrypto extension.")

if __name__ == "__main__":
    migrate_auth()
