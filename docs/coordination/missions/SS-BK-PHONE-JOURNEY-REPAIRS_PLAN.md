# Plan A · Finish the worksheet and explore locations

**Status: plan accepted by Angela; A1–A3 accepted; A4 verified for independent handoff review.** December 10, 2026. This plan is separate from [Plan B](SS-BK-APP-VISUAL-REPAIRS_PLAN.md). Existing source: `85e73b0a95006b38b990c85af5eee69f5b9d0b95`; planning/review documents are currently uncommitted. No product files changed during planning.

## Outcome and scope

Continue the approved Brooklyn strategy v1.0 and SS-BK-SETUP owner journey (HP-001). After completing the worksheet, an owner should understand the opportunities, reach an unclipped Explore view and move between map/results/saved places without controls moving or covering each other.

Angela requested: replace “Partial evidence order”; use current café hours when future hours are unknown; improve Explore; move Sign out into Settings; prevent clipped headers and overlapping buttons; keep footer buttons in place; move filter explanation into individual disclosures. Her three phone screenshots are direct evidence. The exact wording, layout details and missing-current-hours boundary below are proposals for review, not accepted product decisions.

## Assigned Team A

| Person/agent | Assignment | Activation |
|---|---|---|
| Angela Orthmeyer | Accountable owner; wording, assumptions, phone acceptance and stage approval | Human decision owner |
| `journey_repair_planning` | Assigned journey/UX lead; prepared this plan; proposed sole implementation writer after approval | Planning only now |
| `economics_contract` | Assigned independent schedule/evidence and phone assurance reviewer; inspect calculations, rendered states and exact final revision read-only | Implementation review not started |
| Root Codex | Coordinate scope, integrate reviewed work, keep evidence and hand off to Team B | Planning and documentation only now |

Team A and Team B have different leads/reviewers. At most three agents active including root; each implementation writer uses an isolated checkout, with one writer per file scope. Team B implementation waits for Team A's accepted shared-layout handoff. Planning agents have been instructed not to implement.

## Proposed behavior

### Recommendations and hours

- Replace **Partial evidence order** with **Places to explore**. Add a short **Based on: …** caption naming the priorities actually compared. Keep separate evidence groups and the existing ranking rules; the title must not imply one globally comparable order or that every goal was assessed.
- Keep missing priorities accessible as **Still to check** within each card's details. Avoid repeating model explanations before the first useful result.
- If **hours at a new location = I don't know yet**, use the **current café's entered hours** provisionally. Display **Using your current café hours for now**, with an Edit hours action. Preserve the stored unknown choice; do not silently rewrite it to a confirmed same-hours answer.
- Continue the agreed weekday/weekend morning weighting based on full planned 8–9 a.m. openings. Honor explicit different hours, partial-hour gaps and closed days. Do not extrapolate into unmeasured hours or infer sales/revenue uplift.
- **Proposed boundary for review:** if the current schedule is also incomplete, show the available modeled weekday/weekend traffic as context and ask for the missing current hours. Do not invent a seven-day schedule or numerical weighting. Selecting unknown future hours alone must no longer exclude traffic when a usable current schedule exists.
- Existing saved profiles must work without losing their intent or figures. Schedule edits rerank the list; any affected financial scenario review must be invalidated without erasing deliberately entered values. Include calculation-revision handling if old review stamps could otherwise remain valid under changed schedule semantics.

### Explore, Settings and footer

- Keep the accepted Map First design and Mapbox. Allocate real layout space for header, content and footer rather than stacking unrelated fixed offsets. Keep the logo, Settings, search and filters entirely visible.
- Treat the clipped header's root cause as unconfirmed until reproduced: test returning from a deeply scrolled worksheet/opportunities/Saved view, scroll restoration, browser bars expanded/collapsed and viewport resizing. Do not assume padding alone solves it.
- Keep Blocks and Saved places in the same full-width footer slots on map, ranked-list and Saved views, including empty Saved places. Keep consistent header/back placement in opportunities/scenarios; these should not resurrect older panels. Wizard step actions and dialog footers receive consistent treatment under Plan B.
- Reserve nonoverlapping map-control zones: search/filters at the top; Search this area only after a viewport change and below the search row; Ranked list and Layers above the footer. Keep the selected block, drawers and Mapbox attribution usable and unobscured.
- Move the existing Sign out form from the global footer into Settings, once. Preserve its POST `/logout`, draft/session cleanup, session-expiry and cross-tab behavior. No GET logout link or auth redesign. Sign out should not cover Ranked list, Layers, provider controls or navigation.
- Standardize the Settings row geometry needed for Sign out and existing actions. Hand that foundation to Team B for app-wide typography/control styling.

