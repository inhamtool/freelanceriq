"""
Fiverr Gig URL Harvester (Smart Hybrid Proxy-to-Direct Fallback)
Usage:
    python harvest_gigs.py --file categories.xlsx --pages 1 --output my_gigs.jsonl --batch_index 3
"""
import pandas as pd
import argparse
import json
import sys
import time
import random
from urllib.parse import urlparse, urlencode, parse_qs, urlunparse

# ── IMPERSONATION SCRAPER LAYER ──────────────────────────────────────────────
from curl_cffi import requests as curl_requests
from bs4 import BeautifulSoup

BASE_HEADERS = {
    "Accept-Language": "en-US,en;q=0.9",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8",
    "Referer": "https://www.google.com/",
    "Upgrade-Insecure-Requests": "1",
}

# Webshare pool
PROXY_POOL = [
    "http://ghbcuucn:g0ociypn6ifx@31.59.20.176:6754",
    "http://ghbcuucn:g0ociypn6ifx@92.113.242.158:6742",
    "http://ghbcuucn:g0ociypn6ifx@38.154.203.95:5863",
    "http://ghbcuucn:g0ociypn6ifx@198.105.121.200:6462",
    "http://ghbcuucn:g0ociypn6ifx@64.137.96.74:6661",
    "http://ghbcuucn:g0ociypn6ifx@38.154.185.97:6370"
]

def _fetch(url: str, proxy_string: str, retries: int = 3):
    """Fetches with proxy; immediately falls back to local home IP if proxies are banned."""
    
    # Try with Webshare Proxy Pool first
    proxies = {"http": proxy_string, "https": proxy_string}
    
    for attempt in range(retries):
        delay = random.uniform(3.5, 6.0)
        time.sleep(delay)
        try:
            print(f"    [TRY] Attempting via Proxy...", file=sys.stderr)
            resp = curl_requests.get(
                url,
                headers=BASE_HEADERS,
                impersonate="chrome",
                proxies=proxies,
                timeout=15,
                allow_redirects=True,
            )
            
            if resp.status_code == 403:
                print(f"    [WARN] Proxy returned 403 (Banned Subnet).", file=sys.stderr)
                break # Break out of proxy retry to jump to Local Home IP Fallback
                
            if resp.status_code == 429:
                time.sleep(30)
                continue
                
            resp.raise_for_status()
            return resp
        except Exception as exc:
            print(f"    [WARN] Proxy connection dropped: {exc}", file=sys.stderr)
            break

    # ── LOCAL HOME IP FALLBACK LAYER ──────────────────────────────────────────
    print(f"    [FALLBACK] Routing directly through secure Local Home IP...", file=sys.stderr)
    for direct_attempt in range(3):
        # Slightly longer human sleep to keep your home IP safe and clean
        time.sleep(random.uniform(5.5, 8.5))
        try:
            resp = curl_requests.get(
                url,
                headers=BASE_HEADERS,
                impersonate="chrome",
                timeout=20,
                allow_redirects=True,
            )
            if resp.status_code == 200:
                print(f"    [SUCCESS] Successfully bypassed via Home IP Engine.", file=sys.stderr)
                return resp
            
            if resp.status_code in [403, 429]:
                wait_time = 45 * (direct_attempt + 1)
                print(f"    [RATE-LIMIT] Home IP throttled. Cooling down for {wait_time}s...", file=sys.stderr)
                time.sleep(wait_time)
        except Exception as direct_exc:
            print(f"    [ERROR] Direct attempt error: {direct_exc}", file=sys.stderr)
            
    return None


def scrape_page(url: str, page_number: int, proxy_string: str) -> list[dict]:
    page_url = _build_page_url(url, page_number)
    resp = _fetch(page_url, proxy_string)
    if resp is None:
        print(f"  [SKIP] Could not fetch page {page_number} of {url}", file=sys.stderr)
        return []

    soup = BeautifulSoup(resp.text, "html.parser")
    script = soup.find("script", id="perseus-initial-props")
    if not script or not script.string:
        print(f"  [SKIP] No script payload found on page {page_number}", file=sys.stderr)
        return []

    try:
        data = json.loads(script.string)
    except json.JSONDecodeError as exc:
        print(f"  [SKIP] JSON parse error on page {page_number}: {exc}", file=sys.stderr)
        return []

    display_data = data.get("displayData") or {}
    category     = display_data.get("categoryName") or "N/A"
    subcategory  = display_data.get("subCategoryName") or "N/A"
    category_name = display_data.get("name") or subcategory or category

    items = data.get("items") or []
    if not items:
        items = (data.get("rawListingData") or {}).get("gigs") or []

    if not items:
        return []

    gigs = []
    for index, item in enumerate(items):
        if not isinstance(item, dict):
            continue

        gig_path = item.get("gig_url") or item.get("url") or (
            f"/{item['seller_name']}/{item['cached_slug']}"
            if item.get("seller_name") and item.get("cached_slug") else None
        )
        if not gig_path:
            continue

        gig_url = gig_path if gig_path.startswith("http") else f"https://www.fiverr.com{gig_path}"
        gig_url = gig_url.split("?")[0]

        pos = item.get("pos")
        rank_position = (int(pos) + 1) if pos is not None else (index + 1)

        gigs.append({
            "gig_url":       gig_url,
            "category":      category,
            "subcategory":   subcategory,
            "category_name": category_name,
            "rank_page":     page_number,
            "rank_position": rank_position,
            "scraped":       False,
            "harvested_at":  time.time(),
        })

    return gigs


