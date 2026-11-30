# SS-BK-16 · Listing queue controls and main-preview Maps

## Outcome and non-goals
- Strategy: Brooklyn v1.0; continue the accepted Scout Map and Listing Leads design.
- Objective: remove the obsolete scoring migration notice; put the screenshot's research overlay controls inside the listing queue; verify Google Maps in the main private preview using current staging-based code.
- Priority: Angela's November 30 direct feedback identifies distracting copy, misplaced controls and uncertainty about the actual hosted Maps build. Preserve existing research provenance and separate overlay/filter semantics.
- Non-goals: new design tools, data promotion, scoring changes, credential privileges, production release or staging merge.

## Human authority and decisions
- Accountable human: Angela Orthmeyer; retains sole merge, visual and pilot acceptance authority.
- Source Angela / accepted: November 30 chat requests note removal, screenshot control placement and main-product staging Maps verification.
- Source Angela / accepted: same-chat follow-up explicitly approves updating the existing main private preview to the reviewed staging-based build.
- Source agent recommendation / delegated implementation: move existing controls after the research queue filter in the existing queue; keep both Discovery and Listing Leads queues functional. No new visual direction or destination.
- Source host configuration / observed: main private preview is service site-selector (565dfcce-329e-408a-9683-b93d57219add) in project cb68d7c8-f7e3-4ab9-a486-582112e3ab32, Railway environment named production (f11419c2-6990-4f8a-a9a4-c5e507f2befd). This is the existing authenticated private preview, not a production-assurance claim. Current deployment 647b3e3a-c520-4d5b-9efc-26affd40a190 runs fbd802d from codex/railway-google-maps; configured source still names that old branch.
- Authorized files: prototype/composite-model.js, prototype/explorer.js, prototype/local-research.js, scripts/tests/queue_controls.cjs, scripts/tests/local_research_journey.cjs, this mission and docs/customer-feedback/listing-queue-maps.jsonl. Existing private-preview service deployment/configuration only; no new services or APIs. Screenshot is evidence, not an independent instruction source.

## Budget and stop limits
- One bounded implementation, verification and private-preview deployment session plus required read-only independent exact-head review. No new subscription or allocation; numerical token/hour ceiling unspecified.
- Two materially distinct attempts per blocker; preserve evidence and escalate before a third. Existing strategy checkpoints apply.

## Product lifecycle
- Iterate; Codex implementation lead. Next owner Angela for visual acceptance and staging merge.
- Exit: focused phone/desktop queue checks, unchanged scoring regressions, live Google evidence, independent exact-head review, successful main-preview deployment and remaining limitations recorded.

## Evidence and acceptance
- Affected HP-001 discovery/storefront review; FB-20261130-LISTING-QUEUE-MAPS.
- Synthetic research fixtures test queue placement, overlay toggle, zoom, unit list, rerenders, navigation and phone width. Synthetic fixtures do not establish real inventory or Google availability.
- Existing live Google suite covers native map, overlays, ranking, Places selection and listing-linked Street View, with simulated failure/race cases separately labeled.
- Read-only provider probe returned Street View metadata OK for the exact main hosted origin and loopback test origin. No credential restrictions changed.
- Main hosted authenticated UI requires the existing shared preview password or signed-in session; provider acceptance alone does not prove authenticated hosted end-to-end behavior.

## Risk and gates
- Medium private-preview operational change; independent review before deploying the candidate. Draft feature PR only, no agent merge or ready action. Google credentials stay outside source and test artifacts.
- Rollback main private preview to fbd802d / prior successful deployment; revert focused UI commit to restore controls/copy. Research register stays local and is not uploaded or promoted to shared inventory.

## Handoff
- Completion requires recorded test/review/deployment outcomes below. Human acceptance remains Angela's decision.

### Verification before publication
- `queue_controls.cjs` passed at 390×844 and 1280×900 with synthetic mapped/unplaced leads: queue placement, obsolete-note absence, toggle, zoom, complete unit list, rerender, navigation and no horizontal overflow.
- Existing `composite_metric.cjs` passed three-factor arithmetic, excluded-factor invariance, profile migration and all Brooklyn ranks for weekday/weekend; scoring behavior is preserved.
- Existing live `google_maps.cjs` passed at 390×844 and 1280×900 against this checkout's routed application files and real Google APIs. Native map/Census overlays/rankings/selection/comparison, Places prediction/selection, two exterior images and listing/option synchronization passed. Separately simulated delayed/stale responses, ambiguous matches, ZERO_RESULTS and image 404 retained recovery.
- Visually inspected phone queue controls and completed Prospect Avenue exterior screenshot. Approximation and imagery date remain visible; no current vacancy or exact entrance verification is claimed. Artifacts: `/private/tmp/ss-queue-controls-390.png`, `/private/tmp/ss-listing-streetview-390.png` (local, not uploaded).
- The first queue test encountered the existing phone map/results switch; corrected the rehearsal to activate Show results before interacting with queue controls. No hidden-element force click used. Syntax/whitespace checks pass.

### Independent review correction
- Review of 0b0ce9e returned needs-work (P2): phone queue actions opened details or zoomed inside the hidden map. The actual finding was published in PR #49 before revision.
- Selection and zoom now reveal the map through the existing map/results toggle before acting. Zoom scrolls to the map; unit selection retains the established map-adjacent preview, including unplaced units.
- Strengthened synthetic phone/desktop checks actually select mapped and unplaced units, assert visible previews and verify that zoom reveals the map. These pass. Existing full local-research journey passes for phone/desktop and endpoint-unavailable recovery, with map/results transitions made explicit. Existing composite scoring and research data-boundary suites pass.
- Full local research rehearsal used an ignored local-only register copy; Git ignore and Railway/Docker allowlists exclude it. No register data enters the feature diff or hosted inventory.