### Compact filters

- Default view: filter names, current values, selection controls and necessary units only. Keep the histogram, average/median indication, minimum threshold, modeled 8–9 a.m. period, monthly base-rent units and Include undisclosed rent choice visible.
- Give each filter a keyboard-accessible **Source** disclosure for actual data provenance, or **Details** for selection logic. Move explanatory paragraphs, boundary methodology and interpretation there. Disclosure controls do not submit, reset or change filters.
- Retain selected state, Apply/Reset, ranking accordion and all existing filtering behavior. This is a presentation change; it does not alter neighborhood boundaries, evidence, inclusion rules or the default top 10%.

## Reviewable stages

| Stage | Deliverable | Evidence before Angela approves the next stage |
|---|---|---|
| A1 · Opportunities and hours | New title/captions, current-hours fallback, visible assumption, existing-profile compatibility | Before/after phone opportunity view; same/unknown/different schedule examples; tests for weighting, missing/closed/partial days and scenario review invalidation |
| A2 · Map, Settings and navigation | Unclipped shell, correct scroll restoration, stable footer, nonoverlapping map controls, Sign out in Settings | Matched phone screenshots of map/list/Saved; empty/populated Saved; signed-in/guest Settings; footer/control measurements and logout cleanup verification |
| A3 · Compact filters | Individual Source/Details disclosures; compact collapsed view | All filters collapsed and individually expanded; labels/units/selected values remain clear; selections survive disclosure toggles and reopening |
| A4 · Full journey verification | Worksheet → opportunities → map → list → saved → back; handoff to Team B | Independent exact-head review, relevant regression results, browser evidence and Angela's actual-phone acceptance |

Stages are delivered one at a time. Start A1 only after Angela explicitly approves it; pause for her review before A2 and subsequent stages. Deployment follows the existing preview/release authority and review gates, separately from local implementation completion.

## Acceptance criteria

1. Unknown future hours and a complete current schedule yield the same morning weights as Same as now. For example, current Mon–Fri 7 a.m.–3 p.m., weekends closed, yields five weekday and zero weekend mornings under either choice. This example is synthetic.
2. Explicit future hours override the fallback; closed remains closed; missing source traffic stays missing. Revenue/profit goals still require financial assumptions rather than traffic standing in for profit.
3. The owner can see and edit the schedule assumption. No profile answer, worksheet value, priority, map filter or bookmark is silently erased.
4. Scrolled route transitions, browser-bar changes, orientation and larger text do not clip the header or overlap actions. The last content row remains reachable above the footer.
5. Footer button positions, dimensions and active-state treatment match between map/list/Saved. Provider attribution and controls remain clear.
6. Signed-in Sign out appears once inside Settings and preserves cleanup; shared/guest behavior remains correct.
7. Each filter's collapsed view is concise, with source/methodology/behavior accessible on demand and meaningful labels/units still visible.
8. Tests cover supported profiles and schedule edges, navigation/overlay state and logout cleanup. Visual verification covers 390 × 844, a narrower phone, representative desktop, and actual phone browser chrome/keyboard. Emulation is not recorded as real-phone acceptance.

## Boundaries, risk and handoff

Planning only is currently funded; zero new paid services, maximum three concurrent agents including root, no numeric time allocation supplied. Stop after two materially different failed attempts on one blocker or an evidence/privacy/decision conflict. Angela approves scope/stages and retains merge/release authority. Risk is high for ranking assumptions, auth-control placement and coordination documentation; independent exact-head review and the existing Git/release checks remain required. Do not bypass the previously recorded readiness gate or change governance to publish.

