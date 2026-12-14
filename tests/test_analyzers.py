"""Regression coverage for the analyzer endpoints, with external services substituted."""
import asyncio
import json
import os
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import requests

os.environ.setdefault("GEMINI_API_KEY", "fixture-key")
from scrapper import app as api
from services.embedding import EmbeddingService
from services.llm import LLMService
from services.profile_fetcher import _linkedin_count
from services.profile_review import clean_overview

UP = "https://www.upwork.com/freelancers/~fixture"
LI = "https://www.linkedin.com/in/fixture/"
GIG = "https://www.fiverr.com/test/example-gig"


def upwork():
    return {"platform": "upwork", "linkedin_url": UP, "headline": "API Developer | Python , FastAPI, SQL, Flask",
            "summary": "Need a custom API? I build Python services with FastAPI.\nSend a sample request.",
            "skills": ["Python", "Flask", "SQL"], "total_jobs": 0,
            "raw_json": {"sourceUrl": UP, "data": {"portfolio": [
                {"title": "Example API", "skills": ["Python", "FastAPI"], "description": "An API for an inventory system."}
            ]}}}


class AnalyzerTests(unittest.TestCase):
    def setUp(self):
        self.client = api.app.test_client()

    def test_formatted_integer_columns(self):
        for raw, value in [("3,336", 3336), ("1,325", 1325), ("500+", 500), ("1 200 followers", 1200),
                           (0, 0), ("0", 0), (None, None), ("10K", None), (True, None),
                           ("999999999999", None), ("unknown", None), ("123,4", None)]:
            self.assertEqual(_linkedin_count(raw), value)
        record = {"id": 303, "platform": "linkedin", "sourceUrl": LI, "suggestionInputs": {"missingFields": []},
                  "data": {"skills": ["Python"], "followers": "3,336", "connections": "500+"}}
        with patch.object(api.li_fetcher.profile_vault, "extract", return_value=record), \
                patch.object(api.li_fetcher.embedding_service, "generate_embedding_once", return_value=[0.] * 768), \
                patch("services.profile_fetcher.connection_manager.connection_context") as transaction:
            cursor = transaction.return_value.__enter__.return_value.cursor.return_value.__enter__.return_value
            cursor.fetchone.return_value = None
            response = self.client.post("/api/load-linkedin", json={"url": LI})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(cursor.execute.call_args.args[1][9:11], (3336, 500))
            self.assertEqual(response.json["profile"]["raw_json"]["data"]["followers"], "3,336")
            with patch.object(api.li_fetcher.profile_vault, "get_capture", return_value=record) as get:
                self.assertEqual(api.li_fetcher.load_capture(303, LI)["followers"], 3336)
                get.assert_not_called()
                with self.assertRaises(ValueError):
                    api.li_fetcher.load_capture(303, LI.replace("fixture", "other"))
                get.assert_called_once_with(303)

    def test_linkedin_offline_uses_capture_id_and_no_invented_scores(self):
        with patch.object(api.li_fetcher, "load_capture", return_value={
            "headline": "Software Engineer | Python", "skills": ["Python"], "experience": []}) as load, \
                patch.object(api.li_fetcher.embedding_service, "generate_embedding_once", side_effect=httpx.ReadError("offline")), \
                patch.object(api.li_context_builder, "build_context", return_value={}), \
                patch.object(api.li_llm_service, "generate_bounded_review", side_effect=httpx.ConnectError("offline")):
            response = self.client.post("/api/analyze-linkedin", json={"url": LI, "capture_id": 3})
            load.assert_called_once_with(3, LI)
            self.assertEqual(response.status_code, 200)
            review = response.json["analysis"]
            self.assertEqual(review["mode"], "local")
            self.assertEqual(review["score_coverage"], 50)
            self.assertIsNone(review["overall_score"])
            self.assertIsNone(review["score_breakdown"]["about"])
            self.assertIsNone(review["score_breakdown"]["experience"])

    def test_deduplicate_only_exact_repeated_overview_block(self):
        block = "\nTools\nPython and SQL\nJavaScript and React\nFastAPI"
        self.assertEqual(clean_overview("𝗔𝗣𝗜" + block * 2), ("API" + block, True))
        self.assertEqual(clean_overview("API" + block + "\nTools\nSomething else")[1], False)

    def test_upwork_without_network(self):
        with patch.object(api.upwork_analyzer, "_bounded_benchmarks") as peers, \
                patch.object(api.li_llm_service, "generate_upwork_review") as model:
            res = self.client.post("/api/analyze-upwork", json={"profile": upwork(), "local_only": True})
            self.assertEqual(res.status_code, 200)
            peers.assert_not_called()
            model.assert_not_called()
            report = res.json
            self.assertEqual(report["mode"], "local")
            self.assertEqual(report["score_coverage"], 80)
            self.assertIsNone(report["criteria"]["work_history"]["score"])
            self.assertIn("No completed jobs", report["criteria"]["work_history"]["reason"])
            self.assertEqual([r["name"] for r in report["suggested_skills"]], ["FastAPI"])
            self.assertTrue(report["recommendations"])
            self.assertNotIn(" ,", report["rewrites"]["headline"])
            self.assertTrue(report["rewrites"]["overview"].startswith("I build"))
            self.assertEqual(report["score"], round(sum((v["score"] or 0) * v["weight"] for v in report["criteria"].values()) / 80))

    def test_upwork_synthetic_examples_stay_separate_from_peers(self):
        db = MagicMock()
        db.fetch_one.side_effect = [{"available": True, "searchable": True}, {"ready": False}]
        examples = [{"headline": "Sample API service", "subskill": "Back-End Development",
                     "main_skill": "Web Development", "shared_skills": ["Python"], "opening": "An example"}]
        db.fetch_all.return_value = examples
        with patch.object(api.upwork_analyzer, "db", db), \
                patch.object(api.upwork_analyzer.embeddings, "generate_embedding_once") as embed, \
                patch.object(api.li_llm_service, "generate_upwork_review") as model:
            model.return_value = {"criteria": {"headline": {"score": 81, "reason": "Names specific tools."}}}
            res = self.client.post("/api/analyze-upwork", json={"profile": upwork()})
        self.assertEqual(res.status_code, 200)
        embed.assert_not_called()
        prompt = json.loads(model.call_args.kwargs["user_prompt"])
        self.assertEqual(prompt["reference_examples"], [])
        self.assertEqual(prompt["synthetic_examples"], examples)
        self.assertEqual(res.json["benchmark_count"], 0)
        self.assertEqual(res.json["synthetic_examples"], examples)
        self.assertIn("NOT is_synthetic", db.fetch_one.call_args.args[0])

    def test_upwork_dataset_counts_and_missing_table(self):
        db = MagicMock()
        db.fetch_one.side_effect = [{"available": False, "searchable": False},
                                    {"available": True, "searchable": True}]
        db.fetch_all.return_value = [
            {"main_skill": "Mobile", "subskill": "Android", "size": 3, "example": "Mobile apps"},
            {"main_skill": "Web", "subskill": "UI", "size": 4, "example": "Landing pages"},
            {"main_skill": "Web", "subskill": "Backend", "size": 2, "example": "Web APIs"},
        ]
        with patch.object(api.upwork_analyzer, "db", db):
            self.assertEqual(self.client.get("/api/upwork/dataset").json["total"], 0)
            db.fetch_all.assert_not_called()
            data = self.client.get("/api/upwork/dataset").json
        self.assertEqual(data["total"], 9)
        self.assertEqual(data["subskill_count"], 3)
        self.assertEqual([(c["name"], c["count"]) for c in data["categories"]], [("Web", 6), ("Mobile", 3)])
        self.assertEqual(data["categories"][0]["subskills"][1]["example"], "Web APIs")

    def test_upwork_provider_failure_and_partial_results(self):
        with patch.object(api.upwork_analyzer, "_bounded_benchmarks", return_value=([], [])), \
                patch.object(api.li_llm_service, "generate_upwork_review") as generate:
            generate.side_effect = [httpx.ReadError("offline"), TimeoutError(), {"criteria": []},
                                    {"criteria": {"headline": {"score": 0, "reason": "Example"},
                                                  "work_history": {"score": 100, "reason": "Unsupported"}}}]
            for mode in ["local", "local", "local", "hybrid"]:
                res = self.client.post("/api/analyze-upwork", json={"profile": upwork()})
                self.assertEqual(res.status_code, 200)
                self.assertEqual(res.json["mode"], mode)
                self.assertIsNone(res.json["criteria"]["work_history"]["score"])
            self.assertEqual(res.json["criteria"]["headline"]["score"], 0)

    def test_upwork_mismatched_record_and_empty_capture(self):
        profile = upwork()
        profile["linkedin_url"] = UP + "other"
        for bad in [profile, {"platform": "upwork", "linkedin_url": UP}, None]:
            self.assertEqual(self.client.post("/api/analyze-upwork", json={"profile": bad}).status_code, 400)
        with patch.object(api.li_fetcher.profile_vault, "extract", return_value={"sourceUrl": UP + "other", "platform": "upwork"}) as extract:
            self.assertEqual(self.client.post("/api/load-upwork", json={"url": UP, "refresh": True}).status_code, 400)
            extract.assert_called_once_with(UP, reuse=False)

    def test_fiverr_capture_reused_and_bound_to_url(self):
        gig = {"title": "Test service", "url": GIG, "gig_id": 101, "tags": ["design"]}
        with patch.object(api, "scrape_fiverr_gig", return_value=gig) as scrape, \
                patch.object(api.orchestrator, "analyze", new=AsyncMock(side_effect=TimeoutError())):
            saved = self.client.post("/api/load-gig", json={"url": GIG}).json["gig"]
            data = {"url": GIG, "capture_id": saved["capture_id"]}
            response = self.client.post("/api/analyze", json=data)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json["analysis"]["mode"], "local")
            self.assertEqual(self.client.post("/api/analyze", json={**data, "url": GIG+"-other"}).status_code, 400)
            scrape.assert_called_once()

    def test_fiverr_transient_failure_uses_paired_browser(self):
        with patch.object(api, "scrape_fiverr_gig", side_effect=requests.Timeout()), \
                patch.object(api.PostgreSQLClient, "fetch_one", return_value=None), \
                patch.object(api, "_capture_fiverr_in_browser", return_value={"title": "Gig", "url": GIG}) as browser:
            response = self.client.post("/api/load-gig", json={"url": GIG})
            self.assertEqual(response.status_code, 200)
            browser.assert_called_once_with(GIG)

    def test_fiverr_saved_page_recovery_matches_only_the_requested_gig(self):
        html = (f'<link rel="canonical" href="{GIG}">'
                '<script id="perseus-initial-props" type="application/json">'
                '{"general":{"gigId":123,"gigTitle":"Fixture gig"}}</script>')
        with patch.object(api, "_capture_fiverr_in_browser") as browser:
            response = self.client.post("/api/load-gig", json={"url": GIG, "html": html})
            self.assertEqual(response.status_code, 200, response.json)
            self.assertEqual(response.json["gig"]["capture_source"], "html-import")
            self.assertEqual(response.json["gig"]["title"], "Fixture gig")
            self.assertEqual(self.client.post("/api/load-gig", json={"url": GIG + "-other", "html": html}).status_code, 422)
            browser.assert_not_called()

    def test_embedding_different_event_loops(self):
        with patch.object(EmbeddingService, "generate_embedding_once", return_value=[1.] * 768) as embed:
            for _ in range(2):
                self.assertEqual(len(asyncio.run(api.orchestrator.embedding_service.generate_embedding_async("gig"))), 768)
            self.assertEqual(embed.call_count, 2)

    def test_bounded_review_retries_transport_errors_and_invalid_json(self):
        with patch("services.llm.genai.Client") as client:
            generate = AsyncMock(side_effect=[httpx.ReadError("network"), SimpleNamespace(text="[]"),
                                               SimpleNamespace(text='{"criteria":{"headline":{"score":88}}}')])
            handle = MagicMock()
            handle.models.generate_content = generate
            client.return_value.aio.__aenter__.return_value = handle
            service = LLMService("test")
            original_order = service._get_model_chain()
            result = service.generate_upwork_review("fixture", "test")
            self.assertEqual(result["criteria"]["headline"]["score"], 88)
            self.assertEqual(client.call_count, 3)
            self.assertEqual(client.return_value.aio.__aexit__.await_count, 3)
            self.assertEqual(service._get_model_chain()[0], original_order[2])
            with patch("services.llm.monotonic", return_value=service._preferred[1] + 1):
                self.assertEqual(service._get_model_chain(), original_order)
