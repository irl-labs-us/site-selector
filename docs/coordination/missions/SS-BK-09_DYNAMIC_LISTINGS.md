# SS-BK-09 · Dynamic listing search and assisted discovery

## Outcome and non-goals
- Strategy: Brooklyn strategy v1.0; extends SS-BK-06 and reuses the accepted SS-BK-07 explorer.
- Objective: owners can query known units by geography and factual filters, understand coverage/freshness, and request additional research.
- Required outcome: synchronized list/count/pins, explicit radius versus viewport geometry, preserved map position, permission-gated inventory, dated coverage and a researcher-assisted request lifecycle.
- Priority: the four private research references and historical vacancy counts do not establish current shared inventory. Make search and evidence gaps usable before acquiring wider coverage.
- Non-goals: automatic scraping, paid feeds, broker outreach, alerts, production launch, changes to block rankings or private financial persistence.

## Human authority and decision record
Angela approved the scope, assigned team and proposed 20–32 person-hour allocation in this chat on November 29, 2026: “ok go ahead and start implement it. i approve the scope, team and budget allocation”.

| Source | Decision | Status | Evidence |
|---|---|---|---|
| Angela | Researcher-assisted requests; reviewed results | Accepted | Planning question reply in this chat |
| Angela | Seed top 10–20 Brooklyn areas, expand on request | Accepted | Planning question reply |
| Angela | Reuse accepted Site Selector design in existing Magic Patterns project | Accepted | Planning question reply; SS-BK-07 design reference |
| Angela | iPhone 17 Pro, Chrome or Firefox | Accepted | Device reply; primary Chrome and compatibility Firefox proposed in handoff |
| Angela | Rent, floor area, evidence status, undisclosed-rent inclusion; weights order results | Accepted | Filter reply and approved plan |
| Agent recommendation | One active query geometry; map-area search replaces radius for listings | Accepted within approved plan | Reviewed behavior table |
| Framework | Independent review, draft PR, human copy/evidence acceptance and sole human merge | Required | AGENTS.md and AI_OUTPUT_DISCIPLINE.md |
| Host/source constraint | No source grants established; real shared inventory remains empty | Open evidence gate | STOREFRONT_FEASIBILITY.md; curated-storefronts.js |

Angela retains evidence, wording/visual, physical-device, merge and release acceptance. This implementation uses existing accepted app styling; it introduces no new visual direction or design destination.

## Budget and stop limits
- Funded phase: implementation and verification, zero incremental spend.
- Maximum allocation: 32 person-hours across the team (planning estimate 20–32); excludes acquiring permissions, new inventory collection and ongoing operations.
- Maximum elapsed time: not specified; report actual elapsed time and limitations at handoff.
- Maximum distinct attempts on one blocker: two.
- Checkpoints: 50% progress/forecast; 75% scope freeze; stop substantive work at 90%, except explicitly authorized bounded verification. No allocation extension inferred.

## Assignments and lifecycle
Build stage. Codex is the phase/engineering lead and only writer in this isolated worktree. Inventory planning agent owns read-only source admission, coverage and operations-contract review. Search planning reviewer owns read-only independent QA; a fresh exact-head reviewer is dispatched after every push. Angela is the next/acceptance owner.