Likely touchpoints after approval: `prototype/cafe-setup-model.js`, `cafe-opportunities.js`, `cafe-setup.js`, `map-experience.js`, `map-experience.css`, `worksheet-save.js`, related shared styles and focused tests. The sign-out form is created in `prototype/worksheet-save.js:59–65`; server logout semantics remain unchanged unless a separately scoped defect is found.

No DB migration, new data source, price/revenue forecast, replacement map provider, new design tool or new visual direction. Do not merge evidence groups, change goal weights, retire financial tools or introduce a default opening schedule for a café without usable current hours. Team A hands Team B the accepted header/menu/footer/filter contract, files changed, before/after states, measurements, tests and unresolved limits. Plan B consumes and regression-checks that foundation.

## A1 execution and handoff status · December 10

Angela: “Both plans look good. Let's start with Plan A, stage A1, and show me the changes before moving on to A2.” This accepts both plans and activates only A1 here. To reuse the current isolated checkout without concurrent writers, root implements/integrates; journey_repair_planning advises read-only and economics_contract independently reviews read-only. No additional writer checkout, paid service or concurrent shared-file writing.

A1 implementation: effective future schedule reuses current hours for unknown mode without changing the stored answer/schema; explicit different hours remain authoritative. Places to explore/Based on captions replace jargon; Still to check is under each card's evidence details. The visible assumption and contextual Edit hours appear on opportunities and scenarios. Editing returns to the originating list/location; callback state is not stored and clears on dismissal/session end. Unknown-hours scenario stamps carry a revision marker to require fresh review while retaining numerical drafts. Customer copy names only categories with candidate evidence. Other ranking weights, separate coverage groups and financial arithmetic are unchanged.

Evidence:38focused model/controller/startup/profileAPI/map tests pass at /private/tmp/site-selector-a1-regressions.txt; café-model regression also passes. Economics reviewer independently reran24setup/startup checks and found no blocking working-diff findings. Actual CUA390x844 uses only synthetic café inputs at localhost8996. Verified unknown answer retained, morning traffic included, direct hours return from list/scenario, retained occupancy extra after an hours edit and review checkbox reset, new caption and expandable gaps. Tab18 is a synthetic review deliverable; viewport override reset. Local basemap credentials absent; this stage does not change or certify map rendering or actual phone acceptance.

Layout handoff: NOT ACCEPTED/NOT RELEASED. A1 review is pending Angela; A2 header/menu/footer work and A3 filter work have not started. No shared-layout contract is released to Team B. The separate Plan B lead reports its isolated receiving checkout at85e73b0 and conditional B1 start after accepted layout handoff. That receiving chat has not changed product files. Exact reviewed revision and rollout evidence will be recorded below when available; do not infer authorization to start A2 or B1 from A1 technical checks.

A1 activation evidence: economics_contract approved exact source bcd24706e0e0ae730606db6a8b295d3086ed6384 against85e73b0a95006b38b990c85af5eee69f5b9d0b95, no blocking findings, GO preview-only rollout. Immutable87file archive/private/tmp/site-selector-a1-deploy-bcd2470; manifest file-byteSHA256 3f8f52cad63633ba8a3f6a90a46d65b4008079311e8ab73017271620a823f644 at/private/tmp/site-selector-a1-manifest.json. Existing phone-preview deployment a7e3baa2-fcb9-4602-8753-ff5a7183eb77 SUCCESS, rollback c81d5ee9-c25b-4598-bf45-da7247fe833c retained. Live health/account200 and protected confirmation/worksheet APIs401 verified without user credentials or mutations. Hosted authenticated opportunities and Angela's phone visual acceptance remain pending. No production app/DB/Auth/configuration change, Git push or merge.

Review handoff to Angela: refresh https://phone-preview-phone-preview-a71260df.up.railway.app and open Settings → My opportunities. If restart requires sign-in, use the existing personal sign-in. Look for Places to explore, Based on caption, current-hours assumption/Edit hours and Still to check within evidence details. Synthetic local review remains in tab18 at localhost8996; do not treat its figures as the owner's. A1 is technically verified and available for owner review, not accepted as completed. A2 and the shared-layout handoff remain on hold; Team B must still wait.

