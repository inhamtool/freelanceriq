"""
Independent diagnostic script for Bright Data API.
Tests dataset trigger endpoint without dependencies on PostgreSQL or Gemini.
"""
import sys
import os
import requests
from pathlib import Path
from dotenv import load_dotenv

# Ensure root directory is in sys.path
root_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root_dir))
load_dotenv(dotenv_path=root_dir / ".env")

def test_brightdata():
    api_key = os.getenv("BRIGHTDATA_API_KEY")
    dataset_id = os.getenv("LINKEDIN_DATASET_ID")

    if not api_key:
        print("ERROR: BRIGHTDATA_API_KEY is missing from .env")
        sys.exit(1)
    if not dataset_id:
        print("ERROR: LINKEDIN_DATASET_ID is missing from .env")
        sys.exit(1)

    print(f"Dataset ID: {dataset_id}")
    print("Sending POST request to Bright Data trigger API...")

    url = "https://api.brightdata.com/datasets/v3/trigger"
    params = {
        "dataset_id": dataset_id,
        "format": "json",
        "uncompressed_webhook": "true"
    }
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    body = [
        {
            "url": "https://www.linkedin.com/in/williamhgates"
        }
    ]

    try:
        response = requests.post(url, params=params, headers=headers, json=body, timeout=90)
        print(f"HTTP Status Code: {response.status_code}")
        print(f"Response Body: {response.text}")
        
        try:
            json_data = response.json()
            if isinstance(json_data, dict):
                print(f"Response JSON Keys: {list(json_data.keys())}")
            elif isinstance(json_data, list):
                print(f"Response JSON Array length: {len(json_data)}")
                if len(json_data) > 0 and isinstance(json_data[0], dict):
                    print(f"First item Keys: {list(json_data[0].keys())}")
        except Exception as parse_err:
            print(f"Response is not JSON: {parse_err}")

    except Exception as e:
        print(f"HTTP Request failed with exception: {e}")

if __name__ == "__main__":
    test_brightdata()
