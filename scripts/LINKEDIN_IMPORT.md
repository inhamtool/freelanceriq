# Synthetic LinkedIn profile imports

Run from the repository root using a Python environment with requirements.txt installed:

```powershell
python scripts/import_linkedin_profiles.py 'D:\download\D01_1500_Synthetic_Profiles.jsonl'
python scripts/import_linkedin_profiles.py 'D:\download\profile-datasets' --validate-only
python scripts/import_linkedin_profiles.py 'D:\download\profile-datasets'
```

Folders include all immediate `*.jsonl` and `*.xlsx` files; multiple file/folder arguments are supported.
Excel workbooks must have a `Profiles` worksheet with a header row. Display headers
such as `Profile ID`, `Headline`, and `Main skill` are mapped to the backend fields.
Semicolon-separated skills and JSON array cells are decoded. Original profile cells
and their sheet/row provenance are retained in `raw_json`. Formula/error cells are
rejected, except count columns which are recomputed from the source text/skills without
executing formulas. Alternate D10 headers are supported. When absent, domain is derived
from a `Dxx-SYN-number` ID, and the non-member flag is set only for explicitly synthetic
records. Other sheets (reader views, taxonomy, research) are not imported as profiles.
D11's `Research status` beginning with `Synthetic draft;` supplies the synthetic
origin when no origin column exists; the original research status is preserved.
The importer uses the existing database configuration in `.env`. It creates
`linkedin_profile_examples` and search indexes automatically. Each file is atomic:
invalid JSON, invalid required fields, or duplicate IDs roll back that file. Previously
completed files remain committed. Rerunning safely skips identical profiles and updates
changed profiles by globally unique `profile_id`. IDs must be unique across datasets.
All original fields are retained in `raw_json`, with the source filename recorded.

The LinkedIn context builder retrieves up to three relevant examples using PostgreSQL
full-text search on skills, headline, and taxonomy. No embedding API calls are needed.
Examples remain explicitly synthetic and separate from real LinkedIn profiles and
cohort benchmarks. Restart the LinkedIn backend after installing the code changes.
