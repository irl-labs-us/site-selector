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
