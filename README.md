# Overhaul Workspace

Source for the Overhaul Workspace service application. The current source baseline is **2026.11.28.2**, matching the application modules and assets shipped to the live website.

- [Live application](https://overhaul-team-k.gspd-fluk13.workers.dev/)
- [Live version metadata](https://overhaul-team-k.gspd-fluk13.workers.dev/api/meta)
- [Release record](docs/LATEST-RELEASE.json)
- [Company installation and transition guide](docs/COMPANY-HANDOVER.md)

## Runtime and data

Production: Cloudflare Workers, **Turso only**, R2 for files. `deployment/production.wrangler.reference.json` is the Turso-only reference. Keep existing Worker secrets; never deploy a D1 production binding. Local SQLite/D1 emulation is test-only and never replaces Turso data.

The browser calls the authenticated API; project, machine, account and customer-company permissions are enforced server-side. GitHub stores code, not project rows, photos, passwords or recovery codes. The GitHub Actions workflow checks the source and does not publish automatically.

## Latest release

Release 2026.11.28.2 includes compact, equal-scale progress displays, consistent responsive controls, project and machine search, a bilingual interactive CF-01/CF-02 guide, scoped work routing and closeout review, operational-machine filtering, and corrections to report privacy, cutoff history and dashboard calculations.

This repository contains code and instructional assets, not access to the operational database or production secrets. The reference website contains constructed service scenarios; its records are not field-performance evidence. Local checks do not constitute company UAT.

## Features

- Sites, visits and machine history; ordered checklist and full catalogue; source workbook retention.
- Replacement quantities with blank/zero distinction, variance explanations and device retry/conflict handling.
- Linked issue submission, Lead review, internal/customer publication controls and contextual files.
- Plans, progress, dated daily reports, customer-safe handover reports and permitted carryover with due dates.
- Project-scoped My Actions / Project updates with CF-01 and CF-02 guidance; account-bound handover, routing and closeout checks.
- Manpower Plan for Lead and My Shift Schedule for Engineer, protected by project/machine scope and assignment ownership. No Customer access.
- Responsive UI, collapsible navigation, English/Thai labels, printable PDF and Excel exports.

## Guided workflow policy

Guided workflow is always enabled. Existing records receive an additive upgrade, and attempts to disable the workflow are rejected. Administration can use a password-confirmed closeout exception with a required reason and audit history. Customer delivery remains separate from Engineer installation. Formal machine acceptance under the Service SOP remains a human decision.

No preview host or fixed project UUID is required by production features. Optional `?visit=<uuid>` opens a selected visit after authentication and normal authorization.

## Setup and validation

Node >=22.13 (Node 24 recommended), npm, and Python 3 for XLSX validation.

```
npm ci
node tools/init-local.mjs
npx wrangler d1 migrations apply site-creator-d1 --local --config wrangler.local.json
npm run dev
```

Set fresh synthetic accounts using the Local setup key. Do not use test passwords in production.

```
node tools/test.mjs
npx tsc --noEmit
npm run build
```

Set `PYTHON` to an installed interpreter if `python` is unavailable. Tests use isolated SQLite/files and synthetic accounts; they do not prove real-user acceptance or field performance. Test reports live under ignored `.sites-runtime`.

`drizzle/0000` through `0015` are the ordered SQL migrations. The additive `lib/guided-schema.mjs` upgrade initializes the new workflow column/table and Manpower table on a populated existing database, without replacing records. Existing earlier schema must already be present; `/api/meta` returns version, provider header and schema readiness.

## Release and recovery

Build first, then prepare a release using `node tools/package-turso-production.mjs <unique-release-name>`. The checked-in production reference identifies the existing deployment; review or replace it before targeting another account. Never reuse existing account settings for a new company installation. Review the generated config: `DATABASE_PROVIDER=turso`, no D1 bindings, existing R2 bucket and `keep_vars=true`. Deploy only the prepared Turso release. Keep the prior Cloudflare version and code commit as rollback references. Secret values are neither exported nor stored in this repository.

Rolling back Worker code does not restore database rows or files. Schema changes in this release are additive. Local fixtures and historical prepared D1 bundles are never a production deployment target. See the release record in the owner's workspace for prior/current Cloudflare IDs and validation evidence.

## Patch 2026.11.23.1

Manpower roster authorization uses a bounded query count instead of a site lookup per engineer, avoiding the Worker subrequest ceiling for larger teams. Project, page and site navigation are represented in the URL so refresh restores the same screen with normal role/scope checks. A failed initial Manpower read offers retry instead of an indefinite loading message. Tests cover 92 restricted-site accounts and browser refresh for all three roles.

## Patch 2026.11.23.2

Thai UI uses self-hosted IBM Plex Sans Thai (400/500/600/700), with the upstream OFL license and source manifest under `public/fonts/ibm-plex-sans-thai`. Thai headings use normal letter spacing and additional line height for Thai marks. English typography is retained. Manpower, role workflow, dashboard, recovery and reporting copy have additional Thai translations; stored machine codes, engineer names and handover data remain unchanged. Browser checks cover all three roles, desktop/mobile, font loading, language switching and refresh persistence using synthetic preview data.
