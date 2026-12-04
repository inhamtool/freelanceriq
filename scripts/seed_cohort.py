"""
Cohort seeding script for LinkedInIQ.
Fetches cohort URLs, flags them as is_cohort=TRUE in PostgreSQL, and computes benchmark statistics.
"""
import sys
import os
import time
import json
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import psycopg2.extras
from database.connection import connection_manager
from services.profile_fetcher import ProfileFetcher
from utils.helper import setup_logger
from config import config

logger = setup_logger(__name__, config.log_level)


def init_benchmark_table():
    sql = """
    CREATE TABLE IF NOT EXISTS linkedin_benchmarks (
        id SERIAL PRIMARY KEY,
        benchmark_type TEXT NOT NULL DEFAULT 'skill',
        skill TEXT,
        frequency INTEGER,
        pct_of_cohort NUMERIC,
        metrics_json JSONB,
        updated_at TIMESTAMPTZ DEFAULT now()
    );
    """
    with connection_manager.connection_context() as conn:
        with conn.cursor() as cur:
            cur.execute(sql)


def compute_benchmarks():
    """Computes skill frequency and aggregate metrics for cohort profiles."""
    init_benchmark_table()

    # Query all cohort profiles (fallback to all profiles if cohort count is small)
    sql = """
    SELECT id, skills, experience, followers, connections
    FROM linkedin_profiles
    WHERE is_cohort = TRUE;
    """
    with connection_manager.connection_context() as conn:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(sql)
            rows = cur.fetchall()

            if not rows:
                # If no specific cohort profiles flagged yet, use all profiles in table
                cur.execute("SELECT id, skills, experience, followers, connections FROM linkedin_profiles;")
                rows = cur.fetchall()

    total_profiles = len(rows)
    if total_profiles == 0:
        logger.warning("No profiles available to compute benchmarks.")
        return

    skill_counts = {}
    total_followers = 0
    followers_count_valid = 0
    total_connections = 0
    connections_count_valid = 0
    total_exp_years = 0
    exp_count_valid = 0

    for r in rows:
        # Skills
        skills = r.get("skills") or []
        if isinstance(skills, list):
            for s in set(skills):
                if isinstance(s, str) and s.strip():
                    skill_name = s.strip()
                    skill_counts[skill_name] = skill_counts.get(skill_name, 0) + 1

        # Followers
        f = r.get("followers")
        if f is not None:
            total_followers += f
            followers_count_valid += 1

        # Connections
        c = r.get("connections")
        if c is not None:
            total_connections += c
            connections_count_valid += 1

        # Experience entries
        exp = r.get("experience") or []
        if isinstance(exp, list) and len(exp) > 0:
            total_exp_years += len(exp) * 1.5  # Estimated average duration per position
            exp_count_valid += 1

    avg_followers = round(total_followers / followers_count_valid) if followers_count_valid > 0 else 0
    avg_connections = round(total_connections / connections_count_valid) if connections_count_valid > 0 else 0
    avg_experience_years = round(total_exp_years / exp_count_valid, 1) if exp_count_valid > 0 else 0

    with connection_manager.connection_context() as conn:
        with conn.cursor() as cur:
            cur.execute("TRUNCATE TABLE linkedin_benchmarks;")

            # Insert top skills
            sorted_skills = sorted(skill_counts.items(), key=lambda x: x[1], reverse=True)
            for skill, freq in sorted_skills:
                pct = round((freq / total_profiles) * 100, 2)
                cur.execute(
                    """
                    INSERT INTO linkedin_benchmarks (benchmark_type, skill, frequency, pct_of_cohort, updated_at)
                    VALUES ('skill', %s, %s, %s, now());
                    """,
                    (skill, freq, pct)
                )

            # Insert aggregate metric row
            aggregates = {
                "total_profiles": total_profiles,
                "avg_followers": avg_followers,
                "avg_connections": avg_connections,
                "avg_experience_years": avg_experience_years
            }
            cur.execute(
                """
                INSERT INTO linkedin_benchmarks (benchmark_type, metrics_json, updated_at)
                VALUES ('aggregate', %s, now());
                """,
                (json.dumps(aggregates),)
            )

    logger.info(f"Successfully computed and stored benchmarks for {total_profiles} profiles.")


def seed_cohort():
    urls_file = Path(__file__).resolve().parent.parent / "data" / "cohort_urls.txt"
    if not urls_file.exists():
        logger.error(f"Cohort URLs file not found at {urls_file}")
        return

    with open(urls_file, "r", encoding="utf-8") as f:
        lines = f.readlines()

    urls = [line.strip() for line in lines if line.strip() and not line.strip().startswith("#")]
    logger.info(f"Loaded {len(urls)} cohort URLs from {urls_file}")

    fetcher = ProfileFetcher()

    # Check monthly usage safety guard
    with connection_manager.connection_context() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM linkedin_profiles;")
            existing_count = cur.fetchone()[0]

    if existing_count >= 4000:
        logger.warning(f"BUDGET GUARD: Existing profile count is {existing_count}. Approaching 5,000 monthly limit.")
    if existing_count >= 4500:
        logger.error("BUDGET GUARD HARD STOP: Exceeds 4,500 limit. Halting cohort seeding.")
        return

    processed = 0
    for idx, url in enumerate(urls, start=1):
        try:
            logger.info(f"Processing cohort profile ({idx}/{len(urls)}): {url}")
            fetcher.fetch(url, is_cohort=True)
            processed += 1
        except Exception as e:
            logger.error(f"Failed to fetch cohort profile {url}: {e}")

        if idx % 10 == 0:
            logger.info(f"Progress: {idx}/{len(urls)} profiles processed.")

        time.sleep(1)

    logger.info("Cohort seeding completed. Computing benchmark statistics...")
    compute_benchmarks()


if __name__ == "__main__":
    seed_cohort()
