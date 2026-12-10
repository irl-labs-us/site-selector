# Financial-method retirement · Phase 1

Status: active. Strategy: Brooklyn v1.0; affected journeys HP-001 and HP-002.

## Outcome and non-goals

Angela approved the three-phase plan in “Review site-selector against framework” on December 10, 2026, then authorized implementation after PRs #73 and #74 were merged and deployed. Phase 1 retires automatic traffic-to-sales projections. Owners enter sales and costs explicitly; traffic remains context. This lets an owner judge a rent scenario without an unvalidated traffic conversion determining sales.

Phases 2 (shared café-profile continuity) and 3 (evidence labels) need separate approval. No model/ranking, navigation redesign, new data, database/schema, account, profile persistence, outreach, merge or deployment changes. Preserve the approved Magic Patterns direction and existing manual morning-orders worksheet. Narrowing the existing calculator is sufficient; no new calculator service is needed.

## Baseline and plan update

Base: merged staging e56604259e6d66a71de03afd33d5172ecc033823. PR #73 merged at 22:45:12Z and #74 at 22:45:35Z. Their application and preview files are byte-identical to deployed head 668423d12683eabd5b47bd3b80888f8af2f762b9. Railway phone-preview deployment a6672e80-309e-4a24-93aa-55c67946b810 is SUCCESS/RUNNING. Fresh public health and three brand-asset byte comparisons passed before implementation.

The merged work unifies the model shortlist and personal-priority ordering across map/list, improves primary map explanations and café-status disclosure, and preserves the scenario review gates. Carry those accepted decisions forward; do not redo the old ranking presentation. The old traffic-based rent calculator remains. Phase 1 scope and budget are unchanged. Profile handoff and evidence-label findings remain for their separately approved phases. Actual phone, human wording and owner-outcome acceptance remain open.

## Human authority and decisions

| Decision | Source | Status / evidence |
|---|---|---|
| Owner-entered sales and costs; retire automatic traffic-to-sales projections | Angela | Accepted, this chat’s financial-method answer |
| Three separately approved phases | Angela | Accepted, scope choice 3 |
| Codex integration/economics/independent-QA team | Angela | Accepted, team choice 1 |
| Phase 1 caps below | Angela | Approved plan and subsequent start instruction |
| Preserve existing drafts without guessed conversion or deletion | Approved plan | Required; ask Angela before any migration decision |
| Reuse existing explicit projection/example inputs and keep legacy inputs reviewable | Integration recommendation | Within accepted retirement; economics review required |

Angela retains economic interpretation, wording/visual acceptance, phase acceptance, merge and deployment decisions. A new material choice stops affected work for her answer.

## Budget and stop limits

Implementation and verification: 2 active elapsed hours, 4 aggregate agent-hours, at most 3 concurrent agents, no new paid services/purchases. Agent time is the approved cost proxy; actual model dollars/tokens are not reliably metered. Start 22:46Z December 10; time awaiting human decisions is excluded. All review/retries count. Report at 50%; freeze at 75%; at 90% only one explicitly authorized bounded verification step; terminate at 100%. Two materially distinct remediation attempts per blocker, then preserve evidence and escalate.

## Lifecycle, context and role assignments

Build stage; root Codex is phase lead and sole writer. Economics reviewer /root/economics_review is read-only, activated for financial semantics and preservation concerns, up to 20 minutes inside the parent cap. A separate independent QA session reviews the exact completed commit before publication and a fresh review after each push. Reviewers provide new evidence or requested expertise; they do not implement, approve policy, or contact users. Next owner: Angela for acceptance.

Authorized sources: this approval chat, public deployment metadata, versioned app/mission/feedback and synthetic fixtures, as of December 10. Exclude real owner figures, secrets, private profiles and unrelated chats. Tools: repository edits/tests, isolated local browser review, Git/GitHub draft publication and read-only deployment checks. No live profile/API writes or rollout. Simplest execution: one writer with bounded read-only economics and QA checks; no delegation tree.

Writer scope: prototype/rent-scenario.js, the existing rent-calculator markup in prototype/index.html, scripts/tests/rent_scenario.cjs, the two obsolete calculator cases in scripts/tests/explorer_journey.cjs, this mission, and docs/customer-feedback/financial-method-retirement.jsonl. Stop on scope conflict. No open PRs at startup; earlier source owners report frozen/released work. Worktree: financial-method-retirement; single-use branch codex/financial-method-retirement.

## Evidence and acceptance

Regression evidence must cover explicit arithmetic, zero/blank/invalid inputs, traffic independence including missing traffic, preserved current-shop/site/projection/example drafts, switching locations, and reload/restore. Real browser rehearsal uses invented figures and the existing phone layout. Older shop data remains reviewable but cannot generate a traffic forecast; no automatic mapping to new financial assumptions. Economics review checks costs and owner pay counted once without inventing a legacy split. Keep the richer opportunity scenario and morning-orders calculation unchanged.

Medium product risk; high Git risk because this coordination mission is in scope. Independent exact-head review, trusted-base publisher, readiness and hosted checks are required. Governance charter remains proposed; no production approval is claimed. Local tests do not certify live persistence, device usability or owner outcomes.

## Handoff and stop condition

Deliver a draft PR, actual review/test/browser evidence and limitations to Angela. No merge, ready-for-review toggle, or deployment. Completion requires all approved Phase 1 checks and independent publication review; human acceptance remains Angela’s. Preserve drafts and stop for unclear migration, misleading economics, privacy risk, writer conflict, second failed approach or allocation ceiling. Rollback is a separately reviewed revert; never delete owner data as rollback.

## Implementation and verification

- Reused the existing explicit projection/example form and retained its per-location/per-mode draft keys. New calculator sessions default to owner-entered location assumptions. Existing saved shop mode remains a reference view with no rent-capacity result; no data is migrated, deleted or guessed. Removed the traffic response control and the traffic-ratio financial calculation.
- Existing simple-scenario arithmetic is unchanged. Instructions name owner pay once and occupancy extras, excluding base rent. Capacity is conditional on entered monthly totals, not a forecast or affordability conclusion. Costs must be deliberately updated for any sales change; the richer scenario remains unchanged.
- Economics reviewer /root/economics_review found no blocking economic or scope issue in the actual diff and independently reran 20 tests. Root ran 35 relevant controller/model/navigation/map tests, all passing. The five new real-controller regressions cover explicit arithmetic, blanks/zeros/invalids, traffic independence, ignored obsolete response preference, legacy values, separate locations/examples and restore. Updated the two retired-slider browser cases and syntax-checked that file; the full historical browser suite was not run.
- Actual CUA Chrome local rehearsal on 9022: no-baseline exploration, default blank explicit scenario, fictional 2500×8−9000−5000−3000 = 3000 base-rent capacity, reload/reopen preserved all inputs and result, reference mode produced retirement explanation, returning retained manual figures, 2000 transactions produced a 1000 shortfall, blank transactions withheld output, and the separately labelled example produced 2500 capacity. At 390×844 the existing calculator remained readable. No console errors. The local server has an empty environment and no basemap credentials; map-unavailable fallback is explicit. No hosted financial/session/profile mutations.
- Narrowed legacy outputs: annual-per-square-foot conversion and applying a traffic-derived ceiling as a map rent filter belonged to the retired automatic branch. They are not generated by the existing manual scenario; do not claim full feature parity. Annual asking-rent normalization and the unrelated morning-orders worksheet are unchanged. Any restoration of these convenience outputs is a separate owner decision.
- Human wording/phone acceptance, live persistence and owner-outcome acceptance remain open. Exact-commit independent QA and required publication checks follow; no rollout authorized.