Work sequence: (1) inventory contract/coverage/source gates, (2) existing-design map and filters, (3) assisted request queue and operator handoff, (4) independent review and phone-size rehearsal. Scope paths: prototype/**, preview/**, scripts/tests/**, scripts/manage_listing_research.mjs, docs/coordination/missions/SS-BK-09_DYNAMIC_LISTINGS.md, docs/operations/CURRENT_CONTEXT.md, docs/research/DYNAMIC_LISTING_OPERATIONS.md, docs/customer-feedback/HAPPY_PATHS.md. No governance policy edits.

## Evidence and acceptance
Exercise HP-001 block-first and storefront-first, detail/back/reload and saved-lead recovery. This is a requested capability, not a claim of a resolved observed customer failure. Verify viewport edges and radius replacement; same query result for pins/count/list; delayed response isolation; missing rent/area; unit/source deduplication and divisible alternatives; stale/withdrawn suppression; source failure and unsearched coverage; immutable research-request criteria; permissions and owner isolation.

Reuse the accepted UI for one representative journey: map area → filter → inspect evidence → save/request research. Automatable browser rehearsals are evidence of behavior only; physical iPhone 17 Pro Chrome/Firefox and Angela's final wording/visual acceptance stay pending. Synthetic cases are labeled and never bundled as real inventory.

## Risk, gates and handoff
Medium product risk: wrong unit, stale terms and misleading coverage can affect a tour decision. Technical covenant risk class high because the authorized handoff updates docs/operations/CURRENT_CONTEXT.md, a mandatory high-risk path; the product change remains medium risk. No production release is authorized. Source admission is a human evidence decision even if metadata validates. No deployment or infrastructure changes without separate authority. A file-backed research queue, if used, must stay outside public assets, be authenticated and owner-scoped, fail visibly when unconfigured and document persistence/operations limits.

Handoff: draft PR, tests, screenshots, source/coverage gaps and operator instructions to Angela. Stop affected work for missing authority, privacy leakage, disputed source rights, repeated blockers or budget exhaustion. Implementing synthetic-case behavior does not satisfy live inventory or physical-device gates.


## Implementation handoff · November 29, 2026

Implemented visible-boundary and named-radius listing queries; explicit rent/area/unknown/evidence filters; shared/private/example origin labels; dated partial coverage for 20 representative stretches; explicit stale and dated confirmation handling; personal-profile file-backed research receiving, deduplication and operator statuses; request download and unavailable/uncertain-delivery recovery. Preserved accepted app styling, private financial state, existing block scores and lookup/assessment/save tools. No real broker offers or synthetic listings were admitted into the empty shared inventory.

Verification: 84/84 existing explorer browser scenarios and 24/24 dynamic-listing scenarios passed across phone, tablet and desktop sizes in isolated Chrome with external services blocked. Final outputs: /private/tmp/ss-dynamic-candidate-regression/results.json and /private/tmp/ss-dynamic-candidate/results.json; final screenshots are beside those outputs. Synthetic API responses exercise UI delivery states; listing_research.mjs tests exercise the actual private file store, owner isolation, concurrent deduplication, explicit storage failure, operator evidence and purge. listing_search.cjs, curated_storefronts.cjs, radius_discovery.cjs, composite_metric.cjs and parcel_review.cjs pass. Syntax/whitespace checks pass. Earlier runs exposed hidden-map history, selected-map sizing and map-pin interception issues; fixes are included in the final passing run.

Two bounded independent visual critiques scored the phone views 7/10, with readable controls and honest example labels. Subtraction moved coordinates/process details behind disclosures, removed ambiguous card-origin wording and clarified send versus download. Remaining layout/copy polish and human acceptance remain with Angela; this is not a claim of a human visual pass. The separate compact-header draft PR #27 was inspected and its files were left untouched.

Limitations: no live shared-inventory permission established; source acquisition/ongoing refresh are not funded by this build; hosted queue configuration, durable volume, retention operation and research operator assignment remain enablement gates. Physical iPhone 17 Pro Chrome/Firefox, live Google Maps and staging end-to-end behavior are unverified. The existing framework doctor reports pre-existing generated-file drift in AGENTS.md and the PR template, plus its single-human/workflow installation complaint; those files/policies were not changed. The unrelated pytest governance tests were not run because pytest is absent. Exact-head independent code review, draft publication and hosted covenant verification follow before handoff; Angela retains sole merge and release authority.


## Staging conflict reconciliation · November 29, 2026

Angela requested resolution of PR #29's merge conflicts and a walkthrough of remaining deployment issues. This authorizes reconciling the feature branch, verification and its required fresh review; it does not authorize merging the PR, infrastructure changes or deployment. Fetched staging cb99575d117954355c555e119fffe5b881165de3 contains the accepted compact header/reset controls and main local Google prototype from PRs #26–28. The explorer.js conflict retains both staging reset handlers and this mission's research handlers. Clear filters and Reset all additionally reset max area, unknown-value choices and evidence status; Clear area uses the mission's map-bound reset. The additional browser regression covers those combined semantics. Incoming staging files are retained without rewriting their approved behavior.

Deployment findings and the distinction between a code-only private preview, enabled researcher queue and useful permissioned inventory are recorded in DYNAMIC_LISTING_OPERATIONS.md. Railway inspection was read-only; no variables, volumes, provider restrictions or deployments were changed. Fresh exact-head review is required for the reconciled commit; the earlier approval applies only to the prior head.

Verification of the reconciled candidate: 87/87 updated explorer cases and 27/27 dynamic listing cases passed at phone/tablet/desktop sizes, including new listing fields with staging's scoped reset controls. Results: /private/tmp/ss-dynamic-merge-regression/results.json and /private/tmp/ss-dynamic-merge/results.json. Listing query/store, curated freshness, radius, composite, parcel and local preview checks passed; no unresolved conflict markers, syntax or whitespace errors remain. No live Google or physical-device acceptance is inferred.
