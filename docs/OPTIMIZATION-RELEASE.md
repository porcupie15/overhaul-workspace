# D1 optimization and private attachments — 9 November 2026

The subsequent read-budget release and its latest measurements are described in [READ-REDUCTION.md](READ-REDUCTION.md). It adds migration 0013 and must be deployed with its matching Worker. The original implementation is complete locally. Production deployment is blocked by the account-wide D1 daily read limit (Cloudflare code 7500). No production migration or Worker deployment was performed. The validation Worker is deployed with isolated D1/R2 bindings; its database cannot be initialized until the limit resets. Do not describe it as a working staging application yet.

## Findings and changes

The real application already used D1 (`DB`) and private R2 (`BUCKET`) for photos and original Excel files. No additional production bucket or alternative database is needed. The existing photo workflow and 2 MB photo limit are preserved; the new attachment workflow accepts JPEG, PNG, WebP and PDF up to 10 MiB.

The seven-day Cloudflare insights baseline recorded 14,918,372 row reads from 2,490 executions of the global machine-list aggregation (5,991 average reads). It dominated the sampled expensive queries. The app actually polled every five seconds, rather than the proposed plan's assumed 30–60 seconds.

Changes:

- Refresh project/revision/notification data every 30 seconds; presence every 30 seconds. Writes still refresh immediately. Existing form conflict checks remain.
- Replace the global parts scan and restricted-engineer full-table access check with project/machine lookups. Add only indexes matching actual query shapes.
- Cache machine lists, full project snapshots and the new SQL dashboard summary for 60 seconds in each Worker isolate. Keys include project revision, role and permission scope. Current sessions, project visibility and assignments are checked before cache access. Revision changes invalidate data across isolates by selecting a new key. Cache memory is bounded to approximately 8 MiB per database, with at most 64 entries, and concurrent misses share a promise. Cold isolates may have lower hit rates.
- `GET /api/projects/:id/dashboard-summary` supplies metrics consistent with the existing Done/Blocked statuses and replacement quantities. The UI uses the returned summary when its revision matches the project snapshot; queued offline changes use the device preview instead.
- `GET /api/projects/:id/parts?limit=30&after=ROWID` provides scoped checklist pagination. The existing full snapshot remains for reports, offline editing and existing whole-project filters; those views still receive a full project on first open.
- Attachment list pagination uses an opaque timestamp/ID cursor, with authorization applied before pagination. Uploads validate bounded request size, file signatures, declared MIME type, project access and checklist association. Filenames never become object paths. New files start internal; only the Team Lead can share them. Download responses are private and forced to download. Engineers can delete only their own accessible files. Failed R2 deletes use the existing durable cleanup queue; project purge includes attachments.

## API

| Method | Route | Input |
|---|---|---|
| POST | `/api/projects/:id/attachments` | Multipart `file`, optional `checklist_item_id` |
| GET | `/api/projects/:id/attachments` | `limit` (1–100), optional `cursor` |
| PUT | `/api/projects/:id/attachments/:attachmentId` | JSON `customer_visible` boolean; Team Lead only |
| GET | `/api/attachments/:attachmentId/download` | Authenticated, currently authorized download |
| DELETE | `/api/attachments/:attachmentId` | CSRF token; uploader or Team Lead |

Writes require the existing same-origin and CSRF protections. Restricted engineers must associate attachments with an accessible part. Removed-machine attachments are inaccessible until the machine is restored. No public R2 access was enabled.

## Validation and evidence

- Existing source test suites plus 104 new integration requests pass, including project/machine isolation, permission revocation after cache warming, summary expiry, pagination, incorrect types, oversized files, concurrent uploads, cleanup retry and permanent purge.
- Local Cloudflare workerd/D1/R2 workload: 15 viewers, two projects with 1,000 parts each, comparing one minute of scheduled old five-second polling with new 30-second polling. Requests run without real-time gaps, so this models warm caches. Engine row-read counters and local response timing are recorded in `docs/LOCAL-WORKLOAD-RESULTS.json`. Presence, Internet latency, cold-start distribution and long-running cache expiry are outside this benchmark; cache expiry is tested separately.
- Ten concurrent engineers each saved a different checklist record and uploaded a PDF successfully in the local Cloudflare runtime. Ten attempts do not establish a long-term 99% upload reliability guarantee.
- TypeScript check and production build pass. The build retains the existing large-client-chunk warning.
- The production SQL export was restored into an isolated SQLite database. Integrity and foreign-key checks passed; applying migration 0007 preserved the existing project/part/issue/note/audit counts. The raw export and authentication material are ignored and were not committed.
- Production daily reads below four million, production p95 below one second, error rate, and long-running upload reliability remain **unverified**. The production quota block prevents remote validation. Do not extrapolate local scan savings into a claimed production result.

