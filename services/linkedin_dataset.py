"""Import and retrieve synthetic profile examples without mixing real-member cohorts."""
import json
from pathlib import Path

from psycopg2.extras import Json, RealDictCursor, execute_values
from database.connection import connection_manager


SCHEMA = """
CREATE TABLE IF NOT EXISTS linkedin_profile_examples (
    profile_id TEXT PRIMARY KEY,
    domain_id TEXT NOT NULL,
    main_skill_name TEXT NOT NULL,
    primary_subskill_name TEXT NOT NULL,
    headline TEXT NOT NULL,
    summary TEXT NOT NULL,
    skills JSONB NOT NULL,
    raw_json JSONB NOT NULL,
    source_file TEXT NOT NULL,
    search_document TSVECTOR NOT NULL,
    imported_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS li_examples_search_idx
    ON linkedin_profile_examples USING gin(search_document);
CREATE INDEX IF NOT EXISTS li_examples_domain_idx
    ON linkedin_profile_examples(domain_id);
"""


def validate_record(record):
    if not isinstance(record, dict):
        raise ValueError("Each line must be a JSON object")
    if record.get("record_origin") != "synthetic" or record.get("is_real_linkedin_member") is not False:
        raise ValueError("Expected an explicitly synthetic, non-member profile")
    for key in ("profile_id", "domain_id", "main_skill_name", "primary_subskill_name",
                "professional_headline", "about"):
        if not isinstance(record.get(key), str) or not record[key].strip():
            raise ValueError(f"Missing or invalid {key}")
    skills = record.get("skills")
    if not isinstance(skills, list) or not skills or any(not isinstance(s, str) or not s.strip() for s in skills):
        raise ValueError("skills must be a nonempty array of strings")
    return record


def read_records(path):
    if Path(path).suffix.lower() == ".xlsx":
        yield from read_workbook_records(path)
        return
    with Path(path).open(encoding="utf-8-sig") as source:
        for number, line in enumerate(source, 1):
            if not line.strip():
                continue
            try:
                yield validate_record(json.loads(line))
            except (ValueError, TypeError) as exc:
                raise ValueError(f"{path}:{number}: {exc}") from exc


def read_workbook_records(path):
    """Read the Profiles table, preserving original cells alongside normalized fields."""
    from datetime import date, datetime
    from openpyxl import load_workbook

    mapping = {
        "Profile ID": "profile_id", "Main skill": "main_skill_name",
        "Subskill": "primary_subskill_name", "Headline": "professional_headline",
        "About": "about", "Skills": "skills", "Record origin": "record_origin",
        "Domain ID": "domain_id", "Main skill ID": "main_skill_id",
        "Subskill ID": "primary_subskill_id", "Fictional seniority": "fictional_seniority",
        "Fictional experience (years)": "fictional_years_experience",
        "Reference IDs": "design_reference_ids", "Skill count": "skill_count",
        "Fictional project context": "fictional_project_context", "Profile style": "profile_style",
        "Headline characters": "headline_character_count", "About characters": "about_character_count",
        "About words": "about_word_count",
        "Primary subskill": "primary_subskill_name",
        "Professional headline": "professional_headline",
        "Skills (semicolon separated)": "skills", "Seniority": "fictional_seniority",
        "Fictional years": "fictional_years_experience", "Origin": "record_origin",
        "Headline chars": "headline_character_count", "About chars": "about_character_count",
        "Narrative pattern": "narrative_pattern_id", "Semantic group": "semantic_group_id",
        "Candidate reference IDs": "candidate_reference_ids",
        "Research status": "research_status", "Main ID": "main_skill_id",
    }
    workbook = load_workbook(path, read_only=True, data_only=False)
    try:
        if "Profiles" not in workbook.sheetnames:
            raise ValueError(f"{path}: missing Profiles worksheet")
        rows = workbook["Profiles"].iter_rows()
        headers = [cell.value for cell in next(rows, [])]
        if not headers or any(not isinstance(h, str) or not h.strip() for h in headers):
            raise ValueError(f"{path}: invalid Profiles headers")
        normalized = [mapping.get(h, h) for h in headers]
        if len(set(normalized)) != len(normalized):
            raise ValueError(f"{path}: duplicate Profiles headers")
        for number, cells in enumerate(rows, 2):
            if all(c.value is None for c in cells):
                continue
            try:
                derived = {"skill_count", "headline_character_count", "about_character_count"}
                if any(c.data_type == "e" or (c.data_type == "f" and normalized[i] not in derived)
                       for i, c in enumerate(cells)):
                    raise ValueError("Profile cells must contain values, not formulas or Excel errors (except derived counts)")
                values = [c.value.isoformat() if isinstance(c.value, (date, datetime)) else c.value for c in cells]
                record = dict(zip(normalized, values))
                record["source_cells"] = dict(zip(headers, values))
                record["source_sheet"] = "Profiles"
                record["source_row"] = number
                skills = record.get("skills")
                if isinstance(skills, str):
                    record["skills"] = (json.loads(skills) if skills.lstrip().startswith("[")
                                        else [s.strip() for s in skills.split(";") if s.strip()])
                for i, cell in enumerate(cells):
                    if cell.data_type == "f":
                        field = normalized[i]
                        record[field] = len(record["skills"]) if field == "skill_count" else len(
                            record["professional_headline"] if field == "headline_character_count" else record["about"])
                if "record_origin" not in record and isinstance(record.get("research_status"), str):
                    if record["research_status"].strip().casefold().startswith("synthetic draft;"):
                        record["record_origin"] = "synthetic"
                if record.get("record_origin") == "synthetic":
                    record.setdefault("is_real_linkedin_member", False)
                    if "domain_id" not in record:
                        import re
                        match = re.fullmatch(r"(D\d+)-SYN-\d+", str(record.get("profile_id", "")))
                        if match:
                            record["domain_id"] = match.group(1)
                if isinstance(record.get("candidate_reference_ids"), str):
                    record["candidate_reference_ids"] = [s.strip() for s in record["candidate_reference_ids"].split(";") if s.strip()]
                for field in ("featured_skills", "design_reference_ids"):
                    if isinstance(record.get(field), str):
                        record[field] = json.loads(record[field])
                        if not isinstance(record[field], list):
                            raise ValueError(f"{field} must be a JSON array")
                yield validate_record(record)
            except (ValueError, TypeError) as exc:
                raise ValueError(f"{path}:Profiles:{number}: {exc}") from exc
    finally:
        workbook.close()


