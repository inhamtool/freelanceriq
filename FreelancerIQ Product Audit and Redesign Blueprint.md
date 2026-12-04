# FreelancerIQ Product Audit and Redesign Blueprint

2 December 2026 · Research and planning

## 1. Executive summary

FreelancerIQ already has a coherent workflow across LinkedIn, Fiverr and Upwork: load a URL, review captured evidence, run an analysis, and copy improvements. The redesign should make those platforms peers, explain differences in capture and scoring, and present the evidence behind results.

Resolve trust gaps first. Contact confirms an unsent message. History promises saved reports without persistence. Account advertises management while showing read-only fields. The local admin preview can write real benchmarks even though account edits are sandboxed and production admin authorization has not been implemented.

Evidence combines code and route inspection, read-only local browser checks at 390 CSS pixels, and official competitor documentation. Guest routes and redirects used the running app. Protected layouts used a synthetic session response. The audit did not submit external forms, create accounts, run captures, generate reports or write benchmark data. Live authenticated reports and private competitor dashboards remain outside the observed evidence.

## 2. Actual architecture

| Service | Runtime and product responsibility | Evidence |
|---|---|---|
| Frontend 5173 | React 19, TypeScript, Vite 8, Router 7, Tailwind 4, TanStack Query, Axios, Framer Motion and Lucide. Browser routing, session and themes. | [Router](frontend/src/App.tsx) · [Dependencies](frontend/package.json) |
| Auth and API 8000 | FastAPI and psycopg2. Session identity, auth, health, separate Fiverr analyze and harvest endpoints, developer docs. | [Entry](app/main.py) · [Auth](app/api/v1/auth.py) |
| Analyzer 5000 | Flask and Python services. Main app analysis operations, capture orchestration and legacy UI. | [Flask](scrapper/app.py) |
| Profile Vault 3000 | Node HTTP, SQLite and browser extension. Pairing, saved captures/provenance, and browser fallback. | [Vault](<upwork scrapper/server.js>) |
| Admin preview 5180 | Node HTTP, HTML/CSS/JS and Python jobs. Service health, account aggregates, sandbox users and live dataset import. | [Admin](admin-preview/server.mjs) · [Importer](admin-preview/dataset_import.py) |
| Persistence and AI | PostgreSQL/pgvector stores users and distinct platform benchmarks. Vault stores captures in SQLite. Gemini supplies embeddings and generation. | [Retrieval](services/vector_search.py) · [Embedding](services/embedding.py) |

~~~mermaid
flowchart LR
  UI["React app"] --> Auth["FastAPI auth and identity"]
  UI --> Flask["Flask capture and analysis"]
  Flask --> Vault["Profile Vault"]
  Vault --> Browser["Paired browser"]
  Vault --> SQLite["Saved capture SQLite"]
  Flask --> PG["PostgreSQL / pgvector"]
  Flask --> AI["Gemini"]
  Auth --> PG
  Admin["Standalone admin preview"] --> Worker["Python import worker"]
  Worker --> AI
  Worker --> PG
~~~

[Frontend README](frontend/README.md) · [Flask README](scrapper/README.md) · [Vault integration notes](<upwork scrapper/FYP_INTEGRATION.md>)

## 3. Existing route inventory

P0 protects a critical flow or trust boundary, P1 improves routine use, and P2 covers secondary or developer surfaces. Status describes implementation scope, with separate verification limits below.