def _build_page_url(base_url: str, page: int) -> str:
    parsed = urlparse(base_url)
    params = parse_qs(parsed.query, keep_blank_values=True)
    params["page"] = [str(page)]
    flat = {k: v[0] for k, v in params.items()}
    return urlunparse(parsed._replace(query=urlencode(flat)))


# ── MAIN HARVEST LOOP ─────────────────────────────────────────────────────────

def harvest(batch_items: list[dict], pages: int, out_fh, target: int | None, all_gigs_count: int) -> list[dict]:
    seen_urls = set()
    batch_gigs = []

    for item in batch_items:
        base_url = item["url"]
        current_proxy = random.choice(PROXY_POOL)
        print(f"\n[URL] {base_url}", file=sys.stderr)
        
        consecutive_empty = 0

        for page in range(1, pages + 1):
            if target and (all_gigs_count + len(batch_gigs)) >= target:
                print(f"[DONE] Reached target of {target} gigs.", file=sys.stderr)
                return batch_gigs

            print(f"  Scraping page {page}/{pages} …", file=sys.stderr)
            gigs = scrape_page(base_url, page, current_proxy)

            if not gigs:
                consecutive_empty += 1
                if consecutive_empty >= 3:
                    print(f"  [STOP] No results left.", file=sys.stderr)
                    break
                continue

            consecutive_empty = 0
            new = 0
            for g in gigs:
                if g["gig_url"] in seen_urls:
                    continue
                seen_urls.add(g["gig_url"])
                batch_gigs.append(g)
                new += 1

                line = json.dumps(g, ensure_ascii=False)
                print(line)

                if out_fh:
                    out_fh.write(line + "\n")
                    out_fh.flush()

            print(f"  → {new} new gigs (total in this batch: {len(batch_gigs)})", file=sys.stderr)

    return batch_gigs


def chunk_list(lst, chunk_size):
    for i in range(0, len(lst), chunk_size):
        yield lst[i:i + chunk_size]


# ── CLI ENTRYPOINT ────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Harvest Fiverr gig URLs in precise segments.")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--url",  help="Single Fiverr category URL")
    group.add_argument("--file", help="Excel file or text file with Fiverr URLs")

    parser.add_argument("--pages",  type=int, default=49,   help="Max pages per URL (default: 49)")
    parser.add_argument("--target", type=int, default=None, help="Stop after N total gigs (optional)")
    parser.add_argument("--output", default=None,           help="JSONL output filename (optional)")
    parser.add_argument("--batch-index", "--batch_index", type=int, default=None, help="Index of single batch to run")

    args = parser.parse_args()
    structured_items = []

    if args.url:
        structured_items.append({"main_category": "Manual", "sub_category": "Manual", "url": args.url.strip()})
    else:
        if args.file.endswith(".xlsx"):
            df = pd.read_excel(args.file).dropna(subset=["URL"])
            for _, row in df.iterrows():
                structured_items.append({
                    "main_category": str(row.get("Main Category", "N/A")).strip(),
                    "sub_category": str(row.get("Sub Category", "N/A")).strip(),
                    "url": str(row["URL"]).strip().rstrip("\\")
                })

    chunks = list(chunk_list(structured_items, 10))
    print(f"Total Target URLs found inside source file: {len(structured_items)}", file=sys.stderr)
    print(f"Total structured 10-URL batches available: {len(chunks)}", file=sys.stderr)        

    out_fh = open(args.output, "a", encoding="utf-8") if args.output else None
    all_gigs_count = 0

    try:
        for batch_no, batch_items in enumerate(chunks, start=1):
            if args.batch_index is not None and batch_no != args.batch_index:
                continue

            print(f"\n==========================================", file=sys.stderr)
            print(f"===== EXECUTION BATCH {batch_no}/{len(chunks)} =====", file=sys.stderr)
            print(f"==========================================", file=sys.stderr)
            for idx, item in enumerate(batch_items, start=1):
                print(f"{idx}. [{item['main_category']} -> {item['sub_category']}] : {item['url']}", file=sys.stderr)
            print(f"==========================================\n", file=sys.stderr)

            gigs = harvest(batch_items, args.pages, out_fh, args.target, all_gigs_count)
            all_gigs_count += len(gigs)
            
            if args.batch_index is not None:
                print(f"\n[INFO] Finished Batch #{args.batch_index}. Closing safely.", file=sys.stderr)
                break
    finally:
        if out_fh:
            out_fh.close()


if __name__ == "__main__":
    main()