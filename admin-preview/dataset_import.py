"""Validate selected benchmark data and import it through the existing retrieval schemas."""

import base64
import csv
import io
import json
import math
import re
import sys
from contextlib import closing
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit
from uuid import uuid4
from zipfile import ZipFile

import psycopg2
from psycopg2.extras import Json

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / "scrapper")]
LIMIT = 5000
DESTINATIONS = {
    "linkedin": "LinkedIn cohort profiles",
    "upwork": "Upwork profile benchmarks",
    "fiverr": "Fiverr gig knowledge index",
}


def text(value, length=5000):
    if value is None:
        return ""
    if isinstance(value, (dict, list)):
        raise ValueError("A text field contains a nested object or array.")
    return str(value).replace("\x00", "").strip()[:length]


def array(value, split=False):
    if value in (None, ""):
        return []
    if isinstance(value, str):
        value = value.strip()
        if value.startswith("["):
            value = json.loads(value)
        elif split:
            value = re.split(r"[,;|\n]+", value)
        else:
            value = [value]
    if not isinstance(value, list) or len(value) > 100:
        raise ValueError("List fields must be arrays of at most 100 items.")
    if split:
        return list(dict.fromkeys(item for part in value if (item := text(part, 120))))
    return [
        {key: cleaned for key, val in item.items() if key in {
            "title", "company", "duration", "location", "description", "school", "degree",
            "field_of_study", "dates", "text", "name", "issuer",
        } and (cleaned := text(val, 800))}
        if isinstance(item, dict) else text(item, 800)
        for item in value
    ]


def columns(rows):
    rows = iter(rows)
    header = next((row for row in rows if any(cell not in (None, "") for cell in row)), None)
    if not header:
        return []
    header = list(header)
    while header and key(header[-1]) == "":
        header.pop()
    headings = [key(cell) for cell in header]
    if len(headings) > 100 or not all(headings) or len(set(headings)) != len(headings):
        raise ValueError("Use up to 100 distinct, non-empty column headers.")
    result = []
    for row in rows:
        if not any(cell not in (None, "") for cell in row):
            continue
        row = list(row)
        if len(row) > len(headings) and all(cell in (None, "") for cell in row[len(headings):]):
            row = row[:len(headings)]
        if len(row) < len(headings):
            row.extend([None] * (len(headings) - len(row)))
        if len(row) != len(headings):
            raise ValueError("Every populated row must match the header's column count.")
        result.append(dict(zip(headings, row)))
        if len(result) > LIMIT:
            raise ValueError(f"Split the file into batches of at most {LIMIT} rows.")
    return result


def key(value):
    if value in (None, ""):
        return ""
    return re.sub(r"[^a-z0-9]+", "_", re.sub(r"([a-z0-9])([A-Z])", r"\1_\2", str(value)).lower()).strip("_")


