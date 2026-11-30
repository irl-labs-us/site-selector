# Storefront curation · two-week manual pilot

Use the existing Locations/listing detail experience. The curator workflow is local and separate from owner research requests. Fourteen researched unit candidates are recorded locally; none is cleared for shared display or directly confirmed. Their number is research coverage, not the count of available cafés or verified offers.

The GitHub repository is public. Do not commit the register, generated review, private grants, contact conversations, photographs or privately quoted terms. `.inventory-local/` is ignored and is outside the served `prototype/` directory. Its data is local to this checkout; no cloud backup or multi-user synchronization is provided. The review tool performs no network requests and cannot publish records.

## Open and rebuild the queue

From the worktree root:

```sh
python3 scripts/inventory_review.py --output .inventory-local/review.html
```

Open the generated HTML locally. It works at phone width, filters by address/neighborhood and review state, and labels its preparation date. Rebuild after each edit or weekly review so dates reflect the current New York day. The tool's `--as-of YYYY-MM-DD` option is for deterministic QA; do not present a simulated date as a live check.

## Weekly procedure

Initial source inspection: November 29, 2026. First weekly check: December 6. Next: December 13, **before** relying on renewed inventory. November 29 evidence expires at the start of December 13 in New York; a weekly review later that day does not keep the old evidence current. The source lead prepares the initial queue; Angela is the accountable pilot curator. No reminder or unattended scheduled check is activated. Stop at 60 minutes per weekly session and record the remaining queue and effort. After two weeks, decide whether the leads changed an owner's next action and whether maintenance is affordable.

1. Review the exact unit and each decisive fact at the original source. A source page remaining online supports advertisement only. Retain a separate source date if it gives one. Search-service cache dates do not establish a newly updated offer.
2. Edit `.inventory-local/storefront-inventory.json`. Keep stable unit IDs; two suites at one address are separate. Group corroborating or conflicting sources on one unit. Preserve original quoted rent period, ground/lower-floor scope and additional charges; do not convert an unspecified period into monthly rent.
3. Advance `checkedOn` only after successfully inspecting that offer. For a failed check, add `lastAttempt: {"on":"YYYY-MM-DD","outcome":"source-unavailable"}` without changing `checkedOn`. Retain the failure until a later successful review; then remove it and record a new checked date. A failed page does not establish leased or withdrawn.
4. Signs and firsthand reports need a fresh dated observation to renew. No field-sign observations were gathered in this pass. Confirmed availability requires direct evidence from an authorized contact for that unit; a page check cannot supply `confirmedOn`. External outreach needs Angela's separate approval.
5. Keep shared-display permission unresolved until actual evidence supports the fields and scope. The local review tool deliberately refuses records marked display-approved: publishing requires a separate explicit curated-record review.
6. Rebuild the review page and inspect the due/expired queue. Keep source-specific conflicts visible. Log weekly minutes, reviewed count, unresolved count and any owner next-action change in the local register, without retaining private business finances.

## Source register and restrictions

| Source | Role | Review boundary |
|---|---|---|
| MOD | First-party advertisements; disclosed and unknown rents | Shared-display grant not established; manual checks only in this pilot |
| RIPCO | First-party research references | Inspected terms prohibit automated agents/scripts access or monitoring. Human manual review only; no automated rechecks or copying into shared inventory |
| Tri State Commercial | First-party advertisements and explicit unit exceptions | Shared-display grant not established; hold disputed area, use and charge claims |
| TerraCRG | First-party corroboration | Keep duplicate-unit and possession conflicts; shared-display grant not established |
| NYC DOF registry / existing PLUTO lookup | Reporting-period vacancy and parcel context | No new parcel joins in this pass; never treat historical vacancy or prior tenant as current availability/use clearance |

The local register contains source URLs, inspection dates, restrictions and evidence limitations. Source access restrictions are observed; no automated fetching is implemented. Brokerage records remain research-only.

## Publishing a cleared shared record later

