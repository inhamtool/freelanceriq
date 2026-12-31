# FreelancerIQ automated testing report

**14 December 2026 · Windows PowerShell · Python 3.14.3 · Node.js 24.13.0 · headless Microsoft Edge**

The two standard suites passed all **186 cases**. Two additional browser scripts passed as supplied. The two Profile Vault browser workflows need follow-up. Keep these results separate because a browser script can contain many assertions and can stop before the final one.

See [the 186 individual results](AUTOMATED_TEST_RESULTS.csv) for runner, source file, case name and outcome. See [the project testing guide](TESTING.md) for manual checks and product evaluation. This report describes the local workspace on the date above. No Git revision or CI history was available.

## Execution summary

| Check | Observed result | Scope |
|---|---|---|
| Python unittest | 8 passed | LinkedIn dataset and context |
| Node test runner | 178 passed, 0 failed, skipped, cancelled or pending | Profile Vault |
| Analyzer routes | Passed | Six screens with simulated login |
| Architecture and navigation | Passed | Interactions, layout, routing and focus |
| Profile Vault UI | Failed as supplied. Diagnostic copy passed | Connector job polling |
| Unpacked extension | Default startup blocked. Alternate port run failed | LinkedIn tab assertion |
| Oxlint | Exit 0 with two warnings | Static checks |
| TypeScript and Vite build | Exit 0 with bundle warning | Compilation and production packaging |

The 186 cases are counts of test executions. No line, branch or product coverage percentage was measured. Repeated runs are counted once. The CSV records a repeat run by source file. The browser scripts, lint and build are excluded from it.

## Python cases

All eight live in [tests/test_linkedin_dataset.py](tests/test_linkedin_dataset.py). Names below omit the common `test_` prefix.

| Case | Input and expected behavior |
|---|---|
| d11_research_status_mapping | A draft sales row maps to D11 and SK076, preserves research status and stays synthetic. |
| excel_mapping_and_preservation | Split semicolon skills, decode featured skills, retain original cells and row 2, preserve false and close the workbook. |
| excel_formula_rejected | A formula causes a validation error naming the sheet and row. The workbook still closes. |
| real_member_rejected | Reject a record marked as a real member in the synthetic dataset. |
| skills_string_rejected | Reject a single string where a list is required. |
| bom_blank_lines_and_line_error | Read a temporary UTF-8 JSONL file with a byte order mark, skip a blank line and identify malformed line 3. |
| examples_separate_from_cohort | Keep a synthetic example separate from similar profiles. Check the synthetic label and the prompt's untrusted-data instruction. |
| unavailable_examples_do_not_break_analysis | Simulate a lookup exception. Context construction returns an empty example list and logs the expected warning. |

The Excel loader and example/benchmark lookups are mocked. The JSONL check uses a real temporary file. These checks stop before model generation.

## Node cases

Files are under [upwork scrapper/test](upwork%20scrapper/test/). Each row passed.

| File | Cases | Behavior checked |
|---|---:|---|
| browser.test.js | 3 | Capture timing, mismatched or sign-in pages, user closing a page |
| coverage.test.js | 121 | 120 parser and SQLite combinations plus one detailed profile with incomplete portfolio counts |
| extension.test.js | 9 | Fiverr connector eligibility, version selection, pairing, one-time claims, errors, timeouts and normalized URLs |
| extractor.test.js | 13 | URLs, HTML and structured data, script isolation, redirects, block handling, network errors, storage of successes and failures |
| job-manager.test.js | 2 | Progress, final result and structured errors without echoing input |
| linkedin.test.js | 9 | Requested person, section boundaries, sign-in pages, redirects and platform fallback |
| scraper.test.js | 4 | Direct success, browser fallback, cleanup and headless launch settings |
| session.test.js | 5 | Windows encryption round trip, expiry, cookie omission, incomplete login and browser cleanup |
| upwork-rendered.test.js | 2 | Zero hours and signed-in cards without structured scripts |
| upwork-state.test.js | 3 | Indexed profile state, explicit zero values, invalid references and isolation from surrounding content |
| visible-sections.test.js | 7 | Required fields, missing sections, LinkedIn cards, retained text, detail lists and copied profile boundaries |

**Why 120 cases come from one test.** Six names × five descriptions × four layouts exercise Unicode, emoji, quotes, markup-like text and two structured plus two visible HTML layouts. Each case checks the exact name and overview, absent earnings and saved data read back from in-memory SQLite. This is valuable regression coverage concentrated in one workflow. Node also emitted an experimental SQLite warning.

