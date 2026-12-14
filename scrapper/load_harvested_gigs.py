#!/usr/bin/env python3
"""
load_harvested_gigs.py — Phase 1: load harvested JSONL files into the
harvested_gigs table (created separately by your schema migration SQL —
this script does NOT create the table, it only checks it exists).

Each line of input is expected to look like:
{"gig_url": "...", "category": "...", "subcategory": "...",
 "category_name": "...", "rank_page": 1, "rank_position": 41,
 "scraped": false, "harvested_at": 1781875264.85828}

Safe to re-run: re-loading a file updates category/rank info for existing
rows but never resets `status` back to 'pending' for rows already worked
on by the orchestrator.

ENV VARS:
    DATABASE_URL   e.g. postgresql://user:pass@localhost:5432/fiverriq

USAGE:
    python load_harvested_gigs.py --files harvest_1.jsonl harvest_2.jsonl
    python load_harvested_gigs.py --glob "harvest_*.jsonl"
"""

import argparse
import glob
import json
import os
import sys

from dotenv import load_dotenv
import psycopg2
import psycopg2.extras

load_dotenv()

DATABASE_URL = os.environ.get("DATABASE_URL")


CHECK_TABLE_SQL = """
SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_name = 'harvested_gigs'
);
"""


def get_conn():
    if not DATABASE_URL:
        sys.exit("DATABASE_URL is not set. Export it or put it in a .env file.")
    return psycopg2.connect(DATABASE_URL)


def ensure_table_exists(conn):
    """We don't create the table here — it's owned by your schema migration
    (fiverr_dataset_upgrade.sql). This just fails loudly with a clear message
    instead of silently inserting into the wrong/old shape of table."""
    with conn.cursor() as cur:
        cur.execute(CHECK_TABLE_SQL)
        exists = cur.fetchone()[0]
    if not exists:
        sys.exit(
            "harvested_gigs table does not exist. Run your schema migration "
            "SQL first, then re-run this script."
        )


def load_rows(file_paths):
    unique_rows = {}
    for path in file_paths:
        with open(path) as fh:
            for line_num, line in enumerate(fh, 1):
                line = line.strip()
                if not line:
                    continue
                try:
                    obj = json.loads(line)
                except json.JSONDecodeError as e:
                    print(f"  Skipping bad line {path}:{line_num} — {e}")
                    continue
                url = obj.get("gig_url")
                if not url:
                    print(f"  Skipping line {path}:{line_num} — no gig_url")
                    continue
                unique_rows[url] = (
                    url,
                    obj.get("category"),
                    obj.get("subcategory"),
                    obj.get("category_name"),
                    obj.get("rank_page"),
                    obj.get("rank_position"),
                    obj.get("harvested_at"),  # float epoch seconds — converted in SQL via to_timestamp()
                )
    return list(unique_rows.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--files", nargs="+", help="Explicit JSONL file paths")
    parser.add_argument("--glob", dest="glob_pattern", help='Glob pattern, e.g. "harvest_*.jsonl"')
    parser.add_argument("--limit", type=int, help="Limit number of unique rows to load")
    parser.add_argument("--truncate", action="store_true", help="Truncate table before loading")
    args = parser.parse_args()

    if not args.files and not args.glob_pattern:
        sys.exit("Provide --files one two three.jsonl OR --glob \"pattern*.jsonl\"")

    file_paths = list(args.files or [])
    if args.glob_pattern:
        file_paths += glob.glob(args.glob_pattern)

    if not file_paths:
        sys.exit("No files matched.")

    print(f"Reading {len(file_paths)} file(s)...")
    rows = load_rows(file_paths)
    if args.limit:
        rows = rows[:args.limit]
    print(f"Parsed {len(rows)} rows.")

    if not rows:
        print("Nothing to load.")
        return

    conn = get_conn()
    ensure_table_exists(conn)

    with conn:
        with conn.cursor() as cur:
            if args.truncate:
                print("Truncating harvested_gigs table...")
                cur.execute("TRUNCATE TABLE harvested_gigs")

            psycopg2.extras.execute_values(
                cur,
                """
                INSERT INTO harvested_gigs
                    (gig_url, category, subcategory, category_name, rank_page, rank_position, harvested_at)
                VALUES %s
                ON CONFLICT (gig_url) DO UPDATE SET
                    category = EXCLUDED.category,
                    subcategory = EXCLUDED.subcategory,
                    category_name = EXCLUDED.category_name,
                    rank_page = EXCLUDED.rank_page,
                    rank_position = EXCLUDED.rank_position,
                    harvested_at = EXCLUDED.harvested_at
                """,
                rows,
                # the last column is wrapped in to_timestamp() so the float
                # epoch from JSONL converts cleanly into the TIMESTAMP column
                template="(%s, %s, %s, %s, %s, %s, to_timestamp(%s))",
            )

            # Mark any gigs that were already successfully scraped as scraped
            cur.execute(
                """
                UPDATE harvested_gigs
                SET status = 'scraped'
                WHERE gig_url IN (SELECT gig_url FROM gigs)
                  AND status != 'scraped'
                """
            )

            cur.execute("SELECT count(*), count(*) FILTER (WHERE status = 'scraped') FROM harvested_gigs")
            total, scraped = cur.fetchone()

    print(f"Done. harvested_gigs now has {total} rows total ({scraped} already marked scraped).")



if __name__ == "__main__":
    main()