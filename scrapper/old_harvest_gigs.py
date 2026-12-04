#!/usr/bin/env python3
"""Fiverr Gig URL Harvester CLI

Usage:
  python harvest_gigs.py <urls> [--target-count 5000] [--output harvested_gigs.jsonl]
"""

import sys
import json
import time
import argparse
import random
import os
from urllib.parse import urlparse, parse_qs, urlunparse, urlencode, quote

# Add current dir to import optimizer and fiverr_scraper
sys.path.append(".")
from fiverr_scraper import scrape_fiverr_category

try:
    from optimizer.connection import get_connection
    from optimizer.storage import FiverrStorageService
    DB_AVAILABLE = True
except ImportError:
    DB_AVAILABLE = False


def category_to_search_url(url: str) -> str:
    """Translate a category page URL into a dynamically paginatable search query URL."""
    parsed = urlparse(url)
    path = parsed.path.strip("/")
    parts = [p for p in path.split("/") if p]
    if not parts:
        return url
    
    # Check path pattern to determine keyword
    if parts[0] == "gigs" and len(parts) >= 2:
        keyword = parts[1].replace("-", " ")
    elif parts[0] == "categories" and len(parts) >= 2:
        keyword = parts[-1].replace("-", " ")
    elif len(parts) >= 3 and parts[0] == "qa":
        # extract keyword from legacy pattern
        keyword = parts[2].split("_")[-1].replace("-", " ")
    else:
        keyword = parts[-1].replace("-", " ")
        
    return f"https://www.fiverr.com/search/gigs?query={quote(keyword)}"


def get_page_url(base_url: str, page: int) -> str:
    """Construct URL for a specific page query param."""
    parsed = urlparse(base_url)
    query = parse_qs(parsed.query)
    query["page"] = [str(page)]
    new_query = urlencode(query, doseq=True)
    return urlunparse((
        parsed.scheme,
        parsed.netloc,
        parsed.path,
        parsed.params,
        new_query,
        parsed.fragment
    ))


