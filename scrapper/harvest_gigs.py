"""
Fiverr Gig URL Harvester — Playwright Anti-Crash Edition
Usage:
    python harvest_gigs.py --file categories.xlsx --pages 1 --output my_gigs.jsonl --batch_index 11
"""
import pandas as pd
import argparse
import json
import sys
import time
import random
from urllib.parse import urlparse, urlencode, parse_qs, urlunparse
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup

# ── BROWSER EXTRACTION LAYER ─────────────────────────────────────────────────

def scrape_page_with_browser(browser_page, url: str, page_number: int) -> list[dict]:
    """Uses a real Chrome tab to load Fiverr and extract hidden JSON data."""
    page_url = _build_page_url(url, page_number)
    
    try:
        time.sleep(random.uniform(2.5, 4.0))
        print(f"    [BROWSER] Navigating to: {page_url}", file=sys.stderr)
        
        # Open page and wait until DOM is ready
        browser_page.goto(page_url, wait_until="domcontentloaded", timeout=45000)
        
        # Smooth human scroll action
        browser_page.evaluate("window.scrollTo(0, document.body.scrollHeight / 3);")
        time.sleep(random.uniform(1.0, 2.0))
        
        html_content = browser_page.content()
        soup = BeautifulSoup(html_content, "html.parser")
        
        script = soup.find("script", id="perseus-initial-props")
        if not script or not script.string:
            print(f"  [SKIP] No payload block on page {page_number}", file=sys.stderr)
            return []

        data = json.loads(script.string)
        
    except Exception as exc:
        print(f"    [ERROR] Browser page processing failed: {exc}", file=sys.stderr)
        return []

    display_data = data.get("displayData") or {}
    category     = display_data.get("categoryName") or "N/A"
    subcategory  = display_data.get("subCategoryName") or "N/A"
    category_name = display_data.get("name") or subcategory or category

    items = data.get("items") or []
    if not items:
        items = (data.get("rawListingData") or {}).get("gigs") or []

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

def harvest(browser_page, batch_items: list[dict], pages: int, out_fh, batch_no: int) -> int:
    seen_urls = set()
    gigs_saved_count = 0

    for item in batch_items:
        base_url = item["url"]
        print(f"\n[URL] {base_url}", file=sys.stderr)
        consecutive_empty = 0

        for page in range(1, pages + 1):
            gigs = scrape_page_with_browser(browser_page, base_url, page)

            if not gigs:
                consecutive_empty += 1
                if consecutive_empty >= 2:
                    break
                continue

            consecutive_empty = 0
            new_gigs = 0
            for g in gigs:
                if g["gig_url"] in seen_urls:
                    continue
                seen_urls.add(g["gig_url"])
                gigs_saved_count += 1
                new_gigs += 1

                line = json.dumps(g, ensure_ascii=False)
                print(line)

                if out_fh:
                    out_fh.write(line + "\n")
                    out_fh.flush()

            print(f"  → {new_gigs} gigs captured (Total in Batch {batch_no}: {gigs_saved_count})", file=sys.stderr)

    return gigs_saved_count


def chunk_list(lst, chunk_size):
    for i in range(0, len(lst), chunk_size):
        yield lst[i:i + chunk_size]


# ── CLI ENTRYPOINT ────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Harvest Fiverr using clean Playwright contexts.")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--file", help="Excel file containing your target URLs")
    group.add_argument("--url",  help="Single URL validation check")

    parser.add_argument("--pages",       type=int, default=1, help="Pages per category")
    parser.add_argument("--output",      default="my_gigs.jsonl", help="Output file")
    parser.add_argument("--batch-index", "--batch_index", type=int, default=None, help="Batch number to run")

    args = parser.parse_args()
    structured_items = []

    if args.url:
        structured_items.append({"main_category": "Manual", "sub_category": "Manual", "url": args.url.strip()})
    else:
        df = pd.read_excel(args.file).dropna(subset=["URL"])
        for _, row in df.iterrows():
            url_str = str(row["URL"]).strip().rstrip("\\")
            # CRITICAL FILTER: Drops placeholder text lines and broken Excel headers completely
            if "fiverr.com" not in url_str.lower() or url_str.lower() == "url":
                continue
            structured_items.append({
                "main_category": str(row.get("Main Category", "N/A")).strip(),
                "sub_category": str(row.get("Sub Category", "N/A")).strip(),
                "url": url_str
            })

    chunks = list(chunk_list(structured_items, 10))
    print(f"Total Target URLs found inside source file: {len(structured_items)}", file=sys.stderr)
    print(f"Total structured 10-URL batches available: {len(chunks)}", file=sys.stderr)        

    out_fh = open(args.output, "a", encoding="utf-8") if args.output else None

    with sync_playwright() as p:
        print("\n[LAUNCHING] Starting Visible Chrome Context Instance...", file=sys.stderr)
        
        # Forced headless=False so you can physically watch it crawl and see errors live
        browser = p.chromium.launch(headless=False, args=["--disable-blink-features=AutomationControlled"])
        
        context = browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
            viewport={"width": 1280, "height": 800}
        )
        browser_page = context.new_page()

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

                harvest(browser_page, batch_items, args.pages, out_fh, batch_no)
                
                if args.batch_index is not None:
                    break
        finally:
            context.close()
            browser.close()
            if out_fh:
                out_fh.close()

    print(f"\n[DONE] Finished execution loop.", file=sys.stderr)


if __name__ == "__main__":
    main()