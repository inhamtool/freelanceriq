# FreelancerIQ

FreelancerIQ reviews Fiverr gigs, LinkedIn profiles and Upwork profiles. It shows the captured evidence, scores available sections and suggests edits. The local Control Center displays service health and category breakdowns for all three platforms.

This repository contains the application, browser connector, import scripts and tests. Profile captures, credentials, databases and imported datasets stay on your machine. The dashboard totals depend on the data you load.

## External evaluation

1. Download or clone the complete repository. Follow [First installation](#first-installation) below, including database setup. Keep private data and keys local.
2. In PowerShell at the project root, run `.\FreelancerIQ.exe --check` to check required files and selected Python imports. Verify Node 24+ separately with `node -v`. The check does not test database contents or API access.
3. Run `.\FreelancerIQ.exe` to start the five local services. This Windows console launcher requires .NET Framework and the installed project dependencies. The Python command below starts the same services.
4. Open http://127.0.0.1:5173/ and check the Control Center at http://127.0.0.1:5180/dashbord. Use an authorized sample profile and verify that report evidence matches the sample. Stop with Ctrl+C.

To rebuild the launcher from [Launcher.cs](Launcher.cs), run in PowerShell

```powershell
C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /nologo /out:FreelancerIQ.exe Launcher.cs
```

### Test evidence

On 31 December 2026, all 180 Profile Vault tests passed on Node 24.13.0 at commit 1c75332. Reproduce with `npm.cmd --prefix 'upwork scrapper' test`. All 26 Python tests passed with Python 3.14.9. Run python -m unittest discover -s tests from the project root in the configured environment.

The Python startup check passed with an alternate local Python 3.14.9 runtime using the installed project packages. A second run allowed extra time for HTTP probes. All five endpoints returned HTTP 200. PostgreSQL pool initialization succeeded and Flask reported a connected database.

| Service | Local endpoint |
|---|---|
| Profile Vault | 3000/api/health |
| Flask | 5000/api/health |
| Frontend | 5173/ |
| Control Center | 5180/dashbord |
| FastAPI | 8000/api/v1/openapi.json |

The Windows launcher compiled, but the original virtual environment cannot access its Python 3.14.3 installation in the test environment. Use an accessible Python installation for the first installation steps. The default executable startup and signed-in AI analysis remain unverified.

The following records cover an earlier run on 14 December 2026. Test counts overlap with the current suite.

- [Testing guide](TESTING.md)
- [Historical automated report and known issues](AUTOMATED_TESTING.md)
- [Historical case results](AUTOMATED_TEST_RESULTS.csv)


## Run locally

For a new checkout, follow [First installation](#first-installation) before starting the app.

From the project root in PowerShell, start the local services and Control Center with

```powershell
.\.venv\Scripts\python.exe .\run_freelanceriq.py
```

Open http://127.0.0.1:5173/ and press Ctrl+C in the terminal to stop the services.

## Preparing for a presentation

1. After updating the code, stop the earlier services with Ctrl+C in their terminals. Start the stack with the command above.
2. In the browser you normally use, open `chrome://extensions` or `edge://extensions`. Reload **Profile Vault Local Connector** once to pick up version 1.16.0. Refresh the FreelancerIQ tab. Keep the same browser profile open and signed in to the relevant site.
3. Open the connector popup. A saved pairing resumes automatically after a restart. Only use **Copy pairing code** at http://127.0.0.1:3000/ for a first installation or a confirmed code mismatch. Keep `upwork scrapper/data/extension-key` private and in place.
4. Load the profiles you plan to show. The analyzers reuse matching automatic LinkedIn and Upwork captures for 30 minutes. If a fresh load fails, a usable matching capture less than 24 hours old can be shown with its date. **Refresh from source** requests a new capture. Manual imports are excluded from automatic reuse.
5. Choose **Analyze & Suggest** on Upwork for AI feedback, or **Local review** for immediate checks on the loaded profile. Local review skips Gemini and benchmark retrieval. A local score measures the proportion of checks passed in each available section. An Upwork total requires at least 60% of the section weights. It is not a prediction of ranking or earnings.

The three analyzers label local results when the AI provider is unavailable. A working alternative model gets priority for ten minutes. Fiverr and LinkedIn each keep up to 32 previews in memory for 30 minutes. Load the gig again if its preview expires or the Flask server restarts.

If Fiverr cannot load a gig, open the matching page in your browser, wait for the listing to load and save it as HTML. Choose **Use a saved gig page** under the error. The importer checks the URL and gig data and accepts up to 5 MB.

## Dashboard libraries

Choose **Admin** in the local app header to open the [Control Center](http://127.0.0.1:5180/dashbord) in a new tab. Under **Overview**, each platform has its own category selector, chart and sample titles. Use **Show all** to expand a long list. **Refresh data** updates all three libraries and keeps each selection.

Upwork and LinkedIn count searchable synthetic examples. LinkedIn excludes captured member profiles. Fiverr counts stored gigs and separately reports how many have embeddings available for similarity search. Uncategorized gigs remain visible and are excluded from the named category and subcategory totals. The dashboard counts each subskill or subcategory under its parent, so a label used in two categories counts once under each.

If you start services individually, run `node admin-preview/server.mjs` from the project root for the dashboard. It listens only on the local machine. Anyone with access to that local service can use the dashboard. Account totals are read-only and test accounts stay in the browser. Dataset intake supports separate, manually confirmed imports that can use paid embeddings.

### Upwork writing examples

To validate the combined pack, run the first two lines below. The last command writes the 6,812 synthetic Upwork examples to `public.upwork_benchmarks` in the configured database. It requires PostgreSQL with pgvector.

```powershell
$pack = Join-Path $HOME 'Downloads\FreelancerIQ_Combined_Import_Pack.zip'
.\.venv\Scripts\python.exe .\scripts\import_upwork_profiles.py $pack
.\.venv\Scripts\python.exe .\scripts\import_upwork_profiles.py $pack --apply
```

The importer joins the two Upwork JSONL files by ID, keeps all 49 original fields in `raw_json` and skips identical records on subsequent runs. Conflicting content rolls back the transaction. The importer ignores LinkedIn files and bundled scripts. It builds a local full-text index without calling an AI provider.

**Analyze & Suggest** can include up to three related fictional headlines and overview excerpts in the AI request as writing examples. Only real profiles with embeddings count as peers. **Local review** skips both retrieval and the AI request.

## Regression checks

Run from the project root. The review and guide tests use isolated fixtures in Microsoft Edge. With the local stack running and examples imported, `node frontend/scripts/verify-admin.mjs` checks the live dashboard without writing records. The unpacked connector check also uses OpenSSL from Git for Windows.

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests
npm.cmd --prefix frontend run build
node frontend/scripts/verify-reviews.mjs
node frontend/scripts/verify-upwork-guide.mjs
Push-Location 'upwork scrapper'
node --test
node scripts/verify-ui.mjs
node scripts/verify-extension.mjs
Pop-Location
```

## First installation

Install Python, Node.js 24 or newer, and Chrome. Run these commands once.

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -r scrapper\requirements.txt flask-cors google-genai httpx
npm.cmd --prefix frontend ci
npm.cmd --prefix '.\upwork scrapper' ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Configure the PostgreSQL `DB_*` settings, a unique `JWT_SECRET`, `GEMINI_API_KEY` and `PROFILE_VAULT_URL=http://127.0.0.1:3000` in your private `.env` file. If you use `DATABASE_URL`, point it to the same database. Full analysis requires PostgreSQL with pgvector and populated benchmark tables.

Run `.\.venv\Scripts\python.exe .\scripts\migrate_auth.py` to create the account table. See [LinkedIn import](scripts/LINKEDIN_IMPORT.md), [Upwork import](#upwork-writing-examples) and the [Profile Vault setup](upwork%20scrapper/README.md). Use your own permitted datasets and keep the services on loopback.
