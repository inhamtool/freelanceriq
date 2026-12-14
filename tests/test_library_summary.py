import unittest

from services.library_summary import summarize_library


def group(category, detail, count):
    return {"main_skill": category, "subskill": detail, "size": count, "example": "A sample title"}


class LibraryTests(unittest.TestCase):
    def test_empty_library(self):
        self.assertEqual(summarize_library([]), {
            "total": 0, "category_count": 0, "subskill_count": 0,
            "uncategorized_count": 0, "categories": [],
        })

    def test_blank_categories_remain_visible_without_inflating_named_counts(self):
        result = summarize_library([
            group(None, None, 100), group("Writing", "Editing", 4), group("Data", "Analysis", 2),
        ])
        self.assertEqual(result["total"], 106)
        self.assertEqual(result["category_count"], 2)
        self.assertEqual(result["subskill_count"], 2)
        self.assertEqual(result["uncategorized_count"], 100)
        unknown = result["categories"][-1]
        self.assertEqual(unknown["name"], "Uncategorized")
        self.assertEqual(unknown["subskills"][0]["count"], 100)

    def test_repeated_names_belong_to_their_own_category(self):
        result = summarize_library([
            group("Design", "Other", 8), group("Marketing", "Other", 4),
            group("Marketing", "Email", 9),
        ])
        self.assertEqual(result["subskill_count"], 3)
        self.assertEqual(result["total"], 21)
        self.assertEqual([(item["name"], item["count"]) for item in result["categories"]],
                         [("Marketing", 13), ("Design", 8)])
