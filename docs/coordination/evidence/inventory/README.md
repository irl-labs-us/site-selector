# Inventory implementation evidence · November 29, 2026

Angela approved the [mission](../../missions/SS-BK-INVENTORY.md), six aggregate agent-hours, zero paid services and no outreach/deployment. Baseline: staging `9013f952294f5f515b9c49a0ddaf40c555957321`. Parent is the sole repository writer. Exact-head independent review will be published in the draft PR; it is distinct from human acceptance.

## Delivered and data boundaries

Fourteen first-party unit candidates are in the ignored local register and generated curator page. All are research-only; zero shared-display grants and zero direct confirmations established. Three representative cases cover disclosed rent, unknown rent, and separate units at one address. Conflicting possession, unit sizes, use and additional charges remain held. No listing photos, marketing descriptions, personal contacts or private confirmations are included. Research-only files are not committed because this repository is public. Source checked means inspected, not newly published or independently confirmed. Source-service caching remains a limit.

The source lead delivered read-only research; no external communications occurred. The existing inventory was empty at staging and remains empty. Earlier unmerged observation records were not reintroduced. Curator output stays outside served assets. The owner-facing changes support per-fact grants/dates, expired financial facts becoming unknown, failed-source checks, confirmed-detail rendering, duplicate-unit holds and preserved private evidence snapshots.

## Verification

- `node scripts/tests/curated_storefronts.cjs`: passes record permissions, identity, safe source/date checks and New York day-14 boundary.
- `node scripts/tests/listing_search.cjs`: passes geometry/filter/request coverage and confirmation expiry unaffected by page rechecks.
- `node scripts/tests/inventory_facts.cjs`: passes independent claim dates/grants, stale rent/area exclusion, unscoped legacy terms becoming unknown, source failure, duplicate units and date boundaries.
- `python3 -m unittest discover -s scripts/tests -p test_inventory_review.py`: three tests pass for local-only queue behavior, dates, source failure, escaping and invalid input.
- `scripts/tests/inventory_journey.cjs`: Chrome phone 402×874 and desktop 1280×900 pass both confirmed detail routes, stale rent unknown, field dates, real private save/reload preserving original dates, and no overflow/runtime errors. The private curator page passes fourteen-record search, separate suites and review-state filters at phone width.
- Existing `scripts/tests/dynamic_listings_journey.cjs`: 27/27 cases pass across phone/tablet/desktop, including listing filters, empty/stale results, source errors and research-request boundaries. Network services were blocked deliberately for deterministic browser checks.
- Feedback record normalized and reloaded by the project harness with zero rejections. General pytest harness suite could not run because pytest is absent; no harness implementation changed.
- `git diff --check`: passes. Local register and review page are ignored and outside `prototype/`.

Reproduce the browser check with the installed Playwright module path in `PLAYWRIGHT_MODULE`, running the local preview with `PORT=8986 node preview/local.mjs`. Supply `EXPLORER_URL=http://127.0.0.1:8986` and optionally `CURATOR_REVIEW=<absolute local review.html>`. The optional real research curator check is a local acceptance check, not a CI requirement, and is not distributed. Synthetic case screenshots/results are in `/private/tmp/ss-inventory-qa`; existing journey results are in `/private/tmp/ss-dynamic-listings`. They are QA fixtures, not availability evidence. No physical phone was exercised.

## Visual and human review

Fresh screenshot-only critic completed two bounded passes. Initial scores: detail 8/10, curator 6/10; second: detail 8.5/10, curator 8/10. Applied concrete findings: labeled confirmation date, separated claim groups, aligned curator controls to existing styling, promoted units and key figures, corrected monetary-charge wording, and made held area/rent-period uncertainty visible. Subtraction pass removed repeated front-page methodology and kept extended notes under evidence. Aesthetic scores are judgment, not technical proof. Angela retains copy, visual and phone acceptance; actual owner decision changes are untested.

## Operating handoff and limits

See [curation instructions](../../../operations/INVENTORY_CURATION.md). First weekly review: December 6; November 29 evidence expires at the start of December 13 in New York unless renewed sooner. No calendar reminder or unattended checker is activated. RIPCO has a human-manual-only boundary under its inspected source terms. No other source is automatically fetched by the new tool. Public-record context was not newly joined to these units. Actual display grants, direct confirmation, real entrance pins, café suitability and two-week pilot findings remain open.