## Narrow sign-out reliability repair · December 10

Source/status: after A1 delivery, Angela reports attempted Sign out on the hosted phone preview, followed by broken layout/missing controls. This authorizes diagnosis and the bounded sign-out repair; it is not acceptance of A1 or authorization for the rest of A2. Root solewriter; map_implementation_review independent Auth reviewer. High risk (app session termination and coordination records); zero paid services. Original user phone corruption beyond this reproduced defect has not been visually inspected, and saved profile integrity has not been independently certified. No real user profile/credential mutation by agent.

Reproduction: actual local browser running the real preview server with mocked personal auth shows Sign out in the map footer; computed pointer-events is none on both form and button, inherited from the overlay footer. The button is visible but cannot receive a tap. Old client also clears setup on capture click and hides the whole body on submission before server confirmation. Those premature actions can leave no usable recovery if the request fails; this is a source finding, not proof of the precise phone failure sequence.

Repair: sign-out form installed once after Settings exists by new session-signout.js. It sits in Settings, not the map footer. Menu scrolls within the viewport to keep actions reachable. Form click isolation prevents the generic menu handler from hiding request feedback. POST /logout with JSON Accept returns204 only after server session removal and cookie clearing; ordinary native POST still303redirects. Same-origin guard is unchanged. Client clears private tab/session state and cross-tab marker only after204, then navigates to root; failed/unexpected/network/timeout outcomes leave entries visible and allow retry. Duplicate submissions are gated. Deadline uses AbortController plus8secondtimer for broad browser support. No GET logout, shared-data deletion, DB schema/query change or provider auth setting change.

Verification:46focused sign-out unit/HTTP plus existing setup/startup/password-recovery/profile API checks pass at/private/tmp/site-selector-signout-tests.txt. Covers deferred confirmation, double click,403/503/unexpected200/network/abort/stalledrequest, retry, cookie/session deletion, foreign/null-origin rejection and native303fallback. Actual browser fixture simulated503: visible error, body retained and synthetic café address still in Review your café. After removing fixture failure, phone390x844 menu bounds55–646 within844viewport, Sign out pointer-eventsauto and successful click returned to sign-in. No real provider account, email or password used. Temporarytesttab/server closed; viewportreset. Exact-head review and existing-preview rollout pending; remaining A2/A3/B1 and full layout handoff stay held.

Sign-out repair activation: independent map_implementation_review approved exact source1c15fafe4a951dda8d442eb11ae60fbc3771825e, highrisk, no findings, GO previewonly. Immutable88files/private/tmp/site-selector-signout-deploy-1c15faf; manifest file-byteSHA25605d974852a457f39c31bbfc516754617a84b124f2ac89197bc747a17f2520f3b at/private/tmp/site-selector-signout-manifest.json. Existing phone-preview deployment b8fe9cb7-df2b-4219-9970-53c0ec968b29 SUCCESS; rollbacka7e3baa2-fcb9-4602-8753-ff5a7183eb77 retained. Live no-session JSONlogout204/native303bothclearcookie; foreign/nullOrigin403; health/account200 and protectedworksheet/confirmationAPIs401. No realusercookies/sessiontermination/profilewrites byagent. Owner must refresh hosted app and review Settings Sign out. Separate reported phone layout corruption remains unverified without a fresh phone view; do not claim all layout defects or data integrity certified. RemainingA2/A3/B1/layout handoff stillheld; no productionapp/DB/Authsetting or Gitremote changes.

## A2 authorization and working contract · December 10

Source: Angela says “Okay, this looks good. Let's move on to Plan A, stage A2, and show me the changes before moving on to A3.” Accepted: A1 and bounded café-map followups; A2 implementation/verification and existing preview rollout for review. A3/A4/B1 remain gated; shared-layout handoff still NOT ACCEPTED/NOT RELEASED. Root solewriter; journey_repair_planning read-only adviser; economics_contract independent reviewer. Existing zero-paid-service/max3agent limits retained.

