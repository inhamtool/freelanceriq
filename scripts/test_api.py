"""
Test script for /api/analyze-linkedin endpoint.
Uses Flask test client to verify full end-to-end analysis logic.
"""
import sys
import json
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from scrapper.app import app

def test_analyze_linkedin():
    client = app.test_client()
    url = "https://www.linkedin.com/in/williamhgates"

    print(f"Sending POST request to /api/analyze-linkedin with URL: {url}...")
    res = client.post("/api/analyze-linkedin", json={"url": url})

    print(f"Status Code: {res.status_code}")
    data = res.get_json()

    if res.status_code == 200:
        print("--- ANALYSIS PAYLOAD RECEIVED ---")
        analysis = data.get("analysis", {})
        print("Top-level JSON keys:", list(analysis.keys()))
        print("Overall Score:", analysis.get("overall_score"))
        print("Score Breakdown:", analysis.get("score_breakdown"))
        print("Headline Analysis:", analysis.get("headline_analysis"))
        print("Recommendations count:", len(analysis.get("recommendations") or []))

        # Check all required top-level keys
        required_keys = [
            "profile_snapshot", "headline_analysis", "skills_gap",
            "experience_audit", "about_audit", "profile_signals",
            "swot", "recommendations", "overall_score", "score_breakdown"
        ]
        missing = [k for k in required_keys if k not in analysis]
        if missing:
            print(f"FAIL: Missing keys: {missing}")
        else:
            print("PASS: All 10 required schema keys present!")
    else:
        print("Error Response:", data)

if __name__ == "__main__":
    test_analyze_linkedin()
