# Development prompt

Build a local Upwork freelancer profile extraction application. A user enters an Upwork freelancer profile URL and receives a structured, persistent record of the publicly accessible profile information. Support saved HTML import when remote access fails. Use Node.js, SQLite, and an accessible responsive browser interface.

Extract name, title, overview, location, hourly rate, skills, languages, education, employment, portfolio, certifications, work history, earnings, hours, job count, job success score, badges, and availability when present in recognizable structured profile data or page markup. Preserve original HTML, parsed JSON payloads, field provenance, missing fields, source URL, and extraction time. Never invent unavailable values or promise 100% extraction. Lazy-loaded and private sections may remain unavailable.

Validate URLs and redirects against an exact Upwork hostname and freelancer-path allowlist. Bound requests by time and size. Detect access challenges; do not bypass login, CAPTCHA, or platform access controls. Store successful partial extractions and failed attempts distinctly. Provide saved record viewing and JSON export. Bind locally, protect mutation endpoints from cross-origin requests, and render untrusted profile text safely.

Test URL handling, parsing, failure classification, and database persistence. Document setup, limitations, and responsible use. Production deployment, authentication, approved Upwork API integration, and dynamic browser extraction are separate future work.
