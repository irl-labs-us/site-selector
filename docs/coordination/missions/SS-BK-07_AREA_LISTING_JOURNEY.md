# SS-BK-07 area and listing journey

## Outcome and authority
Angela requested implementation of the accepted Magic Patterns storefront explorer in the actual app, preserving real data and existing functions. Brooklyn strategy v1.0 remains the scope. The accepted sequence is area selection, parameter-based block exploration, listing investigation, and optional capture or traffic-responsive rent calculation.

The design reference is https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc?file=4deNcCZNGVfXSs27bb6Fn6. Angela accepted this direction in the current chat. Phone map/results navigation, combined filters and composite priorities, browser history and saved block continuity are included. Existing data provenance, private profile behavior, OCR, city records, field counts and comparison tools must continue working.

## Execution and evidence
Implementation and browser verification are authorized in this session with no paid integrations. No numerical budget was supplied. Two materially different attempts per blocker. Use a single feature branch from staging, a draft PR, independent code review and configured readiness checks. Angela retains merge, release and human acceptance authority.

Required evidence includes existing model and governance checks, regression checks for filtering and state recovery, and Chromium rehearsals at phone 390 × 844, iPad 768 × 1024 and laptop 1280 × 900. Real-owner and physical-device validation remains a separate acceptance decision.

## Risk and handoff
Ordinary reversible UI change using existing public data. Preserve source rights and dated availability gates. Financial inputs continue to follow the existing tab-session and explicit personal-profile save contract.

The handoff goes to Angela with the draft PR, screenshots, results and remaining limitations. Completion requires the implemented journey and passing relevant checks. No merge or deployment is authorized by this mission.

## Verification and decisions
The implementation uses the existing Leaflet map, all ten composite components, city data, dated listing records and browser workspace. Neighborhood combinations use the existing named-intersection anchors and adjustable radius, explicitly labeled in the UI. No neighborhood boundary polygons or live listing feed were introduced. Unknown asking rents remain visible for follow-up. The empty permissioned shared inventory stays empty.

Shop figures retain tab-session and explicit personal-profile persistence. Search filters and composite priorities are saved separately in this browser under the owner-scoped workspace key. The existing financial model defaults to a 100% response to traffic change; an editable 0–100% sensitivity allows a more conservative scenario.

Forty-eight actual-app Chromium scenarios passed at 390 × 844, 768 × 1024 and 1280 × 900, covering area combinations, filters plus weights, cancel/reset, listing drill-down and history, saved blocks/reload, capture, rent filtering, clustered map previews, field counts, private backups and remote lookup failure. Targeted regressions also cover catalog assessment admission, sensitivity reload, filtered polygons, Locations layer cleanup, calculator visibility and date expiry in exploration and listing details. Three additional checks enabled, weighted and restored the optional rent component. Existing radius/composite, curated-inventory and parcel-review checks passed. The Python suite passed 114 tests.

A fresh visual critic rated the initial implementation 7/10 and flagged clipped phone actions and overlapping map pins. Both were addressed with a phone action grid and grouped listing pins. The bounded second pass rated it 8/10 and identified header crowding and a redundant Saved places action. Saved places now sits in the main tabs, with the redundant phone title band removed. Angela retains visual acceptance.

Independent review of the first head requested changes to catalog tool admission, sensitivity restoration, filtered overlay refresh, calculator visibility, obsolete map layers, expiry invalidation and comparison history. The corrective batch addresses those findings together and adds regression cases before re-review of the final head.

The framework installation doctor reports existing generated-AGENTS drift and a legacy governance workflow inconsistent with the configured single-human profile. These baseline conditions are outside this UI change. The configured PR checks and independent review remain required.

Physical phones, Safari, camera permission prompts, live account services and owner decision quality remain unverified. Browser tests use synthetic input in disposable profiles and block external requests, while exercising the real bundled datasets.

## Layout revision authorized November 29
Angela requested implementation of the independent layout review in the current chat, preserving the real data and existing tools, followed by fresh independent design review and responsive journey tests. Accepted changes include a compact search-first workspace, contextual optional tools, one business-filter and priorities editor, block-first map information, and a listing-first detail screen with one return action.

The main map now shows block suitability before listing prices. Selecting a block reveals its listing pins. Existing location investigation, capture, assessment targets, comparisons, calculator and field tools remain accessible in contextual sections or Tools. The weighted model, source assets and persistence contracts remain the existing implementations.

The cumulative PR now exceeds the repository's 1,000-changed-line size threshold and is classified high risk for review purposes. An independent review of the exact final head and Angela's merge decision remain required. This classification reflects cumulative scope rather than a change to authentication or backend configuration.

Layout verification: all 54 Chromium journey scenarios passed across phone, iPad and laptop; the final expired-listing return-action regression also passed on all three. The existing Python suite passed 114 tests and radius, composite, curated-storefront and parcel-review checks passed. Live public-map screenshots were inspected separately from the network-isolated functional suite.

The fresh design critic rated task order 4/5, navigation 4/5 and visual consistency 4/5 (original task order 2/5). Its remaining requests were a direct zoom action for ranked blocks and tighter phone filters. Both were implemented and accepted in its bounded follow-up; this is an agent review, with Angela's visual and editorial acceptance still pending. The map begins at y279/272/272 on phone/iPad/laptop, compared with y489/509/518 before this revision. This subtraction pass removed repeated headings, duplicate configuration surfaces and premature optional actions while preserving access to their tools.

Decision sources: Angela authorized this revision and existing design destination; framework guidance requires a fresh critic and subtraction pass; contextual tools, compact disclosures and a ranked-block zoom action are agent recommendations implemented for review. No new prototyping tool or visual direction was chosen. Physical-device Safari, camera prompts and live account workflows remain outside the browser rehearsal evidence.

