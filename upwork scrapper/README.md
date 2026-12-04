# Profile Vault

For integrating with a locally running FYP, see [FYP_INTEGRATION.md](FYP_INTEGRATION.md). Use **Connect LinkedIn**, sign in directly, and **Save connection** to enable a locally encrypted session for background extraction. No account credentials are accepted through the API.

Local Upwork and LinkedIn public profile extractor with SQLite persistence, HTML import, field provenance, saved history, and JSON export. Requires Node.js 24 or newer.

## LinkedIn support

Paste `https://www.linkedin.com/in/your-name/` into the same form. The platform is detected automatically. LinkedIn parsing lives in `platforms/linkedin.js`, platform routing in `platforms/index.js`, and both platforms share background rendering and storage. Existing Upwork records remain available without a database migration.

LinkedIn supports name, headline, about, location, experience, education, skills, certifications, languages, projects, publications, honors, volunteering, followers, and connections when present in supported public HTML or matching JSON-LD. Missing fields remain null. LinkedIn can redirect public requests to sign-in or an access check; these attempts are reported as failures. No passwords or private APIs are used. An optional LinkedIn session is saved only after you sign in directly and click Save connection. HTML import can be used for pages you already have permission to access.

Automated tests use synthetic public-page fixtures; they do not establish that LinkedIn will permit a live request. The supplied `/in/inham-/` profile redirected away from the profile during the live background test, so successful live extraction has not been verified for it.

## Run

```powershell
npm install
npm start
```

Open http://localhost:3000. Paste a URL in the form `https://www.upwork.com/freelancers/~PROFILE_ID` and select **Extract profile**. To import instead, provide the same URL and select a profile HTML file saved from your browser. Clear the file to return to URL fetching.

```powershell
npm test
```

## Real-time extraction jobs

For a non-blocking request, use `POST /api/jobs` with the same JSON body as `/api/extract`. It returns `202` with a `jobId` and an SSE URL:

```js
const started = await fetch('http://127.0.0.1:3000/api/jobs', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({url: profileUrl})
});
const job = await started.json();
const events = new EventSource(`http://127.0.0.1:3000${job.events}`);
events.addEventListener('update', event => {
  const update = JSON.parse(event.data);
  console.log(update.stage, update.status, update.result);
});
```

Stages include `fetching_profile`, `opening_browser`, `capturing_profile`, `waiting_for_extension`, and `parsing_profile`. The final update is `succeeded` or `failed`; `GET /api/jobs/:id` can be used if the SSE connection is interrupted. The original `/api/extract` endpoint remains available for synchronous integrations.

## Storage

### Automatic background extraction

Click **Extract profile** once. The server first requests the public HTML; if that cannot be extracted, it automatically renders the page using headless Edge or Chrome, extracts the result, saves it, and closes the rendering session. No visible browser window or manual confirmation is used. Edge or Chrome must be installed. The renderer uses a standard browser user-agent and an isolated temporary context. LinkedIn can use the explicitly saved local session; Upwork uses no saved session. It does not solve CAPTCHAs. If both methods fail, the attempt is recorded as failed instead of presenting old data as a new result.

Run `node scripts/verify-ui.mjs` for the isolated browser UI test. It exercises HTML import, SQLite storage, reload, and JSON export. Live Upwork access is separate and may change.
Records and original HTML are saved in `data/profiles.sqlite`. Each extraction is a separate snapshot; failed attempts do not overwrite successful records. The sidebar shows the latest 100 attempts. JSON export includes structured fields, source attribution, the profile image URL when exposed, the complete rendered profile text, raw parsed JSON payloads, and missing fields. Original HTML is stored in SQLite but never executed or served. Data stays on this machine; requests to retrieve public pages go to Upwork.

## Limits

This is an initial, best-effort extractor, not a guarantee of full extraction. It recognizes JSON-LD Person data, selected nested profile JSON objects, and a limited set of HTML selectors. It does not execute page JavaScript, load paginated work history, or decode arbitrary application state. Unsupported fields remain null; all successful records are labeled partial. Source JSON is retained so future parser improvements can use it. Imported HTML is user-supplied and its identity cannot be authenticated against the entered URL.

Upwork may block server requests, change layouts, or hide profile information. Challenges and login restrictions are not bypassed. Use only profiles and data you are authorized to process and follow Upwork's automation requirements. Approved API integration requires your own approved Upwork application and is not implemented here.

This app binds to localhost and has no multi-user authentication. Do not expose it publicly without adding authentication, per-user storage isolation, deployment hardening, and a data-retention policy. Stored HTML/JSON may contain personal data from the imported page; protect the database.

See DEVELOPMENT_PROMPT.md for the development brief.