| Page | Route | User type | Status | Existing behavior | Priority |
|---|---|---|---|---|---|
| Home | / | Public | Fully implemented | Product introduction and three analyzer links. Navbar calls it Dashboard. | P0 |
| About | /about | Public | Fully implemented | Product and engine overview. | P1 |
| Contact | /contact | Public | UI only | Local submission confirmation. | P0 |
| Privacy | /privacy | Public | Fully implemented | Static policy. | P1 |
| Terms | /terms | Public | Fully implemented | Static terms. | P1 |
| Fiverr guide | /guides/fiverr-account-setup | Public | Fully implemented | Setup steps, examples and FAQ. | P1 |
| LinkedIn guide | /guides/linkedin-profile-setup | Public | Fully implemented | Profile optimization playbook. | P1 |
| Login | /login | Guest | Fully implemented | API login and navigation to intended route. | P0 |
| Signup | /signup | Guest | Fully implemented | Account creation and session continuation. | P0 |
| Upwork | /upwork | Public route | Partially implemented | Profile capture, scored AI review or capture-only review, skills and rewrites. | P0 |
| Fiverr | /fiverr | Signed-in route | Partially implemented | URL-only gig capture, pricing/cohort analysis, drafts. Live access can fail. | P0 |
| LinkedIn | /linkedin | Signed-in route | Partially implemented | URL or HTML capture, Skills gate, report and About draft. | P0 |
| History | /history | Signed-in route | UI only | Static empty state. | P0 |
| Account | /account | Signed-in route | Partially implemented | Shows identity and role. Fields are disabled. | P1 |
| Settings | /settings | Signed-in route | Partially implemented | Light/dark preference only. | P1 |
| Layout preview | /layout-preview | Public route | UI only | Sample development layout. | P2 |
| Fallback | * | Public | Fully implemented | Unknown paths redirect Home. | P1 |
| Vault and record | 3000 / and /?profile={id} | Local operator | Partially implemented | Pair, extract, inspect, export and supplement records. | P0 |
| Legacy Fiverr | 5000 / | Local | Partially implemented | Flask-served analyzer. | P2 |
| Legacy LinkedIn | 5000 /linkedin, /linkediniq, /linkediniq.html | Local | Partially implemented | Flask optimizer aliases. | P2 |
| Admin Overview | 5180 /dashbord and #overview | Local operator | Partially implemented | Health, indexed gigs and session events. Root redirects here. | P0 |
| Dataset Intake | 5180 /dashbord#datasets | Local operator | Partially implemented | Validate, preview, embed and persist confirmed uploads. | P0 |
| Users | 5180 /dashbord#users | Local operator | Partially implemented | Real totals and test-account actions. | P0 |
| System Health | 5180 /dashbord#health | Local operator | Fully implemented for local scope | Snapshot of services and database. | P1 |
| Activity | 5180 /dashbord#activity | Local operator | Partially implemented | In-tab activity. | P0 |
| Developer docs | 8000 /docs, /redoc, /api/v1/openapi.json | Developer | Backend only | OpenAPI inspection. | P2 |

Pricing, standalone FAQ, recovery, email verification, notifications, saved report detail, a separate authenticated dashboard and production admin routes were not found. Upwork Guide is disabled in navigation.

- **FastAPI** /api/v1 health, analyze, harvest and auth signup, login, me, logout. Harvest returns records with db_stored=false. [Router](app/api/v1/router.py) · [Harvest](app/api/v1/endpoints/harvest.py)
- **Flask** GET health, gig by ID, category benchmarks. POST database init, scrape, harvest, load-gig, analyze, load/analyze LinkedIn and Upwork. [Flask routes](scrapper/app.py)
- **Vault** health, state/events for jobs, profile list/details/supplement, extract and jobs, extension pairing/next/result, Fiverr browser request, LinkedIn status/disconnect/cancel. Legacy connect and save return 410. [Vault routes](<upwork scrapper/server.js>)
- **Admin** overview/accounts, dataset stage/import and polling job result. [Admin API](admin-preview/server.mjs) · [Dataset API](admin-preview/dataset-api.mjs)

## 4. Feature inventory

