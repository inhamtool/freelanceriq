# Fiverr Gig & Profile Analyzer Pro

A full-stack web application for comprehensive analysis of Fiverr gigs and seller profiles with deep insights, AI-powered scoring, and optimization recommendations.

## ✨ Key Features

### 🎯 **Complete Gig Analysis**
- **Comprehensive data extraction** from any Fiverr gig page:
  - Title, description, images, tags/keywords
  - All pricing tiers with delivery times & revisions
  - Service extras/add-ons with pricing
  - FAQ sections
  - Customer reviews and ratings
  - Seller information & credentials
  
- **Intelligent Scoring System** (0-100):
  - Gig rating & review quality analysis
  - Description quality metrics
  - Pricing strategy evaluation  
  - Service completeness scoring
  - Seller credibility factors
  - **Grades**: A (Excellent), B (Good), C (Average), D (Poor)

- **Actionable Insights**:
  - ✓ Strengths identification
  - ⚠️ Improvement opportunities
  - 💡 Platform-specific recommendations

### 📊 **Seller Profile Analysis**
- Full profile data extraction (20+ fields)
- Skills, certifications, education, work experience
- Rating, reviews, level, verification status
- Languages, country, response time, hourly rate
- Portfolio count, gigs count
- Profile scoring & recommendations

### 🔧 **Smart Technology**
- **Auto-detection**: Single endpoint handles both gig and profile URLs
- **URL normalization**: Handles `/users/`, `/sellers/`, and variations
- **Anti-bot protection**: User-agent rotation, exponential backoff, retry logic
- **Responsive UI**: Desktop and mobile optimized
- **Real-time visualization**: Animated scoring, progress indicators

---

## 📋 What's Included

```
fiverr_profile_scraper/
├── app.py                    # Flask server + analysis engines
├── fiverr_scraper.py         # Gig & profile scraper library
├── fiverr.html               # Comprehensive web UI
├── requirements.txt          # Python dependencies
└── README.md                 # This file
```

---

## 🚀 Quick Start

### Installation

```bash
# 1. Navigate to project folder
cd "c:\Users\Inham\Downloads\freelancer profile\fiverr_profile_scraper"

# 2. Create virtual environment (optional but recommended)
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# 3. Install dependencies
pip install -r requirements.txt

# 4. Run Flask server
python app.py
```

**Output:**
```
 * Running on http://127.0.0.1:5000
```

### Usage

1. **Open browser** → `http://localhost:5000`
2. **Paste a Fiverr URL**:
   - Profile: `https://www.fiverr.com/vinhly1`
   - Gig: `https://www.fiverr.com/vinhly1/gigs/dramatically-improve-your-website-conversion-rate-optimization-cro`
3. **Click "Analyze"** → View comprehensive report

---

## 📡 API Reference

### Endpoint

```
POST /api/analyze
Content-Type: application/json
```

### Request

```json
{
  "url": "https://www.fiverr.com/vinhly1/gigs/dramatically-improve-your-website-conversion-rate-optimization-cro"
}
```

### Response Example (Gig)

```json
{
  "type": "gig",
  "data": {
    "title": "I will dramatically improve your website conversion rate optimization cro",
    "seller": "Vinh",
    "seller_username": "vinhly1",
    "seller_rating": "4.9",
    "seller_level": "Top Rated Seller",
    "seller_pro": true,
    "seller_verified": true,
    "seller_country": "France",
    "seller_languages": ["English (fluent)", "French (native)"],
    "seller_orders_completed": 6000,
    "seller_response_time": "4 hours",
    
    "price": "USD $100",
    "delivery_time": "4 days",
    "rating": "4.9",
    "reviews_count": 2212,
    "total_orders": 6000,
    
    "packages": [
      {
        "name": "Basic - CRO Overview",
        "price": "$100",
        "delivery_days": 4,
        "features": ["1 page review", "Desktop + Mobile"]
      },
      {
        "name": "Standard - In-depth Analysis",
        "price": "$200",
        "delivery_days": 3
      }
    ],
    
    "tags": ["cro", "conversion", "audit", "shopify"],
    "extras": [
      {"title": "Express Delivery", "price": "$50", "duration": "2 days"}
    ],
    "faqs": [
      {"question": "Do you work with non-English sites?", "answer": "Yes..."}
    ],
    "reviews": [
      {"reviewer": "John", "rating": 5, "comment": "Excellent work!"}
    ],
    "description": "Full gig description...",
    "images": ["image1.jpg", "image2.jpg"],
    "seller_avatar": "avatar.jpg"
  },
  "analysis": {
    "score": 92,
    "grade": "A",
    "grade_label": "Excellent gig listing",
    "strengths": [
      "Gig rating 4.9/5",
      "2212+ reviews",
      "6000+ orders completed",
      "Seller is Fiverr Pro",
      "Complete portfolio with 10 images"
    ],
    "improvements": [],
    "insights": [
      "Starting price: USD $100",
      "Seller has 6000+ completed orders",
      "Seller offers 6+ active gigs"
    ]
  }
}
```

