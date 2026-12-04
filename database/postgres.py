"""
PostgreSQL database execution helper class.
"""
from typing import Any, List, Dict, Optional, Tuple
import psycopg2
from psycopg2.extras import RealDictCursor
from database.connection import connection_manager
from utils.helper import setup_logger
from config import config

logger = setup_logger(__name__, config.log_level)

class PostgreSQLClient:
    """Provides high-level methods to execute PostgreSQL queries and statements."""

    def fetch_all(self, query: str, params: Optional[Tuple[Any, ...]] = None) -> List[Dict[str, Any]]:
        """
        Executes a query and returns all matching rows as dictionaries.

        Args:
            query (str): SQL SELECT query to execute.
            params (Optional[Tuple[Any, ...]]): Parameters to bind to the query.

        Returns:
            List[Dict[str, Any]]: A list of rows represented as dictionaries.
        """
        try:
            with connection_manager.connection_context() as conn:
                with conn.cursor(cursor_factory=RealDictCursor) as cursor:
                    cursor.execute(query, params)
                    results = cursor.fetchall()
                    # Convert psycopg2 dict-like objects to standard Python dicts
                    return [dict(row) for row in results]
        except psycopg2.Error as e:
            logger.error(f"Database error in fetch_all. Query: {query}, Params: {params}. Error: {e}", exc_info=True)
            raise
        except Exception as e:
            logger.error(f"Unexpected error in fetch_all. Query: {query}, Params: {params}. Error: {e}", exc_info=True)
            raise

    def fetch_one(self, query: str, params: Optional[Tuple[Any, ...]] = None) -> Optional[Dict[str, Any]]:
        """
        Executes a query and returns a single row as a dictionary.

        Args:
            query (str): SQL SELECT query to execute.
            params (Optional[Tuple[Any, ...]]): Parameters to bind to the query.

        Returns:
            Optional[Dict[str, Any]]: A row represented as a dictionary, or None if no row is returned.
        """
        try:
            with connection_manager.connection_context() as conn:
                with conn.cursor(cursor_factory=RealDictCursor) as cursor:
                    cursor.execute(query, params)
                    result = cursor.fetchone()
                    return dict(result) if result is not None else None
        except psycopg2.Error as e:
            logger.error(f"Database error in fetch_one. Query: {query}, Params: {params}. Error: {e}", exc_info=True)
            raise
        except Exception as e:
            logger.error(f"Unexpected error in fetch_one. Query: {query}, Params: {params}. Error: {e}", exc_info=True)
            raise

    def execute(self, query: str, params: Optional[Tuple[Any, ...]] = None) -> int:
        """
        Executes an INSERT, UPDATE, or DELETE query.

        Args:
            query (str): SQL statement to execute.
            params (Optional[Tuple[Any, ...]]): Parameters to bind to the statement.

        Returns:
            int: Number of rows affected by the statement.
        """
        try:
            with connection_manager.connection_context() as conn:
                with conn.cursor() as cursor:
                    cursor.execute(query, params)
                    return cursor.rowcount
        except psycopg2.Error as e:
            logger.error(f"Database error in execute. Query: {query}, Params: {params}. Error: {e}", exc_info=True)
            raise
        except Exception as e:
            logger.error(f"Unexpected error in execute. Query: {query}, Params: {params}. Error: {e}", exc_info=True)
            raise

    def execute_many(self, query: str, params_list: List[Tuple[Any, ...]]) -> int:
        """
        Executes a statement against multiple parameter tuples (batch operations).

        Args:
            query (str): SQL statement to execute.
            params_list (List[Tuple[Any, ...]]): List of parameter tuples to execute with.

        Returns:
            int: Number of rows affected (if supported by database driver for batching).
        """
        try:
            with connection_manager.connection_context() as conn:
                with conn.cursor() as cursor:
                    cursor.executemany(query, params_list)
                    return cursor.rowcount
        except psycopg2.Error as e:
            logger.error(f"Database error in execute_many. Query: {query}. Error: {e}", exc_info=True)
            raise
        except Exception as e:
            logger.error(f"Unexpected error in execute_many. Query: {query}. Error: {e}", exc_info=True)
            raise
