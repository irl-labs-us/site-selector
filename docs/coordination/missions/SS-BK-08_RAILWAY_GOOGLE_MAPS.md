# SS-BK-08 · Railway preview and Google location tools

## Outcome and non-goals
- Strategy: Brooklyn v1.0, HP-001.
- Outcome: deploy reviewed PR #18 as an authenticated preview, replace the background with Google Maps, add Places search and on-demand Street View snapshots.
- Source: Angela's November 29 chat requests; accepted: PR #18 preview without merging and Google map replacement.
- Priority: the configured service was deploying the initial main commit and failing language detection. Existing Dockerfile and preview authentication are the smallest usable path. Broader production rollout, new datasets and broker outreach are excluded.
- Authorized scope: preview/server.mjs, new preview/google-maps.mjs, prototype/google-map-adapter.js, prototype/google-locations.js, prototype/explorer.js, prototype/scout-locations.js, focused scripts/tests/google_maps.cjs, and this mission.

## Authority and limits
- Angela retains merge, visual acceptance, spending and production-release authority. This is a private prototype in Railway's existing production-named environment, not production assurance.
- One working session, one implementation agent; no new subscriptions or infrastructure. Existing Google and Railway usage may incur their configured charges; no budget increase assumed. Numerical token/hour ceiling not supplied. Two distinct attempts per blocker; stop and hand off if unresolved.
- Lifecycle: Build/verification; lead: Codex; next owner: Angela for phone rehearsal and scope acceptance.
- Risk: medium; preserve sign-in, keep server credentials out of source/logs, restrict browser key separately, never persist Street View images. Google search content stays in memory; existing source data retains its provenance.

## Evidence and handoff
- Baseline: PR #18 head 1f3fcc7c690a37b2d105bac53a4097eaeaaab91d, independent review recorded on PR #18.
- Required: Railway successful deployment and healthz; unauthenticated access denied to assets; browser checks for Google map, rankings, listing selection, Places search and image unavailability; independent review of final feature head.
- Completion: working preview link plus exact verification and remaining human checks. Rollback: deploy PR #18 unchanged and disable the Google browser integration.
- Decisions: Railway destination and current preview source accepted by Angela; existing Scout Map layout accepted starting point; no new design tool. Live Google errors must remain distinct from simulated tests.

## Verification · November 29, 2026
- Angela accepted reuse of the existing browser key after adding the exact Railway preview domain and narrowing access to Maps JavaScript, Places (New) and Street View Static. Google Console saved HTTP-referrer restrictions with three APIs. The original local preview restriction was retained. Railway's GOOGLE_MAPS_BROWSER_KEY references the existing value; generic credentials are never selected by application code.
- PR #18 deployment c26a3299-95ea-4877-9408-f37661127db4 uses its exact approved head, Dockerfile and /healthz; health check and protected sign-in page returned successfully. URL: https://site-selector-production-a7bb7775.up.railway.app . No PR was merged or marked ready.
- Live Google smoke checks at 1280×900 and 390×844 passed native map/data layers, rankings, selection, comparison, real Places predictions/selection, session-only search content and real Street View metadata/static images. Missing imagery was separately simulated to verify retry; simulated results are not provider evidence. Tests route only local application files and contact Google with the restricted browser credential; this is not yet the authenticated deployed-app rehearsal.
- Existing browser journey suite: 48/48 passed at phone, iPad and laptop widths against this checkout. Radius, composite, curated-storefront and parcel-review checks passed; JavaScript syntax and whitespace checks passed.
- Python test collection was unavailable because pytest is absent from both available Python installations. No Python code was changed.
- Physical phone rehearsal, Angela's wording/visual acceptance and account sign-in rehearsal remain human checks.