Contract proposed for owner acceptance: workspace-layout.css owns real header/content/status/navigation rows for map, rankedlist and Saved; footer always two equal full-width slots with safe-area padding; Saved scrolls internally. Header anchors bounded Settings with44px full-width rows and8px gaps;16px row text. Search/filter row measured byResizeObserver, zoom/search-area below it, list/layers above attribution. Drawer reserves bottom controls; shortlandscape drawer takes available map workspace while search is temporarily hidden. No filterinternals/model/source/profile/Auth behavior changed. Existing Signout stays once in Settings, POST/confirmed cleanup retained.

Navigation restores window scroll0 on entry/history into workspace, independently restores Saved internal scroll, and does not reset scroll during map/filter refresh. Explicit workspace entry and history clear stale calculator state; intentional listing rent calculation reopens its calculator after navigation. Root browser checks caught and repaired an inherited desktop16px margin causing map overflow; do not treat initial screenshots as final acceptance.

Verification underway:41focused map/setup/startup/confirmation/navigation/signout checks pass. Browser390x844 map/list/empty/populatedSaved footer{x0,y783,w390,h61}, header{x0,y0,w390,h57};320x568 nooverflow and header/footer fit. Menu all258px wide,44px tall,16px font afterfix. Shortlandscape drawer recheck and desktop/history/guest-personal logout validation pending. Screenshots/private/tmp/site-selector-a2-review provisional until finalrevision. Human physicalphone/browserchrome/keyboard acceptance remains Angela's decision. No Gitpush/merge; previous readiness defect not bypassed.

A2 final local evidence: landscape844x390 map/drawer bottom329 equals footer top329; drawer actions bottom316 and97px independently scrollable records area. Desktop1280x900 header0–61, map/list61–839, footer839–900; no horizontaloverflow. Actual browser calculator→Checkaddress→Back restored map with calculatorfalse/windowScroll0/headerY0; deeply scrolled opportunities→Map also headerY0/footerY783. Screenshots map.jpg/list.jpg/saved.jpg/settings.jpg/landscape-drawer.jpg/desktop.jpg at/private/tmp/site-selector-a2-review (synthetic local workspace).41focusedtestsPASS plus HTTPsignout1PASS. Independent reviewer workingdiff has no blocking findings and independently9checksPASS.

Limit: extra synthetic personal-menu browser fixture atlocalhost9000 did not finish loading within bounded attempts; closed/stopped without useraccount activity. Do not claim signed-in UIbrowserverification for thisrevision; existing signoutHTTP/clienttests pass and its behavior was not modified. Localactualmenu geometry coversguest/offlinestate. Physicalphone/browserbars/keyboard and signedinvisualacceptance remain ownerchecks. Existing preview rollout and exactheadapproval pending.

A2 activation: independent economics_contract APPROVE exact apphead9e98f98348bc9e81832a6e30b34f1a4250c65628 against081a223d77eb2ff960bb81f32ed14b54cc1e1eb3; highrisk duecoordinationpaths, productlayoutmedium; no findings, GOexistingpreviewonly. Immutable apparchive/private/tmp/site-selector-a2-deploy-9e98f98; manifest/private/tmp/site-selector-a2-manifest.json file-byteSHA256d78339692f6ecce05d4d2aa6a56f61893e19b75277eb488156d81ec3356cdf91. Deployment6276b8e9-cc32-4ca6-a345-712f05c5a6f0 SUCCESS, rollbacka6587cb8-884c-4984-9f77-c0a9264563ba retained. Livehealthz/account200 and protectedworksheet/confirmationAPI401. No production/config/DB/Auth/Gitremote change. Readiness stillfails known local/remote branchidentity mismatch9e98f98/eabb980; not bypassed, no push.

