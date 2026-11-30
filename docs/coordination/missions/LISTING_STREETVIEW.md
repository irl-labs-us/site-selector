# Listing-detail Street View

## Outcome and non-goals
Brooklyn strategy v1.0; HP-001 listing review. Show the frontage directly below the listing summary and start loading when details open. Angela requested and reconfirmed this change in the current chat on November29,2026. Keep the accepted existing design and Google provider; no new design tool, inventory, permissions or provider configuration.

## Human authority
Angela owns wording, physical-device acceptance, merge and deployment. Accepted decision source: Angela's “move street view higher and load it automatically,” followed by “Go ahead and do that.” Primary agent owns implementation and verification; independent exact-head reviewer owns technical critique. Existing reviewed-build phone-preview destination is retained; no new production authority or credential changes.

## Budget and stop limits
Bounded follow-up within existing approved scope/team. No new allocation inferred. Two materially distinct attempts per blocker; scope freezes at this focused placement/loading change. Report a known failure before publishing.

## Product lifecycle and evidence
Build/verification. Six scope files: prototype/explorer.js, prototype/google-locations.js, scripts/tests/google_maps.cjs, scripts/tests/listing_streetview.cjs, this mission and docs/customer-feedback/listing-streetview.jsonl. No overlap with active PR38's model/weight scope. Base staging9013f952294f5f515b9c49a0ddaf40c555957321.

Exercise first detail entry, switching listings, back to map/results, unavailable image/metadata, retry and delayed-response isolation at phone and desktop widths. Existing named-location/manual snapshots and saved-lead state must remain usable. Google content stays in memory; no new persistence. Automatic detail entry adds an image lookup for the opened listing; no speculative loading of result cards. Human on-device acceptance stays pending.

## Risk and gates
Ordinary bounded product change; unchanged authentication and credential handling. Scope uses the accepted design. Street View remains official exterior imagery with date and frontage uncertainty; no listing-availability claim is added. Normal readiness, draft PR, fresh exact-head independent review and hosted checks. No agent merge or ready-state change.

## Handoff
Draft PR, meaningful browser checks and phone/desktop screenshots to Angela. Revert the focused placement and autoLoad option to roll back. No new customer copy; existing loading, unavailable and retry messages retained. Subtraction: relocate the existing panel without extra controls or decoration.

## Verification and limits
- 27/27 dynamic-listing scenarios pass across phone/tablet/desktop at the candidate.
- Ten controlled browser cases pass at402px and1280px: first automatic image, replacement on listing switch, returning to the map parent, unavailable/retry, and late-response isolation. Synthetic provider image responses remain test-only.
- Live suite tried intercepted and normal local pages; both timed out before DOMContentLoaded. Under the repository two-attempt rule Angela approved one additional Chrome verification attempt. Native Chrome opened the real local candidate and651Fourth Avenue automatically loaded September2026 exterior imagery directly after its summary. The local Maps canvas rejected the temporary test origin; no provider restriction or credentials were changed. Thus full live-suite and hosted-candidate verification remain pending, not claimed as passing.
- JavaScript syntax and whitespace checks pass. Feedback normalized through customer_feedback_harness.py. New customer copy was unnecessary; existing date, uncertainty and retry wording retained. Physical iPhone/human visual acceptance remains with Angela.

## Review follow-up
Exact head9eea4d8 received needs-work for a test-only history sequence: two direct detail pushes followed by one Back could leave the test in details. The second direct switch now preserves the first map parent; both live and controlled tests explicitly await Discovery and its attached result cards (which are intentionally hidden in phone map mode). All10 controlled cases pass after this correction. Runtime code is unchanged by the review fix. The original finding remains published on PR39; fresh exact-head review is required.
