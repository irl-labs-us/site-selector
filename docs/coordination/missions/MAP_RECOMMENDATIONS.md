# Map recommendations · worksheet goals

**Current status:** Accepted map/card integration was applied and independently approved in Plan A at `572ebd7`. A separately scoped pan/zoom comparison repair (distinct purple for Both, chosen by Angela) is implemented locally and awaiting exact-head review/reconciliation.

## Outcome and non-goals
Strategy: Brooklyn v1.0; HP-001. The owner can inspect recommended street stretches on the map, understand the evidence driving a comparison, see recorded café status and missing information, and edit the same priorities used in the worksheet. Continue the accepted map-first interface. No model refit, new priority weights, financial formula changes, new map provider, deployment or merge.

## Human authority and decision record
Angela retains design/copy acceptance, release, stage decisions and merge.
- Angela / accepted / Improve map recommendations chat, December 10: street recommendations as a map layer; short bullets, café status, unknowns and a direct priorities entry point.
- Angela / accepted / same chat: one shared priority editor; remove confusing duplication. Address and map confirmation in onboarding; infer the model stretch in the background.
- Angela / accepted / same chat, async choice: **Worksheet goals, with café-model context**. Do not substitute café-model factor adjustments for worksheet goals.
- Angela / accepted / same chat: continue map recommendations separately from the delegated Plan A continuation.
- Existing Plan A / retained: onboarding-map repair is actively owned in cafe-setup-milestone-two; A2/A3 layout release has not been inferred.
- Agent / implementation choice: new files in isolated codex/map-recommendations checkout. A loopback-only review overlay supplies explicit host hooks without changing the active owner's files. This is local review integration, not deployed product integration.
- Agent / proposed presentation: blue worksheet recommendations, separate green café-model context. Existing top-band setting selects that fraction within each comparable evidence group. No single rank combines incomparable coverage groups. Unassessed-only locations remain context, not invented recommendations.

## Scope and ownership
This writer owns prototype/map-recommendations-model.js, prototype/map-recommendations.js, prototype/map-recommendations.css, preview/recommendations-review.mjs, scripts/tests/map_recommendations.cjs, this mission and docs/customer-feedback/map-recommendations.jsonl. Existing Plan A files are unchanged. The overlay names the host changes in cafe-setup.js, cafe-opportunities.js, map-experience.js and the script/style includes in index.html. The active writer must reconcile these hooks before integration; the overlay is temporary review scaffolding.

## Budget and stop limits
One bounded local implementation/review session; no numerical time/token allocation supplied, zero new paid services or agents. Two materially distinct attempts per blocker; no publishing.

## Product lifecycle
Build for local review. Lead: this chat. Next owner: Angela for interaction/copy review and Plan A writer for shared-source integration.

## Evidence and acceptance
24 focused checks pass (new projection/explanation/absence/group/filter/host-hook cases plus existing café setup and map summary checks). Command: node --test scripts/tests/map_recommendations.cjs scripts/tests/cafe_setup.cjs scripts/tests/map_summary.cjs. Output: /tmp/map-recommendations-tests.txt.
Actual browser: initial empty-goal state, existing worksheet priority editor opened from Filters & priorities, sample goal reorder, return to same Water St selection, changed assessed shares (60/40 to 40/60), concise explanation, recorded café detail, missing profit evidence and layer on/off. Phone emulation 390×844 inspected; not physical-phone acceptance. Review example contains synthetic café goals/hours and is visibly labelled. No real financial inputs, accounts or profile mutations. Final fresh-browser layer toggle and zoom check had no console errors after replacing the new layer’s short-lived canvas renderers with SVG. Final Montague St preview shows assessed morning activity and households, Beim Coffee Connection as the assigned café record, and unassessed profit. Filter preview count matches 818 worksheet recommendations in the synthetic case. Direct geometry selection was not certified: the automated SVG locator tried to pan to an offscreen path and did not complete a street click; verify an on-screen line tap with the configured basemap during integration.

## Risk and gates
Recommendation UI is medium product risk; coordination-path changes require high Git risk declaration if published. Independent exact-head review and configured Git checks are still required before PR/release. Configured Mapbox basemap and recommendation geometry have been visually verified locally; physical-phone and deployed integration verification remain open. No claim of production readiness or customer-outcome resolution. Café names on the primary line exclude chain and ambiguous-corner records; full records remain supporting context.

