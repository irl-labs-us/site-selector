# Café setup and personalized opportunities · Milestones 2–3

## Outcome and non-goals

- Strategy: Brooklyn strategy v1.0. Angela authorized Milestone 2 on December 9, 2026 after approving the design revisions in this chat.
- Outcome: implement the current-café/Explore entry and short setup screens, editable worksheet and ordered priorities in the existing vanilla-JavaScript app. Preserve entered data on navigation and reload, with explicit private-profile saving through the existing endpoint.
- Priority: the previous preview showed too many simultaneous controls and a calculator flash. Owners need a clear baseline and goals before later personalized discovery.
- Non-goals: weighted recommendation calibration, traffic-to-sales predictions, new data sources, database/schema changes, outreach, deployment, merge, or changing existing discovery rankings.
- Design: [approved phone flow](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc?file=uwyQbvNbDm5gZ5TyhyR9ET), [field/use and source contract](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc?file=qwtdHHnXhozsgXRbf2mcht).

## Human authority and team

Angela accepts wording, visuals, economic interpretation, milestone completion and merges. Root Codex is the integration/UX writer; economics_contract reviews definitions read-only; a fresh independent reviewer reviews the final exact commit. Three concurrent agents maximum; one writer per artifact. No open PRs were found at startup; the implementation worktree is isolated from earlier sessions.

## Budget and stop limits

Implementation and local verification only; zero new paid services; one milestone at a time. No numerical time/token ceiling supplied. Stop after two materially distinct failures on one blocker or a privacy/decision-changing discrepancy. Report progress at midpoint, freeze scope before final verification, and hand off unresolved limitations honestly.

## Accepted decisions

| Decision | Source | Status |
|---|---|---|
| Existing café or immediate Explore; same café format by default | Angela, chat | Accepted |
| Short screens, literal titles, per-day hours, future same/different/unknown | Angela, chat | Accepted |
| Select and rank goals on one screen with accessible descriptions; details later | Angela, chat | Accepted |
| All selected goals count, higher ranks more influential; numeric weighting later | Angela, chat | Intent accepted; methodology deferred |
| Business-profit target after owner pay; no upfront rent ceiling | Angela, chat | Accepted |
| Residents/workers/commuters/weekend visitors; staffing/hours separate from space/build-out | Angela, chat | Accepted |
| Other saved privately; feedback sharing separate and optional | Angela, chat | Accepted; feedback delivery destination unresolved |
| Blank owner figures; real source-backed evidence only; unknown storefront facts stay unknown | Angela, chat | Accepted |
| Session draft plus explicit existing private-profile save, without new DB schema | Agent implementation recommendation within approved saving scope | Proposed implementation |

## Evidence, risk and gates

Build stage; root Codex leads. Affected path HP-001 (current-café branch and no-baseline exploration). Check money/unknown validation, owner-pay double counting, goal ordering and conditional retention, schedule switching, Back/Next, reload, storage failure, scoped save/load races, profile rejection, local entry and existing explorer paths. Use invented figures only for tests, never actual owner data.

Risk class high: private-profile payload handling and coordination documentation. Independent exact-head review and hosted checks required. Human acceptance is separate from mechanical checks. Existing Supabase RLS/auth remains authoritative; no live DB mutation, schema migration, new credentials, or new server-side financial collection is authorized beyond explicit existing profile saving.

## Handoff

Draft PR against current staging, local preview, test evidence and limitations. Keep the draft state. Angela alone merges. Milestone 3 was subsequently authorized below; Milestone 4 remains unstarted. Record actual verification and review results here before handoff.

## Implementation and verification · December 9