| Feature and actor | Operation and output | Data and boundary | UX implication |
|---|---|---|---|
| Auth, guest/member | Create session, restore identity, sign out | FastAPI auth and users | Preserve intended destination, show expiry and validation. |
| LinkedIn, member | Load and inspect profile, review skills and copy draft | Vault, LinkedIn profile vectors and cohort aggregates, Gemini | Skills is required. Missing About is optional and can generate a new draft. |
| Fiverr, member | Capture listing, audit price and copy assets | Flask, gigs and ai.gig_knowledge | Distinguish live, browser and saved capture. Missing tier is unavailable. |
| Fiverr seller analysis, developer | Submit seller URL to analysis | Flask and FastAPI branches | Backend path needs verification through the main gig-oriented flow. |
| Upwork, visitor | Load profile, analyze, copy and review suggested skills | Vault, Upwork benchmarks and Gemini | Present AI versus capture-only modes and unavailable comparisons. |
| Vault, operator | Pair, save, inspect source, export and supplement | SQLite and browser connector | Show useful connection guidance near error states. |
| History, member | Open empty state | Static UI | Save and reopen require identity-bound persistence. |
| Identity/settings, member | Read account and change theme | Session and browser preference | Read-only identity should look read-only. |
| Contact and guides, public | Read or submit local form | Static content and component state | Confirm real delivery only, retain guides. |
| Harvest, operator/dev | Capture category data, use data APIs | FastAPI and Flask services and scripts | Distinguish returned data from committed data. |
| Imports, local operator | Validate and commit platform-specific vectors | LinkedIn cohorts, Upwork benchmarks, Fiverr gig/knowledge | Confirm destination, row count, duplicates and write. |
| Users/operations, local operator | Read aggregates and health, edit sandbox, view events | Database aggregates, session/browser storage | Real administration and telemetry need explicit backend support. |
| Taxonomy, notifications, AI lab and index maintenance | No implemented user-facing workflow found | Planned. Existing skills and embeddings are inputs. | D00x references alone do not establish an operational taxonomy catalog. |

## 5. Roles and permissions

Guests can open public pages and Upwork. The router guards Fiverr, LinkedIn, History, Account and Settings by session presence. Auth stores account roles and enforces deactivation, while UI guards do not establish analyzer API authorization. Preview access is local and browser sandbox roles are test labels. Connector pairing is separate from app identity.

Proposed scopes are Member for tools and owned reports, Data operator for approved imports and health, and Administrator for audited access management. Production rollout requires server-side enforcement and a permission matrix. [Auth](app/api/v1/auth.py) · [Route guard](frontend/src/components/ProtectedRoute.tsx) · [Sandbox](admin-preview/dist/users.js)

## 6. Existing user journeys

~~~mermaid
flowchart LR
  H["Home or guide"] --> P["Choose platform"]
  P --> A{"Requires login?"}
  A -->|"Signed out"| S["Login or signup"]
  A -->|"Ready"| I["Enter URL"]
  S --> I
  I --> C["Review captured evidence"]
  C -->|"Access or data issue"| X["Recover and retry"]
  X --> C
  C --> R["Generate analysis"]
  R -->|"Provider error"| T["Retry with accepted capture"]
  R --> O["Read recommendations and copy drafts"]
~~~

Visitors enter from Home or guides. Protected routes resume after sign-in. The working journey ends in results and clipboard. History is a separate placeholder. Keep URL, captured evidence and the last good report through recoverable failures. Explicitly handle invalid input, stale connector, service refusal, missing evidence, empty cohort and AI availability.

## 7. Existing admin workflows

~~~mermaid
flowchart LR
  A["Open local admin"] --> O["Check service and account totals"]
  A --> U["Choose platform and upload file"]
  U --> V{"Valid records?"}
  V -->|"Errors"| E["Correct identified rows"]
  E --> U
  V -->|"Ready"| R["Review destination, sample and duplicates"]
  R --> C["Confirm live database write"]
  C --> B["Generate 768-dimensional vectors"]
  B -->|"Success"| T["Commit transaction and report counts"]
  B -->|"Failure"| F["Show failure and preserve retry path"]
~~~

The preview accepts CSV, TSV, Excel, JSON, JSONL and HTML, with a 5 MB and 250-record limit. It checks platform URLs, applies fixed mappings, deduplicates within each file, and skips existing records at write time. LinkedIn imports cohort profiles, Upwork imports profile benchmarks, and Fiverr inserts gig and knowledge records. Validation stages eligible rows in memory, and a separate confirmation starts database writes. Jobs and session activity lack durable history. Users displays live aggregates alongside separate sandbox controls. The sandbox does not control real account access. [Import API](admin-preview/dataset-api.mjs) · [Import worker](admin-preview/dataset_import.py) · [User controls](admin-preview/dist/users.js)

## 8. Functional gaps

