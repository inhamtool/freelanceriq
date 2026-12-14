import re
import sys
import asyncio
from collections import OrderedDict
from threading import Lock
from time import monotonic
from pathlib import Path
from uuid import UUID, uuid4

from requests import RequestException, post

# Add project root directory and scrapper directory to path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))


from config import config
from database.postgres import PostgreSQLClient
from services.orchestrator import AnalysisOrchestrator
from services.profile_fetcher import ProfileFetcher
from services.vector_search import VectorSearchService
from services.li_context_builder import LinkedInContextBuilder
from services.li_prompt_builder import LinkedInPromptBuilder
from services.profile_vault import ProfileVaultError
from services.profile_review import linkedin_review
from services.upwork_analysis import UpworkAnalysis, upwork_url
from services.upwork_dataset import dataset_summary

from flask import Flask, jsonify, request, send_from_directory
from fiverr_scraper import (
    normalize_fiverr_url, normalize_fiverr_gig_url, is_valid_fiverr_profile_url,
    is_fiverr_gig_url, scrape_fiverr, scrape_fiverr_gig
)



_gig_captures = OrderedDict()
_gig_lock = Lock()


def remember_gig(url, gig):
    """Bind analysis to the displayed gig, even when a different tab loads the same URL."""
    capture_id = uuid4().hex
    with _gig_lock:
        _gig_captures[capture_id] = (monotonic() + 1800, url, gig)
        if len(_gig_captures) > 32:
            _gig_captures.popitem(last=False)
    return {**gig, "capture_id": capture_id}


def loaded_gig(url, capture_id):
    with _gig_lock:
        saved = _gig_captures.get(capture_id) if isinstance(capture_id, str) else None
        if not saved or saved[0] <= monotonic() or saved[1] != url:
            raise ValueError("This gig capture expired or belongs to another URL. Load the gig again.")
        return saved[2].copy()


def _capture_fiverr_in_browser(url: str) -> dict:
    response = post(f"{config.profile_vault_url.rstrip('/')}/api/fiverr/browser", json={"url": url}, timeout=(3, 38))
    payload = response.json()
    if not response.ok:
        raise ValueError(payload.get("error") or "The browser tab could not load the gig.")
    gig = scrape_fiverr_gig(url, html=payload.get("html", ""))
    return {**gig, "capture_source": "browser"}


def load_fiverr_capture(url: str) -> dict:
    canonical = normalize_fiverr_gig_url(url)
    if not is_fiverr_gig_url(canonical):
        raise ValueError("Use a Fiverr gig URL with a seller and gig title.")
    try:
        gig = scrape_fiverr_gig(canonical)
        if gig.get("gig_id") and gig.get("title") not in (None, "", "N/A"):
            return gig
    except RequestException as exc:
        if exc.response is not None and exc.response.status_code in (404, 410):
            raise ValueError("This gig is no longer available at the supplied URL.") from exc

    try:
        row = PostgreSQLClient().fetch_one(
            "SELECT raw_json FROM public.gigs WHERE gig_url = %s LIMIT 1", (canonical,),
        )
    except Exception as exc:
        app.logger.warning("Fiverr saved capture unavailable: %s", type(exc).__name__)
        row = None
    capture = row.get("raw_json") if row else None
    if isinstance(capture, dict) and capture.get("title") and capture.get("title") != "N/A" and capture.get("url"):
        if normalize_fiverr_gig_url(capture["url"]) == canonical:
            return {**capture, "capture_source": "stored"}
    try:
        return _capture_fiverr_in_browser(canonical)
    except RequestException as exc:
        raise ValueError("The local Vault service could not load this gig. Check that the service is running.") from exc


# Initialize the RAG Orchestrator using the local scraper function as a callback
orchestrator = AnalysisOrchestrator(scraper_func=load_fiverr_capture)
li_fetcher = ProfileFetcher()
li_vector_search = VectorSearchService()
li_context_builder = LinkedInContextBuilder()
li_prompt_builder = LinkedInPromptBuilder()
li_llm_service = orchestrator.llm
upwork_analyzer = UpworkAnalysis(li_fetcher.embedding_service, li_llm_service)


