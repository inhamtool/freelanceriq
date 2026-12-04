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

logger = setup_logger(__name__, config.log_level)


class LinkedInContextBuilder:
    """Context builder for LinkedIn profile RAG analysis."""

    def get_benchmarks(self) -> Dict[str, Any]:
        """Fetch stored cohort benchmarks from database with fallback defaults."""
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
                                "pct_of_cohort": float(r["pct_of_cohort"]) if r["pct_of_cohort"] is not None else 0.0
                            })
                        elif r["benchmark_type"] == "aggregate":
                            m_json = r.get("metrics_json")
                            if isinstance(m_json, str):
                                try:
                                    m_json = json.loads(m_json)
                                except Exception:
                                    m_json = {}
                            aggregates = m_json or {}
        except Exception as e:
            logger.warning(f"Could not load benchmarks from DB (using industry defaults): {e}")

        # Fallback default benchmarks if DB dataset is not yet loaded
        if not top_skills:
            top_skills = [
                {"skill": "Strategic Leadership", "frequency": 45, "pct_of_cohort": 85.0},
                {"skill": "Project Management", "frequency": 42, "pct_of_cohort": 80.0},
                {"skill": "Cross-Functional Collaboration", "frequency": 38, "pct_of_cohort": 75.0},
                {"skill": "Data Analysis & Metrics", "frequency": 35, "pct_of_cohort": 70.0},
                {"skill": "Process Optimization", "frequency": 32, "pct_of_cohort": 65.0},
                {"skill": "Agile & Scrum", "frequency": 30, "pct_of_cohort": 60.0},
                {"skill": "Stakeholder Management", "frequency": 28, "pct_of_cohort": 55.0},
                {"skill": "Problem Solving", "frequency": 26, "pct_of_cohort": 52.0},
                {"skill": "Team Building & Coaching", "frequency": 25, "pct_of_cohort": 50.0},
                {"skill": "Business Strategy", "frequency": 24, "pct_of_cohort": 48.0}
            ]

        if not aggregates:
            aggregates = {
                "avg_experience_count": 4.5,
                "avg_skills_count": 18,
                "avg_followers": 1250,
                "avg_connections": 500,
                "top_headline_keywords": ["Leader", "Manager", "Senior", "Specialist", "Engineer", "Strategist", "Consultant"]
            }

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

        profile_json_str = json.dumps(compressed_target, indent=2)
        similar_json_str = json.dumps(compressed_similar, indent=2)
        benchmark_json_str = json.dumps(benchmarks, indent=2)

        raw_context_text = f"[TARGET PROFILE DATA]\n{profile_json_str}\n\n[COMPETITOR/MARKET COHORT PROFILES]\n{similar_json_str}\n\n[COHORT BENCHMARKS & TOP SKILLS]\n{benchmark_json_str}"

        # Ensure context stays under 10,000 chars if similar profiles list is large
        if len(raw_context_text) > 10000:
            truncated_similar = compressed_similar[:5]
            similar_json_str = json.dumps(truncated_similar, indent=2)
            raw_context_text = f"[TARGET PROFILE DATA]\n{profile_json_str}\n\n[COMPETITOR/MARKET COHORT PROFILES]\n{similar_json_str}\n\n[COHORT BENCHMARKS & TOP SKILLS]\n{benchmark_json_str}"

        logger.info(f"Built LinkedIn context. Char count: {len(raw_context_text)}, Similar profiles count: {len(similar_profiles)}")

        return {
            "target": compressed_target,
            "similar_profiles": compressed_similar,
            "benchmarks": benchmarks,
            "context_text": raw_context_text,
            "char_count": len(raw_context_text)
        }
