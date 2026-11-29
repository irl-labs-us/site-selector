# SS-BK-04 · Choose a Brooklyn location and compare blocks

Angela authorized implementation and private rehearsal of a user-defined search radius and the first ranking model under Brooklyn strategy v1.0. The decision is whether differences between two locations and two sets of priorities make sense before final map design. The private preview uses on-device street search and scoring, with external map tiles. This iteration uses no paid map integration.

## Assignments and handoff

The geospatial lead delivered the Kings County address/intersection index, street geometry and neighborhood anchors. The places engineer delivered the versioned Overture Places subset, reproducible query, and source notices. The economist delivered the ranking model and reviewed its integration. The frontend/integration lead owns the phone workflow, deployment and verification. Angela owns the review, final design direction and staging merge.

## Acceptance

Choose two Brooklyn locations manually, change radius, and explain each leading block using the enabled signals, local median, and measured sample size. Check a simulated GPS fix, moving the center, custom radius, all signals off, and opposite café preferences. Each Overture record must have a numeric confidence strictly above 0.70. A saved block keeps its existing catalog identifier. Manual and detected location, rank preferences and financial inputs stay on the device.

This phase covers the private preview and model review. A physical GPS rehearsal, rent estimates, Airbnb coverage, full map design and human pilot acceptance remain separate. No new hour or token allocation was supplied. Pause after two distinct failures on a blocker or on a privacy or decision-changing discrepancy. The review handoff is the private preview and draft PR.

## Reference-based search revision

Angela supplied Airbnb screenshots to specify the sequence. Show Brooklyn recommendations on entry; open a location picker with Nearby, manual search and suggested areas; request browser permission when Nearby is selected; then present area recommendations with a large interactive map and filters. Radius and independent priorities use sliders in a modal with an explicit apply action. Draft filter changes can be cancelled. Suggested areas derive from the existing measured street model.

The preview now uses vendored Leaflet 1.9.4 and OpenStreetMap tiles. Tile requests reveal the visible map area to OpenStreetMap. Exact search input, scoring and financial worksheets stay in the browser. Mapbox remains an option for later provider selection. The current private preview requires no map token.

## Census geography and pedestrian intersection

Angela requested the source Census block/block-group polygons as a heat map, plus a spatial intersection of pedestrian network data. This pass adds household density, median income, weekday AM and weekend AM layers on the actual block-group polygons. It retains the current ranking inputs. Technical acceptance covers source joins, line segments crossing polygon borders, missing period coverage, layer/off controls, opacity and GEOID popups on desktop and phone-width browsers. Angela owns interpretation and final acceptance.

## Block exploration

Angela requested removal of green circles and a map zoom when exploring a block. This pass removes the green candidate dots and search-radius outline. Numbered recommendation markers remain actionable. Opening a block from results, saved places or a marker displays its details alongside a street-level map centered at zoom 17. A blue diamond identifies the catalog midpoint. The pane retains Census heat controls, save actions, nearby places and storefront leads. Returning to discovery restores the search settings.

## Composite metric

Angela delegated creation of a composite using this and other chats and requested it as the default choropleth with component layers available. The implementation continues the existing preview and map design. Agent-recommended weights, evidence review and missing-input handling are documented in docs/research/COMPOSITE_METRIC.md. The same group composite drives recommendations and polygon colors. Angela owns final acceptance of weights and business interpretation.

## Live component controls and income history

Angela requested independent real-time component toggles, shorter map cards and a historical income signal. This revision adds map-level switches, collapsed calculations, and an optional historical income component that starts off. It continues the accepted map and preview. The agent selected the non-overlapping ACS periods, inflation factor, conservative uncertainty method and >=98% boundary overlap rule. Those methodological choices are documented for Angela's review. Browser checks cover immediate score changes, viewport and selected-popup preservation, all-off, weight restoration, and income-period details.

## Map weight sliders and median fallback

Angela requested on-map sliders that update immediately, median substitution for missing components, and compact median comparisons without measured-group counts. This revision adds weight sliders beside the live switches, computes fallbacks from observed-only Brooklyn medians, marks estimated inputs, and reports relative differences in recommendation/calculation bullets. Technical checks cover weighted arithmetic, median value and median fit substitution, retained observed coverage, zero-median comparisons, slider updates, switch/weight restoration, selected-popup retention and mobile layout. Current starting weights score all 2,156 groups with fallback where needed.

## Rent tradeoff and water/park exclusions

Angela requested estimated commercial rent in the composite and removal of water/park-only blocks. This revision uses the newest available public DOF rent-received medians (2024), annualized and joined by Census tract, with a one-vote lower-rent component and explicit benchmark source details. Agent-selected implementation choices include the median fallback, 100 m² residual-land threshold, and exclusion of >=90%-park groups with zero households. These are recorded in the metric methodology. Geographic masking applies to map polygons and recommendation/save-detail entry points. No saved records are deleted. Technical acceptance covers source/unit joins, lower-rent preference, geometry masking, preservation of park-edge commercial streets, and the deployed desktop/mobile workflow.

