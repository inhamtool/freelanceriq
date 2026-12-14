#!/usr/bin/env python3
"""
scrape_orchestrator.py — Phase 2: drive your existing Flask /api/scrape
endpoint (run_full_pipeline) over every pending/retryable row in
harvested_gigs.

This does NOT reimplement storage — it calls your real API, which already
handles scraping + analysis + DB storage via FiverrStorageService. This
script's only job is: pick rows, call the API, mark them done, retry
failures, and let you resume safely at any point.

Uses the `status` column (pending / in_progress / scraped / failed_retryable /
failed_permanent) from your schema migration — NOT a plain boolean. `scraped`
still exists as a generated column for reads, but it can no longer be
written to directly, so all updates go through `status`.

ENV VARS:
    DATABASE_URL    e.g. postgresql://user:pass@localhost:5432/fiverriq
    FLASK_API_URL   e.g. http://localhost:5000  (no trailing slash, no /api/scrape)

USAGE:
    # Always test small first
    python scrape_orchestrator.py run --concurrency 2 --limit 10

    # Check progress
    python scrape_orchestrator.py status

    # Full run once you've picked a concurrency from testing
    python scrape_orchestrator.py run --concurrency 5

    # Retry rows that hit failed_permanent (exhausted retries)
    python scrape_orchestrator.py run --retry-failed --concurrency 3

    # Recover rows stuck "in_progress" from a crashed/killed run
    python scrape_orchestrator.py reset-stuck
"""

import argparse
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

from dotenv import load_dotenv
import psycopg2
import requests

load_dotenv()

DATABASE_URL = os.environ.get("DATABASE_URL")

FLASK_API_URL = os.environ.get("FLASK_API_URL", "http://localhost:5000").rstrip("/")


def get_conn():
    if not DATABASE_URL:
        sys.exit("DATABASE_URL is not set.")
    return psycopg2.connect(DATABASE_URL)


def call_scrape(row, timeout):
    """row = (gig_url, category_name, subcategory, rank_position, rank_page)"""
    gig_url, category_name, subcategory, rank_position, rank_page = row
    payload = {
        "gig_url": gig_url,
        "search_keyword": category_name,   # mapped from category_name per your choice
        "rank_position": rank_position,
        "page_number": rank_page,
    }
    try:
        resp = requests.post(f"{FLASK_API_URL}/api/scrape", json=payload, timeout=timeout)
        if resp.status_code == 200:
            return gig_url, True, None
        try:
            err = resp.json().get("error", resp.text[:300])
        except Exception:
            err = resp.text[:300]
        return gig_url, False, f"HTTP {resp.status_code}: {err}"
    except requests.RequestException as e:
        return gig_url, False, f"request_error: {e}"


def claim_rows(conn, limit, max_attempts, retry_failed):
    """Atomically pick rows and flip them to in_progress in one transaction,
    so two orchestrator runs (or a retry) never grab the same URL at once.
    FOR UPDATE SKIP LOCKED makes this safe even with overlapping runs."""
    status_filter = "status = 'failed_permanent'" if retry_failed else "status IN ('pending', 'failed_retryable')"
    limit_clause = "LIMIT %s" if limit else ""
    query = f"""
        UPDATE harvested_gigs
        SET status = 'in_progress'
        WHERE gig_url IN (
            SELECT gig_url FROM harvested_gigs
            WHERE {status_filter} AND attempts < %s
            ORDER BY rank_position ASC NULLS LAST
            {limit_clause}
            FOR UPDATE SKIP LOCKED
        )
        RETURNING gig_url, category_name, subcategory, rank_position, rank_page
    """
    params = (max_attempts, limit) if limit else (max_attempts,)
    with conn:
        with conn.cursor() as cur:
            cur.execute(query, params)
            return cur.fetchall()