def save_to_db(gigs: list[dict]) -> bool:
    """Save the list of harvested gigs to the PostgreSQL database if available."""
    if not DB_AVAILABLE:
        print("Database modules not imported. Skipping database store.", file=sys.stderr)
        return False
    try:
        with get_connection() as conn:
            storage = FiverrStorageService(conn)
            # Ensure table exists first in case migration wasn't run
            with conn.cursor() as cur:
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS harvested_gigs (
                        gig_url             TEXT PRIMARY KEY,
                        category            TEXT,
                        subcategory         TEXT,
                        category_name       TEXT,
                        rank_page           INT,
                        rank_position       INT,
                        scraped             BOOLEAN DEFAULT FALSE,
                        harvested_at        DOUBLE PRECISION
                    );
                    """
                )
            storage.upsert_harvested_gigs(gigs)
        return True
    except Exception as e:
        print(f"Database error during store: {e}. Proceeding offline...", file=sys.stderr)
        return False


def main():
    parser = argparse.ArgumentParser(description="Harvest Fiverr Gig URLs from category/search pages")
    parser.add_argument("urls", nargs="+", help="Fiverr search or category URLs to harvest from")
    parser.add_argument("--target-count", type=int, default=5000, help="Total target number of gig URLs to harvest")
    parser.add_argument("--output", type=str, default="harvested_gigs.jsonl", help="Output JSONL filename")
    parser.add_argument("--max-pages-per-url", type=int, default=30, help="Max pages to scrape per base URL")

    args = parser.parse_args()

    seen_urls = set()
    total_harvested = 0
    all_gigs = []

    # Read existing harvested file to load state and seen URLs
    if os.path.exists(args.output):
        try:
            with open(args.output, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line:
                        try:
                            gig = json.loads(line)
                            url = gig.get("gig_url")
                            if url and url not in seen_urls:
                                seen_urls.add(url)
                                total_harvested += 1
                        except Exception:
                            pass
            print(f"Loaded {total_harvested} existing harvested URLs from {args.output}.", file=sys.stderr)
        except Exception as e:
            print(f"Warning: could not read existing output file: {e}", file=sys.stderr)

    print(f"Starting harvester. Target count: {args.target_count} gig URLs. Currently at {total_harvested}.", file=sys.stderr)
    print(f"URLs to process: {len(args.urls)}", file=sys.stderr)

    # Open output file in append mode
    try:
        out_file = open(args.output, "a", encoding="utf-8")
    except Exception as e:
        print(f"Error opening output file {args.output}: {e}", file=sys.stderr)
        sys.exit(1)

    try:
        for base_url in args.urls:
            if total_harvested >= args.target_count:
                print("Target count reached. Stopping.", file=sys.stderr)
                break

            print(f"Processing base URL: {base_url}", file=sys.stderr)
            
            page1_urls = set()
            active_url = base_url
            use_search_fallback = False
            
            for page in range(1, args.max_pages_per_url + 1):
                if total_harvested >= args.target_count:
                    break
                
                # Use search query fallback if page 2 results were duplicates
                if use_search_fallback:
                    page_url = get_page_url(category_to_search_url(base_url), page)
                else:
                    page_url = get_page_url(active_url, page)
                    
                print(f"Scraping page {page}: {page_url}", file=sys.stderr)
                
                try:
                    gigs = scrape_fiverr_category(page_url, page)
                    if not gigs:
                        print(f"No gigs returned on page {page}. Moving to next URL.", file=sys.stderr)
                        break
                    
                    # Track URLs of page 1 to check for pagination duplication
                    if page == 1:
                        page1_urls = {g["gig_url"] for g in gigs}
                    # If page 2 has identical elements, activate the fallback to search URL
                    elif page == 2 and not use_search_fallback:
                        page2_urls = {g["gig_url"] for g in gigs}
                        if page2_urls == page1_urls and len(page1_urls) > 0:
                            print(f"Detected duplicate results on page 2. Category page does not support direct page queries. Falling back to search URL pagination...", file=sys.stderr)
                            use_search_fallback = True
                            page_url = get_page_url(category_to_search_url(base_url), page)
                            print(f"Scraping page {page} (fallback): {page_url}", file=sys.stderr)
                            gigs = scrape_fiverr_category(page_url, page)
                            if not gigs:
                                print(f"No gigs returned on fallback page {page}. Moving to next URL.", file=sys.stderr)
                                break
                    
                    # Store current page's results
                    saved_this_page = 0
                    for gig in gigs:
                        url = gig.get("gig_url")
                        if url in seen_urls:
                            continue
                        seen_urls.add(url)
                        
                        # Print JSON to stdout as requested by the user
                        print(json.dumps(gig, ensure_ascii=False))
                        # Write to output file
                        out_file.write(json.dumps(gig, ensure_ascii=False) + "\n")
                        out_file.flush()
                        
                        all_gigs.append(gig)
                        total_harvested += 1
                        saved_this_page += 1
                        
                        if total_harvested >= args.target_count:
                            break
                            
                    print(f"Harvested {saved_this_page} new gigs from page {page}. Total: {total_harvested}", file=sys.stderr)
                    
                    # Attempt DB save for this page's chunk to persist progress
                    if DB_AVAILABLE:
                        save_to_db(gigs)
                        
                    # Politeness delay
                    time.sleep(random.uniform(5.0, 10.0))
                    
                except Exception as e:
                    print(f"Error scraping page {page} of {base_url}: {e}", file=sys.stderr)
                    # If it's a 404 or 410, there are no more pages for this URL, so break and move to next URL
                    if "404" in str(e) or "410" in str(e):
                        print(f"Received end-of-list status code error for page {page}. Moving to next URL.", file=sys.stderr)
                        break
                    # Politeness backoff if blocked or error
                    time.sleep(10)
                    continue

    finally:
        out_file.close()

    print(f"Harvester finished. Saved {total_harvested} gig URLs to {args.output}.", file=sys.stderr)


if __name__ == "__main__":
    main()