Owner review: refresh https://phone-preview-phone-preview-a71260df.up.railway.app (existing sign-in may be required after restart) or use localtab18 atlocalhost8996. Compare map, rankedlist and empty/populatedSaved footer; openSettings, rotate/reduceheight and inspectvisitdrawer; returnfromopportunities/calculator usingMap/Back. Localbrowserconfirmationuses synthetic worksheet, screenshots are emulated viewport evidence. Actualphone/signedinvisualacceptance remains pending. A3/A4 and shared-layout handoff NOT ACCEPTED/NOT RELEASED; PlanB lead informed of exactreviewedrevision and heldstatus. Await Angela review before anynextstage.

## A3 compact filters · December 10

Source/status: Angela accepts A2 (“that looks good”) and authorizes nextstep. Activate onlyA3compactfilters; A4andfullTeamBhandoff remainheldpendingA3review. Rootsolewriter, economics_contract independentread-onlyreviewer, zero newpaidservices/max3concurrentagents. AcceptedMapFirstdesign andexistingfiltercontracts retained; no newdesignmedium/source/modelchanges. A2acceptedrevision9e98f98348bc9e81832a6e30b34f1a4250c65628, rollout6276b8e9-cc32-4ca6-a345-712f05c5a6f0.

Implementation: 12native details disclosures with short Source/Details labels and unique accessible names. Existing café-status interpretation/catalogue provenance, neighborhoodboundary methodology, traffic chart provenance, rentlogic, advancedfilterunknownhandling andranking explanation move into them. Collapsedfields retain names/currentvalues/checkboxes, histogram+average/median+8–9a.m.minimum, monthlybaserentunits andIncludeundisclosedrent. Morefilters andAdjustranking remainaccordions; top10default, boundaries, weighting, preview/Apply/Reset andfilterlogicunchanged. Source links onlyexistingNYCPlanningmetadata andlocallyservedlicenses; no newunverifiedsourceattribution.

Browser evidence: actualconfiguredMapboxlocaltab18, syntheticworkspace. SetNo-listed+Unclear,Top20,mintraffic10,rent6000. ClickopenandEnterclose all12disclosures; everyinput/selectvalue+checkedstate identicalbefore/after. Applied1788blocks, reopenedwithallvaluespreservedanddisclosurescollapsed. Resetpreview947 thenCancelreopenretained6000/Top20; Reset+Apply restored947/Top10. Phone/narrow/desktoprequested390x844,320x568,1280x900. NarrowactualCSSviewport291x516 duebrowserzoom; footerbottom497 insideviewport516 andinternalfieldscroll1110, no clippedaction. Screenshots/private/tmp/site-selector-a3-review:filters.jpg/source-expanded.jpg/narrow.jpg/desktop.jpg. Viewportreset andlocaltabmarkedreviewdeliverable. No realprofile/account/DB/Authwrite. Actualphoneandwordingacceptance remainAngela.

Verification:11map/navigationchecksPASS; syntax/diffcheckpass. Fullrelevantsuite/exactheadreview/previewrolloutpending. Highriskcoordinationpaths, noGitpush/merge orproductionrollout; knownreadinessgateunchanged. CompletionhereisreviewableA3preview, notauthorizationtoadvanceA4orB1.

A3 activation evidence:20relevantchecksPASS. Independent economics_contract APPROVE exacthead36daa61b7c4a27e8c0b218ac725d265ace4c8617 against67515b52b8ffe221d2155a203415525bf228edf6, highriskcoordinationpaths; independently9checksPASS, screenshotsreviewed, nofindings, GOexistingpreviewonly. Immutable90appfilearchive/private/tmp/site-selector-a3-deploy-36daa61; manifest/private/tmp/site-selector-a3-manifest.json file-byteSHA2565ef0664a851a403a62b88d2cf24f00db2b390e35f8d837516d16b00199c29bba. Deployment22f76818-97aa-43cb-b545-f03fcd9649ca SUCCESS; rollback6276b8e9-cc32-4ca6-a345-712f05c5a6f0 retained. Livehealthz/account200 andworksheet/confirmation401. NoDB/Auth/config/production/Gitremotechange. Readiness stillfails known local/remoteidentitymismatch36daa61/eabb980, notbypassed/noGitpush.

