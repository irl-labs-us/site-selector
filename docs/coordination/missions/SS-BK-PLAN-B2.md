# Plan B2 · Forms, secondary routes and overlays

**Status: active, December 10, 2026.** Angela accepted B1 and said “Let's move on to B2, and show me the changes before starting B3.” B3 remains gated. Existing app and accepted Map First direction; no new tool, theme or preview destination.

## Outcome and non-goals

- Strategy: Brooklyn v1.0; HP-001/HP-002, existing Plan B stage B2.
- Required outcome: readable phone forms/comparison, consistent return controls on older routes, dismissible calculator with retained figures, and reachable dialog Close/Save/Cancel with session-only draft retention.
- Priority rationale: address the six high-priority visual review findings before continuing owner walkthroughs; repair shared causes and preserve owner state before content simplification in B3.
- Non-goals: B3/B4, calculation/ranking changes, financial tool retirement, data/auth redesign, new services, push/deploy/merge.

## Human authority

Angela owns stage acceptance, broader product choices and merge/release. Root Codex in Lead plan B is sole writer; Plan A coordinates and reviews read-only. Independent design/code review follows the final candidate. B1 base: 998e435f129216bbd2f7df0961612af0cf560fb7; accepted A4 contract remains in force.

## Budget and stop limits

B2 implementation/verification only. Zero new paid services, at most three active agents including root; no numerical token/time allocation supplied. Maximum two materially different remediation attempts per blocker. Freeze at B2, show the reviewed changes and stop before B3. Do not invent budget usage percentages where no allocation exists.

## Lifecycle and scope coordination

Build/verification led by this chat; next owner Angela for B2 review. Preserve workspace-layout.css and A3 filtering/selection behavior. The recommendation integration initially reserves index.html, cafe-setup.js, cafe-opportunities.js and map-experience.js. Plan A was asked to coordinate exact reviewed scope release before B2 edits any of these. Unreserved CSS/journeys/explorer/lead-capture work can proceed now. Record exact dependency/release revision and receiving acceptance below before shared-host writing.

## Evidence and acceptance

Reproduce clipped address filters and missing calculator Close; capture phone baselines. Check wrapped labels, long storefront names and comparison values; dialog focus, scroll, Close/Escape/Cancel, save and reopening; preserve setup/scenario/search/notes and unfinished dialogs. Use synthetic data only, including photos if tested; no real account/provider writes. Verify phone/narrow/desktop geometry and map/list/Saved regression. Independently review final screenshots and exact revision. Browser emulation does not establish physical-phone bars/keyboard or live persistence.

## Risk and gates

High risk for coordination records and session-scoped draft cleanup. Clear draft memory on session end and prevent queued close events from repopulating it. Use existing governance and readiness checks without bypass; keep unpublished Plan A dependency explicit. Local gallery and preview only; release authority is not inferred.

## Decisions and handoff

| Decision | Source | Status |
|---|---|---|
| B1 accepted; B2 activated; show before B3 | Angela's direct message in this chat | Accepted |
| Same app/local screenshot gallery | Existing accepted plans and B1 delivery | Carried forward |
| Draft retention only in current session memory, clear on successful save/session end | Agent implementation of B2 retained-drafts requirement | Implemented for review |
| Reserved host files stay untouched until integration handoff | Plan A coordination | Released; see dependency record below |

Exit: relevant regression/browser checks and independent review support a local B2 demonstration with limitations named. Angela decides acceptance and B3. Stop on privacy/authority conflict, overlapping writers or exhausted allocation.

## Dependency and current implementation record

Plan A explicitly released all four hosts after independent approval of recommendation candidate1fad4a9 and receiving revision572ebd7. Original reviewed commits339837c and1fad4a9 were safely applied to B1 as c9494ed and72793912b50dd078095ce50ab0153add401d7583; B2 changes are based on7279391. Root remains sole B2 writer. Recommendation hooks are retained, and workspace-layout.css is unchanged.

Address routes now reset the legacy map shell, show Back to map and let long collections determine desktop row height. Phone cost pairs stack. Comparison selectors show the full selected names; narrow result rows retain two storefront columns with a full-width metric label. Shared capture/count/requirements dialogs have fixed header/footer controls and a scrolling body. Unsaved dialog values/disclosure/photo state stay in current session memory by record/context, clear after successful save or session end, and avoid stale queued-close capture. New-capture keys include area/corridor; count and coordinate dialogs use lead IDs, not names. Space requirements and Add block are singleton contexts. The calculator has a visible Close, returns focus to Settings, and uses the existing header/footer content row. Every setup entry and route transition clears the competing calculator without deleting figures.

