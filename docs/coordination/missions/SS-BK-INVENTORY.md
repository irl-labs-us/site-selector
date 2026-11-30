# SS-BK-INVENTORY · Weekly storefront inventory

**Status: active; implementation approved by Angela November 29, 2026.** Assignment follows the lightweight mission template. This supersedes the inventory implementation proposal in this chat, carrying forward Brooklyn strategy v1.0 and the 14-day freshness decision. Lifecycle: Build / verification; customer stage: discover, assess and compare a storefront.

## Outcome and non-goals

Test whether 10–15 researched leads, maintained weekly, provide useful next checks for the Brooklyn coffee-shop pilot. Deliver a local curator register and review queue plus claim-specific evidence dates in the existing Locations and listing-detail journeys. The named decision is which space deserves a follow-up or visit. A manual workflow is sufficient for this scale; build only the missing evidence handling and repeatable queue, then measure maintenance effort before expanding.

Scope: Park Slope, South Slope and Windsor Terrace; first-party public advertisements, permissioned observations when available, and NYC records as parcel context. No paid service, automatic scraping, external outreach, ranking changes, production deployment or merge. Research candidates need not all become shared listings. A source checked today can still contain an old advertisement; direct confirmation remains separate.

## Human authority and decisions

Angela is accountable for acceptance, ambiguous permission decisions, copy, owner participation and merge. Prior approval of the existing Magic Patterns project and accepted design carries forward. This work extends the existing prototype without a new visual direction or design tool.

| Decision | Source | Status | Evidence |
|---|---|---|---|
| 10–15 researched leads; weekly checks; two-week pilot | Agent recommendation, then Angela | Accepted | Chat proposal and “Yes, I approve it.” on November 29 |
| Distinct source-checked, observed and directly confirmed dates | Same | Accepted | Same approval; original source discussion |
| Recheck before day 14 in New York; exclude expired offers | Angela, prior mission | Accepted, carried forward | SS-BK-06_STOREFRONT_DISCOVERY.md feasibility decision |
| Existing design and local prototype; outreach/deployment excluded | Angela | Accepted | Approved proposal |
| Research stays local because the GitHub repo is public | Host constraint and agent implementation decision | Delegated within approved separation | `gh repo view --json isPrivate` returned false |
| Public advertisements alone do not supply a shared-display grant | Existing governance and source evidence | Carried forward | STOREFRONT_FEASIBILITY.md and local source notes |
| Keep earlier 705 Fifth report out of this publication | Agent recommendation | Applied conservatively | Current staging inventory is empty; current shared-display evidence not established |

## Team and writer assignments

| Owner | Assignment | Scope and handoff |
|---|---|---|
| Codex parent | Mission/integration lead and sole repository writer | Inventory model, existing detail views, curator tool, tests and operational records; hand evidence and preview to Angela |
| inventory_source_planner | Source and Curation lead | Read-only public-source research; write only temporary handoff files; parent imports into ignored local register |
| inventory_plan_reviewer | Independent QA role | Read-only baseline and final verification; no implementation writes. Fresh exact-head reviewer is dispatched after publication |
| Angela | Acceptance and merge owner | Resolve permission uncertainty, review copy/phone experience and decide pilot acceptance |

The source lead prepares the initial weekly queue. Angela is the accountable manual pilot curator; this does not activate an unattended agent, calendar event or reminder. Long-term maintenance ownership returns to Angela after the two-week trial. No external messages are authorized.

## Budget and stop limits

Funded phase: implementation and local verification. Maximum: six aggregate agent-hours across all agents, within two working days, zero incremental paid services; at most four concurrent agents including parent. Hours are an elapsed active-session proxy, not a claim of measured tokens or billing. Weekly manual review is proposed at at most 60 minutes for each of two trial weeks, and does not fund unattended execution. Report at 50%, freeze scope at 75%, stop substantive work at 90% except one explicitly preauthorized bounded verification, terminate at 100%. Two materially distinct attempts per blocker. Stop expansion if maintaining this sample exceeds the review limit or evidence cannot establish a safe shared claim; preserve local research and report the shortfall.

## Evidence and acceptance

