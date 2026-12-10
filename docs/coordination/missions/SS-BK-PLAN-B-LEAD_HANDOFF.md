# Plan B1 · Shared visual foundation

**Current status, December 10, 2026:** Angela accepted B1, B2 and B3 (5ae887c), then authorized B4 in the Plan A chat. B4 local verification is tracked in SS-BK-PLAN-B4.md; full acceptance remains open for physical-phone, larger-text, count-header and live-provider evidence. The B1 implementation/review evidence below is historical. No deployment, push or merge.

## Outcome and non-goals

- Strategy: approved Brooklyn v1.0 and SS-BK-SETUP; HP-001/HP-002 alternate/recovery paths retained.
- Outcome: consistent existing fonts, spacing, controls and states across setup, exploration and account pages while preserving Plan A's accepted layout.
- Priority rationale: Angela accepted both plans, assigned this chat Plan B leadership and conditionally authorized B1 after A3 acceptance/A4 completion. Repair shared styles before later forms, route and content work.
- Non-goals: B2–B4, new theme/tool/destination, recommendation integration, ranking/financial changes, auth/session redesign, deployment or merge.

## Human authority and consequential decisions

| Decision | Source/evidence | Status |
|---|---|---|
| This chat leads Plan B | Angela: “take on plan b as the lead” | Accepted |
| Coordinate with A; start B1 after handoff; show changes before B2 | Angela's successive requests in Lead plan B | Accepted conditional authorization, now active |
| A3 accepted; A4 complete; visual scope released | Plan A lead's direct handoff and SS-BK-PHONE-JOURNEY-REPAIRS_PLAN.md, A4 section; exact audit revision 34bc3196b655ca1b746d67383b8c5c602a448bd4 | Accepted/released |
| Existing Source Sans 3/Newsreader, Map First app and screenshots | Existing accepted plans and design | Carried forward |
| Four integration files remain reserved | Plan A lead and separate human-authorized recommendation integration | Accepted constraint; files untouched |
| Share existing brand assets with signed-out account pages | Agent implementation choice within B1 account appearance; exact GET/HEAD allowlist and same-origin CSS/font CSP, boundary regression tests | Implemented; independent review required |
| B2, acceptance, merge and release | Angela retains these decisions | Pending; no authority inferred |

The earlier holds are historical: A1/A2/A3 implementation and technical approval did not themselves release B1. The final A4 handoff supersedes those pending statuses. Physical-phone and real-provider checks remain separate human/live evidence.

## Budget and stop limits

B1 only; zero new paid services, maximum three concurrent agents including root. Root is sole writer in the isolated plan-b-visual-consistency checkout; independent_design_review is read-only. No numerical token/time allocation was supplied, so no percentage or spending claim is made. Scope frozen at B1; stop after two materially different attempts against one blocker, on scope/privacy/authority conflict, or at a configured budget ceiling. B2 requires Angela's review of this result.

## Lifecycle and receiving contract

- Stage: Build/verification; lead: Root Codex, Lead plan B chat 01a26136-b54a-7cc1-ad4a-e28fc6d5bdb4.
- Branch: codex/plan-b-visual-consistency; receiving base 34bc3196b655ca1b746d67383b8c5c602a448bd4.
- Preserve workspace-layout.css byte-for-byte: real rows, footer slots/safe areas, scrolling, bounded Settings, measured map controls. Preserve A3 disclosure/filter behavior.
- Reserved and byte-unchanged: prototype/index.html, cafe-setup.js, cafe-opportunities.js and map-experience.js. Recommendation integration remains a separate candidate and needs combined regression/review later.
- Next owner: Angela for B1 acceptance and B2 decision; Plan A lead receives the reviewed revision/evidence for reconciliation.

## Implementation and evidence

Existing stylesheet entry points load visual-foundation.css, which holds the existing local fonts, palette and shared spacing/type/control/focus tokens. Component font overrides use those tokens; intentional heading/body hierarchy and existing geometry remain. Inputs share border/radius treatment; setup actions and drawer Close use at least44px targets; focus is gold, selection is green, disabled setup actions use .55 opacity. Account/sign-in/registration/recovery share the app's fonts, links and controls. Password toggles stretch to input height without changing the existing script or field IDs.

