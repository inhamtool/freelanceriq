# How to test and evaluate FreelancerIQ

**Review date · 14 December 2026**  
[Automated testing report](AUTOMATED_TESTING.md) · [Individual test results](AUTOMATED_TEST_RESULTS.csv)

## What the evidence supports

FreelancerIQ helps users analyze LinkedIn and Upwork profiles and Fiverr gigs. A useful report depends on several things going right. The application must capture the intended source, preserve missing information, retrieve relevant comparisons when available and give advice supported by the evidence.

The strongest evidence today concerns parsing and storing sample profiles. The two standard suites passed 186 cases. The two frontend browser checks passed. The Vault UI and extension workflows still need follow-up. **A complete signed-in analysis from source submission to a verified report remains unproven.** No prior manual sign-off, continuous integration run history or measured code coverage was available in this workspace.

## What each kind of testing tells us

Testing compares observed behavior with an explicit expectation. A useful test names the starting conditions, input, action and result that would count as a pass. Software verification checks whether the implementation behaves as specified. Product evaluation asks whether that behavior helps a user make a sound decision.

| Method | Example in FreelancerIQ | Evidence today |
|---|---|---|
| Unit testing | Reject a synthetic profile whose skills are a string | Passed in Python |
| Data validation | Reject formulas and report the position of a malformed JSONL row | Passed with mocked Excel cells and a temporary JSONL file |
| Integration testing | Extract a profile, write to SQLite and read back the same data | Passed in Node with an in-memory database |
| Negative testing | Supply a login page, mismatched profile or expired session | Selected cases passed |
| Boundary testing | Preserve zero hours while keeping unavailable earnings missing | Selected cases passed |
| Recovery testing | Lose synthetic examples during context construction | Context fallback passed. Full report recovery remains unverified |
| Smoke testing | Open six frontend routes with a simulated user | Passed |
| Browser workflow testing | Import, inspect, export and reopen a snapshot | Vault UI passed only in a modified diagnostic run |
| Interface and layout testing | Switch theme, resize the architecture page and navigate by keyboard | Selected checks passed |
| Static analysis | Find lint issues and compile the React application | Completed with warnings |
| Regression testing | Repeat the same assertions after a parser or connector change | Suites available for repeat runs. No automated CI schedule established here |
| System and acceptance testing | Sign in, analyze a permitted sample and verify the report with a user | Proposed below |
| Performance and reliability testing | Measure delays and errors under concurrent requests | No load measurements collected |
| AI quality evaluation | Compare evidence and recommendations against reviewed examples | Proposed below |

These categories overlap. A single test that rejects a bad workbook can be a unit test, a negative test and a regression test. Count it once.

## Where to look when a result is wrong

| Stage | Implementation | Question to answer |
|---|---|---|
| User interface | `frontend/src/pages`, `frontend/src/api` | Did the correct form submit the intended URL and render the latest response? |
| Account and access | `app/api/v1/auth.py`, `frontend/src/components/ProtectedRoute.tsx` | Does the API enforce the session and does the UI handle expiry? |
| Capture | `upwork scrapper`, `services/profile_vault.py`, `scrapper/app.py` | Does the snapshot belong to the requested platform and person or gig? |
| Dataset ingestion | `services/linkedin_dataset.py` | Are types, source rows, origin and missing fields preserved? |
| Retrieval | `services/embedding.py`, `services/vector_search.py`, `services/upwork_analysis.py` | Are comparison records relevant, distinct from the input and available in time? |
| Context and generation | `services/li_context_builder.py`, `services/li_prompt_builder.py`, `services/llm.py` | Is each claim supported by a source, and are examples clearly identified? |
| Storage | `upwork scrapper/storage.js`, `database` | Did the correct store retain the intended record without mixing users or attempts? |

For example, if a report claims a freelancer earned zero, start with the source. If earnings were absent, inspect the extracted value, database record, model input and rendered report in sequence. The first place where missing becomes zero identifies the layer to investigate.

## Proposed manual and integration test plan

**The following cases are planned work.** Use synthetic or consented fixtures and two disposable accounts in an isolated environment. Seed a test PostgreSQL database with known comparison records. Start the services using the [project README](README.md). Use stubbed provider responses first and record when a test uses a live provider. Keep private profiles, credentials and tokens out of evidence.

