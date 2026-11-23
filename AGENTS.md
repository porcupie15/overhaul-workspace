# Production database rule

The user explicitly requires Turso only for production. Never deploy a D1 application bundle or set DATABASE_PROVIDER=d1 on overhaul-team-k. Production configuration must contain DATABASE_PROVIDER=turso and must not contain a D1 binding. Verify the live /api/meta X-Database-Provider header is turso after every deploy. Keep the existing D1 database solely as a historical backup; do not write user data into it.

Canonical source is this checkout, including lib/database.mjs and lib/turso-database.mjs. Legacy prepared D1 releases are retired and must never be deployed. Old outputs/turso-migration is a reference; merge future changes here. Never replace current application code with an old prepared bundle. Local SQLite/D1 emulation is permitted for isolated tests only.
