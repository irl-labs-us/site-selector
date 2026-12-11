# Shared café profile · Phase 2

Status: active. Strategy: Brooklyn v1.0. Journeys: HP-001 and HP-002.

## Outcome and non-goals

Angela approved the three-phase framework-review plan, selected a Codex integration/economics/independent-QA team, and on December 10 authorized Phase 2 after PR #75 deployment. Owners should use the same café baseline and reviewed financial model when starting with a block or a storefront, with separate editable assumptions for each location.

Priority: Phase 1 removed unvalidated traffic-to-sales projections; this phase removes the disconnected café-baseline handoff. Reuse the existing café worksheet and sales/rent panel rather than add another calculator. Preserve both entry paths, no-baseline exploration, the manual Phase 1 calculator, morning-orders worksheet and existing drafts. Phase 3 evidence-label repairs need separate approval. No ranking/model changes, source acquisition, schema/API/account changes, remote location-scenario saving, legacy-data migration, outreach, merge or Phase 2 deployment.

## Phase 1 deployment gate

PR #75 merged as 4e28d5606cb3c1ad0225a4fedad40bef20df37a2. Angela explicitly authorized its rollout to the existing private phone preview in this chat. A 96-file immutable tracked archive of Dockerfile, .dockerignore, prototype and preview was deployed without configuration/database changes. It is byte-identical to reviewed head 4a837b5 in those paths. Railway deployment 24519b8c-3f14-40fe-9dbc-3a4b776cdf7f is SUCCESS; image sha256:4448d6844636afc8c9d976e1dd31b96106050456ca3febc4822325c6c832bf20. Previous deployment a6672e80-309e-4a24-93aa-55c67946b810 is the rollback reference.

Live checks: health/account/recovery return 200; public CSS and two fonts match the snapshot; rent-scenario.js and /api/worksheet return 401 without a session. Snapshot manifest and live results are /private/tmp/site-selector-pr75-deploy-manifest.json and /private/tmp/pr75-deployment-verification.json. Authenticated financial UI/owner persistence was not exercised during rollout. This gate passed before Phase 2 code work. It does not authorize Phase 2 rollout.

## Human authority and decision record

| Decision | Source | Status / evidence |
|---|---|---|
| One shared café baseline across both owner journeys | Angela | Accepted Phase 2 plan and latest start instruction |
| Owner-entered financial assumptions; no automatic traffic-to-sales | Angela | Accepted financial-method decision; merged PR #75 |
| New scenarios repeat café figures as labelled starting assumptions; profile edits invalidate review and preserve location edits | Existing accepted café setup mission/design | Carry forward, not a new financial rule |
| Separate storefront scenarios from block ranking inputs and from other units | Integration/economics recommendation | Implementation within approved per-location isolation |
| Keep unknown asking rent/extras blank, without adopting listing terms | Existing scenario contract/economics review | Retained; no evidence promotion |
| Existing phone panel and styling; no new design tool or destination | Existing accepted design / integration | Retained |

Angela owns economic interpretation, wording/visual acceptance, migration/persistence policy, phase acceptance, merge and rollout. Ask her before a material unresolved choice. Root understands evaluation prioritizes authority, strategy, evidence, correctness, safety and handoff before efficiency; no third attempt or hidden delegated budget.

## Budget and stop limits

Build and verification: 3 active elapsed hours, 6 aggregate agent-hours, maximum 3 concurrent agents, no new paid services/purchases. Start 23:13Z December 10. Agent time is the approved cost proxy; actual model dollars/tokens are not reliably metered. Waiting for a human decision is excluded. All review/retries count. Report at 50%, freeze at 75%, at 90% only one explicitly preauthorized bounded verification, terminate at 100%. Two materially distinct failed approaches per blocker, then escalate with preserved evidence.

## Lifecycle and scoped context

Build stage; root Codex is phase lead and sole candidate writer. Economics reviewer /root/economics_review is read-only, up to 20 minutes for initial mapping and 10 for actual changes inside the parent allocation. Independent QA is a different read-only session for exact-commit verification and fresh review after every push. Reviewers do not implement, expand policy or contact participants. Next owner: Angela.

Allowed context: this approval chat, versioned strategy/mission/feedback/app/tests, public deployment metadata and synthetic fixtures as of December 10. Exclude real owner figures, private account data, secrets and unrelated chats. No production mutations. Location drafts remain in the same scoped tab session, excluded from private-profile saves. Existing block drafts retain their keys and schema. A separate storefront collection in that same session holds stable IDs, a display label/identity reference and financial assumptions; no automatic merging by address. Removing a source must not silently erase its financial draft.

