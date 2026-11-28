# QFD · Overhaul Workspace Local acceptance

## Production service review · 27 November 2026

This section targets the published Overhaul Workspace and its current source in `outputs/releases/20261123-workspace/app`, not the older Local Line 6 checkout. Two independent agents review live production read-only as onsite Engineer and Lead/Executive/Customer stakeholders. They are software reviewers, not participating Krones engineers. Implementation and write scenarios use isolated synthetic data; production project records are not test fixtures. Earlier local evidence below remains historical.

The target is 100 points using the same checks before/after: role-specific next action and ownership 15; reliable routing/recipient selection 15; quantity and progress meaning 15; approval/customer privacy 15; analytics/report traceability 15; visible save/sync/error states 10; laptop/mobile/keyboard usability 10; actual field-user acceptance 5. Each acceptance item needs observed evidence; untested credit is not awarded. Passing automated scenarios is not field acceptance.

| ID | Acceptance check | Status | Evidence |
|---|---|---|---|
| SR-01 / EN-02, TL-02 | Current owner and next action remain visible without expanding the full guide; queue prioritizes critical and due work deterministically. | Pass | Live review reproduced the problem. `service-review-browser.cjs` now asserts the whole action strip fits 1340x594; final rendered image inspected. Urgency/locate pagination and deterministic ties pass `onsite-service-review.mjs`. |
| SR-02 / TL-02, EN-01 | Handover recipient is selected from active accounts eligible for the exact project/machine; Customer cannot retrieve internal roster. | Pass | Scoped GET returns only eligible id/name; Customer, wrong part, wrong owner/project/site/machine denied in focused tests. Browser selects a recipient and completes the handover, including keyboard continuation. |
| SR-03 / TL-03, CU-02 | Each routing submit button states its actual effect; customer publication remains explicit and permission checked. | Pass | Route-specific labels implemented; approval/publication boundary exercised with Engineer→Lead→Customer synthetic browser scenario and existing API/privacy suite. |
| SR-04 / EN-02, CU-01 | Unrecorded replacement entries are explicit in the summary; part completion is distinct from activity progress and acceptance. | Pass | Explicit unrecorded/below/above counts and distinct Done/activity/acceptance wording. Synthetic browser and live Admin smoke confirm counts; quantities not changed. |
| SR-05 / OP-01 | Online/offline/pending sync status remains visible on desktop/mobile and failures preserve drafts. | Pass | Sync status is visible and announced. Offline queue suite passes; synthetic503 read failure shows retry and recovers. Live visibility checked. |
| SR-06 / TL-01, CU-01 | Stakeholder metrics and reports use labeled denominators/cutoffs; available exports can be traced to source records. | Pass | Snapshot-scoped UTF8 CSV with denominators, IDs, origin and as-of fields; formula/newline/quoting tests and actual browser download pass. Latest report no longer claims historical-day scope. |
| SR-07 / OP-03 | Retest changed paths at 1340x594, 1024x768 and 390px, EN/TH, keyboard and role-specific synthetic sessions. | Pass | 14 browser checks with isolated three-role contexts, EN/TH, three widths, owner picker keyboard, publication/privacy and read-error recovery. Production read-only smoke covers seven checks; no business records changed. |
| SR-08 / FIELD-01 | Real onsite Engineer, Lead and Customer complete the handoff without coaching. | Not Tested | Requires actual permissioned field participants; agents cannot replace them. |

Final acceptance for this scoped review: **95/95 software points supported; field-user acceptance 0/5 (Not Tested); 95/100 overall**. This is a defined acceptance checklist, not a reliability percentage or a user satisfaction score. No same-rubric numeric baseline was recorded; the earlier heuristic78/100 is not a comparable before score.

Evidence: all21 groups in tools/test.mjs passed; focused onsite/CSV tests, TypeScript and production build passed. Independent stakeholder rereview found no new P1/P2 in the changed code. Browser results, final screenshot, build/test logs and production smoke are under ignored .sites-runtime/service-review. Production version b90ccbb6-79be-444b-9e68-56c880807542; prior version ebb7da64-bd2b-4108-abb2-e5b16dfb8655 retained as rollback reference. Release configuration verified Turso only, no D1 binding, existing R2 and keep_vars. No schema migration or production business-record write was executed.