| ID | Priority | Action | Acceptance criterion |
|---|---|---|---|
| QA-01 | High | Sign up, sign in, refresh, sign out, then revisit a protected page and request current-user data. | Identity survives a valid refresh. After logout the protected screen redirects and the API rejects the old session. |
| QA-02 | High | Repeat signup with the same email, then try an incorrect password. | No duplicate account or authenticated session is created. The user receives an actionable error. |
| QA-03 | High | Load a known LinkedIn sample, inspect the preview and submit it for analysis. | Name, headline, skills and experience match the source. Missing information stays explicit. Report sections agree with the response. |
| QA-04 | High | Submit a Fiverr gig with known title, tags and package details. Repeat with an unrelated URL. | The report refers to the correct gig. The unrelated URL produces a clear error without a misleading score. |
| QA-05 | High | Load an Upwork sample with zero hours, no earnings and two portfolio pages. | Zero stays zero, missing stays unknown and projects appear once. Explain incomplete capture if only one page loads. |
| QA-06 | High | Send an empty URL, an invalid capture ID and a URL paired with a different fixture's capture. | Reject invalid input before generation. Never combine two identities. |
| QA-07 | High | Use a seeded cohort containing the source profile, a close match and unrelated examples. Repeat with an empty cohort. | Exclude the source. Return relevant comparisons and distinguish unavailable benchmarks from poor performance. |
| QA-08 | High | Simulate provider timeout, invalid JSON and a missing required section. | End the loading state, give a recovery path and avoid presenting a partial response as complete. |
| QA-09 | High | Submit profile A then B, delaying A until B completes. | The final display and any export belong to B. An old response cannot replace the selected result. |
| QA-10 | High | Save a snapshot, reload and check which records each disposable user can access under the intended ownership rules. | Account-scoped data stays with its owner. Document the scope of machine-local Vault records separately. |
| QA-11 | Medium | Check the main history screen after a completed analysis and after refresh. | Confirm the intended persistence requirement with the product owner. The current React HistoryPage renders a fixed empty state. Vault snapshot history is a separate feature. |
| QA-12 | Medium | Complete an analyzer flow using keyboard only, then repeat at 320 px width and 200% zoom. | Labels, focus, validation, progress, score explanations and recommendations remain usable without clipped controls. |
| QA-13 | Medium | Compare the same fixture in Edge, Chrome, Firefox and a mobile browser for supported web flows. | Report any differences in core interactions. Record extension support separately. |
| QA-14 | Medium | Repeat identical requests with a controlled fetcher, then change the source or expire the cache. | Count upstream calls. A valid cache hit avoids a second fetch and an expired entry refreshes according to policy. |

## How to evaluate retrieval and AI advice

Retrieval-augmented generation (RAG) supplies selected records to a model before it writes advice. A well-formed response can still use irrelevant peers or invent a fact. Test retrieval and generation independently so a low-quality recommendation can be traced to its cause.

1. **Prepare a fixed evaluation set.** Include complete, sparse, multilingual and ambiguous inputs for each platform. Keep expected answers separate from the searchable corpus. Record the dataset, model and prompt versions.
2. **Label the evidence.** Reviewers mark source facts, explicitly unknown facts, relevant peers and acceptable improvements. Include a case with no suitable peers and a synthetic example that must never be presented as a real member.
3. **Run retrieval alone.** Save ranked record IDs. Precision at k is the share of the first k results marked relevant. Recall at k is the share of all labeled relevant records found in the first k. Report no-match cases separately. For example, three relevant results in five returned from four known relevant records gives 60% precision and 75% recall.
4. **Run generation with fixed context.** Validate required sections, field types, documented score bounds and arithmetic where a scoring rule exists. Trace factual claims to the sample or retrieved evidence. A suggestion to learn a skill must not become a claim that the user already has it.
5. **Assess usefulness.** Have two reviewers independently score each recommendation from 0 to 2. Give 0 for incorrect or unsupported advice, 1 for accurate but generic advice, and 2 for a specific, feasible change tied to evidence. Resolve disagreements and retain examples of errors.
6. **Measure stability.** Repeat the same inputs across runs. Compare score ranges, contradictory statements, unsupported claims, response time and cost by platform. Compare changes on the same set before accepting a new prompt or model.

Track schema pass rate, supported factual claims divided by claims reviewed, and the fraction of recommendations scoring 2. Always report denominators. A report with no factual claims needs separate review. No AI accuracy or retrieval score was measured in this review.

## Performance, usability and release decisions

For performance testing, time capture, retrieval, generation and rendering separately. Run a single-user baseline and then increase concurrency in a test environment with provider stubs. Record sample sizes, median latency, p95 latency, queue time, timeouts, busy responses, memory and recovery after load. A p95 of eight seconds means 95% of measured requests completed within eight seconds. This is an example, not a measured result. Agree on targets before judging a run.

For user acceptance, ask a freelancer to analyze a sample and choose one change without coaching. Record task completion, time, points of confusion and whether the user can explain the evidence behind the recommendation. Ask specifically what a missing benchmark means. A low score and an unavailable comparison should be distinguishable.

**Recommended release priorities**

1. Resolve the two Vault browser test discrepancies and rerun the original workflows with controlled fixtures.
2. Add automated API and database tests for login, ownership, all three analyzers, mismatched captures and service failures. Exercise a complete report per platform.
3. Build the reviewed AI evaluation set, establish a performance baseline and test the main analyzer pages for accessibility.
4. Run the repeatable suites, lint and build on changes. Keep browser jobs separate so a failed prerequisite is visible. Record live-provider checks independently.

For every defect, capture the case ID, environment, build, fixture, steps, expected and observed results, impact, sanitized evidence and retest outcome. Prioritize wrong identities, exposed private data and invented material claims ahead of cosmetic issues.
