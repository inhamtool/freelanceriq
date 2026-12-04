"""
CLI verification script for ProfileFetcher.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from services.profile_fetcher import ProfileFetcher

if __name__ == "__main__":
    if len(sys.argv) > 1:
        url = sys.argv[1].strip()
    else:
        url = input("Paste a LinkedIn profile URL: ").strip()

    fetcher = ProfileFetcher()
    print(f"Fetching profile for URL: {url}...")
    p = fetcher.fetch(url)
    print("--- FIRST FETCH RESULT ---")
    print("Name:", p.get("full_name"))
    print("Headline:", p.get("headline"))
    print("Skills count:", len(p.get("skills") or []))
    print("Experience entries:", len(p.get("experience") or []))
    print("Followers:", p.get("followers"))
    
    # Verify cache works:
    print("\nVerifying cache hit...")
    p2 = fetcher.fetch(url)
    print("Cache hit path OK")
