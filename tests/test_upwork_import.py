"""Upwork pack validation uses in-memory fixtures and never calls PostgreSQL."""
from io import BytesIO
import json
import unittest
from zipfile import ZipFile

from scripts.import_upwork_profiles import FIELD_PAIRS, NORMALIZED, read_member, validate_pair


class UpworkImportTests(unittest.TestCase):
    def setUp(self):
        self.row = {
            "profile_id": "SYNTHETIC_PERSONA_000001", "platform_basis": "upwork",
            "is_synthetic": True, "profile_url": None, "title": "Title", "headline": "Title",
            "about": "Text", "overview": "Text", "skills": [f"Skill {i}" for i in range(15)],
            "main_skill_id": "MS01", "main_skill": "Web", "subskill_id": "SS01",
            "subskill": "Front-End", "source_version": "2.1", "source_dataset": "web.jsonl",
            "service_offerings": ["Web"], "fictional_project_example": "Sample",
        }
        self.raw = {target: self.row[source] for source, target in FIELD_PAIRS.items()}
        self.raw.update(profile_id=self.row["profile_id"], is_synthetic=True,
                        is_real_upwork_profile=False, profile_identity_type="FICTIONAL",
                        synthetic_validation_status="approved", source_url=None)
        self.raw.update({f"extra_{i}": None for i in range(49 - len(self.raw))})

    def test_accepts_matching_files_only(self):
        validate_pair(self.row, self.raw)
        for change in ({"is_real_upwork_profile": True}, {"about_section": "Different text"},
                       {"source_url": "https://example.org"}, {"synthetic_validation_status": "pending"}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                validate_pair(self.row, {**self.raw, **change})
        for change in ({"platform_basis": "linkedin"}, {"skills": ["Python"] * 15}, {"headline": ""}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                validate_pair({**self.row, **change}, self.raw)

    def test_duplicate_ids_fail_before_insert(self):
        buffer = BytesIO()
        with ZipFile(buffer, "w") as pack:
            pack.writestr(NORMALIZED, (json.dumps(self.row) + "\n") * 2)
        with ZipFile(buffer) as pack, self.assertRaisesRegex(ValueError, "duplicate ID"):
            read_member(pack, NORMALIZED)
