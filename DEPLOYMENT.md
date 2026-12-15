# Full portfolio deployment

Publication is deferred. These files prepare the complete Node application; they do not create a hosting account or publish the site.

## Vercel portfolio deployment

The root `vercel.json` prepares a portfolio-only deployment: Framework Preset `Other`, build command `npm run build`, and static output directory `dist`. Vercel serves the generated pages and deploys the root `api/contact.mjs` as a Node.js Function at `/api/contact`. The client portal remains disabled by default; do not set `PORTAL_ENABLED=true` for this portfolio project.

Import `ansarjhedu/portfolio` in Vercel with the repository root as the project root. Connecting the repository in Vercel is a separate dashboard step; this configuration file does not link an account or publish a deployment. Once linked, Vercel can build commits from the selected Git branch.

Set these private Vercel environment variables for the portfolio's contact form:

- `MONGODB_URI` — the production MongoDB connection string.
- `MONGODB_DB` — database name, normally `portfolio`.
- `MONGODB_COLLECTION` — inquiry collection name, normally `contact_inquiries`.
- `CONTACT_ORIGIN` — the exact production HTTPS origin, with no path or trailing slash. Set it for Production; leave it unset for Preview if preview submissions should use Vercel's same-origin check.

The deployment keeps the existing placeholder SEO state until the final site URL is chosen and `site.isPlaceholder` is changed for launch. Then set `SITE_URL` to the public HTTPS origin at build time so the sitemap contains absolute URLs.

The contact function stores submissions in MongoDB. Email alerts use the separate durable notification worker (`npm run worker`), which Vercel does not keep running as a background process. Keep `NOTIFICATIONS_ENABLED` and `PORTAL_EMAIL_NOTIFICATIONS` unset/false on Vercel unless that worker is running on a separate persistent Node host. The portal inbox is intentionally absent from this portfolio deployment, so arrange an owner notification or inbox destination before relying on submissions in production.

