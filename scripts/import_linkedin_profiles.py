"""Bulk import synthetic JSONL files into the configured backend database."""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from services.linkedin_dataset import import_file, read_records
from database.connection import connection_manager


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", nargs="+", type=Path, help="JSONL/XLSX files or folders")
    parser.add_argument("--validate-only", action="store_true")
    args = parser.parse_args()
    files = sorted({f.resolve() for p in args.paths for f in
                    ([f for f in p.iterdir() if f.suffix.lower() in (".jsonl", ".xlsx") and not f.name.startswith("~$")] if p.is_dir() else [p])})
    if not files:
        parser.error("No JSONL or XLSX files found")
    try:
        for path in files:
            if args.validate_only:
                ids = set()
                for record in read_records(path):
                    if record["profile_id"] in ids:
                        raise ValueError(f"Duplicate profile_id in {path}: {record['profile_id']}")
                    ids.add(record["profile_id"])
                result = {"file": str(path), "valid_records": len(ids)}
            else:
                result = import_file(path)
            print(json.dumps(result))
    except Exception as exc:
        print(f"Import failed: {exc}", file=sys.stderr)
        return 1
    finally:
        connection_manager.close_all()
    return 0


if __name__ == "__main__":
    sys.exit(main())