Ownerreview: refresh phonepreview andopenFilters; comparecollapsedcontrols, expandSource/Details, change/apply/reopen, thenReset/Cancel. Localreviewtab18 remainsopenwithcompactfilters. Angela retainsphysicalphone/wordingacceptance; A4fulljourneyverification andfullTeamBhandoff remainhelduntilnextapproval. PlanB lead notifiedA2accepted/A3awaitingreview; sharedfilesnotreleased.

## A4 full journey and shared-layout handoff · December 10

### Authority and accountable team

Angela accepted A3 and instructed: “Looks good. Let's move on to A4 and run through the full journey before handing it off to Plan B.” This accepts A1–A3 and authorizes A4 verification and the resulting Plan B handoff. Angela separately authorized the Plan B lead to start B1 once A3 is accepted and A4 complete, then show changes before B2; that conditional approval remains in force. Root is the sole evidence writer; economics_contract is the independent read-only reviewer. Zero new paid services and maximum three concurrent agents remain the limits. No production release, merge or governance change is authorized.

### Verified revision and deployment

- Verification baseline: `1f45c637850268b305d55b2a6898d0665cebcc6f`.
- Product source deployed in the existing phone preview: `36daa61b7c4a27e8c0b218ac725d265ace4c8617`; baseline adds only its activation records.
- Deployment: `22f76818-97aa-43cb-b545-f03fcd9649ca`. No product repair or new deployment was needed during A4.
- Rollback: `6276b8e9-cc32-4ca6-a345-712f05c5a6f0`.

### Journey evidence

The actual app ran on a fresh localhost9001 origin with the existing public Mapbox browser token and synthetic figures. No seeding scripts or response transformations were used in that app. The existing localhost8996 review and its worksheet were left untouched.

| Path | Observed result |
|---|---|
| New visitor → Explore first → reload | Explore opens again without the café-entry question; Settings offers Add my café. |
| Add café → address map → confirm | Mapbox basemap loads; public example address resolves approximately; explicit map confirmation persists separately from selected modeled street evidence. |
| Weekly schedule | Entered Monday 07:00–15:00, copied to Tue–Fri, marked weekends closed; all copied values persisted. Unknown future hours uses current hours. |
| Sales/costs → profit target | Synthetic sales50000, variable15000, staffing18000, owner pay3000, other3000, rent4000 and extras500 yield6500 monthly business profit. Desired profit follows this estimate. |
| Selected and ranked priorities | Selected Higher sales, More profit, Customers and Space; moved Higher sales up. Conditional customer/space pages appear; entered resident/worker groups and space requirement. |
| Review → opportunities | Address confirmation, costs, unknown-hours intent, ordered goals and conditional details retained. Places to explore and supported Based on caption shown, with separate evidence coverage. |
| Scenario → hours → same scenario | Changed hypothetical sales to80000 and extras500. Rent capacity21500 is accompanied by arithmetic. Changed Monday to08:30; returned to the same location with figures retained and reviewed checkbox reset. |
| Asking-rent scenario | Entered10000 as My assumption; after review, profit21500, headroom11500, operating break-even49286 and target-sales63571 display as scenarios, not forecasts. |
| Map → ranked list → Before you visit → Saved | Saved Water St and a synthetic visit note; drawer actions reachable, footer unchanged. At390×844, header y0–57, footer y783–844; drawer bottom630 and actions bottom617 remain clear. |
| Layers and neighborhood filters | Listing layer shows lead markers; click outside closes Layers. Park Slope boundary filter returns22 top10% blocks; Reset restores947 for Brooklyn. No sources, goal weights or filtering rules changed. |
| Reload → worksheet/scenario/Saved | Confirmed point, unknown-hours choice, changed schedule,80000/500/10000 reviewed scenario, bookmark and synthetic visit note retained. Reload lands in Explore. |
| Personal profile and Sign out | Actual preview/server.mjs with mocked provider only, localhost9002, synthetic admitted identity. Saved partial worksheet through real private API/UI, signed out through the existing form/204 cleanup, signed back in and auto-opened Explore; Settings/Edit reopened saved address. Exactly one Sign out in Settings and zero in footer;390×844 menu y58–679, Sign out y546–590,44px height. |