Implementation stayed within the approved six-hour aggregate active-session proxy; no incremental paid service was used. Token/billing measurements are not available. Long-term maintenance ownership and expansion return to Angela after the trial. No production deployment, merge or ready-for-review transition is authorized. Rollback reverts the focused changes; local research remains separate. Previously downloaded private copies cannot be remotely erased by this local workflow.


## Accepted research-map follow-up · November29

Angela explicitly approved including the candidates as research-only and requested use of their locations. The existing local Scout Map now supports a distinct R overlay, separate from shared inventory, listing totals, financial filters and calculator inputs. The local register remains ignored; no record was promoted or publicly republished. New scope and host/data boundaries are recorded in the mission and curator handoff.

The source lead matched eight unique addresses covering nine unit records to existing downloaded PLUTO26v3 (updated November23), exact normalized house/street and unique BBL only. Locations are approximate parcel references, never entrances. Five records at three addresses remain unplaced with address directions and on-demand property review. Two suites at one address remain distinct. Lookup provenance is private/local `.inventory-local/location-evidence.json`. GeoSearch failed via two access routes; retries stopped and the independent offline source was used. Geolocation did not advance listing check/confirmation dates. No broker source was rechecked.

Verification on the updated staging base `8bcd6704087a753a8ffc83e7f46d50d39fa32362`:

- `scripts/tests/local_research.mjs`: research response allowlist excludes private notes/grants and numeric financial inputs; direct confirmation forced unknown; duplicate IDs, invalid/future dates, unsafe sources, wrong/out-of-range/entrance pins rejected or held; distinct suites and withdrawals/revocations handled.
- `scripts/tests/local_preview.cjs`: pass; ordinary previews omit loader and return404 for research API; original serving, traversal, symlink, method and browser-key boundaries retained.
- `scripts/tests/local_research_journey.cjs`: pass on402×874 phone and1280×900 desktop. Nine mapped records/eight address locations, grouped clickable markers, separate suites, five unplaced units, directions links, property inspection with blank financial inputs, toggle, zero shared promotion, raw-register404, foreign-Origin403, no overflow/runtime errors. Detail scrolling bounded and map search does not cover its heading. Simulated503 preserves usable base map with explicit error. Results/screenshots stay local under `/private/tmp/ss-research-map`.
- Existing dynamic listing journeys pass27/27 on phone/tablet/desktop with research enabled; existing curated, listing-search, inventory-fact and parcel-review tests pass. Three Python curator tests pass. Source quality and physical-phone acceptance remain human checks.
- Fresh screenshot critic scored initial research UI6/10. Applied all concrete findings: bounded/collapsing unit list, consistent location-status rows, shorter held summary with detailed evidence disclosure, separated map/details to prevent control overlap, compact research key on map. Own final visual inspection and browser geometry check verify these changes. One bounded critic pass; no post-fix score is claimed.

Safe base reconciliation retained both accepted Street View snapshot and inventory evidence detail sections. Current exact-head review is recorded in the draft PR; old-head review does not authorize this follow-up. Local server enablement is explicit (`LOCAL_RESEARCH_ENABLED=true`); hosted preview server has no research endpoint/loader. Research display uses only local research fields and requires no external broker request. Map tiles and user-clicked source/direction/property links retain existing behavior. Manual prototype preview stays local; no deployment or merge.


### Independent provider finding and correction

The fresh reviewer returned needs-work on `435e51f791d32212b1b7b3d54d6b874f581d88d7` for one P2: research cleanup assumed the old map exposed `off`, while the accepted Google adapter supplies `on`/`emit` only. Applying filters recreates the map and could throw. The actual finding was published on PR41 before correction. The focused fix makes listener detachment optional; it does not change the adapter. The existing adapter already removes native listeners when disposing a map.

A phone/desktop regression exercises map replacement with the on/emit-only contract at the research cleanup boundary. The first crude simulation also disabled Leaflet internal disposal and failed in Leaflet; the bounded simulation leaves vendor internals intact and hides only the method observed by research cleanup. This is simulated provider-contract coverage, not a live Google Maps smoke test. Product code changed only at the optional detach call; original listing/regression evidence remains applicable, and the complete focused research journey is rerun after the fix. Fresh exact-head review is required again before technical approval.