Current baseline: freshly fetched staging `9013f952294f5f515b9c49a0ddaf40c555957321`; shared records empty. Existing inventory supports record-level expiry but did not separate dates/grants for individual terms. A confirmed record could also fail in the older Locations detail rendering.

Required checks: (1) availability check cannot refresh old rent/area; (2) a page recheck cannot renew direct confirmation; (3) failed source does not advance successful-check date or imply leased; (4) pending/revoked claims do not reach filters/calculators; (5) two suites remain separate and ambiguous duplicates are held; (6) day-14 exclusion at New York midnight; (7) both detail paths render confirmed evidence without failure; (8) empty shared inventory remains honest and distinct from research coverage. Browser fixtures are labeled synthetic and never shipped as records. Phone-width checks do not replace a physical-device rehearsal or Angela's acceptance.

## Risk and gates

Medium product risk under the manual-pilot governance charter: stale terms or wrong-unit claims can affect a tour decision. Git covenant risk class high: trusted-base policy includes all `docs/operations/` changes in mandatory high-risk scope, including this operational handoff. No policy or governance configuration changes are made. Do not use parcel records to establish unit availability or café readiness. Keep private grants, confirmations and research-only data outside the public repository and prototype assets. Scoped grants are required for terms as well as identity/availability. Remove revoked/withdrawn content from distributed files; a UI filter alone is insufficient.

Allowed paths for this approved implementation: `.gitignore`, `prototype/curated-storefronts.js`, `prototype/scout-locations.js`, `prototype/lease-review.js`, `prototype/scout.css`, `prototype/explorer.js`, `scripts/inventory_review.py`, `scripts/tests/inventory_facts.cjs`, `scripts/tests/inventory_journey.cjs`, `scripts/tests/test_inventory_review.py`, `docs/coordination/missions/SS-BK-INVENTORY.md`, `docs/coordination/evidence/inventory/README.md`, `docs/operations/INVENTORY_CURATION.md`, `docs/operations/CURRENT_CONTEXT.md`, `docs/customer-feedback/storefront-inventory.jsonl`. Local research and generated review artifacts live only in ignored `.inventory-local/` and temporary QA output. No other worktree is edited.

Follow fresh-target readiness, draft-at-first-commit and trusted-base review publication. Keep draft status and Angela's merge authority. Independent review and technical checks do not constitute human acceptance. A safe rollback reverts the focused implementation; research remains local and cleared shared data stays empty until admissible evidence is available.

## Handoff or stop condition

Hand Angela a local curator page, source/register instructions, dated verification and draft PR. Done for this phase means the tooling, researched sample, independent technical review and reviewable local preview are delivered with limitations. Owner acceptance, field confirmation, shared-display grants, real phone rehearsal and actual two-week usage remain open. Record progress and final verification in `docs/coordination/evidence/inventory/README.md`.


## Research map follow-up · Angela approved November 29

Angela said, “That's fine to include these as research only,” and asked to put them on the map or use their location. Accepted scope now includes an opt-in **local-only research overlay on the existing Scout Map**, independently labeled and separate from active/shared listings, listing counts and financial filters. This is an accepted owner decision, not a shared-display grant from a source. Preserve existing design, local destination, no paid services, no outreach/deployment and remaining six-hour team cap; no additional allocation is assumed. Codex remains sole writer; the source lead performs offline exact-address lookup; a fresh independent reviewer covers the new head.

Geolocation uses exact normalized Brooklyn address matches in the already-downloaded PLUTO 26v3 retail-property subset (updated November 23). Eight addresses cover nine records; same-address suites share an approximate parcel point and remain separate units. Five records at three addresses remain unplaced. No entrance or suite position is inferred. The city GeoSearch endpoint was unavailable after two access routes; further endpoint attempts stopped. Offline city data is a different evidence source, with its own provenance. No broker recheck occurred and source-check/confirmation dates did not change.