def records(filename, data, platform):
    suffix = Path(filename).suffix.lower()
    if suffix in {".xlsx", ".xls"}:
        if suffix == ".xlsx":
            from openpyxl import load_workbook
            with ZipFile(io.BytesIO(data)) as archive:
                if len(archive.infolist()) > 1000 or sum(item.file_size for item in archive.infolist()) > 128 * 1024 * 1024:
                    raise ValueError("The expanded workbook is too large.")
            workbook = load_workbook(io.BytesIO(data), read_only=True, data_only=True, keep_links=False)
            try:
                result = []
                for sheet in workbook.worksheets:
                    if sheet.max_column and sheet.max_column > 100:
                        raise ValueError("Workbook sheets must have at most 100 columns.")
                    result.extend(columns(sheet.iter_rows(values_only=True)))
                    if len(result) > LIMIT:
                        raise ValueError(f"Split the file into batches of at most {LIMIT} rows.")
                return result
            finally:
                workbook.close()
        import xlrd
        workbook = xlrd.open_workbook(file_contents=data, on_demand=True)
        try:
            result = []
            for sheet in workbook.sheets():
                result.extend(columns(sheet.row_values(i) for i in range(sheet.nrows)))
                if len(result) > LIMIT:
                    raise ValueError(f"Split the file into batches of at most {LIMIT} rows.")
            return result
        finally:
            workbook.release_resources()

    try:
        source = data.decode("utf-16" if data.startswith((b"\xff\xfe", b"\xfe\xff")) else "utf-8-sig")
    except UnicodeDecodeError:
        if suffix not in {".csv", ".tsv", ".txt"}:
            raise ValueError("Save the dataset as UTF-8 and try again.") from None
        source = data.decode("cp1252")
    if suffix in {".csv", ".tsv", ".txt"}:
        default = "\t" if suffix == ".tsv" else ","
        first_line = next((line for line in source.splitlines() if line.strip()), "")
        try:
            delimiter = csv.Sniffer().sniff(first_line, delimiters=",;\t|").delimiter
        except csv.Error:
            delimiter = default
        return columns(csv.reader(io.StringIO(source), delimiter=delimiter, strict=True))
    if suffix in {".jsonl", ".ndjson"}:
        return [json.loads(line) for line in source.splitlines() if line.strip()]
    if suffix == ".json":
        parsed = json.loads(source)
        if isinstance(parsed, dict):
            for label in ("records", "profiles", "gigs", "data", "items"):
                if isinstance(parsed.get(label), list):
                    return parsed[label]
            return [parsed]
        return parsed
    if suffix in {".html", ".htm"}:
        from bs4 import BeautifulSoup
        soup = BeautifulSoup(source, "html.parser")
        canonical = soup.find("link", rel="canonical")
        if platform == "fiverr" and soup.find("script", id="perseus-initial-props"):
            from fiverr_scraper import scrape_fiverr_gig
            if not canonical or not canonical.get("href"):
                raise ValueError("The saved Fiverr page has no canonical gig URL.")
            url = canonical_url("fiverr", canonical["href"])
            return [scrape_fiverr_gig(url, html=source)]
        result = []
        for table in soup.find_all("table"):
            rows = [[cell.get_text(" ", strip=True) for cell in row.find_all(["th", "td"], recursive=False)]
                    for row in table.find_all("tr") if row.find_parent("table") is table]
            if rows and any(key(cell) in {"url", "profile_url", "linkedin_url", "upwork_url", "gig_url"}
                            for cell in rows[0]):
                result.extend(columns(rows))
        if result:
            return result
        for script in soup.select('script[type="application/ld+json"]'):
            try:
                payload = json.loads(script.get_text())
            except ValueError:
                continue
            nodes = payload if isinstance(payload, list) else [payload]
            for node in nodes:
                if not isinstance(node, dict):
                    continue
                for person in [node, *node.get("@graph", []), node.get("mainEntity")]:
                    if isinstance(person, dict) and person.get("@type") == "Person":
                        result.append({**person, "url": person.get("url") or person.get("@id")})
        return result
    raise ValueError("Unsupported file type. Choose CSV, TSV, delimited TXT, XLSX, XLS, JSON, JSONL, or HTML.")


def canonical_url(platform, value):
    url = urlsplit(text(value, 500))
    hosts = {platform + ".com", "www." + platform + ".com"}
    if url.scheme not in {"http", "https"} or url.netloc.lower() not in hosts:
        raise ValueError(f"Provide a valid {platform.title()} URL in this row.")
    path = unquote(url.path.rstrip("/"), errors="strict")
    patterns = {
        "linkedin": r"/in/[\w-]+",
        "upwork": r"/freelancers/(?:~[A-Za-z0-9]+|[A-Za-z0-9_-]+)",
        "fiverr": r"/[A-Za-z0-9_-]+/[A-Za-z0-9_-]+",
    }
    if not re.fullmatch(patterns[platform], path):
        raise ValueError("Use a personal profile URL for LinkedIn or Upwork, or a gig URL for Fiverr.")
    if platform == "fiverr":
        from fiverr_scraper import is_fiverr_gig_url
        if not is_fiverr_gig_url("https://www.fiverr.com" + path):
            raise ValueError("Use a Fiverr gig URL.")
    return "https://www." + platform + ".com" + quote(path, safe="/~_-") + ("/" if platform == "linkedin" else "")


