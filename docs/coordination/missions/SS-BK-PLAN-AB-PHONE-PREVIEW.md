# Accepted Plan A/B · Combined phone preview

## Outcome and non-goals

Brooklyn strategy v1.0 / SS-BK-SETUP. Reconcile the accepted Plan A and B1–B4 changes with current staging, verify their combination, and update the existing Railway phone-preview service so Angela can perform remaining device checks. No new UI direction, ranking rule, production release, database mutation or staging merge.

## Human authority

Angela accepted B3 and the bounded B4 local review, then asked what comes next. This chat proposed staging reconciliation, combined tests/independent review, and a phone-preview update. Angela explicitly authorized that proposal: “go ahead and do that.” This authorizes the existing preview rollout and normal draft-PR publication, while she retains staging merge and final device/live-account acceptance. It supersedes the earlier no-deployment boundary only for this named preview. Source: Plan A chat, December 10, 2026.

B4 acceptance provenance: Plan B supplied its separate, untracked owner-decision note after reviewed head `668cb58221fd21133fe5526ee7881f7f31c13625`; original note SHA256 `b8505eb43c95922e6b2a9ced43963f4c59db7761564a6ef890d29e7a9aaebbe3`. Angela’s “it looks good” accepted the local review, not the remaining open gates. That note was not part of the reviewed B4 commit. This receiving record carries its decision explicitly.

## Budget, lifecycle and execution

Build/verification and existing preview activation; root is sole integration/deployment writer, with a separate read-only exact-head reviewer. At most three concurrent agents, zero new paid services, no supplied numerical time/token allocation, at most two materially different attempts per blocker. Stop on authority/scope conflict or failed review. Next owner: Angela for phone and live-profile checks.

Reuse the existing receiving checkout on new single-use branch `codex/phone-preview-plan-ab`. Trusted fetched staging base: `fc8779a96d47369f81a4589f6c633520687dbed2`. Replay the accepted linear Plan A/B feature commits; retain the staging framework upgrade unchanged. Product/preview and application tests match accepted Plan B head `668cb58221fd21133fe5526ee7881f7f31c13625` except the narrow confirmed-café display repair/regression described below; inherited framework tests retain staging's newer versions. Original accepted B3 product head: `5ae887cee228d1eb3956ecfacbe09e2fa707a38a`.

Plan B released its source and stopped edits before reconciliation. The separate map-ranking chat owns its future design. Held comparison commit `7b6191` and any newer unified ranking are excluded; the already accepted original recommendation integration remains included. No source response transformations or synthetic fixtures enter the hosted build.

Authorized file scope: existing accepted changes in `prototype/**`, `preview/**`, `scripts/tests/**`, `supabase/migrations/**`, `docs/coordination/missions/**`, `docs/customer-feedback/**`, `docs/design/**`, `docs/operations/MAPBOX_PREVIEW.md`, and `scripts/build_neighborhood_boundaries.py`. No governance/framework edits. Existing migration files are preserved as source history; do not rerun them on a database.

## Evidence and gates

Risk high: combined historical scope, account/session surfaces and coordination records. Run focused model/controller/API and HTTP boundary tests, syntax/whitespace checks, clean current-base readiness, and fresh exact-head independent review. Inspect combined browser journeys before rollout. Prior accepted B1–B4 evidence is supporting evidence only, not independent approval of this new SHA.

Prepare an immutable deploy archive from the reviewed Git head, limited to Dockerfile/.dockerignore/prototype/preview; record its per-file SHA256 manifest and verify archive bytes. Target project `cb68d7c8-f7e3-4ab9-a486-582112e3ab32`, environment phone-preview `7d2c718d-b5ea-4447-8c5a-c54bb94350c5`, service `23b2ea93-867b-4295-944f-f7c704a99d71`. Existing rollback deployment: `22f76818-97aa-43cb-b545-f03fcd9649ca`. Preserve auth/config/database state. Check deployment success, health, public account assets, private-route boundaries and served app bytes using an authorized session where available. Do not publish secrets or private figures.

Physical-phone browser bars/keyboard/safe areas, larger text, count-dialog header/Close at 320/390 widths, live authenticated restoration and full accessibility remain open. Browser/mocked checks do not waive them. Preview availability enables Angela’s checks; it does not close B4 automatically.

## Handoff / completion

Return reviewed combined revision, draft PR/check status if published, deployment/manifest evidence and the existing phone-preview URL with a short phone checklist. Angela retains merge authority. No production deployment or automatic advancement into separate ranking work.

## Reconciliation and verification before freeze

The accepted feature history replayed without conflicts onto the fetched staging base. Before the review repair, product/preview and application tests matched Plan B; the only differences within `scripts/tests` were trusted staging's changed `test_agentic_org_framework.py` and added `test_operating_maturity.py`. Trusted framework/governance files and those framework tests remain unchanged from staging. No database migration is executed. The Railway connector has an expired login; the installed Railway CLI is authenticated and confirms the existing named preview target, so use that CLI with explicit target IDs.

Combined focused suite: 99/99 PASS, `/private/tmp/site-selector-plan-ab-tests.txt`. Mocked recovery/registration/sign-out HTTP suite: 3/3 PASS, `/private/tmp/site-selector-plan-ab-http.txt`. Current native local app at localhost9017 uses the existing public Mapbox browser token only, no private provider settings or source transformations. Fresh entry → Explore loads the actual Mapbox basemap and ranked context; Save → Saved shows the selected block; Add storefront → Close → reopen retains the synthetic draft and returns focus to the invoking button. Current desktop visual inspection shows separate modal title/Close, scrollable fields and Save/Cancel. All figures/drafts are synthetic. This smoke pass supplements the accepted B4 phone/desktop journeys and controller tests; it does not certify physical-phone states or live owner persistence.

Independent combined review identified a P2 seam: shared café confirmations yield `cafe.status='confirmed'`, but the recommendation status helper fell through to “No café listed.” Root added a narrow `confirmed` display branch using the existing “User-confirmed café” label, with a reminder to check current opening status. It does not infer independence, current operation, or change any ranking/arithmetic. An actual catalogue → café-model block → recommendation-status regression covers this path and snapshot nonmutation. This correctness repair is within the authorized combined verification; separate ranking design remains excluded. The refreshed combined suite passes 100/100, same evidence file; unchanged mocked HTTP evidence remains 3/3. All previous candidate approvals remain superseded until the repaired exact head is independently reviewed.
