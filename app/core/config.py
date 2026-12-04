"""
Enterprise Pydantic v2 configuration module.
Loads environment settings with strict type validations.
"""
import os
from pathlib import Path
from typing import List
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# Load environment variables
dotenv_path = Path(__file__).resolve().parents[2] / ".env"
if dotenv_path.exists():
    load_dotenv(dotenv_path=dotenv_path)
else:
    load_dotenv()


class DatabaseSettings(BaseModel):
    """PostgreSQL Database Connection Settings."""
    host: str = Field(default_factory=lambda: os.getenv("DB_HOST", "localhost"))
    port: int = Field(default_factory=lambda: int(os.getenv("DB_PORT", "5432")))
    database: str = Field(default_factory=lambda: os.getenv("DB_NAME", "fiverr_rag"))
    user: str = Field(default_factory=lambda: os.getenv("DB_USER", "postgres"))
    password: str = Field(default_factory=lambda: os.getenv("DB_PASSWORD", "postgres"))
    min_conn_pool: int = Field(default_factory=lambda: int(os.getenv("DB_MIN_CONN", "1")))
    max_conn_pool: int = Field(default_factory=lambda: int(os.getenv("DB_MAX_CONN", "10")))

    def get_connection_uri(self) -> str:
        """Returns PostgreSQL connection URI."""
        return f"postgresql://{self.user}:{self.password}@{self.host}:{self.port}/{self.database}"

    def get_connection_dict(self) -> dict:
        """Returns psycopg2 connection parameter dictionary."""
        return {
            "host": self.host,
            "port": self.port,
            "dbname": self.database,
            "user": self.user,
            "password": self.password,
        }


class AppSettings(BaseModel):
    """Global Application Settings."""
    app_name: str = "FiverrIQ RAG Analysis Engine"
    app_version: str = "1.0.0"
    debug: bool = Field(default_factory=lambda: os.getenv("DEBUG", "false").lower() == "true")
    environment: str = Field(default_factory=lambda: os.getenv("ENV", "development"))
    log_level: str = Field(default_factory=lambda: os.getenv("LOG_LEVEL", "INFO"))
    batch_size: int = Field(default_factory=lambda: int(os.getenv("BATCH_SIZE", "100")))

    # API Security & CORS
    api_v1_prefix: str = "/api/v1"
    cors_origins: List[str] = ["*"]

    # Security & JWT Auth
    jwt_secret: str = Field(default_factory=lambda: os.getenv("JWT_SECRET", "super-secret-jwt-key-for-dev"))
    jwt_algorithm: str = Field(default_factory=lambda: os.getenv("JWT_ALGORITHM", "HS256"))
    access_token_expire_hours: int = Field(default_factory=lambda: int(os.getenv("ACCESS_TOKEN_EXPIRE_HOURS", "72")))


    # Google GenAI Settings
    gemini_api_key: str = Field(default_factory=lambda: os.getenv("GEMINI_API_KEY", ""))
    embedding_model: str = Field(default_factory=lambda: os.getenv("EMBEDDING_MODEL", "gemini-embedding-2"))
    llm_model: str = Field(default_factory=lambda: os.getenv("LLM_MODEL", "gemini-3.5-flash"))

    db: DatabaseSettings = Field(default_factory=DatabaseSettings)


settings = AppSettings()