A separate map follow-up now owns radius-map.js and map-recommendations.js/model/CSS to investigate uneven panning updates and personalized/model alignment. B2 leaves those files untouched. The reported issue is not repaired or certified by this stage; reconcile any subsequent reviewed follow-up separately.

## Verification and local review handoff

Implementation and browser checks complete; final independent exact-head review follows the frozen commit. Root58 focused tests PASS at /private/tmp/site-selector-b2-unit.txt and6 mocked profile/sign-out HTTP tests PASS at /private/tmp/site-selector-b2-http.txt. Inline index-script syntax and diff checks pass. Plan A independently reported60 relevant regressions PASS. New coverage exercises real capture controller context isolation, duplicate-name coordinate identity, queued dialog-close replacement, successful-save clearing and session-end cleanup; setup direct entry closes a competing calculator while preserving figures.

Actual CUA Chrome checks used only synthetic entries and existing public examples. Measured CSS viewports:390×844,320×567 and1280×900 (browser zoom requires compensating viewport requests). Phone costs now put Current base rent and Current occupancy extras on separate full-width rows. Two deliberately long synthetic storefront names wrap visibly above stacked comparison controls, without horizontal overflow; comparison result rows retain two value columns and native table semantics. No arithmetic was modified.

Reproduced calculator → Open new café setup → completed worksheet → opportunities → scenario → Map. Old calculator area950 remained, scenario occupancy extras250 survived reopening, and calculator-open was false on Map. Close returns focus to visible Settings. Synthetic worksheet baseline remained4500/month after the specified entered costs; no owner figures used. Map header/footer matched accepted geometry: phone header0–56.62/footer783.125–843.75; desktop header0–60.625/footer839.375–900. Calculator now fills precisely that existing content row, with internal scrolling and Close; workspace-layout.css is byte-unchanged.

Capture Close/reopen restored description, successful Save created the intended synthetic lead, and long capture forms kept header/commit controls separate from the scrolling fields. Count Escape/reopen restored17minutes/12crossings; no count or GPS/provider request was submitted. At320×567, native DOM measurements after lower-field/Save focus put dialog16.38–551.12, header17.00–111.98, Close28.99–73.37 and footer481.89–550.50; dlg/form scrollTop0, fields scrollTop423.125. **Evidence limitation:** the screenshot backend nevertheless crops the narrow count header. Fresh UI/measurement recheck and one explicit-anchor trial did not resolve this disagreement; the unproven anchor was reverted. No further layout experiments or physical-phone claim. The count-narrow capture is excluded from the clean gallery; independent reviewer and Angela must judge this bounded limitation. Do not present the measurements as visual or actual-device certification.

Desktop address collections now contribute their full height: measured content bottom966.46/footer top994.44, with no overlap or horizontal overflow. Browser viewport override reset after checks.

Fresh b2_visual_review APPROVE for the eight supplied address/capture/comparison/cost/calculator screenshots; no blocking visual defect, count-narrow intentionally excluded. Touching legacy calculator setup buttons and dense comparison headings/notes remain low-severity B3 observations, not silently completed here. Actual review record for the final code candidate will be /private/tmp/site-selector-b2-independent-review.md; no post-review candidate edit is permitted without fresh review.

Evidence folder: /private/tmp/site-selector-b2-review . Before/after pairs: address, capture, calculator. Additional screenshots: costs-after, compare-after, comparison-values-after, address-desktop-after, compare-desktop-after, calculator-desktop-after, scenario-after and map-return-after. Local app http://127.0.0.1:9011/ ; gallery http://127.0.0.1:9014/ . Gallery screenshots are browser emulation and synthetic test data. No hosted deployment, push or merge. Keep the unpublished Plan A dependency and separate map-panning follow-up explicit when combining candidates.

B2 completion here means reviewed local changes are ready for Angela to inspect. B3 remains unauthorized until she decides after seeing B2. Real phone/browser keyboard behavior, live map tiles, actual provider persistence, and the separate panning/alignment issue remain outside this verification.


## Independent review repair

Independent_design_review returned needs-work for candidate0e25169: an existing photo removed from an unfinished edit could reappear visually on reopen even though the draft saved an empty photo. Actual review preserved at /private/tmp/site-selector-b2-first-review-0e25169.md. Repaired both empty/nonempty restoration branches so removed images stay hidden with no src and no Remove action. Added a real capture-controller regression covering existing photo → Remove → Close → reopen → hidden preview → Save empty photo. Full58 focused tests pass after repair. This new candidate requires fresh exact-head review; the earlier needs-work is not represented as an approval.