## Queue and saved places · accepted November29 follow-up

Angela requested tagged research leads in the listings queue, top-of-queue show/hide and saving listings, blocks and research leads. All14 current research units appear under the accepted queue semantics: nine mapped records can match geography; five unplaced records remain in a clearly separate subsection excluded from matched-area counts. The preference persists in browser search settings. Tags, source dates, unknown financial inputs and zero shared/confirmed inventory are preserved. Existing research map control remains independent and is labeled Zoom to research locations for its actual operation.

Save/remove now bookmarks listing/research IDs in the existing device workspace. Existing watched-block controls and authenticated block-sync hook remain compatible. Saved places retains legacy cards/notes and adds items absent from the formerly restricted catalog view, including hidden research. Bookmarking changes no source/confirmation date or grant. Missing/removed inventory remains an honest removable bookmark. Storage failures preserve previous state, name the failed action/place and expose a tested Retry action.

Verification:

- New `scripts/tests/research_queue_saved.cjs` passes phone402×874 and desktop1280×900:14tags,5unplaced, show/hide reload, save/remove all three categories, hidden research retained in Saved places, reload, no duplicates, source dates and blank financial inputs, failure rollback and successful block Retry, no overflow/runtime errors. Private screenshots/results: `/private/tmp/ss-research-queue`.
- Updated listing-search unit coverage confirms research is distinct from confirmed evidence and obeys unknown-rent exclusion. Existing inventory/curated/projection tests and3Python curator tests pass.
- Research map phone/desktop journeys plus provider-contract simulation and503recovery pass with research in the queue; no research rent pins duplicate the independent R layer. Raw register remains ignored and unserved; no raw data publication.
- Existing dynamic listing suite passes27/27 on this checkout's research-disabled local preview18986; evidence `/private/tmp/ss-queue-regressions/results.json`. One original viewport assertion observed sub-pixel camera rounding after the added queue controls changed layout (about0.8m at the tested zoom). Pre-change isolated baseline passes3/3. The regression now requires exact search geometry and zoom plus at most one CSS pixel of camera roundoff, rather than floating-point identity. Source-count assertions now open the intentionally collapsed Sources and filters disclosure. No ranking/search-area relaxation was introduced.
- One fresh screenshot critic pass scored hierarchy8/10, clarity7/10, state visibility8/10 and mobile8/10. Addressed findings: matched/unplaced counts first with source breakdown disclosed; action label Zoom to research locations; failed saves identify target/action with a real Retry control. Subtraction pass removed the long top count paragraph; Angela retains copy/design/phone acceptance.

An initial attempted baseline/regression launch used occupied port8987; those outputs are not used as current-checkout evidence. Owned previews18986 and18988 supplied the ordinary/current and archived baseline comparisons. The baseline archive setup was corrected for the host Python tar API before comparison. No other process or worktree was changed. Feature scope is frozen; only bounded fixes/verification and independent review remain. Scoring chat holds explorer.js until this exact-head review handoff, as recorded in the mission. No scoring weights/eligibility changes are included.


### Saved-card atomic removal correction

Fresh reviewer `/root/queue_saved_exact_review` returned needs-work on `fc7467aeaa62875f9c0f89aec29532a3e7411b45` for a P2: existing Saved places cards use legacy data-save controls, which could mutate the bookmark before storage succeeds. The actual finding was published before correction. Existing controls now delegate through the atomic handler via the authorized journeys scope; notes/legacy card layouts are preserved. Successful Retry clears the stale retry action before Saved places rerenders, and legacy controls update their saved state without discarding input fields.

The dedicated phone/desktop regression now also reveals the catalog, saves a listing, injects failure on legacy removal, verifies the bookmark/card/note stay intact, restores storage, successfully retries removal, verifies no stale Retry, reloads, and saves again through the legacy control with correct button state. This is one bounded correction round for the actual finding; the full prior27-case listing evidence and dedicated queue/map suites remain separately inspectable. No index.html or governance changes were required.