## Shared names and value formatting

Angela requested concise, consistent component labels with icons and both the actual value and its median comparison. This pass centralizes names/icons, displays values in black bold, and uses green up-arrow/red down-arrow deltas. It explains zero-median comparisons via units and tooltips. This accepted direction applies to controls, recommendation details and calculation details. The pending rent/land pass also adds authoritative NPS park boundaries, bringing the exclusion to 50 groups and 80 stretches. Browser and arithmetic evidence is attached to the draft PR.

## Two-block comparison and component help

Angela requested selecting two map blocks for side-by-side comparison, including composite/component values and rent-versus-foot-traffic tradeoffs, plus component definitions next to sliders. She then requested a closed accordion so the map has more space. This revision adds A/B selections from street markers or Census polygons, removal/replacement controls, a comparison table and a shared-area rent scenario. Scores and table values use the same live model as the map. A same-geography note explains ties. Median estimates remain labeled.

Each map weight control has an accessible info button with meaning, units, source date and scoring direction. Components start in a closed native details accordion. The comparison’s 750 sq ft starting size is an agent-selected editable scenario based on the provisional pilot size, and stays local. Current asking rent, additional charges and door traffic still need confirmation. Technical checks cover marker/polygon selection, two-item limit, removal, source values, common-area monthly arithmetic, live weight changes and closed/default mobile layout.

## Component sensitivity and visible directions

- **Objective:** Explain uneven sensitivity and make each component's preferred direction explicit. Scope covers analysis and reversible preview labels. Ranking weights and methodology remain unchanged.
- **Strategy / stage / lead:** Existing Brooklyn discovery mission, Iterate, preview integration lead. One accountable operator, no additional agents assigned.
- **Human authority:** Angela owns economic interpretation, future scoring choices and merge approval.
- **Priority and uncertainty:** User reports uneven changes. Analyze one-tick and full-range changes, sparse values, median fallback and shared group scores before retuning. Actual custom settings and commercial outcomes are outside these tests.
- **Budget and stop limits:** Existing bounded private-preview phase. No new allocation supplied. Stop after two failures on one blocker or a privacy or decision-changing discrepancy.
- **Evidence:** docs/research/WEIGHT_SENSITIVITY.md and scripts/analyze_weight_sensitivity.cjs. 112 one-tick scenarios and 1,953 sweep scenarios. The script checks scoring arithmetic against the production model.
- **Acceptance:** Nine direction labels in map controls and Filters. Café direction follows both draft and applied preference. Keep the accordion closed by default. Verify desktop and phone layouts, help dialogs, and unchanged model tests.
- **Risk and gates:** Low, reversible labels and read-only analysis. Existing private-preview deployment only. No staging merge or PR readiness action by agents.
- **Handoff:** Analysis report and private preview for Angela's review. Technical evidence supports the analysis and controls, with human acceptance still pending.

## Authorized composite revision

- **Strategy / objective:** Current Brooklyn discovery mission, Iterate. Angela authorized optional rent, walking access in place of station counts, simpler income and less sensitive controls on November 28, 2026.
- **Operator and authority:** Preview integration lead implements and verifies. Angela retains acceptance, interpretation and staging merge authority. One operator, no additional agents.
- **Scope:** Rent off by default but retained in comparisons; ACS median household income; street-network walk to subway entrances; fixed 100% share controls with proportional redistribution and isolated filter drafts. Unchanged sources and geographic rules remain in force.
- **Priority and evidence:** Prior sensitivity analysis identified sparse station/rent inputs and a low-total vote amplification. COMPOSITE_REVISION.md records the replacement sources, assumptions, before/after rankings and 98 perturbations. Changes do not establish economic predictive validity.
- **Budget and stop limits:** Existing private-preview phase only. No additional allocation supplied. Stop after two failures on one blocker or a privacy or decision-changing discrepancy.
- **Acceptance:** Routing and arithmetic tests; score sensitivity bound; optional rent and all-off recovery; live map/recommendation/comparison updates; filter cancel/apply; desktop and phone layouts. Actual walking-route and business acceptance remain with Angela.
- **Risk and gates:** Reversible private-preview model revision. No database, financial-data or staging merge changes. Shared implementation and evidence are in the existing draft PR.
- **Handoff:** Private preview and docs/research/COMPOSITE_REVISION.md for owner review. Human acceptance remains pending.

## Map labels match listed recommendations