Worktree reused cleanly from merged staging 4e28d56 with a fresh single-use branch codex/shared-cafe-profile; the Phase 1 branch is retired. No open PRs at startup. Writer scope: prototype/cafe-opportunities.js, prototype/cafe-setup.js, prototype/journeys.js, prototype/explorer.js, prototype/scout-locations.js; scripts/tests/shared_cafe_profile.cjs and necessary existing café-setup regression assertions; this mission and docs/customer-feedback/shared-cafe-profile.jsonl. One writer; stop on conflict or scope expansion.

## Evidence and acceptance

- Same baseline and explicit assumptions produce the same capacity/profit/break-even in block and storefront scenarios; owner pay is counted once using the existing model.
- Two storefront/unit IDs and a block retain independent edits, even at the same address. A pin/model link is not required for financial arithmetic. Storefront drafts never enter block ranks/percentiles.
- New rent/extras remain unknown; listing source context is not automatically a financial assumption or a verified quote.
- Baseline edits and material storefront address/unit changes invalidate review, preserve deliberate amounts, and return to the same scenario. Reopening/reload and source-missing recovery preserve drafts.
- Missing/zero/invalid amounts remain distinct. Session scope, clear-tab and session-end cleanup cover both collections; no new profile fields or transmissions.
- Both storefront assessment/listing entries and the accepted block flow work in a real local phone-width browser with fictional inputs. Physical phone, hosted profile roundtrip, human wording and owner-outcome evidence remain separate gates.

## Risk, review and handoff

Medium economic/product risk; high Git risk because coordination and financial state are in scope. Governance charter remains proposed; no production authorization inferred. Use focused tests, exact-commit independent review, trusted-base publisher and all required checks. Return a draft PR and evidence to Angela without marking ready, merging or deploying. Rollback is a separately reviewed revert that preserves owner drafts. Stop for a mapping/authority conflict, private-data exposure, writer conflict, second failed approach or allocation ceiling.

## Implementation and verification evidence

The existing financial model is unchanged. Assessment, listing detail and stable storefront-map reviews open the shared scenario panel. Storefront ID namespaces and a separate collection prevent ranking contamination; address/unit changes invalidate review, and rent/extras stay blank until entered. The café worksheet now returns to the selected scenario after edits or unfinished exit. Storefront Back restores its underlying source; saved-only scenarios return to their separate list. A missing baseline still permits manual storefront arithmetic and saved-source recovery without presenting block recommendations.

Root exercised the actual UI through CUA at a 390 × 844 viewport on local port 9022, using only fictional café and storefront inputs: unpinned/no-baseline entry; café creation and return; two separate storefront drafts; new-baseline seeding; $44,000 sales, 30% variable costs, $14,000 staffing, $2,000 separate owner pay, $3,000 other, $5,000 target and $500 extras produced $6,300 capacity. Entered $5,200 asking rent produced $6,100 profit, $200 above the $5,900 current café baseline, $35,285.71 operating break-even and $42,428.57 target sales. Changing baseline sales to $47,000 invalidated review while retaining the storefront's $44,000; reload restored the draft with a source-not-refreshed notice; a new block scenario seeded $47,000. No browser error logs. Existing local map credentials were unavailable, so map tiles/entrance placement were not verified. The morning worksheet remained visible in assessment. Physical phone and hosted owner-profile roundtrip remain untested.

After deployment, reloading the existing hosted tab showed the private password gate, confirming that the stale predeploy page did not establish authenticated UI verification. No credentials were requested or modified and no owner figures were inspected. The immutable deployed revision, health and access-boundary evidence above establishes the deployment gate; authenticated hosted financial acceptance remains with Angela.

Economics reviewer independently found no formula defect and flagged source-return continuity; root repaired it before commit and added a regression. Existing design anchors were retained. Subtraction pass removed the old listing-to-calculator detour and duplicate footer labels; no decorative surface or new design tool was added. Functional wording remains for Angela's human copy/visual acceptance. Independent exact-commit QA and post-push review follow below through PR review metadata; agent approval does not substitute for human acceptance.

Verification commands and their full outputs are retained under /private/tmp/phase2-*.log. Focused controller/model/navigation suite, mocked profile API, loopback boundary checks, JavaScript syntax and feedback validation must pass before publishing. The first sandboxed loopback test could not bind a port; the authorized escalated rerun passed. Initial VM harness failures were missing browser stubs/cross-realm JSON setup, repaired without changing product behavior to satisfy tests.

Final local evidence before exact-commit QA: 61 focused tests, 5 mocked profile API tests, 1 loopback boundary suite and 49 JavaScript syntax checks passed; feedback normalized without rejects; git diff --check passed. These are synthetic/regression checks, not owner-outcome evidence.
