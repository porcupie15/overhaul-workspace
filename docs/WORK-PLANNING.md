# Daily work planning, full parts catalogue and site access

This release adds a persistent Notes workspace and retains the existing meeting records under a separate Meetings tab. The page is named **Note and Meeting**. Only the local preview has been migrated and rebuilt; production has not changed.

## Requested navigation and site controls

- Administration can rename sites and delete **empty** sites. Sites containing any project, including a project in Recently deleted, cannot be deleted. Unassigned projects is protected. Empty-site deletion is reversible from Deleted sites; it does not erase files or projects.
- Engineer and customer account forms select All sites or individual sites first, then all or individual projects within those sites. Individual project sharing and engineer machine restrictions still apply. Existing accounts retain their previous access because the new site dimension defaults to All sites. Narrowing a site assignment applies to current engineer sessions on their next request; company permission changes invalidate company sessions.
- The standalone Attachments page is removed from navigation. Previously uploaded files, metadata and authenticated storage APIs are retained. No user files were deleted.
- Original imports is in the Administration navigation group, with a project selected. Authorized project users retrieve scoped catalogue records through Note and Meeting without needing to download original files.

## Task planning and progress

Each engineer creates their own machine-scoped tasks, setting the planned start and number of calendar days. Plans must fit inside the service project. The UI asks engineers to create the full plan on day one; later additions are allowed and visibly marked. Task changes preserve the original planned start/duration and append previous/new values to plan history.

As clarified by the user, **no edit penalty is applied**. Current planned days define a task's weight. A four-day task at 25% actual progress earns one point out of four. The current plan calculation is total earned points divided by total current planned days. Published machine and overall scores retain the highest achieved percentage: adding, changing or deleting a task never lowers an achieved score. When those values differ, the page explicitly shows the current plan calculation alongside the retained score. A score that reached 100% remains at 100% even if additional work is added. Actual percentages are entered by the engineer; they are not inferred from checklist quantities or certified as machine acceptance.

Expected progress uses elapsed calendar days divided by planned days, capped at 100%. Planned and actual timeline bars use different colors. The actual timeline extends past the planned bar when work overruns its planned duration; overdue actual work is orange. Reaching 100% records a completion date. A task cannot be reopened by reducing its progress: new reports must be at least the latest recorded percentage and no more than 100%, including same-day updates. Daily progress reports preserve dates; an earlier day cannot overwrite a later report. Same-day updates can retain or increase that day's percentage.

Engineers edit only their own tasks and daily entries; Administration can manage all authorized tasks. Machine and project scope is checked for every request. Version checks prevent stale progress or plan changes from silently overwriting newer data.

## Comments, recommendations and photos

Notes can show all authorized machines or one machine. Each task has its own checklist row containing its plan/actual progress, issue comments, recommended parts and photos. Each engineer can record a separate daily entry per task/date. Existing machine-only records remain in a General machine notes row; they are not reassigned to a task. Assigned customers see external comments, shared photos and project progress; internal comments, author identifiers and plan-change history are excluded from customer responses. Meetings retain the earlier sharing rules; restricted engineers still cannot read project-wide meetings.

Spare-parts recommendations are created from the complete project catalogue. A recommendation contains the material, description, machine, quantity and recommendation reason. Customers and Administration can set exactly **Requested**, **Ordered** or **Delivered**. Engineers see the status but cannot change it. Status updates are audited and use version checks. Customer status updates remain possible after engineering work is finished, while task and daily-note editing requires an active project.

Daily notes accept up to eight JPEG/PNG/WebP photos. The browser resizes them; the API enforces a 2 MB limit, image signatures, project/machine access and author/Administration edit rights. Photos start internal and can be explicitly shared with the customer. Retrieval always checks current access. Project purge queues their R2 objects for cleanup before removing related database records.

## Full source-part retention

Workbook parsing now returns both the ordered checklist and the complete catalogue. Only rows with an Order no. become checklist records. All material rows, including unordered parts, are retained for recommendation searches with machine, category, source file and source row. Catalogue import is batched and idempotent by source identity; it does not change checklist quantities or progress. Original XLSX files remain in private R2 storage.

Migration 0009 backfills catalogue records from existing checklist rows. Previously discarded unordered rows cannot be reconstructed from the checklist alone. Administration must re-upload the original workbook in Original imports to index those older unordered rows. New project imports and added machine exports index the complete catalogue automatically. The catalogue is limited to 25,000 records per project and search results to 40 per request; search accepts any literal substring across material, description, machine, category and original source metadata. It updates while typing and also supports Enter/Search.

## Verification and rollout

