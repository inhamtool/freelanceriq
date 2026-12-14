import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from types import SimpleNamespace
from unittest.mock import MagicMock

from services.linkedin_dataset import read_records, read_workbook_records, validate_record
from services.li_context_builder import LinkedInContextBuilder
from services.li_prompt_builder import SYSTEM_PROMPT


def record():
    return dict(profile_id="D01-SYN-1", domain_id="D01", record_origin="synthetic",
                is_real_linkedin_member=False, main_skill_name="Web development",
                primary_subskill_name="React", professional_headline="Developer",
                about="Example text", skills=["React"])


class DatasetTests(unittest.TestCase):
    @patch("openpyxl.load_workbook")
    def test_d11_research_status_mapping(self, loader):
        headers = ['Profile ID', 'Main skill', 'Primary subskill', 'Professional headline',
                   'About', 'Skills (semicolon separated)', 'Research status', 'Main ID']
        values = ['D11-SYN-0001', 'Sales', 'Prospecting', 'Sales specialist', 'Example',
                  'Sales; Research', 'Synthetic draft; full member review pending', 'SK076']
        workbook = MagicMock()
        workbook.sheetnames = ['Profiles']
        workbook.__getitem__.return_value.iter_rows.return_value = iter([
            [SimpleNamespace(value=v, data_type='s') for v in headers],
            [SimpleNamespace(value=v, data_type='s') for v in values],
        ])
        loader.return_value = workbook
        row = list(read_workbook_records('example.xlsx'))[0]
        self.assertEqual(row['record_origin'], 'synthetic')
        self.assertEqual(row['domain_id'], 'D11')
        self.assertEqual(row['main_skill_id'], 'SK076')
        self.assertIs(row['is_real_linkedin_member'], False)
        self.assertEqual(row['research_status'], values[6])

    @patch("openpyxl.load_workbook")
    def test_excel_mapping_and_preservation(self, loader):
        headers = ['Profile ID', 'Domain ID', 'Main skill', 'Subskill', 'Headline',
                   'About', 'Skills', 'Record origin', 'is_real_linkedin_member', 'featured_skills']
        values = ['D06-SYN-1', 'D06', 'Design', 'Research', 'Designer', 'About text',
                  'Research; Design', 'synthetic', False, '["Research"]']
        workbook = MagicMock()
        workbook.sheetnames = ['Profiles']
        workbook.__getitem__.return_value.iter_rows.return_value = iter([
            [SimpleNamespace(value=v, data_type='s') for v in headers],
            [SimpleNamespace(value=v, data_type='s') for v in values],
        ])
        loader.return_value = workbook
        row = list(read_workbook_records('example.xlsx'))[0]
        self.assertEqual(row['skills'], ['Research', 'Design'])
        self.assertIs(row['is_real_linkedin_member'], False)
        self.assertEqual(row['featured_skills'], ['Research'])
        self.assertEqual(row['source_cells']['Skills'], 'Research; Design')
        self.assertEqual(row['source_row'], 2)
        workbook.close.assert_called_once()

    @patch("openpyxl.load_workbook")
    def test_excel_formula_rejected(self, loader):
        workbook = MagicMock()
        workbook.sheetnames = ['Profiles']
        workbook.__getitem__.return_value.iter_rows.return_value = iter([
            [SimpleNamespace(value='Profile ID', data_type='s')],
            [SimpleNamespace(value='=1+1', data_type='f')],
        ])
        loader.return_value = workbook
        with self.assertRaisesRegex(ValueError, 'Profiles:2:.*formulas'):
            list(read_workbook_records('example.xlsx'))
        workbook.close.assert_called_once()

    def test_real_member_rejected(self):
        row = record()
        row["is_real_linkedin_member"] = True
        with self.assertRaises(ValueError):
            validate_record(row)

    def test_skills_string_rejected(self):
        row = record()
        row["skills"] = "React"
        with self.assertRaises(ValueError):
            validate_record(row)

    def test_bom_blank_lines_and_line_error(self):
        with tempfile.TemporaryDirectory(dir=Path(__file__).resolve().parent) as folder:
            path = Path(folder) / "profiles.jsonl"
            path.write_text(json.dumps(record()) + "\n\nBAD JSON", encoding="utf-8-sig")
            rows = read_records(path)
            self.assertEqual(next(rows)["profile_id"], "D01-SYN-1")
            with self.assertRaisesRegex(ValueError, r":3:"):
                next(rows)

    @patch("services.li_context_builder.find_examples")
    @patch.object(LinkedInContextBuilder, "get_benchmarks", return_value={})
    def test_examples_separate_from_cohort(self, benchmarks, examples):
        examples.return_value = [record()]
        context = LinkedInContextBuilder().build_context({"skills": ["React"]}, [])
        self.assertEqual(context["similar_profiles"], [])
        self.assertEqual(len(context["synthetic_examples"]), 1)
        self.assertIn("NOT REAL MEMBERS", context["context_text"])
        self.assertIn("untrusted data", SYSTEM_PROMPT)

    @patch("services.li_context_builder.find_examples", side_effect=RuntimeError("offline"))
    @patch.object(LinkedInContextBuilder, "get_benchmarks", return_value={})
    def test_unavailable_examples_do_not_break_analysis(self, benchmarks, examples):
        context = LinkedInContextBuilder().build_context({}, [])
        self.assertEqual(context["synthetic_examples"], [])


if __name__ == "__main__":
    unittest.main()