Residual: the baseline reviewer observed intermittent GET /api/projects500. Root's fresh read returned200; root cause was not reproduced or established. The explicit retry/failed-load state is verified, but is not proof the server-side intermittent condition is eliminated. Physical field devices, long-term analysis utility, real company Customer sessions, load/penetration testing and actual user comprehension remain outside these checks.



Source: `outputs/Overhaul_Workspace_Cooperative_Project_TH_QFD.md`. Target: isolated Line 6 training workspace on `127.0.0.1:5184`, opened through `http://127.0.0.1:5182/line6-full`. The local launcher uses Wrangler `--local` and the Line 6 state directory.

Sections 2.1–2.2, 3.2 (H1–H7), 4.1–4.5 and Appendix A supply software requirements. Sections 1, 3–3.1 and the HoQ priorities explain design decisions. Section 5 and Appendices B–D contain prior evidence, simulation or pilot materials. Section 6 and H7's user criterion require field evaluation. Quotation decisions, ERP purchasing, service pricing and manpower planning are outside this report's implementation scope (§2).

- [x] Identify the local checkout, project data and existing features.
- [x] Address gaps in order-position lookup, issue follow-up and date-based reporting.
- [x] Run local code, browser and role-permission checks and record their scope below.

| Requirement / source | Acceptance check | Status | Evidence and limits |
|---|---|---|---|
| TL-01 / H1 · §2.1.1 L68, §3.2 L233, §4.3 | Generate a daily report from saved records for one cutoff. Three issues must preserve machine, material, status, follow-up owner and next action with due date. | Pass | `tests/api.mjs` compared 15/15 values using three synthetic issues. Playwright opened the actual Lead daily report. This check measures source alignment. |
| TL-02 / H2 · L69, L234, §4.2 | Trace an issue through machine, material and order position. Lead may maintain a complete owner/action/due record. Reject partial follow-up and engineer attempts to replace the Lead's follow-up. | Pass | `IssueForm`, `issueData`, `dailyProgressDataset`; API checks invalid/valid follow-up, link and engineer tampering. Playwright verified the form fields. |
| TL-03 / H4, H6 · L70, L236, L238 | Apply user scope and separate private updates from customer publication. Revocation and pending approval must suppress shared follow-up. | Pass | `tests/api.mjs`, `tests/access.mjs`, `tests/report-photos.mjs` and `tests/enhancements.mjs`; developer fixtures cover blocked scope and private text/photos. Playwright opened all three separate role sessions. |
| EN-01 / H2 · L71, §2.2 L119–123, §4.1 | Preserve machine, leading zeros and ordered quantities in imported XLSX. Keep unordered catalogue rows outside the checklist. Look up the correct order position. | Pass | `tools/test-import-portable.mjs` (bundled Python), `tests/read-optimization.mjs`; Playwright's Engineer session found order position `010950` and the expected material via the real checklist API. |
| EN-02 / H3 · L72, L235, §4.2 | Distinguish empty quantity from 0. Reject saved variance without a reason and Done without quantity. Reopen and verify a saved zero with reason. | Pass | `tests/api.mjs`, `tests/sites-history.mjs`, `tests/offline.mjs`; Playwright opened the mobile replacement editor. |
| CU-01 / H5 · L73, L237, §4.3 | Report weighted Plan/Actual as of the chosen date, carry earlier progress forward and show the latest available update by machine. Show approved issue follow-up. | Pass | `tests/work-planning.mjs`, `tests/enhancements.mjs`, `tests/api.mjs`; Playwright opened Lead and Customer PDF previews for the same date. Daily Plan uses the current plan evaluated through the cutoff. The existing Historical day report supports earlier saved states within verified coverage. |
| CU-02 / H4, H6 · L74, L236, L238, §4.5 | Unassigned company/project/machine access is denied. Customer reports omit private work comments and unapproved issue follow-up. | Pass | `tests/api.mjs`, `tests/work-planning.mjs`, `tests/print-report.mjs`, `tests/report-photos.mjs`; customer browser preview had no private work-note label. |
| OP-01 · §2.2 L90–105, L131–145 | Load activity plan and progress per machine, dated notes and timestamps. Reject stale or invalid updates. | Pass | Existing `tests/work-planning.mjs` and `tests/api.mjs` cover task ownership, progress, notes, optimistic locking and audit stamps. |
| OP-02 · §2.2 L84–89, L110–113, §4.4 | Keep original file scope checks, machine history and an editable archive with source references; enforce scopes in aggregate views. | Pass | `tests/api.mjs`, `tests/sites-history.mjs`, `tests/report.mjs`, `tests/portfolio-dashboard.mjs`, `tests/enhancements.mjs`. Historical issue data is explicitly unavailable before recorded coverage. |
| OP-03 · §4.5 L283–300 and Appendix A | Local Lead, Engineer and Customer can open the relevant work and reporting screens without crossing role boundaries. | Pass | Playwright used the real Line 6 Lead and Customer print flows and Engineer quick edit at 390px, with no page-level horizontal overflow. API tests check bad inputs and authorization. |
| FIELD-01 / H7 field evidence · §3.2 L239, §6 | Actual users complete the handoff scenario unaided; collect baseline/timing and pilot evidence according to the report. | Not Tested | Requires authorized field participants and measurements. The local Playwright run verifies the software paths. |

