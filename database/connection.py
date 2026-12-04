"""
Database connection management using psycopg2 and connection pooling.
"""
import psycopg2
from psycopg2 import pool
from contextlib import contextmanager
from typing import Generator
from config import config
from utils.helper import setup_logger

logger = setup_logger(__name__, config.log_level)

class ConnectionManager:
    """
    Manages the PostgreSQL connection pool as a singleton instance.
    Handles initializing, acquiring, releasing, and closing connection pools.
    """
    _instance = None

    def __new__(cls) -> "ConnectionManager":
        if cls._instance is None:
            cls._instance = super(ConnectionManager, cls).__new__(cls)
            cls._instance._pool = None
        return cls._instance

    def initialize_pool(self) -> None:
        """
        Initializes the psycopg2 ThreadedConnectionPool.
        
        Raises:
            psycopg2.DatabaseError: If connection to database fails.
        """
        if self._pool is not None:
            return
        
        try:
            logger.info("Initializing PostgreSQL Connection Pool...")
            params = config.db.get_connection_dict()
            self._pool = pool.ThreadedConnectionPool(
                minconn=config.db.min_conn_pool,
                maxconn=config.db.max_conn_pool,
                **params
            )
            logger.info("PostgreSQL Connection Pool initialized successfully.")
        except psycopg2.DatabaseError as e:
            logger.error(f"Failed to initialize connection pool: {e}", exc_info=True)
            raise

    def get_connection(self) -> psycopg2.extensions.connection:
        """
        Acquires a connection from the pool.
        
        Returns:
            psycopg2.extensions.connection: A connection object.
        """
        if self._pool is None:
            self.initialize_pool()
        return self._pool.getconn()

    def put_connection(self, conn: psycopg2.extensions.connection) -> None:
        """
        Returns a connection back to the pool.

        Args:
            conn (psycopg2.extensions.connection): The connection to return.
        """
        if self._pool is not None and conn is not None:
            self._pool.putconn(conn)

    def close_all(self) -> None:
        """Closes all connections in the pool and destroys the pool."""
        if self._pool is not None:
            logger.info("Closing all connections in the pool...")
            self._pool.closeall()
            self._pool = None

    @contextmanager
    def connection_context(self) -> Generator[psycopg2.extensions.connection, None, None]:
        """
        Context manager for database connections.
        Ensures transaction commit on success, rollback on exception,
        and connection cleanup (returning to pool) on completion.

        Yields:
            psycopg2.extensions.connection: An active database connection.
        """
        conn = None
        try:
            conn = self.get_connection()
            yield conn
            conn.commit()
        except Exception as e:
            if conn:
                try:
                    logger.warning("Exception occurred during database operation. Rolling back transaction.")
                    conn.rollback()
                except Exception as rollback_err:
                    logger.error(f"Failed to rollback transaction: {rollback_err}")
            raise e
        finally:
            if conn is not None:
                self.put_connection(conn)

# Singleton instance for database connection management
connection_manager = ConnectionManager()
