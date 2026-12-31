# FreelancerIQ

FreelancerIQ helps freelancers review Fiverr gigs, LinkedIn profiles and Upwork profiles. It shows the evidence behind each section score and suggests edits to improve the content. Scores describe the submitted material and cannot predict hiring outcomes.

**FreelancerIQ runs on the evaluator’s computer.** This repository contains the source code, Windows launcher, setup instructions and test records.

## What you can evaluate

| Feature | What to check |
| --- | --- |
| Fiverr gig review | Load a gig or use a saved gig page. Compare the extracted title and description with the original listing. |
| LinkedIn analysis | Review the captured profile sections and check whether the feedback reflects the available evidence. |
| Upwork review | Choose **Local review** for rule-based feedback without an AI request. Choose **Analyze & Suggest** for AI feedback with relevant examples when available. |
| Control Center | Select **Admin** in the application header to inspect service health, category counts and sample titles. Counts reflect the data loaded into your database. |

## Windows setup

Download the complete repository and open PowerShell in its root folder. Install Python 3.14, Node.js 24 or later, PostgreSQL with pgvector, and Chrome or Edge. The Windows launcher also requires .NET Framework.

### 1. Install dependencies

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -r scrapper\requirements.txt flask-cors google-genai httpx
npm.cmd --prefix frontend ci
npm.cmd --prefix '.\upwork scrapper' ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

### 2. Configure the database and AI provider

Create a PostgreSQL database and enable the vector extension. In your private `.env` file, configure the `DB_*` fields, set a unique `JWT_SECRET` and supply a `GEMINI_API_KEY` for AI features. Keep the default `PROFILE_VAULT_URL` from the template. If you use `DATABASE_URL`, point it to the same database.

Create the account table in the configured database.

```powershell
.\.venv\Scripts\python.exe .\scripts\migrate_auth.py
```

Full benchmark comparisons require populated tables. Private datasets, credentials and captured profiles are excluded from the repository. Use only data you have permission to process. See the [LinkedIn import guide](scripts/LINKEDIN_IMPORT.md) and [Upwork importer](scripts/import_upwork_profiles.py) for input requirements. Run the Upwork importer without `--apply` to validate a compatible pack before writing records.

### 3. Start the application

```powershell
.\.venv\Scripts\python.exe .\run_freelanceriq.py
```

Open the application address printed in the terminal after startup. Keep the terminal open while using the application. Press **Ctrl+C** to stop all five services.

Alternatively, run `.\FreelancerIQ.exe --check` to check selected dependencies, then `.\FreelancerIQ.exe` to start the same services. The [Windows launcher](Launcher.cs) uses the project’s Python environment. If Python cannot start, recreate the environment with an accessible Python installation and reinstall the dependencies.

### 4. Review a sample profile

Follow the [browser connector instructions](upwork%20scrapper/browser-extension/README.md) to install and pair the extension. Keep the pairing key private. Load an authorized Upwork profile and choose **Local review**. Compare the reported sections with the original profile. Use **Refresh from source** if the saved capture is outdated.

## Verification

On 31 December 2026, **26 Python tests and 180 Profile Vault tests passed**. The Python launcher started all five services. The frontend, Control Center, Profile Vault, Flask health check and FastAPI schema each returned HTTP 200. PostgreSQL connected successfully.

The startup check used Python 3.14.9 after the original environment denied access to Python 3.14.3. The Windows executable and a complete signed-in AI review still need end-to-end verification.

Run the tests from the repository root.

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests
npm.cmd --prefix 'upwork scrapper' test
```

The [testing guide](TESTING.md), [automated report](AUTOMATED_TESTING.md) and [individual results](AUTOMATED_TEST_RESULTS.csv) document an earlier run on 14 December 2026. Its cases overlap with the totals above.
