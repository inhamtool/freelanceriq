# Local FYP integration

Start Profile Vault with `npm start`. Your FYP backend can call `http://127.0.0.1:3000` from the same computer. Keep this service bound to localhost; it has no multi-user authentication and shares one local LinkedIn connection.

## Upwork and the browser connector

Install or reload the [local connector](browser-extension/README.md) in the Chrome or Edge profile you use for Upwork. Pair it to Profile Vault and keep the browser open. A paired connector handles Upwork in an inactive tab, including requests from your FYP backend. Without a connected extension, the service tries public HTTP and background rendering. Upwork may return an access challenge. Saved HTML imports work independently of live access.

The Upwork parser resolves the profile's indexed Nuxt data, with JSON-LD and section-scoped DOM fallbacks. Use `data.portfolio` for structured projects, `data.workHistory` for loaded contracts, and `sectionCounts` for the reported and parsed counts when available. `renderedPages` holds additional visible portfolio and work-history page text where a supported Next button was present. These text pages are not additional normalized contract rows. Traversal stops at 12 pages per section, a repeated page, or an 18-second shared budget. Missing fields are null. A source-provided empty list and numeric zero are preserved. The JSON includes per-field provenance.

## API

- `GET /api/health`: service status and supported platforms.
- `POST /api/extract`: JSON `{ "url": "https://www.linkedin.com/in/inham-/" }`. Optional `html` imports a saved page without a network scrape.
- `GET /api/profiles`: latest 100 stored attempts.
- `GET /api/profiles/ID`: one stored result, including extracted data and provenance.
- `POST /api/jobs`: start a non-blocking extraction and receive live progress through `GET /api/jobs/ID/events`.

Successful extraction returns HTTP 201 and `{ id, platform, sourceUrl, extractedAt, status: "partial", data, missingFields, warnings, method, provenance }`. Failure returns HTTP 422 with `status: "failed"`, `error`, and `errorCode`. Invalid inputs return 400; busy requests return 429. Wait for completion before submitting another job. Allow a 120-second request timeout. Never interpret missing fields as zero, or `partial` as complete.

### JavaScript backend

```js
const response = await fetch('http://127.0.0.1:3000/api/extract', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ url: profileUrl }),
  signal: AbortSignal.timeout(120000)
});
const profile = await response.json();
if (!response.ok) throw new Error(profile.error);
console.log(profile.data, profile.missingFields);
```

### Python backend

```python
import requests
response = requests.post('http://127.0.0.1:3000/api/extract',
    json={'url': profile_url}, timeout=120)
result = response.json()
if not response.ok:
    raise RuntimeError(result.get('error', 'Extraction failed'))
print(result['data'])
```

Prefer calling from your FYP backend. For direct browser calls from a local frontend, configure its exact origin before starting the scraper:

```powershell
$env:FYP_ORIGINS = 'http://localhost:5173,http://localhost:3001'
npm start
```

Do not use a wildcard. Connection-management endpoints remain available only from the Profile Vault UI origin (or a local backend with no Origin header). CORS is not authentication.

### Non-blocking FYP requests

Use the job endpoint when the FYP request should return immediately:

```js
const started = await fetch('http://127.0.0.1:3000/api/jobs', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({url: profileUrl})
});
const job = await started.json();
const status = await fetch(`http://127.0.0.1:3000${job.events}`);
```

The event stream sends JSON snapshots whenever the stage changes and closes after `succeeded` or `failed`. Poll `GET /api/jobs/ID` as a fallback if the client cannot keep an SSE connection open.

## Limits

LinkedIn extraction results and saved records include `suggestionInputs.ready` and `suggestionInputs.missingFields`. A record is ready for feedback on both sections when it contains About text and at least one skill. Read the actual inputs from `data.about` and `data.skills`. When a field is missing, skip feedback about that field and let the user retry or supply the visible section. A missing value only describes this snapshot.

```js
const record = await fetch('http://127.0.0.1:3000/api/profiles/' + id).then(r => r.json());
if (record.suggestionInputs?.ready) {
  await suggestImprovements({ about: record.data.about, skills: record.data.skills });
}
```

For RAG that requires About, Skills, Education, and Experience, check `record.ragInputs.ready`. Its `missingFields` lists the inputs unavailable in that snapshot. Read the four sections from `record.data` and their evidence from `record.provenance`. The portrait uses `data.profileImageUrl` when available. LinkedIn controls the lifetime of its image URLs.

Use `record.profileInputs.ready` when your FYP requires all seven fields, including name, headline and profile photo. The other four fields are About, Skills, Education and Experience. The `profileInputs.missingFields` array identifies every missing input. This check is applied to old stored records as well as new extractions.

Connector 1.4.0 reads sections already displayed in an open tab for the requested LinkedIn member. It also scrolls its temporary tab, expands the About control there, and visits the member's Skills, Education and Experience detail pages even when the initial capture has no section links. Detail lists are collected over successive scrolls until stable or the per-page time limit expires. `captureDiagnostics.detailPages` reports whether each page loaded, returned partial content, redirected, timed out or was unavailable. `loaded` describes stable captured content within that page. Each capture has a time limit. The result identifies the connector version that supplied the browser capture. Upwork pagination follows visible forward controls within portfolio and work history. LinkedIn header affiliations are stored in `affiliations`. Experience and education require evidence from their own sections.

For an existing capture, paste the expanded page text under **Add information from a copied profile page**, select a text file, or send the text to `POST /api/profiles/{id}/supplement` as UTF-8 `text/plain` (up to 1 MB). Include the LinkedIn member's name and public profile URL. A copy without a printed URL can also match by the exact saved name, headline and location in its header. Upwork text must match the name, headline and location. The API returns HTTP 201 and a new snapshot with `sourceRecordId` and per-field provenance. Open it with `/?profile={id}`.