- Implemented setup, per-day hours/copy, future-hours unknown, financial baseline, combined select/rank/help, conditional customer/space details, review/edit and immediate Explore. No upfront rent ceiling and no new ranking/forecast.
- Unsaved inputs use scoped sessionStorage, survive reload, and clear on logout/session expiry. Profile save/load is explicit through the existing authenticated endpoint and JSON column. Writes preserve the other editor's section and are serialized per owner in the existing single-process preview. No database migration or live database write was performed.
- Legacy import copies only compatible financial inputs; it never silently confirms the legacy street for a newly typed address or guesses a cost split.
- Ten Node tests pass: baseline/owner pay, unknown/invalid hours, schema, legacy import, UTF-8 JSONB limit, API acceptance/rejection, and overlapping profile writes. All prototype JavaScript syntax checks pass. The Python scripts test suite passes using temporary pytest tooling. Local preview integration checks pass.
- Actual 390×844 in-app browser rehearsal: local source-based street lookup; Monday hours and unknown future hours; fictional financial baseline; combined goal reorder; conditional customer details; Back/Next retention; Explore; reload and return to review. No physical-phone or hosted-profile round trip was performed.
- Economics review found invalid inactive/current hours could bypass the visible schedule's validation and that import could pair a new address with an old origin. Both were corrected; invalid drafts remain recoverable while profile writes reject invalid intervals.
- Existing framework doctor reports five policy/configuration drift errors. Its affected files are byte-identical to fetched staging; no policy was changed to silence them. Product tests and the covenant remain separate evidence.
- Limitations: personal goal weighting and new-location revenue/rent scenarios remain Milestone 3; custom-goal feedback has a private-text preview but no delivery destination, so it states nothing was sent. Profile persistence is implemented/tested at API boundary with mocked transport, not certified against a live account. Overnight/split shifts are explicitly unsupported in this pass. Human visual/phone acceptance and merge remain Angela's decisions.

Independent pre-publication review of c8058a6 returned needs-work for historical profile compatibility. Known legacy candidate/day/projection fields are now validated and normalized to reusable shop inputs, rather than blocking a refreshed save. A regression test covers setup and legacy saves plus unknown-field rejection. Nine targeted Node tests passed after the historical-profile repair. A fresh review of the corrected head is required.

The mandatory post-push review of 21f1b69 returned needs-work for deletion disclosure; the finding was published on PR #71. Both calculator and setup now use shared copy explicitly naming deletion of the saved café setup (address/hours/goals/financial inputs) and calculator figures, with current-tab retention stated. Setup review exposes that same explicit action. A tenth API/disclosure regression passes. Re-review is required for the corrected head.

## Hours-copy repair · December 9

- Source: Angela reported Copy clearing both time fields. Scope accepted through her bug report; integration owns the bounded repair, with read-only independent review before publication. No new design tool, service, or milestone expansion.
- Reproduced: copying an open day with incomplete times overwrote previously entered destination hours with nulls. Complete source hours worked in the reproduction; native time commit timing is an additional covered risk, not a confirmed cause on Angela's device.
- Copy now reads the visible source fields at both Copy and Apply, rejects incomplete/reversed times without rerendering or changing destination hours, requires selected destinations, and scopes selections to the source panel. Both input and change events retain time edits. Current/future schedules remain independent.
- Twelve targeted Node checks pass, including actual controller regression with live fields and no input event, incomplete-source preservation, no-selection recovery, and future-schedule isolation. Local browser rehearsal verified refusal for blank hours, successful copy to Tuesday/Thursday, refusal after clearing the source while the panel is open, and recovery using updated closing time. Physical-phone acceptance remains Angela's decision; previously overwritten values are not recovered automatically.
- Post-push review flagged duplicate checkbox IDs when two Copy panels are open. IDs are now source-qualified and covered by controller regression; browser label-click/Apply rehearsal confirmed the second panel selects its own target and source. The original review's claimed explicit `for=` association was not present (labels wrap their inputs), so misdirected-label behavior was not established; unique IDs are a preventive correctness repair. The reviewer was asked to correct the evidence record before publication.

## Profit target placement · December 9

Angela requested the desired monthly business profit beneath the estimated current-café profit before Milestone 3. Accepted: reorder the existing Profit target screen so the current result (or missing-input explanation) appears immediately before the desired-profit input. Existing labels, calculations and saved values remain unchanged. Integration owns this small layout adjustment; independent review covers the exact commit. No new controls or design tool are needed.

## Milestone 3 · authorized December 9