def normalize(row, platform):
    if not isinstance(row, dict):
        raise ValueError("Each row must be an object.")
    nested = row.get("data")
    if isinstance(nested, dict):
        row = {**nested, **row}
    values = {key(field): val for field, val in row.items()}

    def pick(*names):
        return next((values[name] for name in names if values.get(name) not in (None, "")), None)

    def count(name):
        value = pick(name)
        if value is None:
            return None
        if isinstance(value, float) and value.is_integer():
            value = int(value)
        number = int(str(value).replace(",", "").removesuffix("+"))
        if number < 0 or number > 2147483647:
            raise ValueError(f"{name.title()} must be a non-negative integer.")
        return number

    url = canonical_url(platform, pick(f"{platform}_url", "gig_url", "profile_url", "source_url", "profile_link", "gig_link", "link", "url"))
    description = text(pick("summary", "about", "overview", "description_full", "description"))
    title = text(pick("headline", "job_title", "professional_headline", "title", "gig_title"), 240)
    if platform == "fiverr":
        if not title or not description:
            raise ValueError("Fiverr rows require a title and description.")
        gig = {
            "url": url, "title": title, "description": description,
            "seller_username": urlsplit(url).path.split("/")[1],
            "seller_display_name": text(pick("seller_display_name", "seller_name"), 240),
            "tags": array(pick("tags", "keywords"), split=True), "type": "gig",
        }
        gig["gig_id"] = count("fiverr_gig_id") or count("gig_id")
        for field, aliases in (("category", ("category",)), ("sub_category", ("sub_category", "subcategory"))):
            value = pick(*aliases)
            gig[field] = {"name": text(value.get("name") if isinstance(value, dict) else value, 160)}
        packages = pick("packages")
        if isinstance(packages, str):
            packages = json.loads(packages)
        if packages is not None:
            if not isinstance(packages, list) or len(packages) > 3 or not all(isinstance(part, dict) for part in packages):
                raise ValueError("Fiverr packages must be a JSON array of up to three package objects.")
            gig["packages"] = [
                {key: value for key, value in package.items() if key in {
                    "name", "tier", "title", "description", "price", "price_cents",
                    "delivery_days", "revisions", "features",
                }}
                for package in packages
            ]
        else:
            price = pick("basic_price", "starting_price", "price")
            if price is not None:
                price = float(str(price).replace("$", "").replace(",", ""))
                if not math.isfinite(price) or price <= 0:
                    raise ValueError("Fiverr price must be positive.")
                gig["packages"] = [{"name": "Basic", "price": price}]
        return gig

    skills = array(pick("skills", "skill_names", "knows_about"), split=True)
    if not title and not description and not skills:
        raise ValueError("Provide a headline, summary or skills.")
    profile = {"url": url, "headline": title, "summary": description, "skills": skills}
    if platform == "linkedin":
        profile.update(
            full_name=text(pick("full_name", "name"), 240), location=text(pick("location"), 240),
            experience=array(pick("experience", "employment", "work_history")),
            education=array(pick("education")), certifications=array(pick("certifications")),
            followers=count("followers"), connections=count("connections"),
        )
    return profile


def stage(payload):
    platform = payload["platform"]
    raw = base64.b64decode(payload["data"], validate=True)
    if len(raw) > 25 * 1024 * 1024:
        raise ValueError("Files must be at most 25 MB.")
    rows = records(payload["filename"], raw, platform)
    if not isinstance(rows, list):
        raise ValueError("Expected a list of dataset records.")
    if not rows:
        if Path(payload["filename"]).suffix.lower() in {".html", ".htm"}:
            raise ValueError(
                "No dataset records were found in this HTML file. "
                "Use an HTML table with a profile or gig URL column, "
                "or export your records as CSV or JSON."
            )
        raise ValueError(
            "No data rows were found. Include at least one populated record below "
            "the headers, or provide a non-empty JSON dataset."
        )
    if len(rows) > LIMIT:
        raise ValueError(f"This file contains {len(rows)} records. Split it into files of at most {LIMIT} records.")
    clean = {}
    errors = []
    duplicates = 0
    for index, row in enumerate(rows, 1):
        try:
            normalized = normalize(row, platform)
            if normalized["url"] in clean:
                duplicates += 1
            else:
                clean[normalized["url"]] = normalized
        except (ValueError, TypeError, OverflowError) as exc:
            if len(errors) < 15:
                errors.append(f"Record {index}: {exc}")
    return {
        "destination": DESTINATIONS[platform], "count": len(rows),
        "duplicates": duplicates, "errors": errors, "records": list(clean.values()),
    }


def text_for_embedding(platform, row):
    if platform == "upwork":
        from services.upwork_analysis import embedding_text
        return embedding_text(row["headline"], row["summary"], row["skills"])
    if platform == "linkedin":
        return "\n".join(filter(None, [
            row["headline"], row["summary"], ", ".join(row["skills"]),
            json.dumps(row["experience"], ensure_ascii=False) if row["experience"] else "",
        ]))[:8000]
    return "\n".join(filter(None, [row["title"], row["description"], ", ".join(row["tags"])]))


def existing(cursor, platform, urls):
    destinations = {
        "linkedin": ("public.linkedin_profiles", "linkedin_url"),
        "upwork": ("public.upwork_benchmarks", "profile_url"),
        "fiverr": ("public.gigs", "gig_url"),
    }
    table, column = destinations[platform]
    cursor.execute("SELECT to_regclass(%s)", (table,))
    if cursor.fetchone()[0] is None:
        if platform == "upwork":
            return set()
        raise ValueError(f"The {DESTINATIONS[platform]} table is unavailable.")
    cursor.execute(f"SELECT {column} FROM {table} WHERE {column} = ANY(%s)", (urls,))
    return {row[0] for row in cursor.fetchall()}


