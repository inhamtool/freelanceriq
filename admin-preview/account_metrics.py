"""Read aggregate account metrics for the loopback-only admin preview."""

import json
import sys
from contextlib import closing
from pathlib import Path

import psycopg2

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from config import config

with closing(psycopg2.connect(**config.db.get_connection_dict(), connect_timeout=3)) as conn:
    conn.set_session(readonly=True)
    with conn.cursor() as cursor:
        cursor.execute("SET LOCAL statement_timeout = '2s'")
        cursor.execute("""
            SELECT count(*),
                   count(*) FILTER (WHERE is_active),
                   count(*) FILTER (WHERE NOT is_active),
                   count(*) FILTER (WHERE created_at >= now() - interval '7 days'),
                   count(*) FILTER (WHERE created_at >= now() - interval '30 days')
            FROM public.users
        """)
        print(json.dumps(dict(zip(
            ("total", "enabled", "restricted", "new7", "new30"), cursor.fetchone()
        ))))