Pins and the research list offer dated source details, directions by address and explicit property inspection using the existing lookup. Research terms remain unknown in rent/area inputs; quoted advertisements appear only as unverified notes. No research record joins the shared inventory or normal listing filters. The layer is loaded only when the loopback-only local preview is explicitly started with LOCAL_RESEARCH_ENABLED=true; the hosted server has no research endpoint or injected loader. A bounded response allowlist excludes private notes and grants. The raw register remains ignored and unserved.

Additional authorized paths for this owner-requested mapping work: `preview/local.mjs`, `preview/local-research.mjs`, `prototype/local-research.js`, `scripts/tests/local_research.mjs`, `scripts/tests/local_research_journey.cjs`, `scripts/tests/local_preview.cjs`, alongside the existing approved inventory paths. Local geolocation evidence remains in ignored `.inventory-local/location-evidence.json`. Acceptance requires approximate pins, distinct suites, honest unplaced records, directions/property review, layer toggle, source/permission/date preservation, empty shared inventory, disabled endpoint in ordinary previews, blocked cross-origin data access, mobile usability and failure recovery. Merge into latest staging base preserves accepted Street View and evidence detail behavior.


## Listing queue and saved-place follow-up · November29

**Accepted owner decision:** Angela requested research leads in the listings queue, tagged as leads to research, a top-of-queue show/hide filter, and the ability to star/save listings, blocks and research leads. Continue within the remaining six-hour aggregate allocation and two-working-day limit; no new paid service, outreach or deployment. Feature scope is frozen for verification and review. Codex remains sole writer, with fresh independent exact-head review before technical completion.

Mapped research records participate in the queue's geographic and unknown-rent/area/evidence filters, with numeric financial values unknown. The five unplaced records appear in a separate queue subsection and are explicitly excluded from matched-area counts. The queue visibility preference persists in browser search settings, defaults to included, and applies to research entries without deleting their bookmarks. The independent R map overlay keeps its own visibility control; regular listing rent pins do not duplicate research pins. Research is never promoted to shared/confirmed inventory.

Use existing saved places: listing/research bookmark IDs in the device workspace, existing watched-block IDs for blocks. Save/remove controls are available on queue cards, detail views and research map cards; block Save controls remain in their accepted locations. Preserve existing saved notes, private leads, block sync behavior and lease-evidence snapshots. Saved places supplements its existing cards with bookmarks from the full inventory, including hidden research and formerly unrevealed catalog entries. Missing/revoked/local-unloaded records retain an honest unavailable bookmark with removal, without republishing stale private fields. A storage failure leaves prior state unchanged, names the failed action/item and offers Retry. Saving a research bookmark does not create a private lease copy or change evidence/confirmation dates. Listing/research bookmarks are device-local, not a new cloud synchronization feature.

Additional authorized paths for this owner-requested work: `prototype/journeys.js`, `scripts/tests/research_queue_saved.cjs`, `scripts/tests/dynamic_listings_journey.cjs`, `scripts/tests/listing_search.cjs`, alongside existing inventory paths. Source data remains ignored/local. Acceptance covers all14 tags, five unplaced labels, persistent show/hide, saving/removing all item types, reload and hidden-filter recovery, failed-write rollback and Retry, duplicate prevention, source/finance separation and mobile layout.

**Writer coordination:** Angela authorized cross-chat coordination in the scoring chat, verified through its direct human reply “Yes, coordinate the overlapping file.” Chat `01a229c1-d681-77f3-b06c-a9c91c57121e` agreed to leave `prototype/explorer.js` untouched until this review round finishes. Then Codex releases the file with an exact reviewed head and showResearch/default/read/reset hunks; that agent may implement narrow scoring-profile migration/reset/history changes in its isolated branch. Final integration/readiness/review refresh after PR41 merges into actual staging; Angela retains merge order/authority. Scoring weights, café preference and retail eligibility policy are untouched by this queue mission.


**Refined writer handoff:** The registered owners agreed to transfer explorer.js after the known shortlist correction is committed/frozen while the fresh read-only review runs, without waiting for hosted checks. The scoring agent owns only the agreed migration/reset/history/copy hunks on its isolated branch. Codex will request an explicit transfer back before any later explorer.js review fix; the scoring agent reports when its edits freeze. This is delegated method coordination under Angela's verified authorization, not merge authority.