Local rerun:

```sh
node tools/test.mjs
node tools/workload-local.mjs
npx tsc --noEmit
npm run build
```

Set `PYTHON` to a working Python executable for the workbook import test on Windows. The standalone workload tool uses the installed Wrangler dependency's Miniflare runtime and reads the recorded source baseline from Git.

## Release sequence after Cloudflare permits queries

The daily allowance normally resets at 00:00 UTC (07:00 Bangkok); the next reset after this blocked run is 10 November 2026 at 07:00 Bangkok. Verify availability rather than assuming a reset fixed it. No paid plan was selected.

1. Confirm the production Worker, D1 and R2 identifiers against `deployment/production.wrangler.reference.json`. Capture a fresh backup and current deployment version immediately before rollout if data has changed since this run. Keep raw backups private. Local operations evidence is under ignored `.sites-runtime/operations/`.
2. Apply all migrations to the isolated validation D1 using `deployment/wrangler.deploy.json` (ignored; already prepared on this computer). Verify the validation Worker binds only to `overhaul-team-k-validation-20261109` resources. Its bootstrap key is kept in ignored local operations storage and has already been set as a Worker secret.
3. Refresh the validation release from the final build, deploy it, and run real HTTP smoke/workload tests against it. Check all three roles, removed machines, revoked access, PDF uploads/downloads/sharing/deletion, ordinary photos, existing Excel imports, offline edits and report export. Measure live D1 row reads, latency and errors under the same workload before proceeding.
4. Prepare the production release explicitly with `node tools/prepare-release.mjs --config deployment/production.wrangler.reference.json --allow-production-config`. This helper requires a fresh `release/` directory; archive the reviewed staging release first. Inspect `release/wrangler.json`. Preserve the existing `DB`, `BUCKET`, account and Worker name. Do **not** replace production role credentials or the bootstrap secret.
5. Apply pending migrations 0007 through 0013 before publishing the new application. If migration listing or execution fails, stop. Do not deploy application code that expects the attachments table before all pending migrations succeed.

```sh
npx wrangler d1 migrations list overhaul-team-db --remote --config deployment/production.wrangler.reference.json
npx wrangler d1 migrations apply overhaul-team-db --remote --config deployment/production.wrangler.reference.json
npx wrangler deploy --config release/wrangler.json
```

6. Verify sign-in, project isolation, summary parity, file flows, and reports in production. Capture live metrics and record the new Worker version. Existing open tabs need a reload to receive the slower polling interval. Compare 24-hour usage with a comparable working day before claiming acceptance.

## Rollback

The pre-change active production Worker version was `440e0272-0d4a-4a20-aa41-ef0d2da280e1`; recheck the active version immediately before actual rollout because production may change independently. Worker rollback is:

```sh
npx wrangler rollback 440e0272-0d4a-4a20-aa41-ef0d2da280e1 --config deployment/production.wrangler.reference.json
```

Migration 0007 is additive. Leave its indexes and attachment table in place when rolling back the Worker; this preserves uploaded files and metadata and the old API ignores them. R2 objects are not deleted by a Worker rollback. A database restore is a separate recovery action and would discard writes made after the backup; do not restore D1 merely to reverse this additive release.

The snapshot restore and additive migration were rehearsed locally. A production Worker rollback was not executed, and a remote D1 restore was not rehearsed while the quota was exhausted.

## Plan tracker

Completed: branch; backup and isolated restore verification; seven-day query baseline; schema/index audit; query optimization; summary endpoint and cache; existing production R2 binding retained and isolated validation bucket created; authenticated attachment UI/API; role and project isolation tests; local 10-engineer workload; before/after local engine measurements; release/rollback instructions.

Blocked: historical API error-rate baseline; remote staging migration and authenticated smoke/workload tests; production deployment; production acceptance measurements; remote rollback rehearsal. The quota is account-wide, so creating another D1 database does not bypass it.
