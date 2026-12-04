# RAG Profile & Fiverr Gig Optimization Engine (FYP Frontend)

A high-performance React + TypeScript frontend built for Final Year Project (FYP) demonstration. It connects directly to a running Flask/FastAPI production backend to scrape, analyze, and optimize Fiverr Gigs and LinkedIn Profiles using RAG (PostgreSQL + pgvector) and Google Gemini AI.

---

## 🏗️ Architecture & Data Flow Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Freelancer
    participant FE as React Frontend (Vite)
    participant BE as Flask/FastAPI Backend (Port 5000/8000)
    participant DB as PostgreSQL + pgvector DB
    participant AI as Gemini LLM / Bright Data

    Note over User,FE: Phase 1: Data Scraping & Inspection
    User->>FE: Submits URL (Fiverr Gig or LinkedIn Profile)
    FE->>BE: POST /api/load-gig OR POST /api/load-linkedin { url }
    alt LinkedIn Load
        BE->>AI: Fetch via Bright Data Polling (up to 60s)
        AI-->>BE: Raw Profile Metadata
    else Fiverr Load
        BE->>BE: Scrape Gig Title, Packages, Description, Reviews
    end
    BE-->>FE: Returns { success: true, gig/profile: {...} }
    FE->>User: Displays Raw Data & Triggers "Analyze & Suggest" CTA

    Note over User,FE: Phase 2: RAG Vector Evaluation & AI Optimization
    User->>FE: Clicks "Analyze & Suggest" / "Generate AI Optimization"
    FE->>BE: POST /api/analyze OR POST /api/analyze-linkedin { url }
    BE->>DB: Perform Vector Search against Market Cohort Embeddings
    DB-->>BE: Returns Nearest Benchmark Vectors
    BE->>AI: Prompts Gemini LLM with RAG Context & Cohort Data
    AI-->>BE: Returns JSON Analysis (Score, SWOT, Keyword Gaps, Copy-Paste Kit)
    BE-->>FE: Returns Response Payload
    FE->>User: Renders Dashboard (ScoreRing, SWOT Matrix, CopyPasteBoxes)
```

---

## 🚀 How to Run the Application

### 1. Prerequisites
* **Node.js**: v18+ installed
* **Flask proxy**: backend running locally on `http://127.0.0.1:5000` (or specified port).
* **FastAPI auth/API**: backend running locally on `http://127.0.0.1:8000`.
* **Profile Vault**: Node.js 24+ service from `upwork scrapper`, running on `http://127.0.0.1:3000`.

Start the FastAPI backend from the repository root:
```powershell
cd "D:\developing rag\linkdin_rag"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Start the integrated LinkedIn/Upwork scraper separately:
```powershell
cd "D:\developing rag\linkdin_rag\upwork scrapper"
npm start
```

The Flask backend uses `PROFILE_VAULT_URL` (default `http://127.0.0.1:3000`) to proxy profile extraction.

### 2. Environment Setup
Create a `.env` file in the root directory (copied from `.env.example`):
```env
VITE_API_BASE_URL=http://127.0.0.1:5000
VITE_AUTH_API_BASE_URL=http://127.0.0.1:8000
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Start Development Server
```bash
npm run dev
```
The application will launch at `http://localhost:5173`.

---

## 📡 API Endpoint Contracts

### Fiverr Endpoints

#### `POST /api/load-gig`
* **Request Body**:
  ```json
  { "url": "https://www.fiverr.com/username/gig-title" }
  ```
* **Success Response**:
  ```json
  {
    "success": true,
    "gig": {
      "title": "I will build full stack python web app",
      "images": ["https://..."],
      "price": 50,
      "seller": "username",
      "packages": [{ "name": "Basic", "price": 50, "delivery_time": "2 days" }],
      "description": "...",
      "tags": ["python", "react"]
    }
  }
  ```

#### `POST /api/analyze`
* **Request Body**:
  ```json
  { "url": "https://www.fiverr.com/username/gig-title" }
  ```
* **Gig Success Response (`type: "gig"`)**:
  ```json
  {
    "type": "gig",
    "data": { ... },
    "analysis": {
      "score": 85,
      "grade": "A",
      "grade_label": "Excellent",
      "score_breakdown": { "seo": 80, "pricing": 90, "packages": 85, "description": 80, "seller_signals": 90 },
      "pricing_analysis": { "market_min": 20, "market_max": 200, "market_median": 75, "basic_vs_median_pct": -33.3 },
      "seo_analysis": { "suggested_title": "...", "missing_keywords": ["fastapi", "rag"] },
      "swot": { "strengths": [...], "weaknesses": [...], "opportunities": [...], "threats": [...] },
      "recommendations": [{ "rank": 1, "action": "...", "current": "...", "target": "...", "impact": "High", "justification": "..." }],
      "copy_paste_assets": { "title": "...", "description": "...", "packages": { "basic": {...}, "standard": {...}, "premium": {...} } }
    }
  }
  ```

---

### LinkedIn Endpoints

#### `POST /api/load-linkedin`
* **Request Body**:
  ```json
  { "url": "https://www.linkedin.com/in/username" }
  ```
* **Success Response**:
  ```json
  {
    "success": true,
    "profile": {
      "full_name": "Jane Doe",
      "headline": "Senior Software Engineer",
      "location": "New York, USA",
      "skills": ["Python", "React", "RAG"],
      "followers": 1200,
      "connections": 500
    }
  }
  ```

#### `POST /api/analyze-linkedin`
* **Request Body**:
  ```json
  { "url": "https://www.linkedin.com/in/username" }
  ```
* **Success Response**:
  ```json
  {
    "analysis": {
      "overall_score": 82,
      "score_breakdown": { "headline": 80, "skills": 85, "experience": 75, "about": 85, "signals": 80 },
      "headline_analysis": { "rewritten_headline": "...", "missing_keywords": ["RAG", "FastAPI"] },
      "skills_gap": { "suggested_skills_ranked": [{ "skill": "Vector Search", "pct_of_cohort": 85 }] },
      "experience_audit": { "bullet_rewrites": ["..."] },
      "about_audit": { "word_count": 320, "structure_score": 9, "full_about_rewrite": "..." },
      "swot": { "strengths": [...], "weaknesses": [...], "opportunities": [...], "threats": [...] },
      "recommendations": [{ "rank": 1, "action": "...", "current": "...", "target": "...", "impact": "High", "justification": "..." }]
    }
  }
  ```

---

## 🛠️ Tech Stack & Constraints
- **Framework**: React 18 + Vite + TypeScript
- **State & Data Fetching**: TanStack React Query v5
- **HTTP Client**: Axios (configured with 120s timeout & error interceptor)
- **Styling**: Vanilla CSS / Tailwind with Dark Glassmorphism aesthetics
- **Routing**: React Router v6