The independent code review of layout head 56bbc756 requested two state fixes: ordinary typed/suggested/Nearby/map-area searches were not persisted, and browser history omitted the applied radius and composite configuration. The corrective batch commits those search changes through the existing persistence wrapper and snapshots/restores complete applied search settings. History restoration rebuilds the map so its origin marker, viewport, controls and places agree with the restored settings. The reviewer independently reproduced and then verified this correction. Two new three-device regressions cover typed search/reload/listing history and distinct searches with weights/radius/day across Back, reload and Forward; the latter asserts actual Leaflet center and zoom. Final journey coverage is 60 scenarios, twenty per viewport.

## Locations panel reformat authorized November 29
Angela requested reformatting of the Locations panel shown in her screenshot. Within the accepted app/brand direction, the agent recommendation is lookup first, selected property next, then personal locations, shared listings and the expandable Atlantic Avenue reference. Existing source data, availability gates, capture, review, lease editing and comparison handlers remain in place. Phone lookup precedes the map; choosing a pin scrolls directly to it and shows a live selection hint. This is an accepted implementation scope from Angela; visual/editorial acceptance remains hers.

The fresh artifact-only critic accepted the panel: task order4/5, hierarchy5/5, font/spacing5/5, phone usefulness4/5. Its map-handoff caveat is exercised in the responsive browser tests. Six focused checks passed (lookup, property review, Atlantic division changes/private-edit access, add, management, and map-pin activation/selection/cancel across three sizes); they extend the complete journey suite to66 scenarios. Synthetic data remains in disposable browser profiles. Existing curated inventory and parcel-review checks passed. Physical Safari and live account workflows remain unverified.

PR19 is based on an older version of this UI and concerns the separate map-provider/infrastructure worktree. Its current uncommitted scope is Google locations, Google tests and its own mission, separate from this panel's writer scope. This revision stays on PR18; later integration must carry forward the latest accepted UI rather than overwrite it with the older branch snapshot.

The full regression run caught a phone history viewport mismatch introduced by the new Locations map height. Applying the Locations body class at the start of layoutJourney, before Leaflet map initialization, corrects this; the existing center/zoom history regression then passed on all three viewports. The independent reviewer confirmed that placement and independently reran pin selection/cancellation on all three devices. This keeps the reformat's map behavior consistent with the existing navigation contract.

Final frozen-code verification:66/66 Chromium journey scenarios passed,22 each on phone390×844, iPad768×1024 and laptop1280×900. Syntax, whitespace, curated-inventory and parcel-review checks passed. The browser was refreshed and Locations opened for Angela's review with her existing workspace intact.

## Filter summary placement authorized November29
Angela requested moving the applied filter/composite summary under or next to Filters & priorities. It now sits beneath that button in the desktop/tablet search header and spans the next header row on phone. The summary remains expandable and refreshes in place; the area below tabs contains only contextual map/results actions. This is Angela's placement request implemented in the accepted visual direction, with no changes to filter or scoring behavior. A fresh artifact-only critic accepted association4/5, readability4/5 and responsive spacing5/5, with no blockers. Responsive captures show no horizontal overflow.

Twelve targeted existing journey checks passed: applying traffic filters and weights (including single updated summary), cancel/reset, compact header/filter controls and browser history, each on phone/iPad/laptop. JavaScript syntax and whitespace checks passed. The previous complete66-case run remains the baseline; this bounded placement change reruns affected cases rather than claiming a fresh full run.

## Independent responsive layout review authorized November29
Angela requested a fresh independent review of the updated layout on phone, iPad and laptop, with remaining spacing/order issues fixed. The review used36 rendered states (map/results, filters/priorities, block detail, calculator/shop setup, listing detail, Locations/review, Saved and Tools) at390×844,768×1024 and1280×900. No horizontal page overflow was observed.

The fresh critic identified two validated corrections: selected-block identity and next actions were below the phone map/tablet factor list; the rent-calculator shortcut interrupted the listing requirement fields. The implementation moves a compact block overview/action group ahead of map/evidence, keeps supporting evidence expandable, and places the rent helper after both listing fields as a secondary action. Existing handlers, metrics, data and source gates are retained. These are agent recommendations within Angela's authorized corrective scope, presented for her acceptance in the same local app; no new design destination or direction was chosen.

Two initial findings were retracted after correcting screenshot methodology. A full-page capture of an active top-layer shop dialog included background beyond the viewport; actual modal bounds are0,0 and exactly the viewport at all sizes, with the first field visible. Likewise, actual post-submit location-review viewports already start at the selected address/details. Those flows needed no ordering changes. Preserve this distinction in evidence rather than treating screenshot artifacts as product defects.

The bounded follow-up accepted both real corrections, rating task order, spacing, type/action hierarchy and responsive usability4/5 on each device, with no remaining visual blocker. This is an artifact review, not Angela's acceptance or proof of accessibility. A new three-device regression checks overview/action-before-map ordering, retained factor evidence, listing drill-down, contiguous rent/area fields and the rent helper applying both draft criteria before opening the existing calculator. Those3checks and the existing radius/composite/curated/parcel checks passed. Full regression evidence follows below. Physical Safari/devices, camera prompts and live account workflows remain outside this rehearsal.

Final verification of this review batch:69/69 Chromium journey checks passed,23 per viewport, including the three new ordering/criteria regressions. All existing radius/composite/curated/parcel checks and syntax/whitespace checks passed. Fresh technical review found no actionable local delta issue before exact-head publishing. The independent screenshot review and functional rehearsals are separate evidence; no live participant results are implied.
