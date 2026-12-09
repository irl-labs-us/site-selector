# Café setup · Milestone 2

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

Draft PR against current staging, local preview, test evidence and limitations. Keep the draft state. Angela alone merges. Milestone 3 remains unstarted. Record actual verification and review results here before handoff.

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
