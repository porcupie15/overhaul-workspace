# Read budget and search preservation

This release is prepared locally; these measurements do not establish production usage. Production must receive migration 0013 and its matching Worker together, after staging and backup checks.

## What changed

- The UI requests a view-specific project snapshot. Overview, notes and timeline do not transfer the full checklist. Reports explicitly request the complete authorized snapshot.
- Checklist pages use rowid cursors, 50 records per page, server-side machine/category/status/replacement filters and literal name/number/order search. Filtered pages do not run full COUNT queries. Machine/category choices and whole-project totals come from compact read models.
- Part, issue and engineering-activity totals are maintained by SQLite triggers in the same transaction as each change. A cold dashboard reads groups instead of scanning every part or historic audit event. Machine lists use these groups too.
- Issue detail assembly first loads actual issue references and then looks up their part IDs. It no longer materializes the complete checklist/catalogue UNION view just to discover that there are no matching issues.
- FTS5 trigram indexes drive name/number substring results for searches of at least three Unicode characters. Each document carries a project marker, so old projects do not have to be traversed to find the current project's matches. Rowid-ordered results avoid a full material-number sort. Literal INSTR validation preserves punctuation semantics.
- One- and two-character searches remain supported. They use a project-scoped literal search, not a minimum-length rejection. These queries can still scan a large project, especially for a term with no results. Result pages and short-lived scoped caches limit repeated work; this is not a guarantee that every possible search fits a Free allowance.
- Recommendations and Part issues search the complete imported catalogue, including unordered rows. Both have Load more matching parts. Selecting a recommendation clears the search box without losing the selected draft. The checklist retains its ordered-part scope.
- Polling pauses while hidden or offline, immediately revalidates on return, and never overlaps slow requests. An open project checks its revision every 30 seconds and only reloads changed data. Portfolio/notification refreshes happen every two minutes while a project is open. Unchanged portfolio state is reused. Presence authorization checks are batched and repeated project checks are memoized only within the current request.
- The dashboard links to the complete checklist rather than transferring all outstanding part actions. Offline edits retain their device preview on loaded rows; dashboard totals remain the last shared totals until synchronization. Conflict review fetches the selected record rather than a complete checklist.
- Responses include X-D1-Rows-Read, X-D1-Rows-Written and X-D1-Queries. Optional READ_METRICS=1 logs only route categories, status and counters, without bind values or personal data. Current authentication and authorization still run before any cached data is used.

## Evidence

Final local counters, 9 November 2026:

| Test | Measured result |
|---|---:|
| Short original request pattern | 377,130 rows read |
| Current dashboard/revision UI pattern | 279 rows read (99.926% reduction) |
| Accelerated 480-minute trace, 42,096 requests | 2,268,271 rows read (45.37% of a 5-million allowance) |
| Same trace, writes | 35,062 rows written |
| Same trace, local p95 response time | 361.67 ms |
| Cold catalogue exact-number search, 25,000 records | 6 rows read, including authorization |
| Cold catalogue name search returning 40 matches | 125 rows read |
| Cold two-character search with no matches | 50,004 rows read |

The short test and eight-hour trace have different data and request mixes; do not compare their raw totals as like-for-like results. The 480-minute trace represents an eight-hour working day, not 24 hours of continuous foreground activity. Fixture creation, import/backfill, exports, uploads, account-wide traffic from other databases and repeated unique short misses require additional budget.

See LOCAL-WORKLOAD-RESULTS.json for the original-versus-current short workload, and READ-BUDGET-RESULTS.json for the accelerated eight-hour request trace and cold search probes. The latter includes real D1 engine counters from the local Cloudflare emulator, cache eviction each simulated minute, presence traffic, multiple roles, saves, tasks and issues. It is not an eight-hour real-time soak, Internet latency test or billed Cloudflare result.

The regression suite checks populated-schema backfill, transaction rollback, unchanged business data, cursor completeness, short/name/number/punctuation/Thai searches, unordered catalogue rows, permissions, optimistic conflicts and hidden/offline polling. Existing photo, upload, report, task, access and Excel-import suites remain required.

## Rollout and limits

FTS indexes and read models add storage and writes. Initial backfill/import costs are excluded from steady-state workload totals. Rehearse against a fresh production backup locally, measure backfill work, and check both remaining read and write allowances before applying it remotely. Free D1 is account-wide: other databases and staging also consume the allowance. Do not switch to a paid plan without authorization.

The historical Worker predates these triggers and may mistake trigger-inclusive D1 changes counts for optimistic conflicts. Do not roll back to it after migration 0013. Stage the matching Worker and test a schema-compatible recovery/forward-fix path before production. Never restore an old database simply to reverse a UI change and discard new user writes.

References: [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 indexing and substring search](https://developers.cloudflare.com/d1/best-practices/use-indexes/).

Rerun:

```sh
node tools/test.mjs
node tools/workload-local.mjs
node tools/read-budget-local.mjs
```

Set PYTHON to a working Python executable on Windows for the portable Excel import check. READ_BUDGET_MINUTES=1 runs a quick diagnostic trace; the default is 480 simulated minutes. Diagnostic Worker routes exist only in tools/workload-worker.mjs and are never deployed.