try:
    from optimizer import get_connection, init_database, run_full_pipeline, FiverrStorageService
    OPTIMIZER_ENABLED = True
except ImportError:
    OPTIMIZER_ENABLED = False
app = Flask(__name__, static_folder='.', static_url_path='')

from flask_cors import CORS
CORS(app, resources={r"/api/*": {"origins": ["http://localhost:5173", "http://127.0.0.1:5173"]}})


def clamp(value: int, minimum: int = 0, maximum: int = 100) -> int:
    return max(minimum, min(maximum, value))


def parse_rating(rating_text: str) -> float | None:
    if not rating_text:
        return None
    match = re.search(r"[0-9]+(?:\.[0-9]+)?", str(rating_text))
    if not match:
        return None
    try:
        return float(match.group(0))
    except ValueError:
        return None


def detect_fiverr_url_type(url: str) -> str:
    """Detect if URL is a profile or gig.
    
    Profile: https://www.fiverr.com/username or https://www.fiverr.com/username/
    Gig: https://www.fiverr.com/username/gig-title-with-hyphens
    """
    from urllib.parse import urlparse
    parsed = urlparse(url.lower())
    path = parsed.path.strip('/')
    
    # Count path segments
    segments = [s for s in path.split('/') if s]
    
    # If only username (1 segment), it's a profile
    # If username + gig-title (2+ segments), it's a gig
    if len(segments) <= 1:
        return "profile"
    
    return "gig"


def analyze_profile(profile: dict) -> dict:
    score = 50
    strengths = []
    improvements = []
    insights = []

    rating = parse_rating(profile.get('rating', ''))
    if rating is not None:
        score += clamp(int((rating - 3.5) * 10), 0, 20)
        strengths.append(f"Rating {rating}/5")
        if rating >= 4.5:
            strengths.append('Strong Fiverr rating')
        elif rating < 4.0:
            improvements.append('Improve seller rating to build trust')
    else:
        improvements.append('No Fiverr rating found')

    if profile.get('verified'):
        score += 10
        strengths.append('Verified seller profile')
    if profile.get('is_pro'):
        score += 8
        strengths.append('Fiverr Pro status')
    if profile.get('on_vacation'):
        improvements.append('Seller is currently on vacation')

    description = profile.get('description', '') or ''
    if len(description) >= 80:
        score += 10
        strengths.append('Detailed seller bio')
    else:
        improvements.append('Add a more complete Fiverr profile description')

    skills = profile.get('skill_names') or profile.get('skills') or []
    if skills and isinstance(skills[0], dict):
        skills = [s.get('name') for s in skills if s.get('name')]
    skill_count = len(skills)
    if skill_count >= 5:
        score += 10
        strengths.append('Strong skill list')
    elif skill_count > 0:
        score += 5
        improvements.append('Add more profile skills and tags')
    else:
        improvements.append('No skills detected on profile')

    portfolio_count = profile.get('portfolio_count') or 0
    if portfolio_count >= 3:
        score += 5
        strengths.append(f'{portfolio_count} portfolio project(s)')
    elif portfolio_count == 0:
        improvements.append('Add portfolio projects to showcase your work')

    if profile.get('work_experiences'):
        score += 3
        strengths.append('Work experience listed')
    else:
        improvements.append('Add work experience to build credibility')

    if profile.get('education'):
        score += 2
        strengths.append('Education credentials listed')

    if profile.get('certifications'):
        score += 2
        strengths.append('Certifications listed')

    profile_strength = profile.get('profile_strength') or {}
    if profile_strength.get('display'):
        insights.append(f"Profile strength: {profile_strength['display']}")
        for item in profile_strength.get('missing_items') or []:
            improvements.append(f'Complete profile item: {item}')

    total_gigs = profile.get('total_gigs') or 0
    if total_gigs > 0:
        score += 10
        strengths.append(f'{total_gigs} active gig(s) found')
    else:
        improvements.append('Add at least one Fiverr gig')

    response_time = profile.get('response_time', '') or ''
    if response_time and 'hour' in response_time.lower():
        score += 5
        insights.append(f'Response time: {response_time}')

    if profile.get('hourly_rate') and profile['hourly_rate'] != 'N/A':
        score += 3
        insights.append(f'Hourly rate: {profile["hourly_rate"]}')

    if profile.get('country') and profile['country'] != 'N/A':
        insights.append(f'Based in {profile["country"]}')

    score = clamp(score)
    if score >= 85:
        grade = 'A'
        grade_label = 'Excellent Fiverr profile'
    elif score >= 70:
        grade = 'B'
        grade_label = 'Good profile, but still room to improve'
    elif score >= 55:
        grade = 'C'
        grade_label = 'Average profile; some upgrades needed'
    else:
        grade = 'D'
        grade_label = 'Weak profile; refresh your Fiverr presence'

    if not strengths:
        strengths.append('Profile has some positive signals, keep optimizing.')
    if not improvements:
        improvements.append('Profile is in good shape.')
    if not insights:
        insights.append('No extra platform-specific insights detected yet.')

    return {
        'score': score,
        'grade': grade,
        'grade_label': grade_label,
        'strengths': strengths,
        'improvements': improvements,
        'insights': insights,
    }