Add only cleared public-safe fields to `prototype/curated-storefronts.js` after grant/evidence review. The record-level grant covers identity and availability. Each rent, area, terms or café-use fact needs its own source, dates and scoped `permission` object; omission yields unknown. Use nonsecret grant references only; actual grants stay private. A café-use claim must be supported for this unit, not inferred from a prior restaurant.

For a synthetic schema example, see `scripts/tests/inventory_facts.cjs`. It is test data, not a real listing. Each fact uses `value`, `sourceUrl`, `evidenceType`, `observedOn`, `checkedOn`, optional `confirmedOn`, and `permission: {status:'granted', scope:'shared-pilot', reference:'nonsecret-reference'}`. Optional `quoted` and `scope` preserve the original rent/area basis. Confirmations expire from their confirmation date; advertisements from their successful check; signs/firsthand reports from the observation. All expire after 14 days in New York.

Stale or unavailable availability removes the offer from active inventory. Expired/revoked/uncleared terms become unknown in filters and calculations, even when availability is fresh. Historical dates can be inspected separately. Top-level legacy `monthly`/`sf`/terms without per-fact clearance are intentionally ignored. Private saved copies retain their old evidence: they do not refresh automatically. Review before relying on those copies.

Withdrawal/revocation: remove content from distributed source files and rebuild/review. Do not rely on changing a status flag to hide sensitive or revoked content, because public assets can still be downloaded. Previously downloaded private copies cannot be remotely erased by this local pilot; disclose that limit and request deletion when appropriate. Human review governs permissions and evidence quality.


## Research-only map

Angela approved local research display on the existing map November 29. Start the loopback preview with:

```sh
LOCAL_RESEARCH_ENABLED=true PORT=8986 node preview/local.mjs
```

Open `http://127.0.0.1:8986/?research=1`. The R layer has eight approximate parcel pins covering nine research units. The other five units remain accessible in “All research units” with directions by address. Source availability, rent, café suitability, entrance and suite location remain unconfirmed. The layer is independent of listing rent/area filters and is excluded from shared listing totals. Turn the checkbox off to hide its pins. Inspect property opens the existing on-demand lookup with blank rent/area fields. Directions use the address rather than an inferred entrance.

The local register now has location fields derived by exact normalized address match to the existing PLUTO26v3 subset, updated November23. Matching did not renew any listing check/confirmation date. Full local lookup provenance is in `.inventory-local/location-evidence.json`. The live city address endpoint was unavailable; no fuzzy or invented replacements were used. Ordinary local previews and the hosted server do not load the register. The endpoint is explicitly enabled only for this loopback preview, rejects foreign Origin/Host and cross-site requests, and projects only research-display fields. Never copy the ignored register into prototype assets.

To add the map link and directions to the curator page:

```sh
python3 scripts/inventory_review.py --output .inventory-local/review.html --map-url 'http://127.0.0.1:8986/?research=1'
```

The map URL works while the local server is running. Address directions in the static curator file work independently. The local prototype's research checkbox and units are not a deployed or shared broker inventory.


## Listing queue and saved places

Research leads now appear in Listing leads with a **Lead to research** tag. Use **Show leads to research** at the queue top to include/hide them; the preference survives reload. Mapped leads follow the queue's area and unknown-value/evidence filters. Unplaced leads are grouped under **Location not mapped**, outside matched-area counts. The R map overlay remains independently controlled; **Zoom to research locations** changes its viewport, not its visibility.

Use **☆ Save / ★ Saved** on listing and research cards/details, or **Save this block** on a block. Saved places retains these alongside existing bookmarks and notes. Queue visibility does not remove saved items. Listing/research bookmarks store only IDs in this browser workspace; they do not publish records, grant reuse rights, advance dates or copy advertising terms into finance. They survive browser reload and workspace export/import under the existing device contract; source details require the research inventory to be loaded. A removed/unavailable record is labeled honestly and can still be un-saved. Existing authenticated block synchronization remains unchanged; no new listing cloud sync was added.

If a local save fails, previous bookmarks remain intact and the message identifies the item/action with a Retry button. Retry after restoring browser storage. Private lease edits remain a separate explicit action and retain their original evidence snapshot behavior.
