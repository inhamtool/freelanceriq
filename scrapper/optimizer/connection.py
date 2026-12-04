from contextlib import contextmanager
from pathlib import Path

import psycopg2
import psycopg2.extras

from optimizer.config import get_database_url


@contextmanager
def get_connection():
    conn = psycopg2.connect(get_database_url())
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_database() -> None:
    schema_path = Path(__file__).resolve().parent / "schema.sql"
    sql = schema_path.read_text(encoding="utf-8")
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql)


def fetch_one(cur, query: str, params=None):
    cur.execute(query, params or ())
    return cur.fetchone()


def fetch_all(cur, query: str, params=None):
    cur.execute(query, params or ())
    return cur.fetchall()
