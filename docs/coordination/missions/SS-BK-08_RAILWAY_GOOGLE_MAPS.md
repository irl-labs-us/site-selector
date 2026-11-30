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

## Outdoor snapshot correction · November 29, 2026
- Accepted source: Angela requested fixing exterior storefront snapshots, testing and deploying the correction after the signed-in rehearsal returned an indoor wall at the public 199 Atlantic Avenue example. This is a correction within the existing Google tools and test scope, not a new visual direction.
- Feedback SS-BK-08-STREETVIEW: HP-001 storefront-first journey expected an exterior view; observed an indoor-looking panorama despite a successful HTTP image load. Consequence: image loading alone does not establish a usable scouting view. Disposition: fix before re-deployment; prior successful transport checks did not verify frontage quality. No private participant data is retained here.
- Implementation decision (agent recommendation, accepted by requested correction): request Static API imagery by location with source=outdoor and radius=50; omit panorama ID and heading so the API selects exterior coverage and aims toward the specified point. No coverage leaves the review usable with explicit unavailability and retry. No unrestricted or indoor fallback. The first attempted JS sources intersection still produced the indoor wall; transport success was rejected by visual inspection. The location-based static request is the second distinct remedy. Also resolve the prior independent review’s P3 by recreating the Places tools before announcing search success.
- Evidence: https://developers.google.com/maps/documentation/javascript/reference/street-view-service documents the deprecated source property, replacement sources intersection, GOOGLE/OUTDOOR collections and NEAREST preference. The Static API request reference documents source=outdoor and automatic camera-to-location heading when heading is omitted: https://developers.google.com/maps/documentation/streetview/request-streetview . Tests target the actual Places-selected 199 Atlantic Avenue point, verify outgoing image restrictions and no panorama reuse or indoor fallback, and visually inspect the returned exterior on phone and desktop before publication.
- Phase: bounded correction and verification in this working session, existing costs only, two distinct remediation attempts per blocker. Angela retains merge and visual acceptance. The independent review and exact-head deployment gates still apply to the new head.

### Correction handoff — two-attempt stop
- Attempt 1: JavaScript getPanorama with current sources=[google,outdoor], NEAREST, radius 50, then static image by panorama ID. Live desktop and phone transport checks passed, but visual inspection returned the same indoor wall. Rejected.
- Attempt 2: Static API image by Places-selected location, source=outdoor, radius 50, with no panorama ID or explicit heading. Live phone/desktop transport and source-parameter checks passed; visual inspection returned an indoor shop interior. Rejected. Public test point was the actual Places result for 199 Atlantic Avenue, Brooklyn.
- No correction was committed, pushed or deployed. Last reviewed live head remains 778b01c069d7ae3aa9092ca8b25b331fccda4742. Current local changes are an unaccepted experiment, not a release candidate. Captures of the second attempt are /private/tmp/ss-bk-08-outdoor-1280.png and /private/tmp/ss-bk-08-outdoor-390.png.
- FRAMEWORK.md II.3 requires escalation before a third materially distinct remedy. Proposed, not approved: query the official Google collection from a nearby mapped street point and aim toward the storefront pin; visually verify this address and another public storefront, and verify no-coverage behavior before publishing. No new credentials, subscriptions, governance changes or broader UI scope are proposed. Angela owns reauthorization and acceptance.
- Important evidence limit: an image-load assertion plus source-parameter assertion does not prove exterior imagery. Both experimental runs returned successful image responses while failing the customer's frontage requirement.

### Third approach reauthorized
- Angela explicitly reauthorized the third approach in this chat: verify actual exterior storefront images, then deploy only if it works. Accepted scope remains the Google tools, existing focused tests and this mission.
- Agent implementation: project the storefront pin onto the nearest address-bearing Census street centerline within 60 m, search only official Google collections within 25 m of that street position, and aim back toward the target. Missing/ambiguous street position or failed imagery does not fall back indoors. Official image capture may still be slightly offset; exact entrance and current conditions remain human checks.
- The prior two attempts and rejected images remain recorded above. This is one newly authorized remedy, not approval to deploy without visual evidence or independent review.

### Normalized feedback record

The following privacy-safe Build-chat record was validated by the feedback harness with the site-selector namespace. It remains in verification until deployment and review evidence is recorded.