def analyze_gig(gig: dict) -> dict:
    """Analyze a gig's quality and potential using comprehensive metrics."""
    score = 50
    strengths = []
    improvements = []
    insights = []

    # ===== GIG RATING & REVIEWS =====
    rating = parse_rating(gig.get('rating', ''))
    if rating is not None:
        score += clamp(int((rating - 3.5) * 15), 0, 20)
        strengths.append(f"Gig rating {rating}/5")
        if rating >= 4.8:
            strengths.append('Excellent gig rating')
        elif rating >= 4.5:
            strengths.append('Strong gig rating')
        elif rating < 4.0:
            improvements.append('Improve gig rating through quality delivery')
    else:
        improvements.append('No gig rating yet; build reviews')

    reviews = gig.get('reviews_total')
    if reviews is None:
        reviews = parse_rating(gig.get('reviews_count', ''))
    if reviews and reviews > 50:
        score += 15
        strengths.append(f'{int(reviews)}+ reviews received')
    elif reviews and reviews > 10:
        score += 8
        strengths.append(f'{int(reviews)} reviews')
    else:
        improvements.append('Build more gig reviews')

    total_orders = parse_rating(gig.get('total_orders', ''))
    if total_orders and total_orders > 100:
        score += 10
        strengths.append(f'{int(total_orders)}+ orders completed')
    elif total_orders and total_orders > 20:
        score += 5
        insights.append(f'{int(total_orders)} orders completed')

    # ===== DESCRIPTION QUALITY =====
    description = gig.get('description', '') or ''
    if len(description) >= 400:
        score += 10
        strengths.append('Comprehensive gig description')
    elif len(description) >= 200:
        score += 8
        strengths.append('Detailed gig description')
    elif len(description) >= 100:
        score += 4
        improvements.append('Add more detail to gig description')
    else:
        improvements.append('Write a comprehensive gig description (200+ chars)')

    # ===== TAGS & KEYWORDS =====
    tags = gig.get('tags', []) or []
    if len(tags) >= 8:
        score += 8
        strengths.append(f'Well-tagged with {len(tags)} keywords')
    elif len(tags) >= 5:
        score += 6
        strengths.append(f'Tagged with {len(tags)} keywords')
    elif len(tags) > 0:
        score += 2
        improvements.append(f'Add more search tags ({len(tags)}/8+)')
    else:
        improvements.append('Add relevant search tags for better visibility')

    # ===== PRICING & PACKAGES =====
    packages = gig.get('packages', []) or []
    if len(packages) >= 3:
        score += 8
        strengths.append(f'{len(packages)} pricing package options')
    elif len(packages) >= 2:
        score += 5
        strengths.append(f'{len(packages)} pricing tiers')
    else:
        improvements.append('Offer multiple pricing tiers to reach more buyers')

    price = gig.get('price', 'N/A')
    if price != 'N/A':
        insights.append(f'Starting price: {price}')

    delivery = gig.get('delivery_time', 'N/A')
    if delivery != 'N/A':
        insights.append(f'Base delivery: {delivery}')

    # ===== EXTRAS/ADD-ONS =====
    extras = gig.get('extras', []) or []
    if len(extras) >= 5:
        score += 8
        strengths.append(f'{len(extras)} service extras offered')
    elif len(extras) >= 2:
        score += 5
        strengths.append(f'{len(extras)} service extras available')
    elif len(extras) > 0:
        score += 3
        improvements.append('Add more service extras for upsell opportunities')
    else:
        improvements.append('Create service extras to boost revenue per order')

    # ===== FAQ SECTION =====
    faqs = gig.get('faqs', []) or []
    if len(faqs) >= 5:
        score += 6
        strengths.append(f'Comprehensive FAQ ({len(faqs)} Q&As)')
    elif len(faqs) >= 2:
        score += 3
        insights.append(f'Has {len(faqs)} FAQ entries')
    else:
        improvements.append('Add FAQ section to reduce buyer questions')

    # ===== SELLER QUALITY =====
    seller_rating = parse_rating(gig.get('seller_rating', ''))
    if seller_rating and seller_rating >= 4.8:
        score += 8
        strengths.append('Seller has excellent profile rating')
    elif seller_rating and seller_rating >= 4.5:
        score += 5
        strengths.append('Seller has strong profile rating')

    if gig.get('seller_pro'):
        score += 8
        strengths.append('Seller is Fiverr Pro certified')
    
    if gig.get('seller_verified'):
        score += 5
        strengths.append('Seller is verified')

    seller_level = gig.get('seller_level', 'N/A')
    if seller_level and seller_level != 'N/A':
        insights.append(f'Seller level: {seller_level}')

    seller_orders = parse_rating(gig.get('seller_orders_completed', ''))
    if seller_orders and seller_orders > 500:
        strengths.append(f'Seller has {int(seller_orders)}+ completed orders')

    # ===== IMAGES =====
    images = gig.get('gallery') or gig.get('images') or []
    image_count = len(images)
    if image_count >= 5:
        score += 6
        strengths.append(f'Complete gallery with {image_count} items')
    elif image_count >= 3:
        score += 4
        strengths.append(f'{image_count} gallery images')
    else:
        improvements.append('Add more gallery images (5+)')

    gig_completeness = gig.get('gig_completeness') or {}
    if gig_completeness.get('display'):
        insights.append(f"Gig completeness: {gig_completeness['display']}")
        for item in gig_completeness.get('missing_items') or []:
            improvements.append(f'Complete gig item: {item}')

    metadata = gig.get('metadata') or []
    if metadata:
        insights.append(f'Gig metadata fields: {len(metadata)}')

    # ===== REVIEWS =====
    reviews_list = gig.get('reviews', []) or []
    if len(reviews_list) >= 5:
        insights.append(f'Latest reviews: {len(reviews_list)} recent customer feedbacks')

    # ===== SELLER GIGS =====
    seller_gigs = gig.get('seller_gigs', []) or []
    if len(seller_gigs) >= 5:
        insights.append(f'Seller offers {len(seller_gigs)}+ active gigs')

    score = clamp(score)
    if score >= 85:
        grade = 'A'
        grade_label = 'Excellent gig listing'
    elif score >= 70:
        grade = 'B'
        grade_label = 'Good gig with strong potential'
    elif score >= 55:
        grade = 'C'
        grade_label = 'Average gig; consider improvements'
    else:
        grade = 'D'
        grade_label = 'New or underperforming gig'

    if not strengths:
        strengths.append('Gig has some positive signals.')
    if not improvements:
        improvements.append('Gig listing is well-optimized.')
    if not insights:
        insights.append('No extra insights yet.')

    return {
        'score': score,
        'grade': grade,
        'grade_label': grade_label,
        'strengths': strengths,
        'improvements': improvements,
        'insights': insights,
    }