def write_record(cursor, platform, row, vector):
    if platform == "upwork":
        cursor.execute("""
            INSERT INTO public.upwork_benchmarks (profile_url, headline, overview, skills, embedding)
            VALUES (%s,%s,%s,%s,%s::vector) ON CONFLICT (profile_url) DO NOTHING
        """, (row["url"], row["headline"], row["summary"], Json(row["skills"]), vector))
        return cursor.rowcount
    if platform == "linkedin":
        cursor.execute("""
            INSERT INTO public.linkedin_profiles
            (linkedin_url,full_name,headline,location,summary,experience,education,skills,certifications,
             followers,connections,raw_json,embedding,is_cohort)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s::vector,TRUE)
            ON CONFLICT (linkedin_url) DO NOTHING
        """, (row["url"], row["full_name"], row["headline"], row["location"], row["summary"],
              *[Json(row[field]) for field in ("experience", "education", "skills", "certifications")],
              row["followers"], row["connections"], Json(row), vector))
        return cursor.rowcount

    from services.parser import parse_raw_gig_to_knowledge
    cursor.execute("""
        INSERT INTO public.sellers (seller_username,seller_display_name) VALUES (%s,%s)
        ON CONFLICT (seller_username) DO NOTHING
    """, (row["seller_username"], row["seller_display_name"] or None))
    cursor.execute("SELECT seller_id::text FROM public.sellers WHERE seller_username=%s", (row["seller_username"],))
    seller = cursor.fetchone()[0]
    cursor.execute("""
        INSERT INTO public.gigs
        (gig_url,fiverr_gig_id,seller_id,title,description_full,category,subcategory,tags,data_source,raw_json)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,'admin_dataset',%s)
        ON CONFLICT (gig_url) DO NOTHING RETURNING gig_id::text
    """, (row["url"], row["gig_id"], seller, row["title"], row["description"],
          row["category"]["name"], row["sub_category"]["name"], row["tags"], Json(row)))
    result = cursor.fetchone()
    if not result:
        return 0
    gig_id = result[0]
    knowledge = parse_raw_gig_to_knowledge(row)
    knowledge["gig"].update(gig_id=gig_id, seller_id=seller)
    knowledge["embedding_text"] = text_for_embedding(platform, row)
    cursor.execute("""
      INSERT INTO ai.gig_knowledge
      (knowledge_id,gig_id,seller_id,category,subcategory,knowledge_json,created_at,updated_at,embedding)
      VALUES (%s,%s,%s,%s,%s,%s,NOW(),NOW(),%s::vector)
    """, (str(uuid4()), gig_id, seller, row["category"]["name"], row["sub_category"]["name"], Json(knowledge), vector))
    return 1


def commit(payload):
    from config import config
    from services.embedding import EmbeddingService
    platform, rows = payload["platform"], payload["records"]
    params = config.db.get_connection_dict()
    with closing(psycopg2.connect(**params, connect_timeout=5)) as conn:
        conn.set_session(readonly=True)
        with conn.cursor() as cursor:
            cursor.execute("SET LOCAL statement_timeout = '10s'")
            known = existing(cursor, platform, [row["url"] for row in rows])
    candidates = [row for row in rows if row["url"] not in known]
    if not candidates:
        return {"inserted": 0, "skipped": len(rows)}
    embedding = EmbeddingService()
    prepared = []
    for row in candidates:
        vector = embedding.generate_embedding_once(text_for_embedding(platform, row), timeout_ms=12000)
        if len(vector) != 768 or not all(math.isfinite(value) for value in vector) or not any(vector):
            raise ValueError("The embedding provider returned an invalid 768-dimensional vector.")
        prepared.append((row, str(vector)))
    with closing(psycopg2.connect(**params, connect_timeout=5)) as conn, conn:
        with conn.cursor() as cursor:
            cursor.execute("SET LOCAL statement_timeout = '20s'")
            cursor.execute("SET LOCAL lock_timeout = '5s'")
            if platform == "upwork":
                cursor.execute("SELECT to_regclass('public.upwork_benchmarks')")
                if cursor.fetchone()[0] is None:
                    cursor.execute((ROOT / "scripts" / "upwork_benchmarks.sql").read_text(encoding="utf8"))
            inserted = sum(write_record(cursor, platform, row, vector) for row, vector in prepared)
    return {"inserted": inserted, "skipped": len(rows) - inserted}


if __name__ == "__main__":
    # Keep SDK and project diagnostic output away from the subprocess's JSON protocol.
    output = sys.stdout
    sys.stdout = sys.stderr
    try:
        payload = json.load(sys.stdin)
        result = stage(payload) if sys.argv[1] == "stage" else commit(payload)
    except (ValueError, TypeError, KeyError, csv.Error, UnicodeError) as exc:
        result = {"error": str(exc)}
    except Exception as exc:
        print(type(exc).__name__, file=sys.stderr)
        result = {"error": (
            "Could not parse this file. Check its format and headers."
            if sys.argv[1] == "stage" else
            "Import failed while generating vectors or saving records. No partial batch was committed."
        )}
    print(json.dumps(result, ensure_ascii=True, default=str), file=output)