## Current handoff
The native app includes recommendation assets in index.html, exposes the existing worksheet ranking through cafeOpportunities.mapSnapshot, provides cafeSetup.editPriorities with relevant customer/space follow-ups, and invokes explicit recommendation lifecycle hooks from map-experience. No app methods are replaced and no MutationObserver rewrites the priority editor. The loopback recommendations-review server only configures the public basemap and an optional labelled sample; it no longer transforms product JavaScript or injects recommendation includes. Production profile and saved-block APIs are unchanged.

Plan A's owner released the four shared files for this integration and completed A4 baseline verification. The integration branch includes their latest caedc82 handoff records. B1 remains separately owned; workspace-layout.css is unchanged. The combined sheet respects A2's 108px lower control zone and A3's individual source/detail disclosures.

Run the review server with the existing external public-map configuration; open http://localhost:8998/?sample=1 for the labelled sample. The optional sample does not overwrite an existing tab profile. Normal preview/local.mjs and hosted preview/server.mjs use the same native index and modules; no special response overlay is required. The accepted address-to-stretch onboarding amendment remains with Plan A's owner and is not widened by this layer change.

## December 10 owner review corrections
Source: Angela's screenshot and follow-up in this chat. Accepted request: repair card/search overlap, excessive sheet copy and oversized/misplaced priority button; restore the missing basemap. Agent implementation: remove the in-card priority CTA, retain the existing global Filters & priorities editor, shorten the caption and default sheet to two evidence bullets/café status/one unknowns line; put full evidence in Details. Rename the sales-goal evidence to morning activity rather than implying measured sales. Selecting a stretch closes the optional list and frames the selected geometry in the map area clear of the card.

Basemap cause: recommendations-review omitted the Mapbox SDK/config injection. It now uses preview/mapbox.mjs before the provider adapter, reusing only the existing public browser configuration from the already-configured local preview. No credential value is recorded in repository files or this record. Launch the current review with the prepared external env file; ordinary tokenless startup still honestly shows map unavailable. Public browser configuration is not bundled into source. Native Mapbox lacks the Leaflet svg helper, so the layer now handles that provider contract too.

Overlap cause: the map overlay container used overflow:hidden, allowing programmatic scroll under the search toolbar. It now uses overflow:clip; only sheet content scrolls. Sheet limits derive from measured toolbar/map geometry, including viewport resize. Browser verification at 390×844 and 320×568: basemap street labels/buildings visibly loaded, condensed sheet inspected, global priorities access retained, model list closes on selection, selected location is framed. At 320×568 expanded Details has a measured 12px toolbar-to-card gap and map scrollTop 0. No browser console errors on the configured provider. 31 focused tests pass, including basemap SDK/config ordering and the existing Mapbox adapter checks. Physical-phone acceptance and integration into Plan A remain open; earlier basemap-unavailable review notes above describe the superseded version.

## Further subtraction · December 10
Angela / accepted / screenshot follow-up: move café status and Still to check into an accordion or the existing Details. Implemented in existing Details, keeping one expansion control. Collapsed card now shows the stretch and two recommendation bullets, Details and Save. Actual browser verified those secondary lines are absent when collapsed, visible after Details, and hidden again after Less detail. 10 focused recommendation/map-summary checks pass. Human acceptance of the latest copy remains pending.

## Compact selected card · December 10
Angela / accepted / current chat: remove Suggested for your café label and additional whitespace to expose more map. Removed the header label; tightened collapsed-card padding, title/cross-street margins, bullet spacing and action separation. Details/Save keep 44px targets. Verified actual 390×844 browser screenshot: map visible above compact card, no label, no search overlap. Syntax and whitespace checks pass; no scoring or storage change.

## Native Plan A integration · December 10
- Angela / accepted / current chat: “That looks good. Let's integrate these map recommendation and card changes with Plan A.”
- Plan A owner / coordinated / trusted message: reserved index.html, cafe-setup.js, cafe-opportunities.js and map-experience.js for this writer; product baseline unchanged since A3. Root A4 handoff is caedc82. No deployment or merge authority inferred.
- Implementation: map and worksheet read one profile/scenario ranking. Changing schedule invalidates reviewed financial scenarios as before; the map does not treat stale financial reviews as evidence. Scope-end clears map state before the existing session cleanup. A priority edit uses existing goals/customers/space controls and returns to the selected stretch; it does not create another preference store.
- Validation: 54 focused checks pass across map recommendations, café setup/startup, map summary/discovery, workspace navigation, Mapbox adapter and sign-out. New controller assertions cover unreviewed/reviewed financial evidence, schedule invalidation, cross-scope isolation and ended-session snapshot denial. Native asset/compile checks replace temporary overlay-hook tests. Output: /tmp/map-plan-a-native-tests.txt.
- Actual browser: configured basemap; compact no-tag/no-secondary-text collapsed card; café status and unknowns in Details; A3 Source/Details filter disclosures and 818 recommendation preview count in synthetic fixture; goals reorder → customer follow-up → return to same selected Montague stretch; Save → Saved places → Blocks → Reset retains Saved. At 320×568 expanded Details has searchGap12px, footerGap145px and mapScroll0. No console errors. Screenshots: /private/tmp/map-plan-a-review/phone-card.jpg and narrow-details.jpg. No actual-phone acceptance or real-account/profile mutation.
- Remaining: fresh independent exact-head review, handoff application in Plan A's receiving branch and any required combined preview/release checks. Existing Git readiness issues must be reported, not bypassed.