- 134 API integration requests test site scope/revocation, empty-site deletion, task ownership, optimistic conflicts, weighted points, plan history, late completion, comment privacy, image permissions, unordered catalogue records, the three procurement statuses and full purge cleanup.
- The workbook fixture now checks that unordered material rows remain in the catalogue while staying out of the checklist.
- The local Cloudflare workerd/D1/R2 workload also creates ten engineer plans and records progress concurrently; their combined four-day tasks at 25% earn 10 of 40 points.
- Existing API, access, offline, language, workbook and report suites pass, as do TypeScript and the production build. Browser verification covered both account types' site-first choices, navigation changes, the new work page, Meetings, unordered-part search, score/late bars and customer-status options.
- The local database was exported before migration. The local preview contains clearly labeled synthetic tasks and recommendations, including an unordered demonstration part `099999`.

Apply migrations **0009, 0010, 0011 and 0012** after 0007 and 0008 before publishing the matching Worker. Do not deploy this build against a database lacking any of these migrations. Review site-access preservation, internal/customer redaction, work photos and procurement changes in staging first. Migration 0010 rebuilds daily entry/photo tables to support task-specific notes, preserving IDs, metadata, visibility and file keys. It retains deleted tasks as soft-deleted records and adds achieved-score history. Rolling back the Worker should retain the new tables and R2 objects; do not drop customer or engineering records to revert the UI.

## Task deletion and dashboard

Task authors and Administration can delete tasks. Deletion removes the active row, increments its version and creates an audit event. Progress reports, comments, recommendations, photos and plan history remain stored. A deleted task rejects subsequent plan/progress changes. Historical dates before deletion still include the task. Project purge removes all related records and queues photo cleanup.

Team overview shows a machine task progress card for administrators, engineers and customers, combining the authorized engineers' task scores for each machine. Machines with no plan are clearly labeled. This is separate from checklist completion and replacement checks. Task changes bump the project revision to invalidate the shared dashboard cache and notify other open views. Customers receive aggregate numbers without private comments, task owners or internal history.

The photo upload now uses an explicit Add photos button in each machine/task row, including the All machines view. A saved daily entry is created automatically before the upload if needed. The native file picker opens directly from the button; no machine-selection prerequisite is hidden behind a disabled input.

Existing downward progress corrections remain in the audit data; displayed actual progress uses the highest percentage achieved by the selected report date. New saves cannot fall below any prior achievement.

## Catalogue search and issues

Recommendation searches cover all authorized machines in the selected project; a task row does not silently filter the source catalogue to its task machine. The chosen part retains its source-machine label, while the recommendation belongs to the receiving task/machine. Machine restrictions, removed-machine filters and project access still apply.

The Parts issues picker uses the same complete server catalogue, including rows without an order number. An issue may reference either a checklist part or a catalogue-only part. Migration 0011 preserves existing issues, adds separate foreign-key references for the two source types and retains the review/modified indexes. Catalogue-only issues participate in approval notifications, dashboard counts, private/shared photos and report issue history without adding a checklist row or changing replacement metrics. Related-part metadata returned to customers excludes source-file details and internal comments.

Existing imports made before complete-catalogue indexing still require the original workbook to be indexed in Original imports once. Newly imported machine files index all material rows automatically. Search results remain bounded to 40; a partial material number or description narrows the complete catalogue before that limit is applied.

## Timeline, navigation, photos and shared checklist comments

All roles can open Timeline from Team/Customer overview or the sidebar. Tasks from authorized machines and Administration comments are sorted by local project date/time. Administration can add and edit timestamped comments for SKU changes, ramp up, production and milestones, choosing customer visibility. Timeline comments can annotate finished projects. Internal comments are excluded from customer responses. The same authorized issues appear below the event list with navigation to Parts issues; recommendations appear last, with explicit pagination so records beyond the first 100 remain accessible. Dashboard machine cards open Note and Meeting filtered to that machine, including machines without a task plan.

Recommendation search accepts part names/descriptions as well as numbers. Choosing a result clears the search and results for the next search, while retaining the selected recommendation draft.

Daily-photo deletion is reversible. Authors and Administration can delete/restore photos while the project is active; customers cannot. Deleted photos disappear from normal galleries and customer retrieval immediately, but their private file remains available for Restore. Deleted-photo controls are limited to the author/Administration. Project purge includes their objects. Migration 0012 adds the deletion timestamp and timeline comment table.

Checklist work comments have an explicit Share work comment with customer checkbox, defaulting to off. The sharing flag persists through offline saves and conflict review. Only explicitly shared comments appear in customer checklist responses, XLSX and PDF reports. Internal work records and replacement explanations remain private.

Replacement quantity mismatches now require a listed reason; Other requires nonblank explanatory text. The form, API and device queue enforce this. Existing records remain readable, but saving a mismatch requires completing its reason. This replaces the earlier optional explanation workflow.