| Priority | Finding | Design or release requirement |
|---|---|---|
| P0 | Preview can write benchmarks with loopback controls but without a production operator identity boundary | Keep it local. Production requires authenticated operator roles, scoped writes, durable audit and abuse controls. |
| P0 | Contact confirms without delivery | Show receipt only after server acknowledgement. Use verified contact details if a delivery integration is unavailable. |
| P0 | History always opens an empty state | Correct the promise now. Enable history after ownership, persistence, retention and deletion are defined. |
| P0 | React route gating differs by analyzer, and server policies need review | Decide guest access intentionally, then verify it across routes, analysis APIs and report storage. |
| P1 | Generic timeout, connector and AI errors can obscure recovery | Map errors to invalid URL, unavailable profile, connector readiness, source refusal, missing evidence, expired session and generation failure. |
| P1 | Theme and report comparisons are inconsistent | Tie every score and benchmark to the dimensions assessed and the actual source cohort. |
| P1 | Account shows disabled controls with management copy | Use read-only identity presentation. Add actual edits only with supported actions. |
| P2 | Durable jobs, taxonomy workflows, notifications, admin maintenance and production users are absent | Validate data ownership and operational need before exposing navigation or controls. |

## 9. Current UI and UX audit

- **Identity and navigation.** The navbar says LinkedIn RAG PRO, the homepage is a multi-platform optimizer, and the preview says FreelancerIQ. Dashboard leads to public Home and Analysis leads specifically to Fiverr. Give the three analyzers equal visibility under one product name. [Navigation](frontend/src/components/Navbar.tsx) · [Home](frontend/src/pages/HomePage.tsx)
- **Report hierarchy.** Capture data, score components, recommendations and copy actions are meaningful today, but ordering and wording vary by platform. Use Capture → Analysis → Copy. Keep the individual rubrics, original captured values, and partial-data explanations.
- **Visual quality.** Existing theme variables compete with hardcoded dark surfaces, white text, marketplace tints, glass and animated transitions. Standardize semantic surfaces first, then evaluate whether each decorative effect helps a task.
- **Responsive checks.** Both guides and Vault showed document-level horizontal overflow at 390px. Home, sampled public information pages and initial protected Fiverr and LinkedIn shells fit. Populated reports, 200% zoom and accessibility technology still need a separate verification pass.
- **Feedback and discoverability.** Contact success, History promises, and a writable local admin need clearer scope. Place recovery next to the relevant input and avoid a retry that repeats an unavailable operation without prerequisites. Make copy and import confirmations explicit.

## 10. Existing design system analysis

The SPA has Tailwind 4 semantic aliases for surfaces, borders, neutrals, accent and status, with a light/dark ThemeContext and Inter/system font stack. Lucide provides icons. Framer Motion handles transitions. Local components include UrlInputForm, SectionCard, ScoreRing, ScoreBreakdownBars, RecommendationsTable, ProfileAvatar, ErrorBox, LoadingSpinner, CopyPasteBox and guide primitives. Recharts is installed, but package presence is not evidence that every score uses it. Vault and Admin use independent CSS. Keep shared result primitives, eliminate page-local color overrides, and document a cross-surface token contract. [SPA CSS](frontend/src/index.css) · [Components](frontend/src/components) · [Admin CSS](admin-preview/dist/style.css)

## 11. Competitor and reference research

| Official reference | Pattern | Apply to FreelancerIQ | Exclude |
|---|---|---|---|
| Linear | Filtered views, ordering and shareable links | URL-backed filters and reset for future history and dataset views | Workspace/project hierarchy |
| Stripe Workbench | Error summary with request and event details, role-aware controls | Import job detail with timestamp and failure stage | Payments terminology and API playground |
| Vercel | Operational detail brings status and logs together | One job result page for validation, vectorization and persistence | Deployment controls |
| Upwork | Guidance separates headline, skills, portfolio and work history | Evidence sections mapped to fields freelancers can edit | Marketplace hiring workflows |
| Fiverr | Gig setup separates overview, scope and packages, description and requirements | Present package comparison and copy suggestions by editable field | Publishing and ranking guarantees |
| Databricks AI Search | Source dataset and derived index have separate identities | Show source platform, model, vector dimension and last successful import | Enterprise index orchestration |