## Browser evidence and debugging notes

The frontend scripts ran against the existing FreelancerIQ server on port 5173. Both use Playwright from the Profile Vault installation.

1. [Analyzer routes](frontend/scripts/verify-analyzer-routes.mjs) returned a mock user for the current-user endpoint. LinkedIn, Fiverr, Upwork, history, account and settings each displayed a main heading, kept the requested path and produced no uncaught page errors. No analysis was submitted.
2. [Architecture](frontend/scripts/verify-architecture.mjs) simulated a signed-out visitor. It checked 26 interactive nodes, nine detail entries per node, journey controls, filters, example states, glossary, theme persistence, route redirects and one keyboard focus transition. It checked overflow at 320, 390, 768, 1024, 1280 and 1440 pixels in both themes and observed no matching analysis requests. It saved 24 [screenshots](frontend/verification/architecture/). There was no pixel comparison or full accessibility audit.
3. [Vault UI](upwork%20scrapper/scripts/verify-ui.mjs) reached the queued extraction at line 78 and reported a disposed request context during shutdown. The simulated connector polls without a version. The installed connector sends its version and the server requires one for LinkedIn. A temporary copy adding `?v=1.15.0` to polling URLs passed with Node warning mode for unhandled rejections. It exercised busy responses, origin checks, HTML imports, safe text rendering, zero and missing fields, history, reload, JSON export, simulated extension delivery and copied text. Update the fixture to read the manifest version, handle outstanding requests during cleanup and rerun under normal Node settings. The diagnostic result does not establish a pass for the checked-in script.
4. [Unpacked extension](upwork%20scrapper/scripts/verify-extension.mjs) could not start its isolated server on port 3000. A temporary copy using 33127 for the script and extension reached HTTP 201, method `browser-extension` and the expected LinkedIn fixture name. Line 67 then expected evidence of a newly created inactive LinkedIn tab and received false. The [connector](upwork%20scrapper/browser-extension/background.js) first tries a matching open tab and can create an active fallback tab. The assertion alone cannot distinguish reuse, foreground creation or a missed event. Check tab identity and focus separately for reuse and fallback. Later checks for saved details, private field exclusion and Upwork pagination did not run. Fixtures were local and SQLite was in memory.

Initial sandbox attempts restricted Edge and localhost. Browser findings above reflect retries outside that restriction. Original test and application sources were left unchanged.

## Frontend quality checks

Oxlint flagged Fast Refresh exports in `frontend/src/context/AuthContext.tsx:67` and `frontend/src/theme/ThemeContext.tsx:55`. Consider separating shared hooks from component exports. Vite 8.1.4 built 2,345 modules. The main JavaScript chunk was 683.61 kB minified and 195.93 kB gzip, above the 500 kB minified warning threshold. Measure startup on a slower device before prioritizing route splitting.

## Reproduce from PowerShell

Use the [installation instructions](README.md) and install Edge. The extension script also uses OpenSSL from Git for Windows or `OPENSSL_BIN`. Use a free port 3000 for that script. It creates a temporary browser profile and local certificate under the Vault data directory. Keep test data out of shared reports.

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
npm.cmd --prefix '.\upwork scrapper' test
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build
```

If the frontend is stopped, start it in a separate terminal with `npm.cmd --prefix frontend run dev -- --host 127.0.0.1 --port 5173 --strictPort`. Then run each script separately and inspect its exit code before continuing.

```powershell
node frontend/scripts/verify-analyzer-routes.mjs
node frontend/scripts/verify-architecture.mjs
Push-Location '.\upwork scrapper'
try {
    node scripts/verify-ui.mjs
    node scripts/verify-extension.mjs
} finally {
    Pop-Location
}
```

## Other scripts found, excluded from the pass count

| Script | Purpose and limitation |
|---|---|
| scripts/test_api.py | Uses Flask's client to submit a LinkedIn URL and prints whether ten analysis keys exist. Missing keys or an error response can still leave a successful process exit. |
| scripts/test_fetcher.py | Fetches twice and prints profile fields. It prints a cache success message without measuring cache hits or checking upstream call count. |
| scripts/test_brightdata.py | Sends a provider trigger request and prints the response. This can consume provider credits. |

These three diagnostics were left unrun because they can involve real profiles, external services or paid processing. For repeatable automation, use controlled responses, assert status and schema, and count provider calls. Keep live checks opt-in.
