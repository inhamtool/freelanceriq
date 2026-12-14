"""
LinkedInContextBuilder service for LinkedInIQ.
Compiles target profile data, similar profiles context, and cohort benchmark statistics into a compact RAG context string (< 8,000 chars).
"""
import json
import psycopg2.extras
from typing import Dict, Any, List

from database.connection import connection_manager
from utils.helper import setup_logger
from config import config
from services.linkedin_dataset import find_examples

logger = setup_logger(__name__, config.log_level)


class LinkedInContextBuilder:
    """Context builder for LinkedIn profile RAG analysis."""

    def get_benchmarks(self) -> Dict[str, Any]:
        """Fetch stored cohort benchmarks from database when available."""
        sql = "SELECT benchmark_type, skill, frequency, pct_of_cohort, metrics_json FROM linkedin_benchmarks;"
        top_skills = []
        aggregates = {}

        try:
            with connection_manager.connection_context() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                    cur.execute(sql)
                    rows = cur.fetchall()
                    for r in rows:
                        if r["benchmark_type"] == "skill":
                            top_skills.append({
                                "skill": r["skill"],
                                "frequency": r["frequency"],
                                "pct_of_cohort": float(r["pct_of_cohort"]) if r["pct_of_cohort"] is not None else None
                            })
                        elif r["benchmark_type"] == "aggregate":
                            m_json = r.get("metrics_json")
                            if isinstance(m_json, str):
                                try:
                                    m_json = json.loads(m_json)
                                except Exception:
                                    m_json = {}
                            aggregates = m_json or {}
        except Exception as exc:
            logger.warning("LinkedIn cohort statistics unavailable: %s", type(exc).__name__)

        return {
            "top_skills": top_skills[:20],
            "aggregates": aggregates
        }

    def _compress_profile(self, profile: Dict[str, Any]) -> Dict[str, Any]:
        """Compresses a profile dictionary into essential, rich fields for context."""
        skills = profile.get("skills") or []
        exp = profile.get("experience") or []
        edu = profile.get("education") or []
        certs = profile.get("certifications") or []

        # Format experience entries cleanly
        formatted_exp = []
        if isinstance(exp, list):
            for e in exp[:10]:
                if isinstance(e, dict):
                    formatted_exp.append({
                        "title": e.get("title") or "Position",
                        "company": e.get("company") or "",
                        "duration": e.get("duration") or "",
                        "description": (e.get("description") or "")[:400],
                        "location": e.get("location") or ""
                    })
                elif isinstance(e, str) and e.strip():
                    formatted_exp.append({"title": e.strip()})

        # Format education entries cleanly
        formatted_edu = []
        if isinstance(edu, list):
            for ed in edu[:5]:
                if isinstance(ed, dict):
                    formatted_edu.append({
                        "school": ed.get("school") or "",
                        "degree": ed.get("degree") or "",
                        "field": ed.get("field_of_study") or "",
                        "dates": ed.get("dates") or ""
                    })
                elif isinstance(ed, str) and ed.strip():
                    formatted_edu.append({"school": ed.strip()})

        return {
            "name": profile.get("full_name") or "Professional Profile",
            "headline": profile.get("headline") or "Professional",
            "location": profile.get("location") or "Not specified",
            "summary": (profile.get("summary") or "")[:1500],
            "skills": skills[:25] if isinstance(skills, list) else [],
            "experience": formatted_exp,
            "experience_count": len(formatted_exp),
            "education": formatted_edu,
            "certifications": certs[:10] if isinstance(certs, list) else [],
            "followers": profile.get("followers"),
            "connections": profile.get("connections")
        }

    def build_context(self, target_profile: Dict[str, Any], similar_profiles: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Builds RAG context dictionary and serialized text block under 10,000 characters.
        """
        # Compress target profile
        compressed_target = self._compress_profile(target_profile)

        # Compress similar profiles
        compressed_similar = [self._compress_profile(p) for p in similar_profiles]

        # Load benchmarks
        benchmarks = self.get_benchmarks()
        try:
            examples = find_examples(target_profile)
        except Exception as exc:
            logger.warning("Synthetic examples unavailable: %s", type(exc).__name__)
            examples = []

        # Keep the target intact, then fit whole, anonymized reference excerpts into the budget.
        def compact(data):
            return json.dumps(data, ensure_ascii=False, separators=(",", ":"))

        raw_context_text = f"[TARGET PROFILE DATA]\n{compact(compressed_target)}\n\n[COHORT BENCHMARKS & TOP SKILLS]\n{compact(benchmarks)}"
        excerpts = []
        for peer in compressed_similar:
            excerpt = {"headline": peer["headline"], "summary": peer["summary"][:240], "skills": peer["skills"][:10]}
            if len(raw_context_text) + len(compact(excerpts + [excerpt])) + 60 > 10000:
                break
            excerpts.append(excerpt)
        raw_context_text += "\n\n[COHORT PROFILES]\n" + compact(excerpts)

        if examples:
            example_text = json.dumps(examples, ensure_ascii=False)
            # Keep the existing context budget; omit examples that do not fit whole.
            while examples and len(raw_context_text) + len(example_text) + 200 > 10000:
                examples.pop()
                example_text = json.dumps(examples, ensure_ascii=False)
            if examples:
                raw_context_text += "\n\n[SYNTHETIC WRITING EXAMPLES — NOT REAL MEMBERS OR MARKET BENCHMARKS]\n" + example_text

        logger.info(f"Built LinkedIn context. Char count: {len(raw_context_text)}, Similar profiles count: {len(similar_profiles)}")

        return {
            "target": compressed_target,
            "similar_profiles": compressed_similar,
            "benchmarks": benchmarks,
            "synthetic_examples": examples,
            "context_text": raw_context_text,
            "char_count": len(raw_context_text)
        }
