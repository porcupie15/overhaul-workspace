# Krones | Overhaul Workspace — editable source

This is the original application source from the project workspace, not a decompiled Cloudflare Worker. The source retains the existing application features. Production has not been changed by this export.

The application uses React and Next.js App Router conventions, built with **Vinext + Vite** for the Cloudflare Workers runtime. The API imports `cloudflare:workers`; plain `next dev` or `next start` is not the supported runtime for this checkout.

## Quick start

Use Node.js 24 LTS, npm and Git. Python 3 is needed only for the optional XLSX import test. The original package declares Node >=22.13.0; the handoff is tested with Node 24.

```sh
npm ci
node tools/init-local.mjs
npx wrangler d1 migrations apply site-creator-d1 --local --config wrangler.local.json --persist-to .wrangler/state
npm run dev
```

Open the loopback URL printed by the development server, normally `http://localhost:5173`. `tools/init-local.mjs` creates a local random owner setup key in ignored `.dev.vars`; it never replaces an existing file. Read that file locally and use the key on the first-run setup screen. Set three distinct role passwords. Team Lead username is `admin`. Create engineer accounts and customer company accounts through Access & passwords.

Local D1 and R2 storage are emulated under ignored `.wrangler/state`. These commands do not read or migrate the production database. Role passwords, account records, project data, uploaded workbooks and photos are not included in this source package. A fresh checkout starts with an empty local database.

## Source map

| Path | Purpose |
| --- | --- |
| `app/page.tsx` | Main workspace, checklist, dashboards, forms and administration |
| `app/layout.tsx`, `app/*.css` | Root layout, styling and responsive UI |
| `components/` | Language switch and reusable UI components |
| `app/api/[...path]/route.ts` | Catch-all API route |
| `lib/server.mjs` | Authentication, permissions, project and record APIs |
| `lib/domain.mjs`, `lib/access.mjs` | Validation, summaries, redaction and project/machine scope |
| `lib/files.mjs`, `lib/photos.mjs` | XLSX import/export and photo preparation |
| `lib/report.mjs`, `lib/print-report.mjs` | Final Excel and short printable PDF report generation |
| `lib/offline.mjs`, `lib/thai.mjs` | Device-save queue and Thai interface text |
| `db/`, `drizzle/` | Original Drizzle definitions and all seven SQL migrations |
| `worker/`, `vite.config.ts`, `scripts/` | Cloudflare entrypoint and original build integrations |
| `public/` | Existing logo, favicon and printable-report launcher |
| `tests/` | Synthetic API, access, import, report, language and offline tests |
| `deployment/` | Production configuration reference and a development deployment template |
| `docs/SOURCE-PROVENANCE.json` | Original workspace, source-file hashes and exclusions |

The original `package.json`, `package-lock.json`, application files and tests are preserved. The old starter README is retained at `docs/ORIGINAL-STARTER-README.md`; this README describes the actual application and the supported handoff workflow.

## Features retained

- Password-based Team Lead, engineer and customer roles; individual engineer passwords, company passwords and admin recovery codes.
- Project and machine access assignments, repeat service visits, online session status, project editing and reversible machine removal/restoration.
- Multi-file XLSX import, ordered-part filtering, protected source fields, machine/category/search/replacement filters and original-file backup uploads.
- Replacement quantities, automatic owner/date recording, new onsite parts and optimistic version checks.
- Part issues, severity criteria, Team Lead approval, separate customer comments, per-photo sharing and multi-photo galleries.
- Internal/shared daily notes and distinct Team Lead/customer progress and quality views.
- Offline saves for existing checklist parts with retry/conflict handling. New records, photos, notes and administration still require a connection; full offline cold-start is not implemented.
- English/Thai UI, final Excel, short printable PDF reports and recoverable project deletion.

## Checks and production build

```sh
node tools/test.mjs
npm run build
npx tsc --noEmit
```

`tools/test.mjs` runs the original synthetic test suites and a portable equivalent of the original XLSX test. Set `PYTHON` to a Python executable path if it is not on PATH. The original `tests/import.mjs` retains its historical Windows-specific Python path; use the portable runner on other computers. Test-created files remain in ignored `.sites-runtime`.

`npm run build` creates generated `dist/client` and `dist/server` outputs. It does not deploy. `npm start` runs the built Worker locally using the original start script. Dependencies and generated builds are deliberately excluded from this handoff; recreate them with `npm ci` and the build command.

## Database schema

Apply the existing `drizzle/0000` through `0006` SQL migrations in order. They are the authoritative schema used by the application's raw SQL API. `docs/EFFECTIVE-DATABASE-SCHEMA.sql` provides the resulting tables and indexes without data.

