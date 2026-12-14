"""Validate the two Upwork JSONL files in the combined pack and import them atomically."""
import argparse
from collections import Counter
from contextlib import closing
from io import TextIOWrapper
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile

import psycopg2
from psycopg2.extras import Json, execute_values

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from config import config

NORMALIZED = "freelanceriq_import/FreelancerIQ_Upwork_6812.jsonl"
ORIGINAL = "freelanceriq_import/FreelancerIQ_Upwork_Original_49_Fields.jsonl"
PROFILE_COUNT = 6812
PREFIX = "urn:freelanceriq:synthetic:upwork:"
FIELD_PAIRS = {
    "headline": "profile_title", "overview": "about_section", "skills": "skills",
    "main_skill": "main_skill_name", "subskill": "subskill_name",
    "main_skill_id": "main_skill_id", "subskill_id": "subskill_id",
    "source_version": "data_version", "service_offerings": "service_offerings",
    "fictional_project_example": "fictional_project_example",
}


def read_member(pack, name):
    if pack.namelist().count(name) != 1 or pack.getinfo(name).file_size > 64 * 1024 * 1024:
        raise ValueError(f"Expected one Upwork member of at most 64 MiB: {name}")
    by_id = {}
    with pack.open(name) as stream, TextIOWrapper(stream, encoding="utf-8-sig") as lines:
        for line_no, line in enumerate(lines, 1):
            if not line.strip():
                continue
            row = json.loads(line)
            key = row.get("profile_id") if isinstance(row, dict) else None
            if not isinstance(key, str) or not re.fullmatch(r"SYNTHETIC_PERSONA_[0-9]{6}", key) or key in by_id:
                raise ValueError(f"Missing, invalid or duplicate ID in {name} at line {line_no}")
            by_id[key] = row
    return by_id


def validate_pair(record, original):
    key = record["profile_id"]
    if (record.get("platform_basis") != "upwork" or record.get("is_synthetic") is not True
            or record.get("profile_url") is not None or original.get("source_url") is not None
            or original.get("is_synthetic") is not True or original.get("is_real_upwork_profile") is not False
            or original.get("profile_identity_type") != "FICTIONAL"
            or original.get("synthetic_validation_status") != "approved"):
        raise ValueError(f"Unexpected platform or provenance for {key}")
    fields = ["headline", "overview", "main_skill", "main_skill_id", "subskill",
              "subskill_id", "source_dataset", "source_version"]
    if not all(isinstance(record.get(k), str) and record[k].strip() for k in fields):
        raise ValueError(f"Missing required text for {key}")
    tags = record.get("skills")
    if (not isinstance(tags, list) or len(tags) != 15
            or not all(isinstance(tag, str) and tag.strip() for tag in tags) or len(set(tags)) != 15):
        raise ValueError(f"Invalid skill list for {key}")
    if (len(original) != 49 or record.get("title") != record["headline"]
            or record.get("about") != record["overview"]
            or any(k not in record or record[k] != original.get(v) for k, v in FIELD_PAIRS.items())):
        raise ValueError(f"Upwork source files disagree for {key}")


def load_pack(path):
    # Only read the two designated data members. Never extract or run bundled code.
    with ZipFile(path) as pack:
        records = read_member(pack, NORMALIZED)
        originals = read_member(pack, ORIGINAL)
    if len(records) != PROFILE_COUNT or records.keys() != originals.keys():
        raise ValueError("The two Upwork files must contain the same 6,812 distinct profile IDs.")
    categories, subskills = {}, {}
    rows = []
    for key, record in records.items():
        original = originals[key]
        validate_pair(record, original)
        category = record["main_skill"]
        subskill = (category, record["subskill"])
        if (categories.setdefault(record["main_skill_id"], category) != category
                or subskills.setdefault(record["subskill_id"], subskill) != subskill):
            raise ValueError(f"Inconsistent skill taxonomy for {key}")
        rows.append((PREFIX + key, key, record["headline"], record["overview"], Json(record["skills"]),
                     record["main_skill_id"], category, record["subskill_id"], record["subskill"],
                     record["source_dataset"], record["source_version"], Json(original)))
    if len(set(categories.values())) != 12 or len(set(subskills.values())) != 120:
        raise ValueError("Incomplete Upwork taxonomy.")
    return rows


COLUMNS = ("profile_url, profile_id, headline, overview, skills, main_skill_id, main_skill, "
           "subskill_id, subskill, source_dataset, source_version, raw_json")


def import_records(conn, rows):
    with conn, conn.cursor() as cur:
        cur.execute("SET LOCAL lock_timeout = '5s'")
        cur.execute("SET LOCAL statement_timeout = '90s'")
        cur.execute(Path(__file__).with_name("upwork_benchmarks.sql").read_text(encoding="utf-8-sig"))
        cur.execute(f"""CREATE TEMP TABLE upwork_incoming ON COMMIT DROP AS
                        SELECT {COLUMNS} FROM public.upwork_benchmarks WITH NO DATA""")
        execute_values(cur, "INSERT INTO upwork_incoming VALUES %s", rows, page_size=200)
        cur.execute(f"""INSERT INTO public.upwork_benchmarks ({COLUMNS}, is_synthetic, imported_at)
                        SELECT {COLUMNS}, true, now() FROM upwork_incoming
                        ON CONFLICT (profile_url) DO NOTHING""")
        inserted = cur.rowcount
        # A repeat import may skip identical records only. Any disagreement rolls back the batch.
        cur.execute(f"""SELECT profile_id FROM (
                            SELECT * FROM upwork_incoming
                            EXCEPT
                            SELECT {COLUMNS} FROM public.upwork_benchmarks
                            WHERE is_synthetic AND search_document IS NOT NULL
                        ) AS mismatches LIMIT 1""")
        mismatch = cur.fetchone()
        if mismatch:
            raise ValueError(f"Stored data differs for {mismatch[0]}. Import rolled back.")
        cur.execute("ANALYZE public.upwork_benchmarks")
        return inserted


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pack", type=Path)
    parser.add_argument("--apply", action="store_true", help="Commit validated records to the configured PostgreSQL database")
    args = parser.parse_args()
    rows = load_pack(args.pack)
    result = {"validated": len(rows), "categories": dict(Counter(row[6] for row in rows)),
              "subskills": len({row[7] for row in rows}), "dry_run": not args.apply}
    if args.apply:
        with closing(psycopg2.connect(**config.db.get_connection_dict(), connect_timeout=5)) as conn:
            inserted = import_records(conn, rows)
            result.update(database=conn.info.dbname, inserted=inserted, unchanged=len(rows) - inserted)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
