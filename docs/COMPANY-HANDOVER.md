# Company installation and technical transition

Source baseline: **2026.11.28.2**. This repository provides the application's code, schema and verification tools. It does not include the live database, operational user accounts, uploaded workbooks, work photos or production credentials. Help screenshots illustrate constructed service scenarios and are not operational seed data.

## Empty local evaluation

Use a new directory with no previous `.wrangler` state. Install Node.js as required by `package.json` (minimum 22.13.0; Node 24 recommended), npm, and Python 3 for the XLSX tests.

```powershell
npm ci
node tools/init-local.mjs
npx wrangler d1 migrations apply site-creator-d1 --local --config wrangler.local.json
npm run dev
```

Open `http://127.0.0.1:5173`. Read the locally generated Owner setup key from `.dev.vars`, create fresh role passwords, then sign in as Administration / admin. Create approved sites, projects, engineers and customer access. Never commit `.dev.vars`, connection tokens or production passwords.

Local D1 emulation is for isolated development only. Ordered migrations create structural defaults such as Unassigned projects; they do not import the live database. Keep synthetic test fixtures separate from an operational installation.

## Company infrastructure

The existing production implementation uses Cloudflare Workers, Turso/libSQL and Cloudflare R2. Configure company-owned accounts, a company repository, new secrets, an approved domain, billing owners and recovery arrangements before deployment. The existing production configuration refers to the reference website and must not be used unchanged for a company installation.

Microsoft hosting, SQL Server/Azure SQL, Azure Blob and Microsoft Entra ID are **not** implemented target adapters in this source. Company IT must choose the architecture and complete adaptation before acceptance.

| Workstream | Main source locations | Required review |
|---|---|---|
| Runtime | `vite.config.ts`, `worker/index.ts`, `app/api/[...path]/route.ts` | Workers execution, environment bindings and the approved application host |
| Database | `lib/database.mjs`, `lib/turso-database.mjs`, `drizzle/*.sql`, SQL queries in `lib/` | Provider, data types, parameters, transactions, upserts, dates, JSON, FTS5, triggers and indexes |
| Files | `lib/attachments.mjs`, `lib/files.mjs`, `lib/work-api.mjs`, reporting modules | Storage interface, authorization, retention and restoration |
| Identity | `lib/server.mjs`, sign-in UI | Account lifecycle and role/site/project scope; Entra ID if required |
| Operations | Configuration examples and deployment tooling | Company-owned credentials, monitoring, backups, releases, rollback and support |

Changing a connection string alone does not migrate SQLite/libSQL to SQL Server. Microsoft 365 usage does not establish available Azure hosting capacity or licensing.

## Verification and acceptance

```powershell
node tools/test.mjs
npx tsc --noEmit
npm run build
```

Checks run against isolated fixtures. They support technical verification and do not constitute company UAT or field-performance evidence. Microsoft deployment and fresh installation on the company's network require separate verification.

Before operational use, record named reviewers, the release, date, result and evidence for:

- Engineer quantities, zero versus blank, variance reasons, saved work and accountable handover.
- Team Lead blocker review, ownership, next action, due date, publication and CF-01/CF-02 closeout.
- Customer access boundaries, shared requests and reports, with internal information protected.
- IT save/reload, conflicts, service failure, file access, reporting, monitoring, backup and full restoration.

Agree operating costs, maintenance ownership, support arrangements and accepted limitations. Pilot one approved service project before wider rollout. Receipt of source files and authorization for production use are separate decisions.

## References

- [Live application](https://overhaul-team-k.gspd-fluk13.workers.dev/)
- [Current release record](LATEST-RELEASE.json)
- [Microsoft SQL Database Engine](https://learn.microsoft.com/en-us/sql/database-engine/sql-database-engine)
- [Node.js on Azure App Service](https://learn.microsoft.com/en-us/azure/app-service/configure-language-nodejs)

Preserve third-party notices, font licenses and asset attribution. Repository visibility does not replace the applicable company arrangements for source and branding use.