- Source/status: Angela authorized moving to Milestone 3 after the profit-field adjustment. Milestone 2 remains in draft PR #71 with passing exact-head checks; merge remains Angela's decision. Continue in the current isolated checkout and carry the existing approvals forward.
- Outcome: connect the accepted worksheet to a compact opportunities shortlist, evidence comparisons, editable location sales/cost scenarios, profit after owner pay and base-rent capacity. Use the existing accepted phone flow and styling; no new design tool or visual direction.
- Team: integration owns code/UI and this mission; economics_contract audits economics and evidence read-only; an independent reviewer checks the exact completed commit. Maximum three concurrent agents, zero new paid services, no outreach/merge/deployment.
- Scope: setup model/controller/style and existing browser entry, plus bounded opportunity UI/model/test files if needed. Preserve exploration without a worksheet, original café-model ordering as a distinct option, map actions and saved places. No new source data or database schema.
- Agreed calculations: variable costs rise with entered scenario sales; current rent is baseline only; separate owner pay is deducted once; target profit is after owner pay. Asking rent and occupancy extras stay unknown until entered. Sales scenarios are editable assumptions, never validated revenue predictions. No default percentage uplift/downside range.
- Owner ranking decision: Angela accepted transparent descending weights and unassessed evidence exclusions in this chat. Financial goals require candidate assumptions; no proxy from traffic to profit.
- Gates: meaningful arithmetic/missingness and recovery tests, source linkage/coverage checks, phone/browser verification, independent exact-head review and hosted governance. Hand off for Angela's milestone acceptance before Milestone 4. Stop after two distinct failed approaches to one blocker or a material evidence/scope conflict.

- Ranking decisions accepted by Angela in this chat: descending linear goal weights; unavailable goals remain unassessed; financial goals require location assumptions. Weekday/weekend shares follow planned full 8–9 a.m. mornings, selected supported customer categories have equal influence, weekend traffic is a visitor proxy only, and commuters remain unassessed. Partial/missing schedules are not treated as all-day traffic coverage.
- Implementation paths within the authorized journey: existing prototype/cafe-setup-model.js, cafe-setup.js, cafe-setup.css, index.html, cafe-detail.js and scripts/tests/cafe_setup.cjs; new bounded prototype/cafe-opportunities.js; existing mission and normalized feedback. Adding a contextual scenario action on block details is part of the accepted worksheet-to-location journey. No governance or API schema changes.

## Milestone 3 verification and limits

- Implemented a separate personalized opportunities view using the existing map area/filters, a compact three-per-group shortlist with Show more, and contextual entry from block detail. The map's café-presence model remains a distinct exploration order. Scores never replace missing evidence with medians and never compare different goal-coverage groups as one global rank.
- Sales comparisons use only fully covered 8–9 a.m. mornings; incomplete/unknown schedules and partial-hour coverage remain gaps. Customer groups use supported nearby-household/job counts and the disclosed weekend-traffic proxy; commuters remain unassessed. Income is context only. Staffing feasibility and actual space/build-out facts remain checks, not invented scores.
- Reviewed location scenarios explicitly copy current figures as starting assumptions, with no inferred sales uplift. Owners edit sales, variable share, staffing, separate owner pay, other costs, profit target and occupancy extras. Asking rent and its owner-reported source are separate. Lower/higher sales start blank. Capacity, profit after owner pay, operating break-even, target sales and rent headroom are calculated when the required values exist.
- Scenario drafts are per location in scoped sessionStorage (up to 100), retained across reload and map/worksheet navigation. They are explicitly excluded from the current private-profile save. Worksheet/format/hours changes invalidate scenario review without erasing deliberate location edits. Clear-tab and session-end clear financial scenario drafts.
- Nineteen Node model/controller/API tests pass, including ranking tradeoffs, unknown evidence, schedule effects, separate coverage groups, variable costs, owner-pay accounting, zero-sales and nonpositive-margin edges, two location drafts, reload, scope isolation, review invalidation, map navigation and cleanup. All 39 prototype JS syntax checks, the café-model regression and local-preview integration test pass. No browser tests were run through a separate automation driver.
- CUA local browser rehearsal at 390×844: actual worksheet with synthetic figures, confirmed baseline street, complete copied hours, goals, opportunities, scenario, rent capacity before asking rent, hypothetical rent source, financial comparison, lower/higher inputs, reload retention, block inspection, contextual reopening, and Map returning to the map. The prior requested profit-field placement is visibly correct. Compact cards keep their primary actions visible on a phone.
- Review fixes: economics review found zero fixed costs with a nonpositive margin was mislabeled as no finite break-even; corrected and regression-covered, with risk still unassessed. UX review found Map could reveal block detail and clearing setup left scenario copies; corrected and controller-covered. The real browser caught a map-toggle selector matching the body instead of the button; the selector is now button-qualified and contextual Map was reverified.
- Remaining limits: no physical phone or live authenticated profile roundtrip. No revenue model has been validated. Asking rent, availability and storefront features are not independently verified. Financial rankings compare owner-entered assumptions; absent evidence remains unassessed. Other-goal feedback delivery is still disconnected. No new paid service, database schema, merge or deployment; Angela owns milestone and visual acceptance.
