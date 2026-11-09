# Sites, machine history and required replacement reasons

The workspace now starts with sites (for example, Singha Banglen). Each site has two views:

- **Projects:** create a dated service visit, import the included machines and build its checklist. Year/month filters match any service visit overlapping that period. Existing imports, notes, reports and project permissions remain available.
- **Machines:** choose a machine ID, then review its saved part records across service visits. Filter by service year/month and exact material number, including leading zeros. History is paginated. Zero means a recorded quantity of zero; an empty quantity means no replacement entry was recorded. Each row links to the original project. Duplicate material numbers remain separate records with their order positions and project identity.

Administration can create or rename sites and change a project's site in Project settings. Existing projects are backfilled into **Unassigned projects** by migration 0008. Engineers and customers only see sites and visits they can already access; site membership never grants project access. Customer history excludes internal replacement reasons, comments, usernames and unshared data. Removed-machine records and deleted projects follow the same visibility rules as ordinary project views.

The visible **Team Lead** role is renamed **Administration**. The internal `team_lead` key, admin username, passwords, sessions and permissions stay compatible.

When Qty replaced is above or below Qty ordered, leaving the quantity field or saving opens a required explanation dialog. Reasons include customer spare stock, reuse of an existing customer part, extra worn/damaged parts, unavailable parts, unnecessary replacement, partial work and Other. A reason is required before saving any mismatch; selecting Other also requires an explanation. Back to part closes the prompt to adjust the entry and does not save it. This supersedes the earlier optional-reason workflow. Explanations persist through offline saves, appear in authorized machine history and internal Excel/PDF exception reports, and clear when quantities match or the replacement quantity is unrecorded.

## Validation

`tests/sites-history.mjs` covers populated-database migration, site naming and optimistic rename conflicts, project site assignment, overlapping service-period filters, exact material matching, stable pagination, cross-site/project/machine isolation, customer redaction, required explanations, offline persistence, report privacy and removed machines. It adds 50 integration requests. Existing suites, TypeScript and the production build also pass.

The local preview includes clearly labeled synthetic Singha Banglen projects for 2024, 2025 and 2026, using K123456, K234567 and K345678. K123456 / material 000123 illustrates recorded replacement quantities 2, 0 and 2 over the three years. These are not actual customer maintenance records. The earlier local feature-tour project is preserved under Unassigned projects.

Only the local preview has been migrated. Before deploying the updated branch, apply **both pending migrations 0007 and 0008**, complete staging checks, then publish the matching Worker build. Keep the existing production R2 binding. See OPTIMIZATION-RELEASE.md for backup and rollout instructions.

Migration 0008 is additive and preserves existing records. SQLite does not support adding a non-null-default foreign key to a populated table, so `site_id` is a nullable reference and existing rows are backfilled. Readers treat NULL as Unassigned projects, preserving visibility if an older Worker inserts a project after rollback. Do not drop sites or their data to roll back the Worker.