Build: `npm run build` passed and only the Line 6 local preview was restarted. Follow-up uses existing issue JSON, with current and historical publication checks. Legacy records without a follow-up still open. Test fixture writes ran against in-memory databases; the live browser checks read the training project.

## Local UX and handoff verification

The existing QFD evidence above remains the prior baseline. This pass targets the full checklist, issue approval inbox, and active customer reporting path. The deployed app and existing project records are outside the test scope.

### Baseline and design decisions

- Independent UX review (Impeccable Operate) scored 25/40 on Nielsen heuristics. Lead inbox entries did not identify the source machine, material and order position. The full checklist offered Save part only. Active customer Project updates relied on the generic PDF toolbar action.
- Independent detector/browser assessment scanned `app/page.tsx` (0 static findings) and inspected rendered My Actions and Project updates. It identified 8–9 px labels and sampled muted contrast at 4.0:1 on white and 3.7:1 on the light workspace surface. Clean tabs showed no horizontal overflow and preserved keyboard focus on dialog close. Overlay-induced overflow was excluded.
- The Thai baseline test found five missing translations. Existing QFD baseline tests passed for API, work planning, printed reports and photos. The synthetic print run before the PDF layout correction produced a second page containing only the methodology note.
- Preserve prior approval/publication logic. Surface identifiers from the already joined part source in the Lead inbox, use the existing approval form and refresh stale pending entries. Link checklist-sourced issues back to their part. Customer Daily report entry preselects Daily scope. Keep project history limitations and existing audience rules.

### Test reproduction

From this Local app checkout, use a disposable D1/R2 emulation store separate from Line 6. Apply `wrangler.local.json` migrations to the disposable store with Wrangler's `d1 migrations apply DB --local --persist-to <temp>`, then serve `dist/server/wrangler.json` with `dev --local --persist-to <temp> --ip 127.0.0.1 --port 5194 --inspector-port 0 --var BOOTSTRAP_TOKEN:line6-synthetic-test-bootstrap`. The fixture tests only write to port 5194; the role launcher on 5182 is used read-only. With Playwright available, run `node tests/local-line6-handoff.cjs` (set `OVHW_PLAYWRIGHT` to the module path if required, and optionally set `OVHW_QA_PDF` to a temporary PDF path). Tests seed independent synthetic projects with a zero-quantity scenario. The main browser layout check uses Local role previews and checks document/table widths, keyboard focus, and touch target size. No customer email is sent.

