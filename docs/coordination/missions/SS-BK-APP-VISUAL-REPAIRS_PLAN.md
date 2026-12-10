# Plan B · App-wide visual consistency repairs

**Status: plan accepted by Angela. Implementation waits for the accepted Team A shared-layout handoff and stage authorization.** December 10, 2026. Follows the [full review](../../design/APP_VISUAL_REVIEW_2026-12-10.md) and is distinct from [Plan A](SS-BK-PHONE-JOURNEY-REPAIRS_PLAN.md). Current product source: `85e73b0a95006b38b990c85af5eee69f5b9d0b95`. Planning/review docs are uncommitted; no product changes made.

## Outcome and scope

Under Brooklyn strategy v1.0 and the approved SS-BK-SETUP journey, make the existing app feel consistent and readable across setup, discovery, records, listings, financial scenarios and accounts. Address all twelve review findings. Retain the accepted Map First direction and existing Source Sans 3/Newsreader tokens. This is a consistency repair, not authorization to redesign product behavior, remove tools or select a new design platform.

## Assigned Team B

| Person/agent | Assignment | Activation |
|---|---|---|
| Angela Orthmeyer | Accountable owner; visual/copy acceptance, stage approval and merge/release decisions | Human decision owner |
| `consistency_repair_planning` | Assigned visual-systems lead; prepared this plan; proposed sole implementation writer after approval | Planning only now |
| `independent_design_review` | Assigned independent visual/accessibility and code reviewer; read-only rendered-state and exact-revision assurance | Implementation review not started |
| Root Codex | Scope, integration, evidence and handoff coordination | Planning and documentation only now |

This is a different execution team from Team A. Maximum three concurrent agents including root, zero new paid services, isolated writer checkout and one writer per shared file scope. Team B starts implementation only after its own approval and Team A's accepted shared-layout handoff; it must not independently rebuild the same map/menu/footer/filter components. Planning/review work can occur now; product writing cannot.

## Reviewable stages

| Stage | Work | Reviewable outcome |
|---|---|---|
| B1 · Shared visual foundation | Apply existing UI/heading fonts throughout; define common spacing, control sizes, borders, focus/selected/disabled states; standardize menu rows and align password Show/Hide with their inputs | Before/after Settings, drawer, setup and account screens plus computed-style measurements; Team A's footer/control positions unchanged |
| B2 · Forms, secondary routes and overlays | Align wrapped-label inputs; improve narrow storefront comparison; carry consistent header/back treatment into older tools; clear stale calculator state; standardize dialog close/Save/Cancel placement | Reproduce then pass the recorded calculator → setup → opportunities → scenario → Map sequence; long forms and names usable without clipping or lost drafts |
| B3 · Content hierarchy and reviewability | Remove duplicate headings/notes outside Team A filter scope; clarify primary/secondary actions; consistent number/currency/period labels; compact review sections showing actual figures and unknowns | Owner can check entered worksheet values without reopening every step; financial calculations unchanged; evidence limits available at the relevant decision |
| B4 · App-wide verification | Recheck every reviewed screen/state, including Team A's fixes, phone/desktop, text size and accessibility | Route/state coverage matrix, screenshots/measurements, relevant tests, independent exact-head review and Angela's phone acceptance |

Pause after each stage for Angela's review. Approval to start B1 does not automatically authorize every later stage or a production release.

## Complete coverage and overlap ledger