Angela requested a heat-map-led view with no scattered arbitrary-looking ranks, retaining only the numbers for the recommendations displayed in the left list. The preview integration lead implements this reversible UI revision under the existing discovery mission (Iterate). Map labels now match the first `limit` list entries and expand with Show more. Nearby listed labels share a selectable grid, at most five per row, and regroup on zoom; they are ranks rather than counts. No other candidate labels appear. Street details retain rank and composite score. Polygon details identify the top street rank within the current search and retain the composite, including on component layers. A polygon without a ranked street is explicitly unranked in this search. No scoring or data source changes are authorized in this pass.

Technical acceptance covers matching list/map ranks at desktop and phone widths, overlapping-label selection, Show more, selected street and polygon details, and an uncluttered exploration map. Existing private-preview budget/stop limits apply. Angela retains interpretation, final visual acceptance and merges. Handoff is the private preview and existing PR; independent review and hosted checks apply before closing the task.

## Linked group recommendations and comparison popup visibility

- **Objective / source / status:** Angela requested list-to-map hover highlighting, map-to-list selection and scrolling, visible comparison popups, one recommendation per block group, and consolidated nearby map recommendations. These requirements were explicitly accepted in the November 28 chat. The implementation choices below are the preview lead's routine mapping of that scope.
- **Strategy / stage / owner:** Existing Brooklyn discovery mission, Iterate, preview integration lead. Angela retains ranking interpretation, human acceptance and merge authority.
- **Scope:** Deduplicate the existing street ranking by Census GEOID while retaining all street records and unchanged composite values. Number unique group recommendations. Share hover/focus/selected state between cards, labels, polygons and representative points. A selected group outside the initial shortlist adds one representative card rather than every intervening rank. Nearby listed recommendations become labeled count clusters, zooming to members or presenting choices at zoom18. Comparison changes resize/reposition popups after layout and keep them clear of map controls.
- **Evidence and acceptance:** Composite and radius tests, unique-group/incomplete-input assertions, desktop/390px browser checks for hover, keyboard focus, cluster zoom, selected-card scrolling, comparison add/remove title visibility, map polygon selection outside the first five, and Show more uniqueness. Independent review of the final pushed head and hosted covenant checks are required. Actual-device and human visual acceptance remain pending.
- **Limits / handoff:** Existing authorized private-preview phase and budget limits; no new allocation supplied. Stop after two failures on one unresolved blocker, or a privacy/decision-changing discrepancy. No database or financial-data changes. Private preview and current PR are the review handoff. No merge or production certification by the agent.

## Commercial capacity and compact component direction

- **Objective / authorization:** Angela asked to address high-household areas with low commercial availability, then explicitly requested only an up/down arrow beside each component name with longer explanations in the info card. Continue the existing Brooklyn private-preview mission (Iterate).
- **Accountability:** Preview integration lead implements and verifies. Angela retains human interpretation, acceptance and merge authority. One operator; independent review is required after publication.
- **Agent-selected implementation choices:** Default reversible recorded-retail proximity filter at 100 straight-line meters; optional owner override; union of PLUTO26v3 retail lots and DOF2025 registered properties; retail supply within400m as a 10% component, funded by reducing households/jobs five points each; dated property-level vacancy context outside scoring. These are delegated pilot assumptions for review, not owner-approved economic calibration. Keep rent/trend off by default, fixed-share sensitivity, unique groups, clusters, linked selection and local financial boundaries.
- **Evidence and scope:** docs/research/COMMERCIAL_CAPACITY.md, archived minimal public snapshots, scripts/build_commercial_sites.py, prototype/commercial-sites.js, scripts/analyze_commercial_capacity.cjs and scripts/tests/commercial_sites.py are supporting artifacts for the authorized commercial-evidence change. No ownership, lease-expiration or financial fields are retained. Reported vacancy is December2025 context; incomplete2026 filings are excluded. Zero recorded supply is not a legal or leasing determination.
- **Acceptance:** Reproducible source joins/deduplication, threshold and cross-boundary tests, incomplete-period rejection, group/candidate counts, adjustable retail component and map layer, matching default commercial mask/list, filter cancellation/override/reset, source/context details, compact arrow placement and draft café direction. Rehearse at desktop/390px and preserve linked map/popup behavior. Independent review and hosted checks apply before closing.
- **Budget / stop / handoff:** Existing authorized private-preview phase, no new allocation supplied; stop after two attempts on one unresolved blocker or on privacy/decision-changing discrepancy. Handoff: preview, current PR and evidence report. Human review of stock/availability assumptions, threshold and weights remains pending. No agent merge or production certification.

### Optional shop setup · November 29

Angela accepted the [separate Shop Profile design](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc?file=jo9cvZwupL36dPMpySZbuM) after the [two-sketch review](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc?file=no84N6vaB7gLVyvuHtCJsS). Her implementation request specifies optional setup, storefront-specific costs in the calculator, and a return to the same block after saving. Shop figures can be used in this tab or explicitly saved to a signed-in profile. The local phone and desktop rehearsal used fictional figures. The desktop profile endpoint was simulated. Angela retains acceptance and merge authority.
