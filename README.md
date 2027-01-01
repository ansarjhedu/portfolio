# Developer portfolio

A responsive portfolio for remote engineering roles, freelance projects, and contracts. The site generates complete HTML pages with a small Node.js build and browser JavaScript for navigation and interactions.

## Run the project

Use Node.js 20.19 or newer. Install the locked dependencies before running the contact API.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

The development command serves the project locally. The build command writes the deployable website to `dist/`. The preview command serves that build.

## Replace the content

Edit `src/data/site.mjs` for identity, availability, contact details, social links, and services. `src/data/projects.mjs` combines the case studies; Shopify and WordPress website entries live in `src/data/shopify-projects.mjs` and `src/data/wordpress-projects.mjs`.

- Set `site.name`, `initials`, and the profile copy.
- Set `site.email` for the direct email and Gmail contact links. Configure the private MongoDB environment separately to enable inquiry storage.
- Set the `SITE_URL` environment variable in the hosting settings, for example `https://yourname.com`. It turns on search indexing, the sitemap, canonical addresses, link previews, and structured data.
- Add the real GitHub and LinkedIn profile URLs.
- Set `site.cvUrl` for the complete CV and each service's `resumeUrl` and `resumeLabel` for its role-specific résumé. Keep `site.resumeUrl` empty to retain the résumé overview in navigation.
- Add verified individual contributions and outcomes to each case study as they become available.
- Add shareable live product and repository links to a project's `liveUrl` and `repoUrl` fields where available.
- Set a project's optional `apkUrl` to a verified APK download URL to show a Download APK button on its project page.
- For a hosted APK, keep the file in `public/downloads/`. Use `apkDetails` for its version, Android requirement, size, and build type, and `apkChecksumUrl` for a matching SHA-256 checksum file.
- Without `SITE_URL`, every page stays `noindex`, which is right for previews.

Add screenshots to `public/assets/work/` and update each project's `image`, `imageAlt`, `imageWidth`, `imageHeight`, and caption. Keep UI screenshots readable and label whether they show a live deployment or a local interface. The technology marks under `public/assets/tech/` are from [Simple Icons](https://github.com/simple-icons/simple-icons).

## Downloadable application documents

The four one-page role résumés and three-page CV are standalone typeset PDFs in `public/downloads/`. They contain native, selectable text and embedded fonts. They are not generated from a portfolio page printout.

Edit `scripts/resume-content.json` to update the document wording, contact details, education, or project selection. Run `scripts/build-resumes.py` using a Python environment with ReportLab and pypdf, then rebuild the site. On this workspace, use the Python executable returned by the Codex workspace dependency loader. The generator uses the installed Arial fonts. `scripts/check-resumes.py` checks the content and renders every PDF page with Poppler for visual review.