@app.route('/')
def index():
    return send_from_directory('.', 'fiverr.html')


@app.route('/api/health')
def health():
    if not OPTIMIZER_ENABLED:
        return jsonify({'status': 'ok', 'db': 'not_configured', 'tables': []})
    try:
        with get_connection() as conn:
            storage = FiverrStorageService(conn)
            tables = storage.list_tables()
        return jsonify({'status': 'ok', 'db': 'connected', 'tables': tables})
    except Exception as exc:
        return jsonify({'status': 'ok', 'db': 'error', 'error': str(exc), 'tables': []}), 503


@app.route('/api/db/init', methods=['POST'])
def db_init():
    if not OPTIMIZER_ENABLED:
        return jsonify({'error': 'Optimizer/database dependencies are not installed.'}), 500
    try:
        init_database()
        return jsonify({'message': 'Database tables created successfully.'})
    except Exception as exc:
        return jsonify({'error': f'Database init failed: {exc}'}), 500


@app.route('/api/scrape', methods=['POST'])
def scrape_and_store():
    if not OPTIMIZER_ENABLED:
        return jsonify({'error': 'Database is not configured. Install dependencies and set DATABASE_URL.'}), 500

    data = request.get_json(silent=True) or {}
    gig_url = (data.get('gig_url') or data.get('url') or '').strip()
    if not gig_url:
        return jsonify({'success': False, 'error': 'gig_url is required.'}), 400

    try:
        result = run_full_pipeline(
            gig_url=gig_url,
            search_keyword=data.get('search_keyword'),
            rank_position=data.get('rank_position'),
            page_number=data.get('page_number'),
        )
        return jsonify(result)
    except Exception as exc:
        return jsonify({'success': False, 'error': str(exc)}), 500


