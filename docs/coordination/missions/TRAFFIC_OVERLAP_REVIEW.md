# Traffic overlap review · bounded mission

## Outcome and non-goals

- Strategy: Brooklyn pilot v1.0; continue the accepted Site Selector prototype.
- Objective: establish whether overlapping pedestrian-network records count twice within or across Census block groups, and give Angela a defensible counting-rule decision.
- Required outcome: reproducible audit, source identity investigation, independent evidence review, and one phone confirmation example in the existing Magic Patterns project.
- Priority: apparent duplicate choices do not prove duplicate calculation inputs. Audit the underlying network before choosing a merge rule.
- Non-goals: no silent geometric union, source-row deletion, revised scoring, production release or staging merge in the review phase.

## Decision rehearsal

Compare record-weighted means against hypothetical duplicate/fragment and boundary examples. Report numerator and denominator as well as the mean; equal means can conceal coverage errors. These are synthetic arithmetic cases, not live model validation.

## Human authority and decisions

Angela Orthmeyer owns acceptance, counting-method choices, final copy and merges. Source: this Codex chat, November 29, 2026.

| Decision | Source | Status | Evidence |
|---|---|---|---|
| Keep the current-shop address input visible | Angela | Accepted | Initial screenshot and instruction |
| Prioritize possible block-group double counting | Angela | Accepted | Clarification: ensure algorithm is not double counting overlaps |
| Suggest the best location; let owner confirm/change | Angela | Accepted | Clarification answer |
| Review one phone example in existing Magic Patterns project | Angela | Accepted | Clarification answer |
| Execute the staged audit and review plan | Angela | Accepted | “ok go ahead and implement the plan” |
| Return proposed counting rules and impacts before calculation changes | Angela-approved plan | Required checkpoint | Revised plan steps 2–3; latest authorization carries it forward |
| Preserve distinct records until source equivalence is established | Agent recommendation | Proposed | Audit report and independent review |

## Budget and stop limits

Funded execution: bounded investigation and review preparation, followed by implementation only after the retained counting-rule checkpoint. No numerical token/hour allocation supplied. No open-ended iterations. Stop after two materially distinct attempts on one blocker, on a decision-changing discrepancy, or at the counting-rule handoff. At the framework 90% checkpoint only explicitly authorized bounded verification may continue.

## Product lifecycle and assignments

Stage: Iterate / Define correction. Phase lead: parent Codex agent. Parent is sole repository writer in codex/segment-overlap-audit, isolated from ongoing PR work.

| Team | Assignment | Write boundary |
|---|---|---|
| Parent integration lead | Consolidate evidence, mission and phone review; later implementation owner | Isolated review worktree; Magic Patterns review frame |
| Data/geometry agent | Network, boundary and original-source audit | Temporary audit artifacts only |
| Independent QA agent | Challenge arithmetic, identity and evidence; verify reported pairs | Read-only review; temporary QA evidence |
| UX agent | Accepted-design guidance | Read-only |
| Fresh visual critic | Phone screenshot critique | Rendered artifact only |
| Angela | Methodology, copy, acceptance and merge decisions | Human authority |

## Evidence and acceptance

Audit the checked-in network at staging baseline 10c501d52c56c06c683aeebe8453c036b0aaacd9. Preserve hashes, runtime and Census/source provenance. Distinguish repeated rows, disjoint fragments, exact/reversed and partial geometry overlaps, independent modeled facilities, self retracing, and shared boundaries. Track affected GEOIDs and period-specific coverage. Fresh same-vintage Census data is not claimed to be the historical build input.

Phone review: https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc?file=vFhmiMsBVCEz4Dwb2owgQr . Existing accepted Map First prototype and theme retained. Search/map behavior is explicitly simulated; no numeric traffic claim or financial input is shown. Original app screen remains the prototype default. Review wording and interaction before local app integration.

## Risk and gates

Low-risk public-source investigation and reversible design example; a future numerical recommendation correction needs Angela review. No private financial data or outreach. Current code and displayed traffic remain unchanged during this stage. Existing PRs 27–29 touch index/map/search files; agree edit order before any overlapping repository writes. This branch currently changes only uniquely scoped audit artifacts. No commit/push was needed for the local review handoff; any future feature-PR push must follow the trusted-base publisher and exact-head independent-review procedure in AGENTS.md.

## Handoff or stop condition

Handoff: linked audit report, machine evidence, source investigation, independent review and phone example for Angela. Completion of this stage means the evidence is reviewable, not that overlap handling is approved or released. Next owner: Angela for the counting-rule decision, then parent for approved implementation. Remaining source or methodology uncertainty stays explicit.

## Accepted pilot-first continuation · November 29, 2026

Angela accepted the recommendation to proceed with the pilot and defer the full precision rebuild (source: “Okay, go ahead with your recommendations.”). This supersedes the proposed numerical-correction work above: preserve current data, geometry, aggregation and scoring. Revisit precision when evidence shows a meaningful change in an owner comparison, ranking or location-selection comprehension, at the first pilot readout or the Friday review. No confirmed duplicate pedestrian observation was established.

Implementation phase: Build / Iterate. Integration lead owns a bounded current-shop flow correction, based on the accepted Magic Patterns example, at fresh staging cb99575d117954355c555e119fffe5b881165de3. PRs27/28 merged before implementation. Active PRs29/30 have no overlapping product files; this change avoids their explorer/radius/composite files. No new tool, visual direction, paid dependency or model selected.

Accepted scope: prototype/index.html, prototype/journeys.css, prototype/radius-location.js, prototype/rent-scenario.js, prototype/worksheet-save.js; focused shop browser regression plus the existing explorer test's setup step; existing audit scripts, mission, reports and evidence. Only the integration lead writes repository files. QA supplies read-only review; a fresh reviewer must inspect any exact pushed head.

The current-shop search is always visible. Real catalog matches favor the named street near the approximate address; each suggestion requires Confirm. Change exposes native street alternatives. Typed searches and unconfirmed choices never replace the confirmed origin. Cancel search preserves it; dialog Cancel/Escape restores the opening shop and figures. Tab/profile saves reject a pending search. Enter in search moves focus to confirmation without confirming or saving. Existing profile edit-revision protection covers late responses; confirmation emits an edit event. Saved catalog identifiers, candidate costs and numerical calculations are preserved.

Supporting traffic metadata stays available in its own details section, clearly associated with the selected shop. The confirmed field remains the existing persisted catalog ID. The live app has no simulated address result or illustrative map ported from Magic Patterns. Source lookup is still approximate, not an entrance-verified geocoder.

### Pilot handoff

1. On a phone, identify the current shop; explain the suggested stretch and confirm or change it.
2. Open a real storefront or explore an unfamiliar area using the existing two entry paths.
3. Change one relevant assumption and explain the evidence, tradeoff and uncertainty.
4. Ask which next action the owner would take and compare it with their baseline.
5. Record only the decision, reason and next step. Private financial inputs stay with the owner; no broker communication is authorized by this task.

Actual-device rehearsal, Long Shadow participation, human wording/visual acceptance and observed decision change remain pending. Browser checks are technical evidence, not pilot success. Angela retains staging merge and release authority; any PR remains a draft.

Final publication base reconciled to 207386cdb05f7c54aacc58ec022293a403aae06d after the governance-only PR32 merge; product files/data were unchanged by that base update. No governance files are changed by this branch. Active PR31 owns Google integration files and PR33 owns dynamic explorer files; neither owns this shop flow.