def import_file(path, batch_size=250):
    """One transaction per file: invalid lines roll back the entire file."""
    if batch_size < 1:
        raise ValueError("batch_size must be positive")
    total = changed = 0
    seen = set()
    with connection_manager.connection_context() as conn:
        with conn.cursor() as cur:
            cur.execute(SCHEMA)
            batch = []

            def flush():
                execute_values(cur, """
                    INSERT INTO linkedin_profile_examples AS existing
                    (profile_id, domain_id, main_skill_name, primary_subskill_name,
                     headline, summary, skills, raw_json, source_file, search_document)
                    VALUES %s
                    ON CONFLICT (profile_id) DO UPDATE SET
                      domain_id=EXCLUDED.domain_id, main_skill_name=EXCLUDED.main_skill_name,
                      primary_subskill_name=EXCLUDED.primary_subskill_name,
                      headline=EXCLUDED.headline, summary=EXCLUDED.summary,
                      skills=EXCLUDED.skills, raw_json=EXCLUDED.raw_json,
                      source_file=EXCLUDED.source_file, search_document=EXCLUDED.search_document,
                      imported_at=now()
                    WHERE existing.raw_json IS DISTINCT FROM EXCLUDED.raw_json
                    """, batch, template="(%s,%s,%s,%s,%s,%s,%s,%s,%s,to_tsvector('english',%s))",
                    page_size=batch_size)
                return cur.rowcount

            for r in read_records(path):
                if r["profile_id"] in seen:
                    raise ValueError(f"Duplicate profile_id in {path}: {r['profile_id']}")
                seen.add(r["profile_id"])
                search_text = " ".join([r["main_skill_name"], r["primary_subskill_name"],
                                        r["professional_headline"], *r["skills"]])
                batch.append((r["profile_id"], r["domain_id"], r["main_skill_name"],
                              r["primary_subskill_name"], r["professional_headline"],
                              r["about"], Json(r["skills"]), Json(r), Path(path).name, search_text))
                total += 1
                if len(batch) >= batch_size:
                    changed += flush()
                    batch.clear()
            if batch:
                changed += flush()
    return {"file": str(path), "records": total, "inserted_or_updated": changed,
            "unchanged": total - changed}


def find_examples(profile, limit=3):
    """Indexed lexical retrieval; no paid embedding calls required."""
    skills = profile.get("skills") or []
    terms = [s for s in skills if isinstance(s, str)]
    terms.append(profile.get("headline") or "")
    # OR terms avoid requiring every target skill to occur in an example.
    import re
    words = re.findall(r"[\w]+", " ".join(terms), flags=re.UNICODE)[:80]
    if not words:
        return []
    query = " | ".join(words)
    with connection_manager.connection_context() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
                SELECT profile_id, domain_id, headline, summary, skills,
                       'synthetic' AS record_origin, false AS is_real_linkedin_member
                FROM linkedin_profile_examples, to_tsquery('english', %s) AS query
                WHERE search_document @@ query
                ORDER BY ts_rank(search_document, query) DESC, profile_id
                LIMIT %s
            """, (query, limit))
            return [dict(row) for row in cur.fetchall()]