## Independent review round 1 and consistency repair
Reviewer /root/map_integration_review independently inspected exact head339837cda60c993601998bbc37a57e1d61c12302 against caedc82d7df68b5bac92a283a9e8a8aaa38edb5b. Decision NEEDS-WORK at2026-12-10T20:18:30Z, high risk. All53 checks passed, but P2: the map used goal-based top-band membership while the worksheet still intersected with the café-model top band. No other blocking findings.

Repair: the existing pure projection now also returns separate unassessed context groups. The map and worksheet both use mapRecommendations.selection with all eligible blocks and the selected fraction within each goal-evidence group; Show more uses those same groups. Financial/goal scores and no-evidence alternate path are retained. Added regression proving an assessed reviewed-profit location remains visible in the worksheet even when absent from the café-model shortlist, and a projection check that unassessed context never becomes a blue recommendation.54 focused checks pass; actual browser now shows the worksheet group as Showing3of818, matching the map's818 suggested stretches, with separate More places to explore context. Final exact-head review pending.

## Stable comparison layer · December 10

### Outcome and scope
Angela reports uneven loading while moving the map and wants to see where worksheet recommendations agree with café-model blocks. Continue the accepted map-first UI in the same app/preview. No ranking, thresholds, financial formula, provider, account or profile changes. Root/Plan A owner reserved radius-map.js and the recommendation module/model/CSS for this isolated repair, explicitly excluding B2's host/form/style work; receiving walkthrough is unchanged pending review/reconciliation.

### Decisions and authority
- Angela / accepted / current chat asynchronous answer: **A separate color for “both”** (rather than a two-color stroke).
- Agent / implementation choice: retain blue for personal-only and green for model-only; purple for intersection; one persistent three-item key. Each ranking toggles independently in existing Layers. Model markers hide with the model layer.
- Angela retains visual/copy/physical-phone acceptance and release/merge authority. No publication or rollout authority inferred.

### Implementation and evidence
Previously model lines and personal lines used separate groups/redraw handlers and midpoint viewport culling; redraw order could cover one ranking with the other. Discovery now delegates model street drawing into one comparison renderer. One record per stretch ID is classified against both sets. Complete filtered geometry stays attached across pan/zoom; the map clips it. A membership/style key reuses the group on movement, and an updated search rebuilds both sets together. Replacement geometry is assembled before replacing the old group. Selection, filters and separate evidence groups retain their prior arithmetic. Model-only detail/older routes retain their renderer.

58 focused tests pass in /tmp/map-comparison-tests.txt, including new classification/toggle/no-mutation cases, actual controller stable vector/group reuse across12 movement notifications, atomically reclassified toggles, scope-end cleanup, and changed-search membership refresh. Existing recommendation, setup/startup, map summary/discovery, navigation, Mapbox adapter and sign-out checks pass. Browser at390×844: three colors visibly distinct through cluster zoom, repeated pan, zoom in/out; personal-only leaves blue lines and hides model markers; model-only leaves green lines; re-enabling both restores purple overlap. Listing leads stay independent. No console errors. At320×568 the comparison key remains visible/readable. Evidence screenshots: /private/tmp/map-comparison-review/phone-comparison.jpg and narrow-comparison.jpg. Tests use synthetic fixtures; the app preview is visibly labelled synthetic. Actual-phone acceptance remains open.

### Budget, gates and handoff
Bounded local repair and verification; no numerical allocation supplied, no new paid services; two materially different attempts per blocker. Medium product risk, high Git risk for this coordination record. Fresh exact-head independent review and receiving-owner reconciliation remain required. No edits to receiving checkout, B2 hosts, index, accounts, or deployment. Current root base1fad4a9; root's reviewed receiving equivalent572ebd7 remains separate until handoff.