[Linear custom views](https://linear.app/docs/custom-views) · [Stripe Workbench](https://docs.stripe.com/workbench/overview) · [Vercel deployments](https://vercel.com/docs/deployments) · [Upwork profile examples](https://support.upwork.com/hc/en-us/articles/211063208-See-examples-of-great-Upwork-freelancer-profiles) · [Fiverr Gig creation](https://help.fiverr.com/hc/en-us/articles/360010451397-Creating-a-Gig) · [Databricks AI Search](https://docs.databricks.com/aws/en/ai-search/ai-search/)

## 12. Three visual directions

| Direction | Personality and navigation | Public, workspace and admin treatment | Tradeoff |
|---|---|---|---|
| Evidence-first workspace | Indigo, cool neutrals, restrained teal, Inter. Public top bar, analyzer switcher and admin rail. | Outcome-led homepage. Evidence beside scores. Compact operational tables. | Requires consistent tokens and trustworthy report metadata. Fits all surfaces. |
| Editorial career studio | Warm paper, ink and blue. Instrument Serif display, Inter UI and spacious navigation. | Before/after profile copy on Home. Narrative reformulation in workspace. Neutral admin surfaces. | Memorable and approachable. Weaker continuity with dense admin data. |
| Technical operations console | Graphite and cyan, Geist, optional mono for IDs, compact left navigation. | Process-led Home. Technical detail in results and dense health/jobs screens. | Strong operator clarity. Steeper learning curve for new freelancers. |

## 13. Recommended visual direction

Choose **Evidence-first workspace**. The product’s main advantage is actionable analysis grounded in profile or gig evidence. Headings, numeric hierarchy, comparison labels and provenance should communicate that reliably. Use light as the reading default and support dark through paired tokens. Give attention to the primary action and reason for unavailable evidence rather than to ornament.

## 14. Brand identity

Use **FreelancerIQ** in application chrome and **FreelancerIQ Admin** for the operator console. Use LinkedIn, Fiverr and Upwork as tool labels. Explore a compact geometric monogram in the implementation phase. Lead with outcomes and move technical RAG terminology to How analysis works. Retain the current mark until the owner approves a new identity. Review third-party brand usage before publishing artwork.

## 15. Design system specifications

| Token | Light | Dark | Use |
|---|---|---|---|
| Primary | #4338CA | #A5B4FC | Primary actions and links, with white and dark ink respectively |
| Secondary | #334155 | #CBD5E1 | Utility actions and icons |
| Accent | #0F766E | #5EEAD4 | Evidence highlight |
| Background | #F8FAFC | #0F172A | Page canvas |
| Surface | #FFFFFF | #172033 | Cards |
| Elevated | #F1F5F9 | #24324A | Overlays and hover |
| Primary text | #0F172A | #F8FAFC | Body and headings |
| Secondary text | #334155 | #CBD5E1 | Labels and help |
| Muted | #475569 | #A8B6CC | Metadata |
| Divider | #CBD5E1 | #475569 | Structural separator |
| Control border | #64748B | #94A3B8 | Identifiable control outline |
| Success | #166534 | #86EFAC | Successful operation |
| Warning | #92400E | #FCD34D | Partial or degraded |
| Error | #9F1239 | #FDA4AF | Error or danger |
| Information | #1E40AF | #93C5FD | Informational state |

Use Inter at 400/500/600/700, tabular numerals and system mono for identifiers. Marketing H1 44/52, Workspace H1 32/40, H2 24/32, H3 18/26, body 16/24, controls and cells 14/20, metadata 12/18. Use content widths of 1280px public, 1320px workspace and 1480px admin. Use 16/24/32px gutters, 64px header, 240px rail and 64px compact rail, four/eight/twelve grid columns, a 4px spacing base, and control/card/dialog radii of 8/12/16px. Reserve subtle elevation for overlays.

| Component group | Contract |
|---|---|
| Buttons and inputs | Primary, secondary, quiet and destructive controls, visible focus, 44px preferred hit area, associated labels and inline errors. Pending actions retain intent and prevent duplicate submissions. |
| Selects and search | Label, current choice, reset and no-result state. Expose search only for a searchable, authorized source. |
| Cards, tables and pagination | Cards summarize, tables compare. Semantic headers, clear sort state and page range. Use bounded table scrolling. |
| Tabs, badges and status | Keyboard traversal, correct selected state, and meaningful text/icon status with color. |
| Overlay, drawer, menu, tooltip | Accessible name, appropriate focus trap, Escape, focus restoration and explicit cancel. Tooltip supplements visible name. |
| Toast and notifications | Announce copy/save. Persist blocking errors inline. Notification inbox depends on a durable event source. |
| Charts and progress | Units, sample, date, source and text alternative. Show determinate progress only when the worker reports it. |
| Empty and skeleton states | Explain genuine recovery or next step. Skeletons mirror stable content without obscuring available inputs. |

## 16. Navigation and information architecture

The public header should provide Product, How it works, Guides and Sign in. Footer links cover About, Contact, Privacy and Terms. The authenticated workspace should offer Workspace and Analyze, with Fiverr, LinkedIn and Upwork as peers. Expose History when persistence is available. The user menu holds Account, Appearance and Sign out. The standalone admin keeps Overview, Datasets, Users, Health and Activity. Separate environment and identity scope with an explicit badge. Use breadcrumbs for admin records and guides. Add global search, notifications and independent job/index sections when backed by real services.

## 17. Proposed sitemap

~~~mermaid
flowchart TD
  P["Public"] --> H["Home and tool chooser"]
  P --> G["Fiverr guide and LinkedIn guide"]
  P --> I["About, Contact, Privacy, Terms"]
  P --> Auth["Login and signup"]
  W["Proposed /workspace"] --> F["Fiverr /fiverr"]
  W --> L["LinkedIn /linkedin"]
  W --> U["Upwork /upwork"]
  W --> Acct["Account and Settings"]
  W --> Hist["History when persisted"]
  Admin["Standalone /dashbord"] --> Data["Dataset Intake and Users"]
  Admin --> Ops["Overview, Health, Activity"]
  Admin -. "after governance work" .-> Jobs["Jobs, Indexes and Audit"]
  F --> Vault["Local companion Profile Vault"]
  L --> Vault
  U --> Vault
~~~

Keep existing URLs as stable entry points. Introduce an explicit not-found recovery page. Legacy Flask aliases and Layout Preview should remain available until usage and dependencies are checked. Production admin routing is a deployment decision after its permission model is verified.

## 18. Screen-by-screen redesign specifications

Shared contract for each screen includes clear title, purpose, visible primary action, appropriate loading/error/empty state, keyboard support and responsive layout. Keep existing request contracts through the visual phase.

| Screen | Structure and actions | States, narrow screens and preservation |
|---|---|---|
| Home | Header, outcome statement, tool chooser, capture/review/improve sequence, guides and footer | On mobile stack the tools, keep direct routes and label illustrative evidence. |
| About | Purpose, how each stage works, limits, tool link | Narrow reading column, plain language first and technical explanation below. |
| Contact | Verified contact channel or backed form, expectations and receipt | Preserve inputs on failure. Confirm only an acknowledged submission. |
| Privacy | Effective date, table of contents, capture/storage/retention sections | Reflow at zoom and retain anchors. Policy claims require owner review. |
| Terms | Effective date, contents, product use and limitations | Shared legal template. Keep printable and avoid broad claims unsupported by policy. |
| Fiverr guide | Header, section outline, setup steps, package examples, FAQ and analyzer CTA | Collapsible outline and bounded tables on mobile. Review dated claims. |
| LinkedIn guide | Header, profile anatomy, examples, FAQ and optimizer CTA | Same outline and anchor system. Fix the observed body overflow. |
| Login | Email and password, reveal, submit and signup link | Preserve email and safe return route. Inline credential, rate limit and session errors. |
| Signup | Name, email, password, rules, submit, legal and sign-in links | Inline conflict and validation. No double submit or unbacked recovery controls. |
| Fiverr analyzer | URL, source badge, captured tiers, score and pricing, recommendations, copy | Keep URL-only primary flow and browser fallback. Missing tiers remain unavailable. Seller mode requires a verified capture pathway. |
| LinkedIn optimizer | URL/optional HTML, captured identity and signals, score, audit, recommendations, drafts | Required Skills and optional About. Label new About drafts. Retrying analysis should reuse the capture, with rewrites below the audit. |
| Upwork analyzer | URL, photo and captured evidence, review, skills to add, copy | Label capture-only results and absent benchmark data. Skill suggestions should include evidence and exclude existing tags. |
| History | Accurate current availability, future owned result list with platform/status/time filters | Plan loading, empty, filtered empty, permission and deleted result states only when backed by records. |
| Account | Static name, email and role, sign-in recovery | Present data as readable text. Future edits need supported API and save states. |
| Settings | Accessible appearance selector, theme persistence | Immediate feedback, responsive labels and tests in both themes. |
| Layout Preview | Internal pattern samples with fixture label | Preserve during migration if used. Keep isolated from product navigation. |
| Unknown route | Not-found heading, Home link and contextual recovery | Browser Back works and keyboard focus lands at a useful place. |
| Vault and saved profile | Connection, extract/upload, records list, detail, provenance, supplements, export | Collapse list on narrow screens. Handle blocked capture, partial data and disconnected state. Retain local pairing controls. |
| Flask legacy Fiverr and LinkedIn | Legacy marker and link to equivalent current tools | Preserve aliases while checking existing consumers. |
| Admin Overview | Environment badge, health, data freshness, index counts and operations links | Offline, degraded and unavailable metrics explicitly labeled. |
| Dataset Intake | Platform, expected headers, file, sample, issues, confirm, job outcome | Retain selections through transient failures. Confirm real writes. Show unsupported format, row errors and duplicate handling. |
| Admin Users | Live aggregate cards and distinctly labeled sandbox list/editor | Search/filter test records only. Production user actions require audited APIs. |
| System Health | Service, state, latency, timestamp, DB status and refresh | Show stale and unavailable states. Trends depend on data retention. |
| Activity | Session timeline today, future persistent job/audit events | State event lifetime. Future filters by outcome, actor and object. |
| Developer docs | Preserve existing FastAPI console and schema locations | Keep out of customer navigation. |

## 19. Homepage blueprint

Lead with “Analyze and improve your freelance profiles and gigs.” The primary CTA opens the platform chooser. Each card specifies the expected URL, result type, and account or connector requirement. Follow with capture, review and improve. Show an annotated report excerpt later using approved real or clearly labeled example data. Close with guides, policy and a working feedback path. Measure tool selection, first capture success and time to first useful report after instrumentation is available.

## 20. Authenticated dashboard blueprint

Begin with Start an analysis and three peer tool choices. Show connector readiness when reliable, and recent reports only after persistence. A tool page should keep the last accepted input, source and report visible when rerunning. Add a shared results index with summary, evidence, recommendations and drafts. Use timestamp, source, scored coverage and cohort size where supplied. Keep scores platform-specific until independent calibration supports comparison.

## 21. Super Admin blueprint

Keep the existing preview labeled Local preview and separate from product auth. The overview summarizes service status and current counts. Intake presents validation separately from writes. Users distinguishes live aggregate totals and sandbox controls. Activity describes its session scope.

Production administration requires least-privilege identity, per-action backend authorization, durable jobs, immutable operator audit and environment labeling. A later index screen can show source and indexed totals, dimension, embedding model and freshness. Re-embedding should require scoped permission and an explicit affected-record count, and should report post-run verification. No live restriction, destructive cleanup or index controls should appear before the backing services are verified.

## 22. Interaction and micro-interactions

- Separate load from analyze. Preserve accepted capture and report during recoverable provider failures. Bind each response to its capture so stale responses cannot replace newer results.
- Distinguish invalid URL, unavailable marketplace, connector permissions or version, missing fields, expired session and unavailable AI. Match the recovery button to the state. Preserve typed values.
- Place one Copy action per available draft and announce success. Clipboard failures stay inline. Maintain draft line breaks and identify AI-authored copy.
- Confirm dataset writes with platform, validated count and operation. Disable repeat commits. Show reported progress or plain running state, and support polling recovery independently of actual job failure.
- Use brief menu/drawer transitions of 120–180 ms, honor reduced motion, and return focus after overlays and inline transitions.

## 23. Responsive design strategy

Use four columns on phones, eight at 768–1023px and twelve from 1024px. Test at 320, 390, 768, 1024 and 1440px and high zoom. Preserve reading order in stacked reports. Prefer an expandable short recommendation row over compressing every table cell into one viewport. Place required comparisons inside labeled scroll regions and wrap long terms, URLs and identifiers. A desktop sticky outline is optional and must not obscure focused controls. Recheck both guides and Vault using long content, and check admin upload dialogs with mobile keyboards.

## 24. Accessibility requirements

Target WCAG 2.2 AA. Verify 4.5:1 ordinary text and 3:1 large text, applicable non-text contrast and visible focus. Aim for 44px interactive targets while meeting applicable AA minimums. Provide a skip link, landmarks, real labels, associated errors and live announcements for meaningful changes. Support keyboard-only use, Escape, focus restoration, reduced motion, zoom/reflow and screen readers. Score charts have numeric and text equivalents. Both themes must pass the same checks. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## 25. Frontend architecture for the redesign

Keep React, Vite, Router, TanStack Query and Axios. Introduce public and workspace shells, and preserve a separately served operator surface with a shared semantic token contract. Extract shared inputs, state messaging and report primitives only where semantics agree. Maintain platform adapters and distinct report rubrics. Shape the analyzer state explicitly as loading, ready, partial, capture-only, failed and retrying. Centralize safe auth-return and connector messaging behavior. Maintain current response contracts during visual migration. Establish a measured performance baseline before adding dependencies.

## 26. Roadmap

| Phase | Order and affected pages | Dependencies and shared components | Risk and acceptance |
|---|---|---|---|
| A Foundation | Token specification, shell, input, status and overlay primitives | Current CSS/router and fixtures for all three platforms | Verify palette pairings, keyboard states and both themes before applying globally. |
| B Public | Home, About, both guides, Contact, legal pages, not-found | Public shell, tool chooser, approved content, verified contact decision | All tools discoverable. Guides reflow. Contact copy matches delivery. |
| C Auth | Login, Signup and protected-return flows | Existing auth endpoints, form states, session guard | Check duplicate account, expiry, invalid credentials and safe return paths. |
| D Workspace | Workspace, analyzer shell, platform pages, Account, Settings, then backed History | Stable capture adapters, provenance, clipboard and storage decisions | No loss of existing report sections, source modes or partial handling. |
| E Admin | Separate shell, health, intake, user/activity, then governed jobs and index information | Write permissions, durable job records and audit | Confirmed writes remain scoped, validation remains read-only and sandbox stays explicit. |
| F Final polish | All surfaces and local companion | Realistic test fixtures, accessibility and performance baselines | Verify both themes, mobile and desktop, keyboard paths, failures and populated results. |

## 27. Risks and dependencies

Marketplace access and connector behavior vary by browser and account. Confirm capture and recovery with authorized cases before rollout. Flask handles the main analyzer, while FastAPI has parallel endpoints, so document the intended integration before consolidating. Benchmark freshness, availability and cohort selection constrain comparison claims. Admin authentication, durable accounting, data owner review and legal/brand review are gating decisions. The current assessment of protected layout uses a synthetic session. Populated reports, live auth failure paths and assistive technology remain implementation acceptance work.

## 28. Final acceptance criteria

1. Preserve or intentionally migrate every current route and verify each redirect. All three platform analyzers are discoverable as peers.
2. Input, capture, analysis and copy complete via the intended APIs. Partial data, stale connector, expired sessions and AI failures have appropriate recovery and preserve accepted evidence.
3. Every comparison has a source and units, and unavailable evidence stays unavailable. A captured $20 package displays $20, and absence of another tier cannot change it to $0.
4. Contact confirms delivery only after acknowledgement. History reflects persistence. Account scope and backend access match the controls shown.
5. Dataset validation writes nothing. Confirmed imports respect platform, deduplicate and report transactional outcomes. Production writes have actor-level authorization and durable audit.
6. Keyboard, labels, focus, toast announcements, charts, zoom, reduced motion, mobile and both themes pass verified checks. Record which checks use fixtures and which exercise live services.