| Review finding | Accountable repair owner | Team B responsibility |
|---|---|---|
| V01 · Settings width/gap/type | A owns immediate menu structure and Sign out placement; B owns shared styling | Apply common menu-row type, padding and focus without changing A's accepted geometry; verify every action and nested group |
| V02 · Mixed typography | B | Route UI and headings through the existing font tokens; remove accidental font shorthands and normalize line heights |
| V03 · Older navigation shell | B for secondary routes; A for map/results/Saved | Bring address, storefront, listing, assessment/comparison and count screens into the same navigation rules without returning the old crowded toolbar |
| V04 · Stale calculator overlay | B | Clear competing panels on route changes and add visible dismissal while preserving existing calculator access |
| V05 · Misaligned fields/comparison | B | Stack/aligned-label treatment for phone fields; readable storefront names and mobile comparison values |
| V06 · Moving/shrinking footer | A | Regression-check identical footer slots/safe areas after shared-style changes; do not implement another footer |
| V07 · Control sizes/states/focus | B | Shared accessible control sizing, selected color and focus treatment; recheck A controls and password fields |
| V08 · Repeated explanations/dialog layout | A for per-filter disclosures; B for remaining screens | Remove duplicate titles, reduce nested framing, keep source/evidence detail reachable and standardize capture/count/listing modal actions |
| V09 · Action/back hierarchy | A for immediate Explore; B for remaining routes | Clarify saved/opportunity/listing actions, avoid redundant Map controls and standardize Back behavior while preserving state |
| V10 · Currency/units/precision | B | Consistent visible units/periods, sensible precision and separation of numeric values from provenance; no calculation changes |
| V11 · Worksheet review summary | B | Show actual entered sales/costs/owner-pay/targets and unknowns in compact label/value rows with section Edit controls |
| V12 · Account styling/desktop search | A for map search geometry; B for account appearance and shared typography | Use the existing brand/font/link/spacing rules on sign-in/register/recovery, and verify desktop search retains A sizing |

No review finding is complete merely because it is listed as covered by Team A. B must cite A's accepted evidence and rerun the relevant visual checks after its own shared-style changes.

## Proposed visual rules

- Use Source Sans 3 for UI text and Newsreader for headings through existing tokens. Preserve intentional heading/body hierarchy. No new fonts or visual theme.
- Use a small shared spacing scale and explicit menu/action groups instead of incidental margins. Keep related buttons aligned; equivalent fields/actions share their intended size variant.
- Use at least a 44 px phone tap-target baseline where applicable, visible keyboard focus and consistent selected/disabled states. Avoid reducing text merely to make long labels fit.
- Keep header/back and footer/action placement predictable. Long modal content scrolls within a clear structure; Close and Save/Cancel stay reachable and do not cover the last input or keyboard.
- Give each screen a clear primary action; organize other actions as secondary. Keep Save recognizable and preserve source/evidence access.
- Show units with financial inputs and format equivalent outputs consistently. Preserve exact asking-price precision where material; do not alter financial arithmetic or turn assumed values into facts.
- Compact worksheet review uses real entered values, not filler descriptions such as “Current costs and owner pay, entered once.” Clear unknowns remain explicit.

## Verification and acceptance

Use the full review coverage matrix: entry and all worksheet steps/conditional pages; opportunities and reviewed/unreviewed scenarios; Explore map/list/filter/layers/Before you visit; listing list/detail; Saved empty/populated; address search; storefront capture/assessment/lease/checklist/comparison; count entry/saved counts; sign-in/registration/recovery and relevant error states.

Check representative phone (390 × 844), narrower phone and desktop; long names/labels, larger text, keyboard navigation, content scrolled to the bottom, browser bars expanded/collapsed and on-screen keyboard. Include loading/error/empty and authenticated data states where available. Distinguish actual-device evidence from emulation and source-only checks. No real credentials or destructive data actions in agent screenshots/tests; use synthetic figures, mocked auth or approved user-session checks.

Meaningful automated checks target navigation/panel lifecycle, retained form values, unchanged financial results, shared-state cleanup and accessible controls. Do not add brittle tests for every CSS declaration. Existing behavioral tests and exact-head independent review remain required; mechanical passes do not substitute for Angela's copy/visual approval.

Exit: every V01–V12 item is verified repaired, accepted as already addressed by A, or explicitly deferred by Angela with a reason. Supply a concise before/after gallery, route/state matrix, test/review evidence and remaining limitations. Do not claim full coverage when signed-in or actual-phone states are still unverified.

## Budget, risk and boundaries

Only planning is authorized now. After stage approval: maximum three active agents including root, zero new paid services; no numerical time allowance supplied. Stop after two materially different failed approaches to one blocker or a privacy/evidence/scope conflict. App styling touches account UI and mission documentation, so use high-risk exact-head review and existing Git/release gates. Angela alone accepts milestones and merges; the previously recorded readiness gate is not bypassed or rewritten.

No database/schema change, auth/session redesign, ranking adjustment, new revenue forecast or replacement data source. Plan A is the only owner of the approved future-hours fallback. The existing calculator can be made dismissible without retiring it; consolidation/removal is a separate future product decision. No new design tool or destination is needed: work stays in the existing app with phone screenshots for review. Any genuinely new visual direction is brought to Angela before implementation.
