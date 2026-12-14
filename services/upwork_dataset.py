"""Read-only access to synthetic Upwork writing examples."""
import re

from services.library_summary import summarize_library


def reference_schema(db):
    """Recognize both the old vector-only table and the expanded schema."""
    row = db.fetch_one("""
        SELECT to_regclass('public.upwork_benchmarks') IS NOT NULL AS available,
               EXISTS (
                   SELECT FROM pg_attribute
                   WHERE attrelid = to_regclass('public.upwork_benchmarks')
                     AND attname = 'search_document' AND NOT attisdropped
               ) AS searchable
    """)
    return row or {"available": False, "searchable": False}


def dataset_summary(db):
    rows = []
    if reference_schema(db)["searchable"]:
        rows = db.fetch_all("""
            SELECT main_skill, subskill, count(*) AS size, min(headline) AS example
            FROM public.upwork_benchmarks
            WHERE is_synthetic AND search_document IS NOT NULL
            GROUP BY main_skill, subskill
            ORDER BY main_skill, size DESC, subskill
        """)
    return summarize_library(rows)


# Ignore generic job titles and filler words that otherwise match unrelated fields.
_GENERIC = set("""
    the and for with from your you into best top rated plus expert specialist senior junior
    professional certified experienced lead freelancer developer development engineer designer
    consultant manager services solutions projects work help build building years experience
""".split())


def find_examples(db, headline, skills):
    """Match exact skill tags first, then rank headline, skills and taxonomy using GIN."""
    words = re.findall(r"[a-z][a-z0-9]{1,39}", " ".join([headline, *skills]).lower())
    terms = list(dict.fromkeys(w for w in words if w not in _GENERIC))[:40]
    if not terms and not skills:
        return []
    return db.fetch_all("""
        WITH query AS (SELECT to_tsquery('simple', NULLIF(%s, '')) AS terms),
        matches AS MATERIALIZED (
            SELECT profile_id, ts_rank(search_document, query.terms) AS relevance,
                   ARRAY(SELECT tag FROM jsonb_array_elements_text(skills) AS tag
                         WHERE lower(tag) = ANY(%s::text[])) AS shared_skills
            FROM public.upwork_benchmarks CROSS JOIN query
            WHERE is_synthetic AND search_document IS NOT NULL
              AND (search_document @@ query.terms OR skills ?| %s::text[])
        )
        SELECT headline, main_skill, subskill, left(overview, 320) AS opening, shared_skills
        FROM matches JOIN public.upwork_benchmarks USING (profile_id)
        WHERE is_synthetic
        ORDER BY cardinality(shared_skills) DESC, relevance DESC NULLS LAST, profile_id
        LIMIT 3
    """, (" | ".join(terms), [tag.lower() for tag in skills], skills))
