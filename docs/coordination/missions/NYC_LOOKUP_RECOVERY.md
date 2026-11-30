# NYC property lookup recovery

## Outcome and non-goals
Brooklyn strategy v1.0, SS-BK-01 property assessment and HP-001. Angela reported “Lookup incomplete. NYC Open Data returned HTTP 503” in this chat on November 29, 2026. Repair this temporary-service failure within the existing prototype, preserving explicit address confirmation and distinguishing unavailable sources from empty results. No new design tool, provider, data collection, deployment or parcel fallback.

Priority: the initial parcel request currently ends the whole assessment on one 503. One retry is a small recovery measure; it cannot guarantee availability during a sustained city-service outage.

## Human authority and decisions
Angela remains acceptance owner and sole merge/deployment authority. Implementation and local verification belong to the repair agent; the exact-head reviewer is independent. The existing prototype destination and design are retained (Angela, accepted in SS-BK-01). One retry after 750 ms for HTTP 502/503/504, within the existing shared 18-second deadline, is an agent implementation recommendation for review. HTTP 429, other HTTP errors, network failures and timeouts receive no automatic retry. New failure wording remains pending Angela's copy acceptance.

## Budget and stop limits
Bounded repair within the existing prototype implementation/local-verification phase; one session, no paid services or new allocation inferred. Scope freezes at recovery, focused regression coverage and this handoff. Maximum two materially distinct attempts per blocker. No production rollout or further reliability system authorized.

## Product lifecycle and evidence
Build/verification. Scope: `prototype/property-evidence.js`, `scripts/tests/parcel_review.cjs`, and this mission. Fetched staging base: `8bcd6704087a753a8ffc83e7f46d50d39fa32362`. Open PRs 41 and 42 cover listing inventory and documentary research; neither overlaps this repair.

Before: the parcel request rejects on its first 503; no record collections load. After: one temporary failure may recover; a second produces an actionable unavailable message. Each request uses the same provider URL, credentials remain omitted, no new data is stored, and timeout cleanup and manual retry are retained. Maximum added requests: one per failed transient read. Successful reads add no delay; retry waits 750 ms within the existing 18-second deadline. All requests are public reads, with no API charges configured. Revert the focused `readJSON` and timeout-message changes to roll back.

## Risk and gates
Ordinary product reliability change using public records; recommendations, human acceptance, merges and deployment retain their existing gates. Required local regression, readiness check, draft PR, fresh independent exact-head review and GitHub checks. No agent merge or ready-state change.

## Handoff
To Angela: draft PR and test evidence. Simulated fixtures cover 502/503/504 recovery, persistent 503, explicit retry, no retry for 400/403/404/429, network failure, timeout, shared retry deadline, preserved input and enabled controls. Existing fixtures cover alternate-address review, direct BBL and one unavailable record source alongside successful collections. `node --check prototype/property-evidence.js` and `node scripts/tests/parcel_review.cjs` pass. No live city-service recovery, physical-phone rehearsal or deployed-build verification is claimed. The city outage itself is outside this repair's control. Human copy acceptance remains pending.