---

## 📊 Extracted Gig Data Fields

| Category | Fields |
|----------|--------|
| **Gig Info** | title, description, images, tags |
| **Pricing** | price, currency, delivery_time, packages |
| **Packages** | name, price, delivery_days, revisions, features |
| **Extras** | title, price, duration, description |
| **Metrics** | rating, reviews_count, total_orders |
| **Content** | faqs (Q&A pairs), reviews (first 10), description |
| **Seller** | name, username, url, avatar, rating, level, country, languages, story, verified, pro, response_time, orders_completed |
| **Related** | seller_gigs (other gigs from same seller) |

---

## 🎯 Scoring Algorithm

### Gig Score Factors (Total: 100 points)

| Factor | Max Points | Criteria |
|--------|-----------|----------|
| Gig Rating | 20 | 5★ = +20, 4.8★ = +20, 4.5★ = +15 |
| Reviews | 20 | 50+ = +15, 10+ = +8 |
| Orders | 10 | 100+ = +10, 20+ = +5 |
| Description | 10 | 400+ chars = +10, 200+ = +8 |
| Tags | 8 | 8+ tags = +8, 5+ = +6 |
| Packages | 8 | 3+ = +8, 2 = +5 |
| Extras | 8 | 5+ = +8, 2-4 = +5 |
| FAQ | 6 | 5+ = +6, 2+ = +3 |
| Images | 6 | 5+ = +6, 3+ = +4 |
| Seller Rating | 8 | 4.8+ = +8, 4.5+ = +5 |
| Seller Pro | 8 | Yes = +8 |
| Seller Verified | 5 | Yes = +5 |

### Grade Mapping

- **A**: 85-100 = "Excellent gig listing" ✓
- **B**: 70-84 = "Good gig with strong potential"
- **C**: 55-69 = "Average gig; consider improvements"
- **D**: <55 = "New or underperforming gig"

---

## 🔒 Anti-Bot Features

The scraper includes built-in protections:
- ✓ Random user-agent rotation (3 different UA strings)
- ✓ Exponential backoff (1s → 2s → 4s → 8s → 16s)
- ✓ Random request delays (1-2.5 seconds between requests)
- ✓ Proper HTTP headers (Accept, Referer, etc.)
- ✓ 403 Forbidden handling with retry logic
- ✓ 5 retry attempts per request

**Best Practices:**
- Respect Fiverr's Terms of Service
- Don't make rapid/parallel requests
- Expect occasional 403 blocks (normal behavior)
- Use VPN/proxy if needed for high volume

---

## 🛠️ Technologies

- **Backend**: Python 3.8+, Flask 2.3+
- **Parsing**: BeautifulSoup 4.12+, Requests 2.32+
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Data**: JSON extraction from embedded script tags

---

## ❓ Troubleshooting

| Issue | Solution |
|-------|----------|
| Flask won't start | Check port 5000 isn't in use: `netstat -ano \| grep 5000` |
| "Cannot reach server" | Verify Flask is running: `python app.py` |
| "403 Forbidden" | Fiverr blocked request - wait 10min, use proxy, or retry |
| "Invalid URL" | Ensure URL starts with `https://www.fiverr.com/` |
| No data scraped | Verify `#perseus-initial-props` tag exists on page |
| Slow responses | Normal: 3-8 seconds (includes network latency) |

---

## 📝 Examples

### Curl Request

```bash
curl -X POST http://127.0.0.1:5000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.fiverr.com/vinhly1/gigs/dramatically-improve-your-website-conversion-rate-optimization-cro"}'
```

### Python Request

```python
import requests

url = "http://127.0.0.1:5000/api/analyze"
data = {"url": "https://www.fiverr.com/vinhly1/gigs/..."}

response = requests.post(url, json=data)
result = response.json()

print(f"Score: {result['analysis']['score']}")
print(f"Grade: {result['analysis']['grade']}")
```

---

## 📄 License

Personal use. Comply with Fiverr's Terms of Service.

---

## 🙋 Support

For issues:
1. Check troubleshooting section above
2. Verify all dependencies: `pip list`
3. Check browser console (F12) for errors
4. Ensure internet connection is stable

---

**FiverrIQ Pro** — Comprehensive Gig & Profile Analysis Platform
Built with Python + Flask + Vanilla JavaScript
