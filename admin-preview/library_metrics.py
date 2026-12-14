"""Read dashboard counts and one public-facing title per group. No user account or capture data."""
from contextlib import closing
import json
from pathlib import Path
import sys

import psycopg2
from psycopg2.extras import RealDictCursor

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from config import config
from services.library_summary import summarize_library


QUERIES = {
    "linkedin": """
        SELECT main_skill_name AS main_skill, primary_subskill_name AS subskill,
               count(*) AS size, min(nullif(trim(headline), '')) AS example
        FROM public.linkedin_profile_examples
        WHERE search_document IS NOT NULL
        GROUP BY 1, 2
        ORDER BY 1, size DESC, 2
    """,
    "fiverr": """
        WITH coverage AS (
            SELECT gig_id, bool_or(embedding IS NOT NULL) AS searchable
            FROM ai.gig_knowledge
            GROUP BY gig_id
        )
        SELECT nullif(trim(g.category), '') AS main_skill, nullif(trim(g.subcategory), '') AS subskill,
               count(*) AS size, min(nullif(trim(g.title), '')) AS example,
               count(*) FILTER (WHERE coverage.searchable) AS vector_count
        FROM public.gigs AS g LEFT JOIN coverage USING (gig_id)
        GROUP BY 1, 2
        ORDER BY 1, size DESC, 2
    """,
}


def library_metrics(platform):
    query = QUERIES[platform]
    with closing(psycopg2.connect(**config.db.get_connection_dict(), connect_timeout=3)) as conn:
        conn.set_session(readonly=True)
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("SET LOCAL statement_timeout = '3s'")
            cur.execute(query)
            rows = cur.fetchall()
    result = summarize_library(rows)
    if platform == "fiverr":
        result["vector_count"] = sum(row["vector_count"] for row in rows)
    return result


if __name__ == "__main__":
    print(json.dumps(library_metrics(sys.argv[1])))