Keep education and employment facts synchronized with `src/data/site.mjs`. The current degree is in progress, 2023–2027, with expected completion in April or May 2027. Do not add an assumed graduation date or project outcomes.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/data/site.mjs` | Shared content and project configuration |
| `src/data/projects.mjs` | Case studies, screenshot captions, and GitHub source references |
| `src/data/echo-owner.mjs` / `src/data/echo-admin.mjs` | EchoStream owner and platform-admin workflows, roles, and sample screenshot captions |
| `src/data/echo-mobile.mjs` | Verified PWA capabilities and mobile dashboard screenshots |
| `src/data/shopify-projects.mjs` | Shopify storefronts and theme development work |
| `src/data/wordpress-projects.mjs` | WordPress website project entries |
| `src/pages.mjs` | Page markup and route content |
| `src/data/case-studies.mjs` | The 18 case studies: text, search titles, descriptions, and questions |
| `src/data/home-content.mjs` | Flip cards, case study panels, and the projects shown on the home page |
| `src/studio/layout.mjs` | Page frame: navigation, search tags, structured data, footer |
| `src/studio/home.mjs`, `work.mjs` | Home page, case study library, and case study templates |
| `src/studio/shell.css`, `studio.css`, `inner.css` | Shared frame, new pages, and the original pages in the new colours |
| `src/studio/site.js`, `home.js` | Shared interactions, and the 3D scenes, services, and form on the home page |
| `public/assets/photo/`, `public/assets/share/` | Pictures (each with a phone-sized `-s` copy) and link-preview images |
| `src/styles.css` | Responsive layout, typography, and motion |
| `src/client.js` | Navigation and browser interactions |
| `public/assets/` | Screenshots, icons, and other public assets |
| `scripts/` | Static build, development, and preview commands |
| `dist/` | Generated pages ready to serve |

## Search and sharing

Page titles, descriptions, canonical URLs, social previews, and the sitemap derive from the configured content and domain. Check the generated output after setting the final domain. Complete the public contact and résumé details before enabling indexing.

The home page introduces the full-stack role. Service pages give WordPress, Shopify, SaaS, and application projects their own destination. Project pages provide directly shareable evidence for applications and client conversations.

## Add repository projects later

Supply the repositories you want to feature and identify your contribution to each. Add or replace entries in the `projects` array, then rebuild. Existing case-study pages use the same layout and content fields, so new projects can reuse the presentation.

## Contact form and MongoDB

The form submits JSON to `POST /api/contact`. A submission succeeds only after MongoDB acknowledges its insert. Until a database is configured, valid submissions return HTTP 503 with an email fallback. Saved inquiries appear in the owner portal’s Inquiries view. With notifications enabled, a durable worker sends an email alert; saved inquiries remain available if email delivery fails.

1. Copy `.env.example` to `.env` in the project root.
2. Privately add your connection string as `MONGODB_URI`. The default `MONGODB_DB` is `portfolio`, and the default `MONGODB_COLLECTION` is `contact_inquiries`; both can be changed in `.env`.
3. Configure the database user to write to that database and allow the application server to connect through your MongoDB deployment's network settings.
4. Restart the preview or development server after changing `.env`. The local server loads that file with Node's built-in `process.loadEnvFile`; it never copies it into the static build.
5. Set `CONTACT_ORIGIN` to the exact HTTPS origin on your production host. Configure the same environment variables in the host's private settings rather than uploading a local `.env` into a public directory.

The Node development and preview commands both serve the API alongside the static pages. `api/contact.mjs` supplies the same handler for a Node serverless deployment such as Vercel. A static-only host cannot run this endpoint: deploying `dist/` alone will serve the pages but requires a separately routed Node API to accept inquiries. The existing Sites manifest remains static and has not been deployed or migrated.

The API accepts only a `role` or `project` intent and the documented text fields. Required and optional values must be strings; arrays, operator objects, unknown keys, and non-plain parsed bodies are rejected. Validation checks raw controls and bidirectional-format characters before trimming, enforces field lengths, and rejects literal HTML tags under the form's plain-text policy. Messages may contain ordinary line breaks and tabs.

Email validation requires an unquoted ASCII dot-atom local part (up to 64 characters) and valid domain labels, supports plus tags and international domains through IDN conversion, and lowercases only the domain. It rejects double dots, malformed labels, URL syntax, and oversized components. This checks syntax, not mailbox ownership or delivery.

Only fixed document keys reach MongoDB. Storage repeats validation before connecting and generates its own ID, status, timestamp, and source. Submitted values are never used as queries, operators, SQL, shell commands, or executable code. SQL-looking text and legitimate apostrophes remain inert strings. The client displays API feedback through textContent; any future inquiry viewer must escape stored text for its output context rather than rely on the HTML-tag check.

The API limits JSON bodies to 16 KiB, rejects cross-origin browser requests, checks a honeypot, and limits each direct client IP to eight attempts per ten minutes. JSON responses include no-store, nosniff, frame-denial, same-origin resource, and restrictive content-policy headers. Contact data, credentials, and driver errors are not logged; no visitor IP is stored in inquiries.

Rate limits are process-local and reset after a server restart. Serverless instances do not share counters. Before operating behind a proxy, set `CONTACT_TRUST_PROXY=1` only when the host overwrites `X-Forwarded-For`; otherwise keep the default socket-based client key. Public deployment should also use the hosting provider's shared rate limiting or bot controls. The owner portal provides an Inquiries inbox. A separately running worker delivers configured email alerts through a durable MongoDB outbox.

Run `npm test` to check success/failure handling, email syntax, required/optional validation, operator/prototype payloads, fixed storage metadata, inert query-like strings, origin checks, honeypot behavior, request limits, and rate limiting. Tests use injected in-memory storage or the pure record builder, with no real database writes. Previous live submission/readback evidence is in `../portfolio-audits/contact-live/`; the hardening regression tests are isolated.

This hardening is not a guarantee against every attack. Public deployment still needs HTTPS, an exact CONTACT_ORIGIN, correct trusted-proxy handling, shared hosting-level rate limits/bot controls, a least-privilege database user, and an appropriate Atlas network access policy. Header checks cannot stop direct bots, and the process-local limiter is not distributed. No external access permissions were changed by this implementation.

Implementation references: [OWASP input validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html), [NoSQL security](https://cheatsheetseries.owasp.org/cheatsheets/NoSQL_Security_Cheat_Sheet.html), [XSS prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html), [MongoDB connection pooling](https://www.mongodb.com/docs/drivers/node/current/connect/connection-options/connection-pools/), [insertOne](https://www.mongodb.com/docs/drivers/node/current/crud/insert/), and [Node environment-file loading](https://nodejs.org/api/process.html#processloadenvfilepath).

## Private client portal

The header’s “Let’s talk” link opens `/portal/`. A visitor verifies their email, then opens one conversation with Ansar. Messages, documents, images, and HTTP(S) links stay together. `/contact/` remains available for a quick inquiry without a portal account.

| Route | Access |
| --- | --- |
| `/portal/` | Client sign-in and private conversation |
| `/portal/inbox/` | Owner sign-in, client list, search, archive, shared resources, and availability settings |
| `/api/portal/*` | Node API; every protected request checks the session and conversation ownership |

The server requires a persisted `owner` role and an email matching `PORTAL_OWNER_EMAIL` for owner access. Clients have a persisted `client` role and can access only their own conversation. Visiting the inbox URL or submitting a role field never grants access. Portal pages carry `noindex, nofollow` and are excluded from the sitemap; authentication protects private data. This implementation is currently local-only and has not been published. The home and contact pages introduce the portal and link to it.

### Configuration

Use the existing `.env` if one is configured; do not overwrite it with the example. For a fresh checkout, copy `.env.example`, then privately supply `MONGODB_URI`, a random `PORTAL_SESSION_SECRET` of at least 32 characters, the owner email, and the SMTP settings. The example includes a command to generate the secret. Gmail uses an App Password with `SMTP_HOST=smtp.gmail.com`, port `465`, and `SMTP_SECURE=true`; use the App Password as `SMTP_PASS`, not the account’s normal password. Restart the Node server after changes. No secrets belong in `public/`, `dist/`, screenshots, or source control.

Before public hosting, set `PORTAL_ORIGIN` to the exact HTTPS origin. It falls back to `CONTACT_ORIGIN`; an unset origin permits matching localhost requests only during development. Set `PORTAL_TRUST_PROXY=1` only if the hosting proxy overwrites `X-Forwarded-For`. Use a database user restricted to the application database, with permission to create its collections and indexes. Portal messages use MongoDB transactions, so the database must support transactions, such as an Atlas cluster or replica set.

If the local system resolver returns `ECONNREFUSED` for the Atlas SRV lookup, this preview command uses public DNS for its Node process only. It does not change Windows DNS settings:

```sh
node --input-type=module -e "import { setServers } from 'node:dns/promises'; setServers(['1.1.1.1','8.8.8.8']); await import('./scripts/dev.mjs');" -- --preview --port 4173
```

### Registration, passwords, and sessions

Clients register by verifying an email code before a user account or conversation is created. Codes expire after 10 minutes, allow five attempts, and can be consumed once. Resending has a 60-second cooldown, with shared MongoDB rate limits by email and client address. Clients can add a password under Account, or when signing out, and use email/password on later visits. Email-code sign-in remains available to clients who do not add or cannot remember their password. Chats remain saved with or without a password.

The owner signs in with email and password. Owner OTP requests and legacy owner OTP challenges are rejected. Set the initial owner password privately in an interactive terminal from the project directory:

```sh
npm run portal:owner-password -- --public-dns
```

The DNS flag is optional; use it only when needed on this workstation. The command reads the configured owner email, prompts for the password twice with terminal echo disabled, persists the owner role and bcrypt hash, and revokes previous owner sessions. It also serves as the local owner-password recovery path. Never pass a password in arguments, a committed file, or chat. The public website has no unauthenticated owner setup route. An owner password must be chosen before owner password sign-in can work.

For an existing OTP-only database, run `node scripts/migrate-portal-auth.mjs --public-dns` once before restarting the new server. It sets the configured owner's role, assigns clients their role and original OTP verification metadata, and leaves passwords, messages, and attachments intact. Old single-cookie sessions are no longer accepted; visitors sign in again.

Passwords use bcrypt cost 12 with a fresh salt. New passwords require at least 8 characters, including a letter, a number, and a symbol, and at most 72 UTF-8 bytes. Spaces do not count as symbols, and control characters are rejected. Oversized values are rejected rather than silently truncated. Changing an existing password requires the current password, increments the account's authentication version, and revokes other sessions. Password login failures are generic and rate limited by email and client address. Password hashes are never returned to the browser.

Sessions use opaque `portal_access` and `portal_refresh` HttpOnly, SameSite=Strict cookies, with Secure on HTTPS. Access lasts 15 minutes. Refresh tokens rotate on use within an absolute lifetime of seven days for clients or eight hours for the owner. Token hashes, rather than raw tokens, are stored in MongoDB. Reusing a consumed refresh token revokes its entire session family. Every protected request checks the stored role, verification state, authentication version, family revocation, expiry, and conversation ownership. Logout revokes the family immediately. Tokens are never placed in browser storage or JSON responses. Rotating the session secret invalidates existing tokens and codes.

The browser serializes refreshes within a tab and uses Web Locks where supported to coordinate portal tabs. Messages and private file requests retry once after refreshing expired access. The server still requires a valid refresh token and never extends the family's absolute expiration.

### Chat behavior and files

The browser checks for new messages every five seconds while visible. It uses polling, not WebSockets; messages remain stored while the page is closed. In the owner inbox, choose Available, Busy, or Away in availability settings. An open, visible inbox renews an active Available/Busy status approximately every 60 seconds. After 15 minutes without renewal, visitors see Away. Reopening the inbox after expiration does not silently make the owner available again.

Clients open their one conversation directly, without a client list or navigation sidebar. The ring around Ansar’s avatar and its text label reflect the server’s Available, Busy, or Away setting; they do not infer availability from the visitor’s device. The owner keeps the multi-client inbox. Both roles can switch between light and dark glass themes. The choice is stored in this browser independently of the portfolio theme, follows the system preference until explicitly changed, and synchronizes across portal tabs.

Uploads allow PDF, DOCX, TXT, CSV, PNG, JPEG, and WebP, up to 5 MiB per file and five attachments per message. Each conversation has a 100 MiB storage limit, reserved atomically before upload. Files use private MongoDB GridFS storage and require an authorized session for download. An upload is shared with the other participant only when attached to a sent message. Removing an upload from a draft deletes it after API acknowledgement. Shared space offers confirmed file deletion for the owner or uploading client. The owner’s Storage view shows usage and cleanup eligibility. A separate worker and the owner’s confirmed cleanup action remove completed, unsent uploads at least 24 hours old; sent conversations and shared files remain until explicit deletion or an owner-assisted removal request.

File extension, content type, size, and supported format signatures are validated. Messages render as text, shared URLs are limited to HTTP(S), and the server does not fetch linked websites. These controls do not provide antivirus scanning or a guarantee that every uploaded document is harmless. Video interviews, browser push notifications, typing indicators, and delivered/read receipts are outside this version.

### Email alerts, owner tools, and hosting

The owner inbox includes Conversations, Inquiries, and Storage. Inquiries supports bounded pagination and New/Read/Archived/All filters, status changes, mail-application replies, and confirmed deletion. Clients cannot access inquiry or global storage endpoints. File deletion removes GridFS chunks, metadata, attachment references, and quota in one transaction. Shared conversations remain saved; full account/conversation removal requests are handled manually.

Alerts are off by default locally. Configure `NOTIFICATIONS_ENABLED=true`, SMTP, and an exact public origin, then run `npm run worker` as a persistent process. Durable jobs use deduplication, expiring worker leases, recipient throttling/coalescing, bounded retries, and pending-source reconciliation. Notification failures never convert saved inquiries/messages into failed submissions. SMTP can deliver duplicates after a worker crash; this is at-least-once delivery, not an exactly-once guarantee. Emails contain a link without private message bodies or filenames. The owner’s Storage view reports queue counts.

`/privacy/` describes data handling, retention, browser storage, cookies, and requests for access, correction, or removal. Draft upload cleanup runs in bounded batches for completed, unsent files at least 24 hours old. It does not delete shared files or sent conversations by age.

Production files are prepared, with publication deferred: `Dockerfile`, `compose.yaml`, `.env.production.example`, `npm start`, and `npm run worker`. See [DEPLOYMENT.md](DEPLOYMENT.md) for exact setup and limits. The client portal is detached from portfolio builds by default: its pages, assets, and public Vercel API adapter are omitted, while the source and Node server implementation remain. Set `PORTAL_ENABLED=true` only when intentionally deploying the full Node portal. The existing static Sites manifest has not been republished or migrated.

### Conversation search

Use the magnifying-glass button in the chat header, or Search this conversation in the More menu on small screens. Search matches literal phrases in message bodies (including URLs) and shared attachment names across the selected conversation. Results show up to 20 matches per page with Newer/Older controls; selecting one opens up to five messages before and after it. Search does not merge older results into the live timeline or submit a read acknowledgment. Read acknowledgments pause while the search dialog is open. The composer and its drafts remain in place.

The authorized GET endpoints are `conversations/:id/search?q=<2–80 characters>&before=<cursor>&limit=<1–20>` and `conversations/:id/message-context?messageId=<uuid>`. They retain the existing owner/client conversation authorization. Searches escape regular-expression metacharacters, reject unsupported or repeated parameters, enforce a shared per-user search/context rate limit, and bound MongoDB query time. Search phrases are not saved in browser storage or application records; hosting access logs may record request URLs.

### Project coordination

Case studies link to `/portal/?project=<known-slug>`. The browser checks the public project catalog and offers to add the reference to a message draft or optional brief. It preserves existing text and never sends the suggested message automatically. Draft keys include both participant and conversation IDs, so switching accounts does not reuse another participant's unsent text. EchoStream and LeadStride also offer keyboard-accessible guided screenshot tours using the audited screenshots and their existing evidence labels.

Each conversation has one optional project workspace under Project details. Clients edit their brief; the owner reads the saved fields and cannot replace them. Brief fields include goals, requirements, target date, optional budget, and a portfolio reference. Only the owner can publish/revise the pinned scope, deliverables, and next action. The client approves an exact scope revision; publishing another revision clears the earlier approval. An approved brief is locked until the owner publishes a revised scope.

Unshared client brief drafts recover after a refresh in the same tab using participant/conversation-scoped session storage. They are never sent to the API until Save brief. A changed project version requires explicit review before reusing recovered entries; the client can compare the shared brief, keep their entries, or discard the private draft. Scope approval keeps an existing private draft available for inspection/discard without inserting it into the locked form. Acknowledged brief saves, explicit discard, and successful sign-out clear the matching drafts; failed browser cleanup is reported. When browser storage is blocked, the interface reports that recovery is limited to the current page. Capturing temporarily disabled fields preserves entries after failed saves.

The owner creates up to 20 milestones and changes their progress to Planned, In progress, or Ready for review. Clients approve a ready revision or request changes with a note. Revising or reopening a milestone clears the earlier review and increments its revision. Project operations use an exact expected version; concurrent changes produce HTTP 409, with unsaved inputs preserved for review before retry. The UI ignores late snapshots older than a successfully saved project. These are working records, not a payment or contracting system.

Meeting requests accept any day and a selected IANA time zone. Clients propose a future time; the owner confirms it, and either participant can cancel it. The server prevents overlapping confirmed meetings across conversations. Past/expired meetings no longer block the next request. The browser rejects ambiguous or nonexistent daylight-saving times, shows the meeting in the viewer's zone and requested zone, and exports a confirmed meeting as an escaped UTC `.ics` event. This does not create a video room, connect an external calendar, or send an external calendar invitation.

Project details and activity events are stored in `portal_projects` and `portal_project_events`. Updates and immutable dated events commit in the same MongoDB transaction. Recent activity displays the latest 100 events, including expandable recorded scope/milestone/meeting details; older events remain stored for owner-assisted requests. Generic project-update alerts use the same durable notification worker and omit private content. Full-project/account removal remains an owner-assisted process described in `/privacy/`.

### Verification commands

Run `npm test` for isolated regression checks with no real email or database writes. To explicitly test the real MongoDB persistence path using the locally configured connection:

```sh
node scripts/check-portal-integration.mjs --isolated-live-db
```

That command creates a uniquely named `portfolio_qa_portal_*` database, injects a test mailer, exercises multiple client/owner sessions and private files, and drops only that temporary database after the run. It never sends verification emails or writes test conversations into the configured application database. The database user needs permission to create and remove the temporary database for this explicit check. Results are written to `../portfolio-audits/portal/live-integration.json`; check both `passed` and `cleanedUp`.

For browser QA, run `node scripts/preview-portal-qa.mjs --isolated-preview` in an interactive terminal. It serves a separate temporary workspace at `http://localhost:4174/portal/`, accepts `example.test` addresses only, initializes `owner@example.test` with a random test-only password printed in that terminal, and prints client test codes instead of sending emails. Type `stop` and press Enter for graceful shutdown and removal of its guarded temporary database; Ctrl+C also requests cleanup in an interactive terminal. Confirm the cleanup message before closing the process. Add `--public-dns` only when the local resolver needs the process-specific override described above. This test server never mounts the real contact API or uses the configured application database.

For prepared project-review records in the disposable browser environment, add `--workspace-fixture`. It creates an example.test client, a scope awaiting approval, a reviewable milestone, and a confirmed test meeting. The active database and cleanup status are recorded in `../portfolio-audits/portal/browser-session.json`; no credentials are written there.