Account fonts require public assets before sign-in. Only /visual-foundation.css, /fonts/source-sans-3.ttf and /fonts/newsreader.ttf are served by exact GET/HEAD allowlist. Recovery permits same-origin style/font loads; its script hash, form-action, default-src, cookies, CSRF, origins and account/session logic are unchanged. Tests assert exact401 text/plain for private JS, unlisted font and next-block.css, plus protected worksheet/confirmation APIs and foreign-origin POST rejection.

- Unit/model/controller/map/startup/sign-out:29 PASS, /private/tmp/site-selector-b1-unit.txt.
- Mocked HTTP recovery/sign-out/account/public-assets:13 PASS, /private/tmp/site-selector-b1-http.txt. No external provider writes.
- Plan A lead independently ran37 unit checks and3 mocked HTTP checks and reviewed screenshots/diff; requested stronger private-asset assertions and a disabled-cascade fix. Both were fixed before final review.
- Actual CUA Chrome: measured390×844 phone,320×567 narrow and1280×900 desktop. Browser zoom required compensating viewport requests; report measured CSS dimensions, not requested dimensions. The earlier in-app-browser captures were superseded because its viewport override did not apply.
- Before/after geometry JSON has identical header, footer and Settings-row measurements at390×844. Header y0/h56.62; footer y783.125/h60.625/w390. Every menu row w258.75/h43.99 (zoom rounding of44px). Desktop header h60.625; footer y839.375/h60.625. Narrow/footer and Saved fit without horizontal overflow.
- Native Source disclosure mouse/Enter toggling preserved all filter values, including selected Top20. Saved footer matched map/list. Account Show/Hide toggled the existing input; password input/toggle bounds matched exactly (h45.24 at the measured phone viewport). Recovery loaded shared fonts without horizontal overflow. No account or reset form was submitted by the browser.
- Final computed disabled opacity .55/cursor not-allowed; visible gold keyboard focus; green selected-card outline; drawer Close43.99×43.99 due zoom rounding. Drawer records scroll independently; B2 density/content changes are deferred.

## Review artifacts and acceptance

Local app: http://127.0.0.1:9011/ ; local account: http://127.0.0.1:9012/account . Synthetic/offline workspace, no basemap token. No owner financial figures or real account data used. Preview server must remain running to use these links.

Gallery and measurements: /private/tmp/site-selector-b1-review . Matched before/after screenshots: settings, drawer, setup and account. Additional artifacts: registration-after.jpg, recovery-after.jpg, filters-after.jpg, saved-after.jpg, narrow-after.jpg, desktop-after.jpg, focus-disabled-after.jpg; geometry-before.json/geometry-after.json. Screenshots are browser emulation, not actual-device acceptance.

Fresh visual critic independent_design_review APPROVE for owner review on the supplied screenshots, with low-severity text density/state observations and explicit screenshot limits. Final disabled/selection/Close refinements were recaptured. Exact local candidate code/asset-boundary review follows the final commit; its actual result and reviewed SHA are recorded externally in /private/tmp/site-selector-b1-independent-review.md to avoid changing the candidate after review. Root cannot provide its own independent approval.

## Risk, publication and remaining limits

Risk class high: account/public asset/CSP surface and coordination documents. Independent exact-revision review and normal Git gates are required. Current origin/staging was fetched at dfaf3bee84f0941266a996b1f510e31b5aa90822. Pre-commit readiness correctly failed on this dirty worktree; rerun on the clean committed candidate. Inherited Plan A remote/local identity/publication issue remains unresolved; do not alter governance or push around it. No production rollout or new service is authorized.

Physical-phone browser bars/software keyboard, real account/provider persistence and live map tiles are unverified here. Final recommendation integration is outside this baseline and needs combined verification. Broader route/content/form changes belong to later stages. Completion of B1 technical review authorizes presenting this result, not human acceptance or B2.
