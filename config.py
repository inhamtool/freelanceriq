"""
Configuration module for the Fiverr Gig Analysis & Recommendation System.
Loads environment variables and provides structured configuration.
"""
import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env file if it exists in the root folder
dotenv_path = Path(__file__).resolve().parent / ".env"
if dotenv_path.exists():
    load_dotenv(dotenv_path=dotenv_path)
else:
    load_dotenv()  # Fallback to current working directory dotenv loading

class DatabaseConfig:
    """PostgreSQL Database connection configuration."""

    def __init__(self) -> None:
        database_url = os.getenv("DATABASE_URL")
        if database_url:
            from urllib.parse import urlparse
            parsed = urlparse(database_url)
            self.host: str = parsed.hostname or "localhost"
            self.port: int = parsed.port or 5432
            self.database: str = parsed.path.lstrip('/') or "fiverr_rag"
            self.user: str = parsed.username or "postgres"
            self.password: str = parsed.password or "postgres"
        else:
            self.host = os.getenv("DB_HOST", "localhost")
            self.port = int(os.getenv("DB_PORT", "5432"))
            self.database = os.getenv("DB_NAME", "fiverr_rag")
            self.user = os.getenv("DB_USER", "postgres")
            self.password = os.getenv("DB_PASSWORD", "postgres")
            
        self.min_conn_pool: int = int(os.getenv("DB_MIN_CONN", "1"))
        self.max_conn_pool: int = int(os.getenv("DB_MAX_CONN", "10"))

    def get_connection_uri(self) -> str:
        """
        Returns the PostgreSQL connection URI.
        
        Returns:
            str: PostgreSQL connection URI string.
        """
        return f"postgresql://{self.user}:{self.password}@{self.host}:{self.port}/{self.database}"

    def get_connection_dict(self) -> dict:
        """
        Returns the connection parameters as a dictionary.
        
        Returns:
            dict: Parameters dictionary for psycopg2 connection.
        """
        return {
            "host": self.host,
            "port": self.port,
            "dbname": self.database,
            "user": self.user,
            "password": self.password
        }

class Config:
    """Global configuration settings for the system."""

    def __init__(self) -> None:
        self.db = DatabaseConfig()
        self.environment: str = os.getenv("ENV", "development")
        self.log_level: str = os.getenv("LOG_LEVEL", "INFO")
        self.batch_size: int = int(os.getenv("BATCH_SIZE", "100"))
        
        # Google Gemini configuration
        self.gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
        self.embedding_model: str = os.getenv("EMBEDDING_MODEL", "gemini-embedding-2")
        self.llm_model: str = os.getenv("LLM_MODEL", "gemini-3.6-flash")

        # Bright Data LinkedIn Configuration
        self.brightdata_api_key: str = os.getenv("BRIGHTDATA_API_KEY", "")
        self.linkedin_dataset_id: str = os.getenv("LINKEDIN_DATASET_ID", "gd_l1viktl72bvl7cjuj0")
        self.profile_vault_url: str = os.getenv("PROFILE_VAULT_URL", "http://127.0.0.1:3000")


# Instantiate global config
config = Config()