Personal fixture details: provider requests were intercepted in process, with no external provider writes. A local-only exact-origin translation represented the production TLS terminator; production origin/session checks were unchanged. This is integration evidence for application behavior, not real Supabase persistence or actual owner authentication. The fixture process/tab was stopped/closed and temporary token file removed. The fresh offline journey tab remains available for review at localhost9001, session58982; synthetic data is explicitly identified here.

Automated checks: root61 setup/startup/location/map/navigation/Mapbox/profile/confirmation/client-signout checks passed, plus one HTTP sign-out test. Evidence `/private/tmp/site-selector-a4-tests.txt` and `/private/tmp/site-selector-a4-signout-http.txt`. Independent reviewer separately ran54 relevant checks and the HTTP test successfully. Screenshots `/private/tmp/site-selector-a4-review/worksheet.jpg`, `opportunities.jpg`, `scenario.jpg`, `drawer.jpg`, `saved.jpg`, `personal-settings.jpg`. Existing A2/A3 evidence covers narrow/landscape/desktop geometry and filter disclosure keyboard operation. Temporary viewport reset. No product changes or new blocking findings.

### Accepted layout contract for Plan B

Angela's successive approvals accept A1 opportunities/hours, A2 layout and A3 compact filters. Preserve:

- `prototype/workspace-layout.css`: real header, content, status and footer rows; two equal full-width footer slots; safe-area padding and internal Saved scrolling. Header/menu/footer geometry must remain stable across map/list/Saved.
- Settings: one bounded scrolling menu; full-width44px rows,8px gaps and consistent16px text; existing Sign out stays once in Settings with confirmed-server cleanup before clearing drafts.
- Map: measured search/filter row, zoom/search-area below it, ranked-list/Layers above attribution; drawers do not cover these controls. Short-height drawers use available workspace with scrollable records.
- Navigation: entry/history reset window scroll for workspace; restore Saved internal scroll separately; no reset on ordinary pan/filter refresh. Clear stale legacy calculator state on actual workspace entry/history; preserve intentional calculator access.
- Filters: native per-filter Source/Details disclosures, unique accessible names, visible units/selected values/chart/average/median/8–9a.m.minimum/unknown-rent choice. Preserve Apply/Reset/Cancel and all inclusion/ranking semantics.
- Worksheet/scenarios: unknown hours preserve the answer while using current entered schedule; no fabricated schedule, traffic-to-profit substitution or lost financial drafts. Changed inputs require scenario review again.

### Scope release and concurrent integration

A4 technical verification is complete; independent final exact-revision handoff review is pending below. Upon its approval, shared-layout handoff is ACCEPTED based on Angela's A1–A3 approvals and this verification, and the following B1 file-writing scope is RELEASED: shared visual-token/style CSS, existing account-page appearance, focus/selected/disabled styles and consistent font/spacing application, preserving the accepted geometry and behavior above. Root makes no further product edits in this scope. B1 must show Angela changes before B2.

Concurrent human-authorized integration: Angela said in Improve map recommendations, “That looks good. Let's integrate these map recommendation and card changes with Plan A.” Root verified the actual user message in chat `01a26161-8c51-7602-b65a-a5bbd9d0c00b`. That isolated integration owns `prototype/index.html`, `cafe-setup.js`, `cafe-opportunities.js` and `map-experience.js`; those four files are NOT released to B1 until its handoff is reconciled. The integration is based on1f45c63 and must preserve A2/A3. B1 should use additive CSS or coordinate required includes with that owner; do not overwrite those files or import its temporary response-transformation preview. The final combined product will require regression/review after integration; this A4 record certifies the named baseline only. No automatic deployment, merge or B2 approval is granted.

### Remaining limits

Angela's physical-phone browser chrome, software keyboard and actual Supabase profile persistence remain human/live acceptance checks; emulated viewport and mocked provider evidence do not certify them. The new recommendation/card integration is not in this verified product baseline yet. The known Git readiness identity failure remains open, with no push or bypass. None of these limits is silently relabeled as completed. Plan B must carry them forward with the accepted layout contract.