The configuration adds standard security headers but does not create the Vercel project, configure MongoDB network access, or supply secrets. Vercel builds the configured output directory for static delivery and supports Node.js functions from the root `api` directory; see [Vercel project configuration](https://vercel.com/docs/project-configuration/vercel-json) and [Vercel build output settings](https://vercel.com/docs/builds/configure-a-build).

## Processes

| Process | Command | Responsibility |
| --- | --- | --- |
| Web | `npm start` | Portfolio pages, contact submissions, OTP, sign-in, owner inbox, private chat and files |
| Worker | `npm run worker` | Durable SMTP notifications and hourly cleanup of abandoned uploads |

Both processes require the same private environment and application database. The web process listens on `HOST`/`PORT`, defaulting to `0.0.0.0:3000` in production. `/healthz` is an HTTP liveness check; it does not assert database or email-provider health. The worker needs no public port. Start one of each; the notification leases also support multiple workers.

## Docker or a Node host

1. Supply the keys from `.env.production.example` privately. On a Docker host, copy it to `.env.production` and fill it in. This file is ignored by Git and excluded from the image.
2. Set `CONTACT_ORIGIN` to the exact HTTPS portfolio origin, without a trailing slash. The portfolio defaults to `PORTAL_ENABLED=false`; set `PORTAL_ENABLED=true` and `PORTAL_ORIGIN` only for a Node deployment intended to serve the client portal. Use the existing application database if the owner account and chats should carry over.
3. Use a transaction-capable MongoDB cluster and a database user restricted to the application database. Allow the selected host's outbound addresses through the database network rules. Do not place a Mongo URI or SMTP password in build arguments, Docker layers, or public files.
4. Run `npm ci`, `npm test`, and `npm run build` for a native Node deployment. Configure the web start command as `npm start` and a separate background process as `npm run worker`. The worker is needed for the portal’s queued notifications and upload cleanup.
5. For Docker, run `docker compose --env-file .env.production up --build -d`. The web container binds to the host's loopback port 8080; put an HTTPS reverse proxy in front of it. Both containers restart unless stopped. `docker compose down` stops the services and does not remove MongoDB records.
6. Verify `/healthz`, owner sign-in, client OTP, return password sign-in, two-way chat, attachment download, contact inquiries, and email alerts at the public URL. Check the owner's Storage screen for failed or waiting alerts.

Production startup fails with setting names only if required MongoDB, SMTP, secret, or HTTPS-origin configuration is absent. The container uses Node 24 and an unprivileged user. It contains the generated website, production dependencies, and server code, not `.env` or audit files. The container image still needs a real build verification on a host running Docker; Docker Desktop's engine was not running during local preparation.

## Hosting considerations

A portfolio-only build omits `/portal/`, `/portal/inbox/`, portal browser assets, and portal API routes by default. The portal source and Node server implementation remain in this repository. Set `PORTAL_ENABLED=true` for a full Node deployment that intentionally serves it. The existing Sites configuration remains unchanged; its Worker runtime cannot directly use this application's MongoDB TCP driver and SMTP connections.

A service such as Render can run a Docker web service plus a background worker. Review its current plans before creating services: Gmail SMTP uses port 465 or 587, and Render blocks these ports on free web services. See [Render SMTP restrictions](https://render.com/articles/can-i-send-email-over-smtp-from-render), [Docker services](https://render.com/docs/docker), and [background workers](https://render.com/docs/background-workers). No paid service has been created by this change.

The API accepts files of up to 5 MiB as base64 JSON; allow at least 7 MiB request bodies at the reverse proxy. Confirm the chosen provider's request limits. For example, [Vercel Functions have request-body limits](https://vercel.com/docs/functions/limitations) that require adapting this upload flow rather than simply deploying the current serverless adapters.

Keep `CONTACT_TRUST_PROXY` and `PORTAL_TRUST_PROXY` at `0` until the provider is verified to overwrite the forwarded-client-address header. When correctly configured, set both to `1`. Add the hosting provider's shared contact-form rate limiting before running multiple web instances; the contact form's initial limiter is process-local. Portal authentication limits are persisted in MongoDB.

## Email delivery and maintenance

Set `NOTIFICATIONS_ENABLED=true` only after SMTP and the reachable origin are configured. The worker sends generic workspace links without contact messages, chat bodies, or filenames. Inquiry alerts open the Inquiries view directly. Verification codes still send synchronously during sign-in.

Every inquiry and message records a pending-notification marker when it is saved. If enqueueing fails, the worker reconciles these markers on its next pass. Unique job IDs prevent duplicate enqueueing. Workers claim expiring leases; provider failures retry with backoff for up to six attempts, then appear as failed in Storage. Alerts are limited/coalesced in five-minute recipient/workspace windows. Completed job metadata expires after 30 days. SMTP delivery is at least once: a crash after provider acceptance but before the sent acknowledgement can cause a duplicate email; a stable Message-ID helps providers deduplicate it.

Run the worker continuously. It checks notifications approximately every 15 seconds and removes up to 100 eligible abandoned uploads on its first cleanup pass and approximately hourly afterward. An abandoned upload is a completed upload at least 24 hours old that is not attached to a sent message. Shared files, messages, accounts, and inquiries are not age-deleted. Large backlogs are removed in bounded batches; the owner can run another confirmed cleanup from Storage.

`npm run worker -- --once` runs a real maintenance pass against the configured database. It may send queued emails and permanently delete eligible abandoned uploads. Use this deliberately, not as a configuration-only check. `--public-dns` is an optional process-only workaround for the workstation's DNS resolver.

## Owner workflow and privacy

Open `/portal/inbox/?view=inquiries` for contact inquiries. Filter New, Read, Archived, or All; mark an inquiry's status, reply using the email application, or confirm its deletion. Email replies are sent by your email application and are not tracked as portal chat messages.

Open `/portal/inbox/?view=storage` for stored-file totals, cleanup eligibility, and notification counts. Shared space in a conversation offers Delete file. The owner can remove files in that conversation; a client can remove only their own uploads. Removing a pending upload deletes it immediately after the API acknowledges success. Deletion transactionally removes its GridFS data and message references and releases its storage quota.

`/privacy/` explains actual storage and use, browser preferences/drafts, cookies, notification delivery, retention, deletion, and a contact channel for access/correction/removal requests. Full account and conversation removal requests remain an owner-assisted process; this version does not include a self-service account deletion endpoint.

## Verification

`npm test` uses isolated dependencies and fake providers. The explicit commands below additionally exercise MongoDB in guarded temporary databases and remove only those test databases. Neither sends real emails:

```sh
node scripts/check-portal-integration.mjs --isolated-live-db
node scripts/check-launch-integration.mjs --isolated-live-db
```

The second suite covers the inquiry inbox, queue-failure recovery, file deletion, retention boundaries, transactional storage accounting, worker lease recovery, SMTP retries, versioned scope approval, milestone reviews, meeting conflicts, and project-event notification recovery. Check `passed` and `cleanedUp` in `../portfolio-audits/portal/launch-integration.json`. Do not use a production-only restricted user for creating test databases; use an appropriately scoped test connection.

Before publication, configure backups and operational monitoring with the chosen host. Public-page search indexing remains deliberately disabled until the separate launch review. Private portal pages remain excluded from indexing.

## Project coordination and meetings

Each chat includes Project details: an optional brief, an owner-published pinned summary, client scope approval, milestone reviews, meeting requests, and dated activity. State and activity events commit transactionally in `portal_projects` and `portal_project_events`; ensure backups and removal workflows include both collections. The UI displays the latest 100 activity entries while older records remain stored. Before launch, verify that an unsaved client brief recovers after a tab refresh, stays invisible to the owner until Save brief, and is removed by explicit discard or successful sign-out.

Clients can propose a time on any day in a selected time zone, from 10 minutes to 180 days ahead. Only the owner confirms it. Confirmed calls cannot overlap across client conversations; cancellation releases the time, and past/expired meetings allow a new request. This is a request-and-confirm workflow, not a synchronization with Google Calendar. The confirmed `.ics` download can be imported manually; downloaded copies do not receive automatic rescheduling or cancellation updates. Agree on the call link in chat.

Project changes are notification sources alongside chat messages and contact inquiries. Keep the persistent worker running to deliver these generic alerts. Before publication, test the case-study reference link, a brief save, a scope revision and client approval, milestone changes/review, a meeting request/confirmation, and its calendar export.