```json
{
  "feedback_id": "FB-20261129-STREETVIEW-EXTERIOR",
  "source": "build_chat",
  "source_ref": "codex:2026-11-29:streetview-exterior-correction",
  "reporter_ref": "anon-09c3a9b30048",
  "occurred_at": "2026-11-29T21:55:00Z",
  "summary": "Storefront snapshot loaded an indoor wall instead of an exterior view.",
  "customer_impact": "Unable to inspect the storefront frontage before visiting.",
  "severity": "medium",
  "confidence": "high",
  "status": "verification",
  "source_refs": [
    "codex:2026-11-29:streetview-exterior-correction"
  ],
  "observed_count": 1,
  "affected_path_ids": [
    "HP-001"
  ],
  "affected_journey_ids": [
    "storefront_review"
  ],
  "happy_path_ids": [
    "HP-001"
  ],
  "path_stage": "evidence review",
  "expected_behavior": "Show exterior street imagery facing the selected storefront, or explain unavailable street coverage without falling back indoors.",
  "impact_areas": [
    "customer_experience"
  ],
  "evidence_refs": [
    "docs/coordination/missions/SS-BK-08_RAILWAY_GOOGLE_MAPS.md"
  ],
  "linked_issue_refs": [],
  "linked_debug_refs": [],
  "linked_test_refs": [
    "scripts/tests/google_maps.cjs"
  ],
  "linked_change_refs": [],
  "synthetic_updates": [],
  "next_build_priority": "",
  "build_non_priority": "",
  "owner": "Preview integration lead",
  "due_date": null,
  "decision": "fix",
  "disposition": "Third approach reauthorized; real exterior candidates visually verified; independent review and deployment pending.",
  "decision_owner": "Angela Orthmeyer",
  "decision_date": "2026-11-29",
  "defer_reason": "",
  "revisit_date": null,
  "acceptance_evidence": [],
  "rollback_or_disable": "Restore reviewed head 778b01c or set GOOGLE_MAPS_ENABLED=false.",
  "previous_commitment": "",
  "promised_customer_outcome": "",
  "release_blocking": true,
  "schema_version": 1,
  "updated_at": null,
  "source_record_version": "",
  "export_snapshot_id": "",
  "resolution_verification": {
    "status": "pending",
    "evidence_refs": [
      "scripts/tests/google_maps.cjs"
    ],
    "verified_at": null
  }
}
```

### Third-approach verification
- The official Google street lookup returned exterior views for the actual Places-selected 199 Atlantic Avenue and 1240 Prospect Avenue examples. The returned images were visually inspected: Atlantic Avenue includes exterior frontage and the neighboring church; Prospect Avenue shows the storefront and street intersection. These are provider images, not generated or simulated imagery. The selected entrance still needs owner confirmation.
- The final implementation requests metadata for the nearby street position, then calculates the heading from Google's actual camera coordinates toward the storefront point. Metadata must contain a valid panorama and coordinates within 35 m of the street seed. Lookup has a 10-second timeout. Panorama IDs and dates remain session-only.
- Tests capture phone/desktop images for visual QA in /private/tmp/ss-bk-08-outdoor-{1280,390}.png and /private/tmp/ss-bk-08-prospect-{1280,390}.png. A cached successful image initially defeated a repeated-URL 404 fixture; the corrected failure fixture uses a fresh synthetic panorama. This was a test-fixture issue and did not invalidate the visually inspected real exterior views.
- Publication remains conditional on completed failure/retry tests, fresh exact-head independent review and successful Railway deployment. No third-approach code has been deployed at this point.

### Publication readiness
- Live phone (390×844) and desktop (1280×900) checks passed for both public storefronts. Both sizes were visually inspected and showed exterior streets/frontage, not indoor PhotoSpheres. Metadata ZERO_RESULTS and an uncached synthetic image-404 fixture passed with retry and no unrestricted fallback. Existing radius, composite, curated-storefront and parcel-review checks and JavaScript/whitespace checks passed.
- Before publication the readiness helper rejected an update to the existing codex/railway-google-maps branch because local 9a1abc8 was ahead of remote 778b01c. No history or governance code was overwritten. The correction is published from the new single-use codex/outdoor-storefront-snapshots branch against staging, preserving PR #19 and both histories.
- New branch deployment remains pending exact-head independent review and successful checks. The previous private preview is the rollback.