### Verified scorecard

Award the listed points only when the check passes. A failed or untested row earns zero in the confirmed score. This is a Local acceptance score for the specified scenario, separate from the Impeccable heuristics score and from field evaluation. Prior API/domain evidence supplies the baseline for retained behavior. Before and after use the same criteria.

| Group and QFD source | Points | Before | After | Evidence |
| --- | ---: | --- | --- | --- |
| Engineer · EN-01/02, §4.5 | 10 | Fail | Pass | Browser: previous full checklist needed Save part then Edit part (two actions). Save & Next opens the next loaded match in one action and returns focus there on close while retaining the search. End of a loaded page uses existing pagination. |
| Team Lead · TL-02, §4.5 | 10 | Fail | Pass | Browser: source machine, material and order position appear before opening the pending item, then approval persists follow-up and Open checklist part opens the exact material record. No extra list lookup is needed for the identifiers. |
| Customer · CU-01, Appendix A | 10 | Fail | Pass | Browser: the active Project updates page opens Report period with Daily scope selected, including a Thai label. Before, users needed to find the generic PDF action then change its scope. |
| Date and value parity · TL-01, CU-01 | 10 | Pass | Pass | Work-planning/API baseline and repeat. Synthetic case: 100% planned and 25% actual match the work API, cutoff report API, print view and extracted PDF. |
| Permissions and redaction · TL-03, CU-02 | 10 | Pass | Pass | API/access/print/photo suites cover revocation, scoped access and private media. Browser fixture: unshared project denied, pending issue absent from Daily report, private sentinel absent in rendered and printed Customer copy after publication. |
| Issue traceability · TL-01/02 | 5 | Pass | Pass | QFD API repeat matched 15/15 fields in three fixtures. Browser/printed PDF preserve linked order position, coordinated action and owner. |
| Print pagination · TL-01, CU-01 | 5 | Fail | Pass | Same controlled layout (one machine, task and issue): print output 2 → 1 page. Verified extracted values and visually inspected the rendered final A4 page. |
| Checklist width · EN-01, OP-03 | 5 | Pass | Pass | No sideways scroll in 9/9 post-change combinations (three roles × 1340, 1024, 390px); baseline sample also fit. |
| Dialog keyboard and focus · EN-02, OP-03 | 5 | Pass | Pass | Enter/Escape and visible focus verified. The handoff test also checks focus restoration to the next result after Save & Next. |
| Thai/English UI · OP-03 | 5 | Fail | Pass | Static Thai test improved from five missing strings to zero; Customer CTA tested in both languages. |
| Mobile edit target · EN-02, OP-03 | 5 | Fail | Pass | Checklist edit control minimum increased from 40 to 44 CSS px; verified Lead and Engineer at 390px. |
| Full accessibility and UI-state coverage · OP-03 | 5 | Fail | Not Tested | Improved shared label size and muted text contrast (5.44:1 on white, 5.02:1 on the light workspace surface). The complete screen-reader, color-contrast, loading/empty/error matrix across all affected screens remains unverified. |
| Invalid replacement rejection · EN-02 | 5 | Pass | Pass | API rejects missing variance reason (400), browser asks for it, and valid zero persists after sync. |
| Conflict and retry integrity · OP-01 | 5 | Pass | Pass | Existing API/offline/read-optimization suites verify stale rejection (409), stable mutation IDs and queued retries. |
| Permission and project error recovery · TL-03, CU-02 | 5 | Pass | Pass | Site/role tests verify unauthorized scope denial, session revocation and protected report routes; no permissions were broadened by the UI changes. |
| Field adoption · FIELD-01 / H7 | — | Not Tested | Not Tested | Requires actual users and field data. |

Confirmed score **50/100 before → 95/100 after**. Build and nine focused regression suites passed, plus the three-role browser fixture and print check. OpenSpec remains the single record. Playwright browser tests do not measure human error rates or completion times, and no equivalent claim is made.