@app.route('/api/gig/<gig_id>')
def get_gig(gig_id):
    if not OPTIMIZER_ENABLED:
        return jsonify({'error': 'Database is not configured.'}), 500
    try:
        UUID(gig_id)
    except ValueError:
        return jsonify({'error': 'Invalid gig_id UUID.'}), 400
    try:
        with get_connection() as conn:
            storage = FiverrStorageService(conn)
            record = storage.get_gig_full(UUID(gig_id))
        if not record:
            return jsonify({'error': 'Gig not found.'}), 404
        return jsonify(record)
    except Exception as exc:
        return jsonify({'error': str(exc)}), 500


@app.route('/api/benchmarks/<category>')
@app.route('/api/benchmarks/<category>/<subcategory>')
def get_benchmarks(category, subcategory=None):
    if not OPTIMIZER_ENABLED:
        return jsonify({'error': 'Database is not configured.'}), 500
    try:
        with get_connection() as conn:
            storage = FiverrStorageService(conn)
            row = storage.get_latest_benchmark(category, subcategory)
        if not row:
            return jsonify({'error': 'No benchmark data found for this category.'}), 404
        return jsonify(row)
    except Exception as exc:
        return jsonify({'error': str(exc)}), 500


@app.route('/api/analyze', methods=['POST'])
def analyze():
    data = request.get_json(silent=True) or {}
    url = (data.get('url') or '').strip()

    if not url:
        return jsonify({'error': 'URL is required.'}), 400

    url_type = "gig" if is_fiverr_gig_url(url) else "profile"
    if url_type == "gig":
        url = normalize_fiverr_gig_url(url)
    else:
        url = normalize_fiverr_url(url)

    try:
        if url_type == "gig":
            if data.get("capture_id") is not None:
                captured_gig = loaded_gig(url, data["capture_id"])
            elif data.get("html") is not None:
                captured_gig = scrape_fiverr_gig(url, html=data["html"])
            else:
                captured_gig = load_fiverr_capture(url)
            h_analysis = analyze_gig(captured_gig)
            try:
                result = asyncio.run(orchestrator.analyze(url, captured_gig))
            except Exception as exc:
                app.logger.warning("Using local gig checks after %s", type(exc).__name__)
                return jsonify({"type": "gig", "data": captured_gig, "analysis": {**h_analysis, "mode": "local"}})

            # Merge heuristic signals with LLM response
            llm_analysis = result.get('analysis') or {}
            
            score = llm_analysis.get('overall_score')
            score = clamp(int(score)) if score is not None else None
            
            if score is None:
                grade = None
                grade_label = 'Insufficient data to score'
            elif score >= 85:
                grade = 'A'
                grade_label = 'Excellent gig listing'
            elif score >= 70:
                grade = 'B'
                grade_label = 'Good gig with strong potential'
            elif score >= 55:
                grade = 'C'
                grade_label = 'Average gig; consider improvements'
            else:
                grade = 'D'
                grade_label = 'Available signals show room for improvement'
                
            combined_analysis = {
                'score': score,
                'overall_score': score,
                'grade': grade,
                'grade_label': grade_label,
                'strengths': h_analysis.get('strengths', []),
                'improvements': h_analysis.get('improvements', []),
                'insights': h_analysis.get('insights', []),
                **{k: v for k, v in llm_analysis.items() if k not in ['score', 'overall_score', 'grade', 'grade_label', 'strengths', 'improvements', 'insights']}
            }
            
            # Enrich insights array with LLM recommendations details
            if isinstance(llm_analysis.get('recommendations'), list):
                for rec in llm_analysis['recommendations']:
                    if isinstance(rec, dict):
                        detail = f"[Rank #{rec.get('rank', 0)}] {rec.get('action', '')}: '{rec.get('current', '')}' -> '{rec.get('target', '')}' (Impact: {rec.get('impact', '')}). {rec.get('justification', '')}"
                        if detail not in combined_analysis['insights']:
                            combined_analysis['insights'].append(detail)
                    elif isinstance(rec, str):
                        if rec not in combined_analysis['insights']:
                            combined_analysis['insights'].append(rec)
            
            return jsonify({
                'data': result['gig'],
                'analysis': combined_analysis,
                'type': 'gig'
            })
        else:
            if not is_valid_fiverr_profile_url(url):
                return jsonify({
                    'error': 'Invalid Fiverr seller profile URL. Use a seller profile like https://www.fiverr.com/username.'
                }), 400
            profile = scrape_fiverr(url)
            analysis = analyze_profile(profile)
            return jsonify({'profile': profile, 'analysis': analysis, 'type': 'profile'})
    except ValueError as exc:
        return jsonify({'error': str(exc)}), 400
    except Exception as exc:
        return jsonify({'error': f'Failed to fetch data: {str(exc)}'}), 500


