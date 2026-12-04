"""
Main entry point for the Fiverr Gig Analysis & Recommendation System.
Runs the Knowledge Builder pipeline to populate the gig knowledge base.
"""
import sys
from database.connection import connection_manager
from knowledge.build_knowledge import KnowledgeBuilder
from utils.helper import setup_logger
from config import config

logger = setup_logger(__name__, config.log_level)

def main() -> None:
    """Initializes database pool resources, builds the knowledge records, and handles cleanup."""
    logger.info("Starting Fiverr Gig Analysis & Recommendation System initialization...")
    try:
        # Initialize connection pool
        connection_manager.initialize_pool()
        
        # Build knowledge representation for all gigs
        builder = KnowledgeBuilder()
        result = builder.build()
        print(f"Build Result: {result}")
        
        logger.info("Fiverr Knowledge Builder process finished successfully.")
    except Exception as e:
        logger.critical(f"Unhandled exception in system execution: {e}", exc_info=True)
        sys.exit(1)
    finally:
        # Always release pool connections on exit
        connection_manager.close_all()
        logger.info("Database resource cleanups completed.")

if __name__ == "__main__":
    main()
