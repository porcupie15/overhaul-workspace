# Daily work planning, full parts catalogue and site access

This release adds a persistent Notes workspace and retains the existing meeting records under a separate Meetings tab. The page is named **Note and Meeting**. Only the local preview has been migrated and rebuilt; production has not changed.

## Requested navigation and site controls

- Administration can rename sites and delete **empty** sites. Sites containing any project, including a project in Recently deleted, cannot be deleted. Unassigned projects is protected. Empty-site deletion is reversible from Deleted sites; it does not erase files or projects.
- Engineer and customer account forms select All sites or individual sites first, then all or individual projects within those sites. Individual project sharing and engineer machine restrictions still apply. Existing accounts retain their previous access because the new site dimension defaults to All sites. Narrowing a site assignment applies to current engineer sessions on their next request; company permission changes invalidate company sessions.
- The standalone Attachments page is removed from navigation. Previously uploaded files, metadata and authenticated storage APIs are retained. No user files were deleted.
- Original imports is in the Administration navigation group, with a project selected. Authorized project users retrieve scoped catalogue records through Note and Meeting without needing to download original files.

## Task planning and progress

Each engineer creates their own machine-scoped tasks, setting the planned start and number of calendar days. Plans must fit inside the service project. The UI asks engineers to create the full plan on day one; later additions are allowed and visibly marked. Task changes preserve the original planned start/duration and append previous/new values to plan history.

As clarified by the user, **no edit penalty is applied**. Current planned days define a task's weight. A four-day task at 25% actual progress earns one point out of four. Overall progress is total earned points divided by total current planned days. Actual percentages are entered by the engineer; they are not inferred from checklist quantities or certified as machine acceptance.

Expected progress uses elapsed calendar days divided by planned days, capped at 100%. Planned and actual timeline bars use different colors. The actual timeline extends past the planned bar when work overruns its planned duration; overdue actual work is orange. Reaching 100% records a completion date. Reopening a task clears its current completion date. Daily progress reports preserve dates; an earlier day cannot overwrite a later report. Same-day corrections replace that day's reported percentage.

Engineers edit only their own tasks and daily entries; Administration can manage all authorized tasks. Machine and project scope is checked for every request. Version checks prevent stale progress or plan changes from silently overwriting newer data.

## Comments, recommendations and photos

Notes can show all authorized machines or one machine. Each engineer has one daily entry per machine/date with separate internal and external comments. Assigned customers see external comments, shared photos and project progress; internal comments, author identifiers and plan-change history are excluded from customer responses. Meetings retain the earlier sharing rules; restricted engineers still cannot read project-wide meetings.

Spare-parts recommendations are created from the complete project catalogue. A recommendation contains the material, description, machine, quantity and recommendation reason. Customers and Administration can set exactly **Requested**, **Ordered** or **Delivered**. Engineers see the status but cannot change it. Status updates are audited and use version checks. Customer status updates remain possible after engineering work is finished, while task and daily-note editing requires an active project.

Daily notes accept up to eight JPEG/PNG/WebP photos. The browser resizes them; the API enforces a 2 MB limit, image signatures, project/machine access and author/Administration edit rights. Photos start internal and can be explicitly shared with the customer. Retrieval always checks current access. Project purge queues their R2 objects for cleanup before removing related database records.

## Full source-part retention

Workbook parsing now returns both the ordered checklist and the complete catalogue. Only rows with an Order no. become checklist records. All material rows, including unordered parts, are retained for recommendation searches with machine, category, source file and source row. Catalogue import is batched and idempotent by source identity; it does not change checklist quantities or progress. Original XLSX files remain in private R2 storage.

Migration 0009 backfills catalogue records from existing checklist rows. Previously discarded unordered rows cannot be reconstructed from the checklist alone. Administration must re-upload the original workbook in Original imports to index those older unordered rows. New project imports and added machine exports index the complete catalogue automatically. The catalogue is limited to 25,000 records per project and search results to 40 per request; use material or description searches to narrow results.

## Verification and rollout

- 59 new API integration requests test site scope/revocation, empty-site deletion, task ownership, optimistic conflicts, weighted points, plan history, late completion, comment privacy, image permissions, unordered catalogue records, the three procurement statuses and full purge cleanup.
- The workbook fixture now checks that unordered material rows remain in the catalogue while staying out of the checklist.
- The local Cloudflare workerd/D1/R2 workload also creates ten engineer plans and records progress concurrently; their combined four-day tasks at 25% earn 10 of 40 points.
- Existing API, access, offline, language, workbook and report suites pass, as do TypeScript and the production build. Browser verification covered both account types' site-first choices, navigation changes, the new work page, Meetings, unordered-part search, score/late bars and customer-status options.
- The local database was exported before migration. The local preview contains clearly labeled synthetic tasks and recommendations, including an unordered demonstration part `099999`.

Apply migration **0009** after 0007 and 0008 before publishing the matching Worker. Do not deploy this build against a database lacking any of these migrations. Review site-access preservation, internal/customer redaction, work photos and procurement changes in staging first. The migration is additive. Rolling back the Worker should retain the new tables and R2 objects; do not drop customer or engineering records to revert the UI.