## Selected-listing snapshot synchronization
- Accepted source: Angela reported that the left review showed 199 Atlantic Avenue while the right image showed Prospect Avenue, and requested that Street View stay in sync with the selected listing. This corrects HP-001 rather than opening a new visual direction; use the existing Scout Map and listing panels.
- Outcome: one listing-bound snapshot with a visible address/unit caption. Selecting a Google Places result updates the corresponding location review; selecting a recorded listing or space option replaces the old image. After the first explicit Load action, later selected listings reload automatically. Search results without recorded lease details remain transient and never inherit the previous listing's facts or auto-save a lead.
- Controls: remove the previous panel and cancel its metadata lookup at selection change; reject late metadata, address and Places responses. Resolve address-only listings on demand through the existing Places API with an exact normalized address/ZIP match and a bounded timeout. Ambiguous/missing addresses clear imagery and require confirmation. The Atlantic ZIP is supported by its existing published listing source. No new key or API activation.
- Latest accepted staging now includes PR #18 at 18e29d1. This correction branch rebases the prior Google integration onto that target, preserving the merged Locations layout, listing detail sections, map-pin controls and search history behavior. The two replay conflicts retained staging UI and reapplied only Google hooks. Earlier draft branches and deployed head 2050b42 remain intact until a reviewed replacement is deployed.
- Authorized paths remain prototype/**, preview/server.mjs, preview/google-maps.mjs, scripts/tests/google_maps.cjs and this mission; inherited scopes retain their earlier approvals. Build/verification only, one implementation session plus required read-only reviewer, existing services and costs, two materially distinct attempts per blocker. Angela owns visual acceptance and merge. Completion requires switching/option/race/recovery regressions, live exterior inspection, independent exact-head review and healthy private-preview deployment.
- Rollback: previously reviewed live head 2050b426531a116b776239dccf5b86fc3717f3e7; no production assurance is implied.

### Normalized synchronization feedback

```json
{
  "feedback_id": "FB-20261129-STREETVIEW-SELECTION-SYNC",
  "source": "build_chat",
  "source_ref": "codex:2026-11-29:listing-snapshot-sync",
  "reporter_ref": "anon-29ca8d6b9807",
  "occurred_at": "2026-11-29T22:19:00Z",
  "summary": "Selected listing review showed Atlantic Avenue while an independent Places snapshot showed Prospect Avenue.",
  "customer_impact": "Image could be mistaken for evidence about the wrong storefront.",
  "severity": "high",
  "confidence": "high",
  "status": "in_progress",
  "source_refs": [
    "codex:2026-11-29:listing-snapshot-sync"
  ],
  "observed_count": 1,
  "affected_path_ids": [
    "HP-001"
  ],
  "affected_journey_ids": [
    "storefront_review"
  ],
  "happy_path_ids": [
    "HP-001"
  ],
  "path_stage": "listing selection",
  "expected_behavior": "Listing heading, facts and snapshot remain tied to the same selected address; stale responses never restore prior imagery.",
  "impact_areas": [
    "customer_experience"
  ],
  "evidence_refs": [
    "docs/coordination/missions/SS-BK-08_RAILWAY_GOOGLE_MAPS.md"
  ],
  "linked_issue_refs": [],
  "linked_debug_refs": [],
  "linked_test_refs": [
    "scripts/tests/google_maps.cjs"
  ],
  "linked_change_refs": [],
  "synthetic_updates": [],
  "next_build_priority": "",
  "build_non_priority": "",
  "owner": "Preview integration lead",
  "due_date": null,
  "decision": "fix",
  "disposition": "Implement one selected-listing snapshot and test actual switches and delayed responses.",
  "decision_owner": "Angela Orthmeyer",
  "decision_date": "2026-11-29",
  "defer_reason": "",
  "revisit_date": null,
  "acceptance_evidence": [],
  "rollback_or_disable": "Restore reviewed head 2050b42 or disable Google tools.",
  "previous_commitment": "",
  "promised_customer_outcome": "",
  "release_blocking": true,
  "schema_version": 1,
  "updated_at": null,
  "source_record_version": "",
  "export_snapshot_id": "",
  "resolution_verification": {
    "status": "pending",
    "evidence_refs": [],
    "verified_at": null
  }
}
```

### Synchronization verification

- Real Google checks passed at 1280 and 390 pixels: Atlantic review → Places-selected Prospect → Atlantic space-option change. The review heading and single snapshot owner stayed aligned, snapshots reloaded after first activation, and saved leads were unchanged. Exact-address duplicates are accepted only when co-located within 25 m; separated matches require confirmation.
- Simulated delayed Places details and out-of-order metadata could not overwrite a newer selection. Ambiguous address, ZERO_RESULTS and fresh-image 404 fixtures passed with recovery available and no indoor fallback. Full output: /private/tmp/ss-bk-08-sync-live-results.txt.
- Visually inspected real exterior captures: /private/tmp/ss-bk-08-sync-atlantic-{1280,390}.png and /private/tmp/ss-bk-08-sync-prospect-{1280,390}.png. Atlantic retains Google's provider blur; captions identify the same address and space option as the review. Physical frontage and current vacancy remain human verification tasks.
- Merged-layout journey suite passed 69/69 across desktop, tablet and phone. Radius, composite, curated and parcel checks passed; JavaScript syntax and diff whitespace checks passed. Python collection remains unavailable because pytest is absent; no Python implementation changed. Exact-head independent review and deployment are pending.

- Independent review of 37ebc84 (draft PR #22) returned needs-work only for image evidence timing: naturalWidth may precede completed image loading. Test captures now require completed images and settled success state. Full real-Google suite passed again at both sizes; all four address-captioned captures were visually inspected as complete exterior views. No application source changed in this review correction.
- The readiness helper requires identical local/remote heads when a remote branch already exists, so the evidence correction is published from fresh codex/listing-snapshot-sync-verified, preserving PR #22's finding and history. No governance or existing branch history is altered; this replacement is independently reviewed before deployment.

## Main-product completion · November 29, 2026

- **Source / status:** Angela's requests “go ahead and start incorporating the maps and street view into the main prototype” and “can you finish changing the main product to Google?” authorize completing the existing integration now. Accepted outcome; implementation details are agent recommendations within that outcome. Angela retains design acceptance and merge authority.
- **Outcome / priority:** Make Google available at the actual main-product entry points, preserving the current UI and saved workspace. The separate Google service was deployed at `fbd802d`; the main phone preview remained on an older pre-Google build without `GOOGLE_MAPS_BROWSER_KEY`, and the active local product used a plain Python static server that bypassed Google script injection.
- **Scope:** `preview/local.mjs`, `prototype/google-locations.js`, `prototype/google-map-adapter.js`, focused Google/local tests, this mission and developer launch instructions; configure the existing main preview with the existing restricted browser key and reviewed Google-capable code if the key's existing restrictions permit it. No new provider, design direction, subscription, key privileges or production assurance.
- **Authority / limits:** Existing bounded private-preview phase, one implementation session plus required read-only review, existing services only, no allocation increase. Numerical token/hour ceiling remains unspecified. Two materially distinct attempts per blocker; preserve evidence and escalate thereafter. Existing checkpoint and 90% stop rules apply.
- **Lifecycle / next owner:** Build and verification, Codex integration lead; Angela accepts the resulting main-product view. Required evidence: live Google map and storefront-linked exterior image at the actual entry point, retained ranking/selection, unavailable-image recovery, and local server credential/path boundaries. Identify simulated failure tests separately.
- **Risk / handoff:** Medium, because browser credentials and storefront evidence are involved. Keep the browser key out of source/logs, bind the unauthenticated local preview only to loopback, and retain existing authenticated hosted access. Roll back the local server to its prior Python command and the hosted preview to its prior successful deployment if needed. Automatic approval review denied Google Cloud Console inspection; no console settings or key restrictions have been changed.

### Main-product verification and remaining hosted gate

- The local URL `http://127.0.0.1:8977/` now runs `preview/local.mjs` with the existing Railway browser key in process memory. The previous Python process was replaced after checking its exact command. The current area-listing checkout remains the UI/data source; the two Google scripts come from this integration checkout. No source files in the other checkout were edited, and the same-origin browser workspace remains available.
- Real Google checks passed at 1280×900 and 390×844 against the actual local server: native maps, Census overlays, ranking markers/comparison, live Places predictions, two exterior images, listing/space-option synchronization and no automatic saved-lead writes. Synthetic delayed-response, ambiguous-address, metadata ZERO_RESULTS and image-404 cases passed with recovery and no unrestricted fallback. The earlier routed-page timeouts were not counted as passes; the live-server approach completed successfully.
- All four fresh address-captioned screenshots were visually inspected: `/private/tmp/ss-bk-08-sync-{atlantic,prospect}-{1280,390}.png`. Atlantic shows exterior frontage and the neighboring church; Prospect shows street-facing shops and the intersection. Provider dates and blur remain visible. Entrance identity, current condition and vacancy still require a human check.
- Google integration exposed map controls overlapping the new search box. Controls now follow the map's actual offset when search or imagery changes height; fullscreen uses the opposite corner, and the legend leaves room for Google attribution. This is a layout correction within the accepted Scout Map, not a new visual direction.
- Local-server checks pass for script order, key separation, safe disable, assets, request methods, traversal and symlink boundaries. JavaScript syntax and diff whitespace checks pass. The earlier main navigation rehearsal was 83/84; the sole phone map-pin click failure passed its isolated 3/3 phone/tablet/desktop recheck. This is not a fresh all-green full navigation claim.
- **Hosted gate:** Read-only Street View requests returned `OK` for the local origin and `REQUEST_DENIED` for `https://phone-preview-phone-preview-a71260df.up.railway.app/`. The main hosted preview is still its old deployment `a29d3c47-7ea5-4753-a9c9-55b148d7f65a`; its Google variable and deployment were left unchanged. Completing it requires approval to open Google Cloud Console and add only that exact HTTPS website to the existing restricted browser key, preserving API restrictions, followed by configuration, reviewed-code deployment and authenticated rehearsal. No key restrictions have been changed.
- Independent review of `77848d5` returned needs-work for one test-harness P2: server startup failure could wait on an already-emitted child exit and silently exit 0. Cleanup now handles already-exited or unspawned children and startup errors; the regression checks a missing root. In the restricted sandbox the test now correctly exits 1; with local-listener permission all checks print PASS, including startup-failure rejection. No application source changed in this correction. A fresh exact-head review is required.
- The Python project suite passed. Framework doctor additionally reported existing single-human workflow and scaffold drift in `.github/workflows/git-governance.yml`, `.github/pull_request_template.md` and `AGENTS.md`; these policy/config files are unchanged from the trusted base and were not modified to quiet the diagnostic.

## Explore-first Google search · November 29, 2026

- **Source/status:** Angela requested moving Google Places search below the map or making it a smaller translucent overlay, explicitly prioritizing exploration. Accepted direction. The agent selected the authorized below-map option to keep the map unobstructed; final visual acceptance remains Angela's decision. Continue the existing Scout Map, local prototype and authenticated phone-preview destination.
- **Outcome/scope:** A compact secondary search below the map, retaining Google attribution, live Places selection, storefront review, Street View and unavailable-service recovery. Scope: the two Google browser scripts, their existing focused live test, this mission and `docs/customer-feedback/google-places-priority.jsonl`. Ranking, sources, credentials and other teams' files remain unchanged.
- **Priority and limits:** Address the owner's direct layout feedback before expanding Google controls. Existing bounded prototype iteration, one implementation session plus required independent review, existing services/costs only; no allocation increase or new numerical ceiling. Two attempts per blocker and existing checkpoint/90% stop rules apply.
- **Lifecycle/authority:** Iterate; Codex implements and verifies; Angela owns human copy/visual acceptance and merge. Continue the previously authorized reviewed-build deployment workflow for this focused preview correction; no production assurance is implied.
- **Evidence/handoff:** Feedback `FB-20261129-GOOGLE-PLACES-PRIORITY` is normalized through the Site Selector harness. Verify search below the map at phone and desktop sizes, compact labels, map controls, live selection and existing imagery recovery. Provide screenshots, independent exact-head review and final hosted verification; distinguish simulated failures from real Google results. Revert this focused placement/style change if needed.
- **Verification:** Real Google checks passed at 1280×900 and 390×844, including explicit assertions that Places follows the map, compact labels and viewport fit, plus existing map/Places/snapshot synchronization and simulated ambiguity/race/no-coverage/404 recovery. Finished tile-rendered screenshots `/private/tmp/ss-google-explore-first-{1280,390}.png` were visually inspected: map exploration dominates, search is below it, and attribution and controls remain visible. The live local rehearsal retains the current area-listing UI/data checkout while serving this branch's Google scripts; it is not a claim of a full exact-head navigation rehearsal. JavaScript syntax, normalized feedback and whitespace checks pass. Independent review and hosted visual verification follow before delivery.