def cmd_run(args):
    conn = get_conn()
    try:
        rows = claim_rows(conn, args.limit, args.max_attempts, args.retry_failed)
    finally:
        conn.close()

    print(f"Processing {len(rows)} URLs via {FLASK_API_URL}/api/scrape "
          f"(concurrency={args.concurrency}, timeout={args.timeout}s)")

    if not rows:
        print("Nothing to do.")
        return

    success_count = 0
    fail_count = 0
    processed = 0
    start = time.time()

    with ThreadPoolExecutor(max_workers=args.concurrency) as pool:
        futures = {pool.submit(call_scrape, r, args.timeout): r for r in rows}
        for future in as_completed(futures):
            gig_url, ok, error = future.result()
            processed += 1
            
            write_conn = get_conn()
            try:
                with write_conn:
                    with write_conn.cursor() as cur:
                        if ok:
                            cur.execute(
                                """
                                UPDATE harvested_gigs
                                SET status = 'scraped',
                                    attempts = attempts + 1,
                                    last_attempted_at = now(),
                                    last_error = NULL
                                WHERE gig_url = %s
                                """,
                                (gig_url,),
                            )
                            success_count += 1
                        else:
                            cur.execute(
                                """
                                UPDATE harvested_gigs
                                SET status = CASE
                                        WHEN attempts + 1 >= %s THEN 'failed_permanent'
                                        ELSE 'failed_retryable'
                                    END,
                                    attempts = attempts + 1,
                                    last_attempted_at = now(),
                                    last_error = %s
                                WHERE gig_url = %s
                                """,
                                (args.max_attempts, error, gig_url),
                            )
                            fail_count += 1
                            print(f"  FAILED {gig_url} — {error}")
            except Exception as e:
                print(f"  Database update failed for {gig_url}: {e}")
            finally:
                write_conn.close()

            if processed % 25 == 0 or processed == len(rows):
                elapsed = time.time() - start
                rate = processed / elapsed if elapsed > 0 else 0
                print(f"  {processed}/{len(rows)} done (ok={success_count}, fail={fail_count}, "
                      f"{rate:.2f} req/s)")

    elapsed = time.time() - start
    print(f"\nFinished in {elapsed:.1f}s: {success_count} succeeded, {fail_count} failed.")
    if fail_count:
        print("Run `status` to see failure breakdown, or `run --retry-failed` to retry exhausted ones.")


def cmd_status(args):
    conn = get_conn()
    with conn:
        with conn.cursor() as cur:
            cur.execute("SELECT count(*) FROM harvested_gigs")
            total = cur.fetchone()[0]
            cur.execute("SELECT status, count(*) FROM harvested_gigs GROUP BY status")
            counts = dict(cur.fetchall())

    print(f"Total:            {total}")
    print(f"Pending:          {counts.get('pending', 0)}")
    print(f"In progress:      {counts.get('in_progress', 0)}")
    print(f"Scraped:          {counts.get('scraped', 0)}")
    print(f"Failed (retry):   {counts.get('failed_retryable', 0)}")
    print(f"Failed (perm.):   {counts.get('failed_permanent', 0)}")

    if counts.get('failed_permanent', 0):
        with conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT gig_url, last_error FROM harvested_gigs "
                    "WHERE status = 'failed_permanent' ORDER BY last_attempted_at DESC LIMIT 10"
                )
                print("\nSample of permanently failed URLs:")
                for url, err in cur.fetchall():
                    print(f"  {url} — {err}")


def cmd_reset_stuck(args):
    """If a previous run was killed mid-batch, rows can be left stuck in
    'in_progress' forever since nothing else will pick them up. Run this to
    put them back to 'pending' so the next `run` retries them."""
    conn = get_conn()
    with conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE harvested_gigs SET status = 'pending' WHERE status = 'in_progress' "
                "RETURNING gig_url"
            )
            reset = cur.fetchall()
    print(f"Reset {len(reset)} stuck 'in_progress' rows back to 'pending'.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)

    p_run = sub.add_parser("run", help="Call /api/scrape for pending/retryable rows")
    p_run.add_argument("--concurrency", type=int, default=3, help="Parallel requests to your Flask app")
    p_run.add_argument("--max-attempts", type=int, default=3, help="Retries before a row is marked failed_permanent")
    p_run.add_argument("--limit", type=int, default=None, help="Process at most N rows (use this for testing)")
    p_run.add_argument("--timeout", type=int, default=60, help="Per-request timeout in seconds")
    p_run.add_argument("--retry-failed", action="store_true",
                        help="Instead of fresh rows, retry rows already marked failed_permanent")
    p_run.set_defaults(func=cmd_run)

    p_status = sub.add_parser("status", help="Show scrape progress")
    p_status.set_defaults(func=cmd_status)

    p_reset = sub.add_parser("reset-stuck", help="Reset rows stuck in_progress after a crashed run")
    p_reset.set_defaults(func=cmd_reset_stuck)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    
    main()