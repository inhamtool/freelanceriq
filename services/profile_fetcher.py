"""Profile extraction adapter backed by the local Profile Vault scraper."""

import json
import re
from collections import OrderedDict
from threading import Lock
from time import monotonic
from typing import Any, Dict, Optional
from urllib.parse import quote, unquote, urlsplit

import psycopg2.extras

from config import config
from database.connection import connection_manager
from services.embedding import EmbeddingService
from services.profile_vault import ProfileVaultClient
from services.profile_review import clean_overview
from utils.helper import setup_logger

logger = setup_logger(__name__, config.log_level)


def _linkedin_count(value):
    """Keep the displayed string in raw_json and store a safe integer or NULL."""
    if type(value) is int:
        return value if 0 <= value <= 2_147_483_647 else None
    if not isinstance(value, str):
        return None
    match = re.fullmatch(r"(\d{1,10}|\d{1,3}(?:[,\s]\d{3}){1,3})\+?(?:\s+(?:followers?|connections?))?",
                         value.strip(), re.I)
    if match:
        return _linkedin_count(int(re.sub(r"\D", "", match[1])))
    return None


class ProfileFetcher:
    """Normalizes Profile Vault records for the existing RAG pipeline."""

    def __init__(self) -> None:
        self.profile_vault = ProfileVaultClient()
        self.embedding_service = EmbeddingService()
        self._loaded = OrderedDict()
        self._lock = Lock()

    def validate_url(self, profile_url: str) -> str:
        """Return the same canonical LinkedIn profile URL used by Profile Vault."""
        if not isinstance(profile_url, str) or not profile_url.strip():
            raise ValueError("LinkedIn URL must be a non-empty string.")
        message = "Use a LinkedIn personal profile URL such as https://www.linkedin.com/in/your-name/."
        try:
            url = urlsplit(profile_url.strip())
            match = re.fullmatch(r"/in/([^/]+)/?", url.path)
            slug = unquote(match[1], errors="strict") if match else ""
        except ValueError as exc:
            raise ValueError(message) from exc
        if (
            url.scheme not in {"http", "https"}
            or url.netloc.lower() not in {"linkedin.com", "www.linkedin.com"}
            or not slug
            or not all(char.isalnum() or char in "_-" for char in slug)
        ):
            raise ValueError(message)
        return f"https://www.linkedin.com/in/{quote(slug)}/"

    @staticmethod
    def _as_list(value: Any) -> list:
        if value is None:
            return []
        return value if isinstance(value, list) else [value]

    def _normalize_experience(self, value: Any) -> list:
        rows = self._as_list(value)
        normalized = []
        for row in rows:
            if isinstance(row, dict) and not row.get("text"):
                normalized.append(row)
                continue
            text = str(row.get("text") if isinstance(row, dict) else row).strip()
            if not text:
                continue
            lines = [line.strip() for line in text.splitlines() if line.strip()]
            title = lines[0] if lines else None
            company = None
            location = None
            duration = None
            description_lines = []
            for line in lines[1:]:
                if not duration and re.search(r"\b(?:present|\d+\s*(?:years?|yrs?|months?|mos?))\b|\b(?:19|20)\d{2}\s*[-–—]", line, re.IGNORECASE):
                    duration = line
                elif " · " in line and company is None:
                    company = line.split(" · ", 1)[0].strip()
                elif company is None and ("University" in line or "Institute" in line or "Ltd" in line or "Company" in line):
                    company = line
                elif line and not line.startswith("Skills:"):
                    description_lines.append(line)
            normalized.append({
                "title": title,
                "company": company,
                "location": location,
                "duration": duration,
                "description": "\n".join(description_lines) if description_lines else None,
            })
        return normalized

    def _normalize_education(self, value: Any) -> list:
        rows = self._as_list(value)
        normalized = []
        for row in rows:
            if isinstance(row, dict) and not row.get("text"):
                normalized.append(row)
                continue
            text = str(row.get("text") if isinstance(row, dict) else row).strip()
            lines = [line.strip() for line in text.splitlines() if line.strip()]
            normalized.append({
                "school": lines[0] if lines else None,
                "degree": lines[1] if len(lines) > 1 else None,
                "field_of_study": lines[2] if len(lines) > 2 else None,
                "dates": lines[-1] if len(lines) > 3 else None,
            })
        return normalized

    def _normalize_profile(self, record: Dict[str, Any], source_url: str) -> Dict[str, Any]:
        """Map Profile Vault's platform-neutral fields to the FYP profile schema."""
        data = record.get("data") if isinstance(record.get("data"), dict) else record
        experience = data.get("experience") or data.get("employment") or data.get("workHistory") or []
        return {
            "linkedin_url": source_url,
            "capture_id": record.get("id"),
            "full_name": data.get("name") or data.get("full_name"),
            "headline": data.get("headline") or data.get("title"),
            "location": data.get("location"),
            "summary": data.get("about") or data.get("overview"),
            "experience": self._normalize_experience(experience),
            "education": self._normalize_education(data.get("education")),
            "skills": self._as_list(data.get("skills")),
            "certifications": self._as_list(data.get("certifications")),
            "followers": _linkedin_count(data.get("followers")),
            "connections": _linkedin_count(data.get("connections")),
            "captured_at": record.get("sourceCapturedAt") or record.get("extractedAt"),
            "capture_source": record.get("captureSource") or record.get("method"),
            "missing_fields": record.get("missingFields") or [],
            "warnings": record.get("warnings") or [],
            "profile_image_url": data.get("profileImageUrl"),
            "raw_json": record,
        }

    def _store_linkedin(self, profile: Dict[str, Any], source_url: str) -> Dict[str, Any]:
        """Persist a normalized LinkedIn profile when the database schema is available."""
        text = " ".join(
            str(profile.get(key) or "")
            for key in ("full_name", "headline", "summary")
        )
        text += " " + " ".join(str(skill) for skill in profile["skills"][:20])
        try:
            embedding = self.embedding_service.generate_embedding_once(text or source_url, timeout_ms=3500)
            vector = f"[{','.join(str(value) for value in embedding)}]"
            with connection_manager.connection_context() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                    cur.execute(
                        """
                        INSERT INTO linkedin_profiles (
                            linkedin_url, full_name, headline, location, summary,
                            experience, education, skills, certifications,
                            followers, connections, raw_json, embedding, fetched_at
                        ) VALUES (
                            %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                            %s::vector, now()
                        )
                        ON CONFLICT (linkedin_url) DO UPDATE SET
                            full_name = EXCLUDED.full_name,
                            headline = EXCLUDED.headline,
                            location = EXCLUDED.location,
                            summary = EXCLUDED.summary,
                            experience = EXCLUDED.experience,
                            education = EXCLUDED.education,
                            skills = EXCLUDED.skills,
                            certifications = EXCLUDED.certifications,
                            followers = EXCLUDED.followers,
                            connections = EXCLUDED.connections,
                            raw_json = EXCLUDED.raw_json,
                            embedding = EXCLUDED.embedding,
                            fetched_at = now()
                        RETURNING id, linkedin_url, full_name, headline, location, summary,
                                  experience, education, skills, certifications,
                                  followers, connections, raw_json, fetched_at
                        """,
                        (
                            source_url,
                            profile["full_name"],
                            profile["headline"],
                            profile["location"],
                            profile["summary"],
                            json.dumps(profile["experience"]),
                            json.dumps(profile["education"]),
                            json.dumps(profile["skills"]),
                            json.dumps(profile["certifications"]),
                            profile["followers"],
                            profile["connections"],
                            json.dumps(profile["raw_json"]),
                            vector,
                        ),
                    )
                    stored = cur.fetchone()
                    return {**profile, **dict(stored)} if stored else profile
        except Exception as exc:
            logger.warning("LinkedIn database persistence failed, returning extracted data: %s", type(exc).__name__)
            return profile

    def fetch(self, linkedin_url: str, force_refresh: bool = False, is_cohort: bool = False, html: Optional[str] = None) -> Dict[str, Any]:
        """Extract and normalize a LinkedIn profile through Profile Vault."""
        del is_cohort
        source_url = self.validate_url(linkedin_url)
        record = self.profile_vault.extract(source_url, html, reuse=not force_refresh and not html)
        profile = self._checked_linkedin(record, source_url, bool(html))
        if type(profile.get("capture_id")) is int:
            # Keep the exact preview available across a Vault restart during analysis.
            with self._lock:
                key = (profile["capture_id"], source_url)
                self._loaded[key] = (monotonic() + 1800, profile)
                self._loaded.move_to_end(key)
                if len(self._loaded) > 32:
                    self._loaded.popitem(last=False)
        if record.get("captureSource"):
            return profile
        return self._store_linkedin(profile, source_url)

    def load_capture(self, capture_id: int, source_url: str) -> Dict[str, Any]:
        with self._lock:
            item = self._loaded.get((capture_id, source_url))
            if item and item[0] > monotonic():
                return item[1].copy()
        return self._checked_linkedin(self.profile_vault.get_capture(capture_id), source_url)

    def _checked_linkedin(self, record, source_url, html=False):
        if self.validate_url(record.get("sourceUrl") or "") != source_url:
            raise ValueError("The saved capture belongs to a different LinkedIn profile.")
        if record.get("platform") != "linkedin":
            raise ValueError("Profile Vault did not return a LinkedIn profile.")
        if "skills" in (record.get("suggestionInputs") or {}).get("missingFields", ["skills"]):
            action = (
                "Import HTML that includes Skills."
                if html
                else "Open the Skills section in your paired, signed-in LinkedIn browser and retry."
            )
            raise ValueError(f"Required LinkedIn section missing: Skills. {action}")
        return self._normalize_profile(record, source_url)

    def fetch_upwork(self, upwork_url: str) -> Dict[str, Any]:
        """Extract and normalize an Upwork profile without writing to LinkedIn tables."""
        record = self.profile_vault.extract(upwork_url)
        return self.normalize_upwork_record(record, upwork_url)

    def normalize_upwork_record(
        self, record: Dict[str, Any], upwork_url: str
    ) -> Dict[str, Any]:
        """Normalize an already extracted Upwork record without another request."""
        if record.get("platform") != "upwork":
            raise ValueError("Profile Vault did not return an Upwork profile.")
        if record.get("sourceUrl") != upwork_url:
            raise ValueError("The capture belongs to a different Upwork profile.")
        profile = self._normalize_profile(record, upwork_url)
        profile["summary"], profile["duplicate_ending"] = clean_overview(profile["summary"])
        profile["platform"] = "upwork"
        profile["hourly_rate"] = record.get("data", {}).get("hourlyRate")
        profile["job_success"] = record.get("data", {}).get("jobSuccess")
        profile["total_jobs"] = record.get("data", {}).get("totalJobs")
        profile["total_earnings"] = record.get("data", {}).get("totalEarnings")
        return profile