@app.route("/api/load-gig", methods=["POST"])
def load_gig():
    data = request.get_json(silent=True) or {}
    url = (data.get("url") or "").strip()

    if not url:
        return jsonify({"error": "URL is required"}), 400

    try:
        url = normalize_fiverr_gig_url(url)

        if data.get("html") is not None:
            gig = {**scrape_fiverr_gig(url, html=data["html"]), "capture_source": "html-import"}
        else:
            gig = load_fiverr_capture(url)

        return jsonify({
            "success": True,
            "gig": remember_gig(url, gig)
        })

    except ValueError as exc:
        return jsonify({"success": False, "error": str(exc)}), 422
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


@app.route('/api/harvest', methods=['POST'])
def harvest_gigs_api():
    data = request.get_json(silent=True) or {}
    urls = data.get("urls") or []
    if not urls:
        return jsonify({"success": False, "error": "urls is required."}), 400
    
    target_count = data.get("target_count", 100)
    
    from fiverr_scraper import scrape_fiverr_category
    
    all_gigs = []
    total_harvested = 0
    
    for url in urls:
        if total_harvested >= target_count:
            break
        try:
            gigs = scrape_fiverr_category(url, 1)
            for gig in gigs:
                all_gigs.append(gig)
                total_harvested += 1
                if total_harvested >= target_count:
                    break
        except Exception:
            pass
            
    db_stored = False
    if OPTIMIZER_ENABLED and all_gigs:
        try:
            with get_connection() as conn:
                storage = FiverrStorageService(conn)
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
                            status              TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'scraped', 'failed_retryable', 'failed_permanent')),
                            scraped             BOOLEAN GENERATED ALWAYS AS (status = 'scraped') STORED,
                            attempts            INT DEFAULT 0,
                            last_attempted_at   TIMESTAMPTZ,
                            last_error          TEXT,
                            harvested_at        DOUBLE PRECISION
                        );
                        """
                    )
                storage.upsert_harvested_gigs(all_gigs)
            db_stored = True
        except Exception:
            pass
            
    return jsonify({
        "success": True,
        "harvested_count": len(all_gigs),
        "db_stored": db_stored,
        "gigs": all_gigs
    })


@app.route('/linkedin')
@app.route('/linkediniq')
@app.route('/linkediniq.html')
def serve_linkedin_ui():
    return send_from_directory('.', 'linkediniq.html')


@app.route('/api/load-linkedin', methods=['POST'])
def load_linkedin_api():
    data = request.get_json(silent=True) or {}
    url = (data.get("url") or "").strip()
    html = data.get("html")

    if not url:
        return jsonify({"error": "URL is required"}), 400

    try:
        validated_url = li_fetcher.validate_url(url)
    except ValueError as val_err:
        return jsonify({"error": str(val_err)}), 400

    try:
        profile = li_fetcher.fetch(validated_url, force_refresh=data.get("refresh") is True,
                                   html=html if isinstance(html, str) and html.strip() else None)
        return jsonify({
            "success": True,
            "profile": profile
        })
    except (ProfileVaultError, ValueError) as e:
        return jsonify({"success": False, "error": str(e)}), 422
    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Failed to load LinkedIn profile: {str(e)}"
        }), 500


@app.get('/api/upwork/dataset')
def upwork_dataset_api():
    try:
        return jsonify(dataset_summary(upwork_analyzer.db))
    except Exception:
        app.logger.exception("Upwork example library unavailable")
        return jsonify({"error": "The Upwork example library is temporarily unavailable."}), 503


@app.route('/api/load-upwork', methods=['POST'])
def load_upwork_api():
    data = request.get_json(silent=True)
    url = data.get("url") if isinstance(data, dict) else None
    if not isinstance(url, str) or not url.strip():
        return jsonify({"error": "URL is required"}), 400
    try:
        url = upwork_url(url.strip())
        vault_record = li_fetcher.profile_vault.extract(url, reuse=data.get("refresh") is not True)
        profile = li_fetcher.normalize_upwork_record(vault_record, url)
        return jsonify({
            "success": True,
            "platform": "upwork",
            "profile": profile,
            "missing_fields": vault_record.get("missingFields", []),
            "warnings": vault_record.get("warnings", []),
            "method": vault_record.get("method"),
            "provenance": vault_record.get("provenance", {}),
        })
    except ProfileVaultError as e:
        return jsonify({"success": False, "error": str(e)}), 422
    except ValueError as e:
        return jsonify({
            "success": False,
            "error": f"Invalid Upwork profile request: {str(e)}"
        }), 400
    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Failed to load Upwork profile: {str(e)}"
        }), 500


@app.route('/api/analyze-upwork', methods=['POST'])
def analyze_upwork_api():
    data = request.get_json(silent=True)
    profile = data.get("profile") if isinstance(data, dict) else None
    if not isinstance(profile, dict):
        return jsonify({"error": "Load an Upwork profile before analyzing it."}), 400
    try:
        return jsonify(upwork_analyzer.analyze(profile, local_only=data.get("local_only") is True))
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception:
        app.logger.exception("Upwork analysis failed")
        return jsonify({"error": "Upwork analysis could not finish. Try again with the loaded profile."}), 502


@app.route('/api/analyze-linkedin', methods=['POST'])

def analyze_linkedin_api():
    data = request.get_json(silent=True) or {}
    url = (data.get("url") or "").strip()

    if not url:
        return jsonify({"error": "URL is required"}), 400

    try:
        validated_url = li_fetcher.validate_url(url)
    except ValueError as val_err:
        return jsonify({"error": str(val_err)}), 400

    try:
        capture_id = data.get("capture_id")
        if capture_id is not None and (type(capture_id) is not int or capture_id <= 0):
            return jsonify({"error": "Invalid LinkedIn capture ID."}), 400
        profile = li_fetcher.load_capture(capture_id, validated_url) if capture_id else li_fetcher.fetch(validated_url)

        competitors = []
        try:
            text = " ".join(filter(None, [profile.get("headline"), profile.get("summary"), *profile["skills"][:20]]))
            embedding = li_fetcher.embedding_service.generate_embedding_once(text, timeout_ms=3500)
            if len(embedding) == 768:
                competitors = li_vector_search.search_similar_profiles(
                    embedding=embedding, limit=20, exclude_url=validated_url,
                )
        except Exception as exc:
            app.logger.warning("LinkedIn benchmark retrieval unavailable: %s", type(exc).__name__)

        try:
            context = li_context_builder.build_context(profile, competitors)
            prompts = li_prompt_builder.build_prompts(profile, context)
            analysis = li_llm_service.generate_bounded_review(
                system_prompt=prompts["system_prompt"], user_prompt=prompts["user_prompt"],
                required_fields=("score_breakdown",)
            )
            if not any(type(v) in (int, float) and 0 <= v <= 100 for v in analysis["score_breakdown"].values()):
                raise ValueError("Missing LinkedIn scores.")
            # Only display skill frequencies that actually occur in the retrieved data.
            measured = {r["skill"].casefold(): r["pct_of_cohort"] for r in context.get("benchmarks", {}).get("top_skills", [])
                        if isinstance(r.get("skill"), str)}
            gap = analysis.get("skills_gap")
            if isinstance(gap, dict):
                rows = gap.get("suggested_skills_ranked")
                gap["suggested_skills_ranked"] = [
                    {"skill": r["skill"], "pct_of_cohort": measured.get(r["skill"].casefold())}
                    for r in (rows if isinstance(rows, list) else [])
                    if isinstance(r, dict) and isinstance(r.get("skill"), str)
                ]
        except Exception as exc:
            app.logger.warning("Using local LinkedIn checks after %s", type(exc).__name__)
            analysis = linkedin_review(profile)

        scores = analysis["score_breakdown"]
        weights = {"headline": 25, "skills": 25, "experience": 20, "about": 20, "signals": 10}
        if not profile.get("headline"):
            scores["headline"] = None
        if not profile.get("summary"):
            scores["about"] = None
            audit = analysis.get("about_audit")
            if isinstance(audit, dict):
                audit.update(word_count=None, structure_score=None)
        if not profile.get("experience"):
            scores["experience"] = None
        available = {
            key: value for key in weights
            if type(value := scores.get(key)) in (int, float) and 0 <= value <= 100
        }
        analysis["score_breakdown"] = dict.fromkeys(weights) | available
        analysis["score_coverage"] = sum(weights[k] for k in available)
        analysis["overall_score"] = round(
            sum(value * weights[key] for key, value in available.items()) / sum(weights[key] for key in available)
        ) if analysis["score_coverage"] >= 60 else None

        return jsonify({
            "profile": profile,
            "analysis": analysis
        })

    except (ValueError, ProfileVaultError) as exc:
        return jsonify({"error": str(exc)}), 422
    except TimeoutError:
        return jsonify({"error": "AI optimization timed out. Retry using the same loaded profile."}), 503
    except RuntimeError as r_err:
        err_text = str(r_err)
        if "503" in err_text or "busy" in err_text.lower() or "unavailable" in err_text.lower():
            return jsonify({"error": "AI service is busy, please try again in a few minutes."}), 503
        return jsonify({"error": f"LinkedIn analysis error: {err_text}"}), 500
    except Exception as e:
        return jsonify({"error": f"Failed to analyze LinkedIn profile: {str(e)}"}), 500


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)