The original `db/schema.ts` and Drizzle metadata do not yet describe every column added by migrations 0003–0006. They are preserved as original source. Do **not** generate a new migration with `db:generate` until those definitions and metadata have been reconciled with the effective schema. Existing migrations and the app's SQL-based operation are retained unchanged.

## Environment variables and bindings

| Name | Kind | Purpose |
| --- | --- | --- |
| `DB` | D1 binding | Shared application database |
| `BUCKET` | R2 binding | Photos and original XLSX backups |
| `BOOTSTRAP_TOKEN` | Worker secret/local variable | One-time first-run owner setup key; no value is included |
| `CLOUDFLARE_API_TOKEN` | Optional CLI/CI secret | Deployment authentication, or use `wrangler login` |
| `CLOUDFLARE_ACCOUNT_ID` | Optional CLI/CI setting | Target account |
| `PYTHON` | Optional test setting | Python executable for the portable import test |
| `CONNECTORS` | Optional service binding | Original Sites connector-preview scaffolding; not used by the overhaul app |

Original tooling also recognizes `SITES_RUNTIME_ROOT`, `SITES_MANAGED_LINUX_CONTAINER`, `SITES_INSTALL_REPORT_PATH`, `SITES_BUILD_TIMEOUT`, `SITES_BUILD_KILL_AFTER`, `WRANGLER_SEND_METRICS`, `WRANGLER_WRITE_LOGS`, `WRANGLER_LOG_PATH`, `WRANGLER_REGISTRY_PATH`, `MINIFLARE_REGISTRY_PATH`, `CLOUDFLARE_CF_FETCH_ENABLED`, `CODEX_SANDBOX` and standard npm/toolchain variables. They are optional development settings, not missing application credentials. See `scripts/` for defaults.

## Deployment — use a separate environment first

`deployment/production.wrangler.reference.json` records the configuration used for the existing `overhaul-team-k` Worker, D1 binding and R2 binding. Account/database IDs and resource names are configuration identifiers, not credentials. It is a **reference**, not the default deployment target. The retained `.openai/hosting.json` is historical Sites metadata and is not the current Cloudflare publishing route.

1. Authenticate to Cloudflare on your own computer using `npx wrangler login`, or configure a scoped CI token as a secret.
2. Create a separate development Worker, D1 database and R2 bucket.
3. Copy `deployment/wrangler.example.json` to ignored `deployment/wrangler.deploy.json`; fill in the development identifiers. Keep a Worker name distinct from production.
4. Apply migrations to the **development** database using that configuration.
5. Build and prepare a release locally:

   ```sh
   npm run build
   node tools/prepare-release.mjs --config deployment/wrangler.deploy.json
   ```

6. Review the printed target and `release/wrangler.json`. Set a new bootstrap secret using the interactive Wrangler secret command. Only deploy after reviewing the target:

   ```sh
   npx wrangler secret put BOOTSTRAP_TOKEN --config release/wrangler.json
   npx wrangler deploy --config release/wrangler.json
   ```

Release preparation never publishes. It refuses the recorded production Worker name and production database ID unless explicitly given `--allow-production-config`. Do not use that override for routine development. Existing production secrets are not recoverable from source and have not been exported. Existing D1/R2 data remains in Cloudflare; moving data is a separate, authorized backup/migration task.

## GitHub and Codex

This handoff is suitable for a private GitHub repository. The included Git bundle contains one complete reviewed source snapshot, including files that were still uncommitted in the original workspace. Earlier original Git history is not included in order to avoid publishing unreviewed historical content.

The ZIP includes a ready-to-use local Git repository. Alternatively, reconstruct it from the separate bundle:

```sh
git clone /path/to/overhaul-workspace.git.bundle overhaul-workspace
cd overhaul-workspace
```

After installing and signing into GitHub CLI on your computer, run from this repository:

```sh
gh auth login
gh repo create overhaul-workspace --private --source . --remote origin --push
```

If that name already exists, choose a different private repository name. Verify the repository is private before granting access or adding collaborators. You can then select it in Codex's repository connection flow. No credentials should be pasted into chat or committed. The included GitHub Actions workflow runs tests and builds only; it does not deploy or contain Cloudflare secrets.

## What this package is not

It is not a database backup, an export of passwords or recovery codes, or an upload archive. It does not include customer files, project rows, photographs, simulation datasets, local authentication sessions, `node_modules`, build caches, or the original `.git` authentication/configuration state. Existing brand assets are included as found; this handoff does not grant trademark rights or relicense third-party code. Preserve the bundled license notices.
