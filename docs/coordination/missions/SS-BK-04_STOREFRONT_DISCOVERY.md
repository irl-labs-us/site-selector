# SS-BK-04 · Find a storefront and investigate its address

**Review draft for Angela · November 29, 2026.** Proposed before the SS-BK-03 phone rehearsal. Angela requested scope for both finding open storefronts and pulling information about a location of interest. This packet funds no execution.

## Outcome and priority

Under [Brooklyn strategy v1.0](../../strategy/STRATEGY.md), an owner should be able to start from a promising block or a space they already know. Give them two answers before a tour. Which units have dated evidence that someone is offering them for lease? For this particular door, what do we know and what should I check next?

The Scout Map branch at `e73bb22` already screens for nearby retail properties and reports historical vacancy at the tax-lot level. Its property-evidence module already retrieves NYC public records for leads. The work is to source current unit-level offers and connect places on the map to the existing assessment. A city vacancy count alone cannot answer either owner question.

## Proposed work and assignments

| Order | Accountable role | Deliverable |
|---|---|---|
| 1 | Inventory researcher | Search the top 10–20 recommended areas from the Scout Map in rank order. Start with first-party broker or landlord offering pages and dated, permissioned field reports. Record streets and sources searched, time spent, unique units found, exclusions and reuse terms. Treat commercial portals as leads for corroboration. Reproduce only permitted facts and links. Surface a genuine zero-result area. |
| 2 | Property-data engineer | Trace one mapped offer and one owner-entered address through the existing parcel lookup. Document what can already be retrieved, match accuracy, missing fields, failed sources and the smallest integration needed. |
| 3 | Map integration lead (Codex) | After separate build approval, connect a reviewed unit inventory to the Scout Map and connect a selected location to its assessment. Reuse the approved design and saved-lead flow. Bring any material open interface choice to Angela before designing it. |
| 4 | Independent QA reviewer | Check evidence, unit matching, freshness, empty results and partial failures. Record which findings came from real sources and which behaviors used fixtures. |
| Decision | Angela | Review feasibility, authorize any build and accept the result before rehearsal. |

### A. Find and maintain the offers

At kickoff, capture the map revision, search extent, filters, weights and ordered area IDs with their representative street stretches. Start with ranks 1–10 and continue through rank 20 as time permits. Log the streets actually checked in each area, mark untouched areas as unsearched, and count a unit appearing in overlapping results once. Report the number of areas checked separately from the number of offers found.

Keep one stable record per unit with street address, suite/floor or distinguishing frontage, source URL or observation, evidence type, observed date, last checked date and pin precision. Keep rent in its quoted unit, with area, extras, use restrictions and availability date when disclosed. Missing terms stay unknown. Group multiple sources for the same unit. Two suites on one parcel can be two opportunities. Hold ambiguous duplicates or conflicting evidence for review.

Proposed labels are **advertised for lease**, **sign observed**, **availability confirmed** (dated direct confirmation from an authorized contact), and **withdrawn or needs recheck**. Keep withdrawn units off the active map. For this pilot, recheck before the rehearsal and move active offers to needs recheck after 14 days without fresh evidence. A page still online can support “advertised” only. The inventory researcher owns refresh during the pilot. Angela decides who maintains it afterward.

Map each reviewed offer at its verified entrance when known. Label address-level pins approximate. Let an owner open the source and save a private copy for comparison. Keep private captures separate from shared inventory. A search that yields zero should say where and when we looked. Proposed exclusions include a borough-wide feed, automatic scraping, paid listings, changes to block rankings and broker outreach.

### B. Investigate any location of interest

Accept a mapped offer, a typed Brooklyn address or tax-lot ID (BBL), or a dropped pin even if the inventory has no offer there. For a pin, ask the owner to choose the address before fetching its records. A corner, condo, or shared parcel can require a different address or an explicit unit selection. Preserve the selected door separately from the parcel centroid.

| Owner question | Evidence to retrieve or reuse | Limit to show |
|---|---|---|
| What space is on offer, and on what terms? | Unit listing or sign, quoted rent and period, area, additional charges, availability date, public listing contact | Identify the specific unit. Disclosed terms have a source and check date. |
| What can I learn about the building or prior occupants? | Existing PLUTO parcel facts and owner, ACRIS deeds, DOB filings and issued permits, 311 requests, restaurant inspection history | Indicate geographic scope and record date. A prior food operator or building permit cannot establish that this unit is ready for a café. |
| Would this door merit a visit? | Existing block assessment, modeled traffic, any entrance observations, and comparison using the owner’s assumptions | Distinguish entrance observations from wider-area estimates. Offer a concrete next check such as confirming usable indoor area or counting morning traffic. |

Angela selected an on-demand in-app lookup with dated source links. Send only the locator needed for the requested lookup. Keep private notes, photos and financial scenarios out of public-record requests. Preserve successful sections if one provider fails. Distinguish no records in the search period, unavailable source, and unresolved address.

## Evidence, budget and handoff

**First approval requested:** a definition sprint of up to four person-hours within one working day, zero incremental spend. Allow two hours for inventory research, one for lookup tracing and one for independent review and handoff. Before any build, return a sample of up to five admissible offers or the documented search shortfall, one address-level evidence sheet, coverage and source-rights gaps, and a build estimate based on what actually worked. Record any coverage shortfall against the first ten areas. Prototype changes, external contact and publication require a later decision.

**Proposed build acceptance:** an owner can find a dated offer from a block, inspect the source and save the intended unit. An unlisted address still opens its building and block evidence. Exercise two units at one address, a stale listing, an approximate pin, a failed public source and missing rent. Show results on the intended phone. Record build, date and source; label any synthetic case. Angela retains evidence acceptance and merge authority.

**Controls:** medium risk because unit confusion and stale terms can change a tour decision. Flag questionable source permissions and disputed unit matches. Stop after two distinct failed attempts on one blocker. Follow strategy checkpoints at 50%, 75%, 90% and 100%. If build work is approved, verify open PRs and target revision, assign one writer per file scope in isolated worktrees, and follow staging readiness and draft PR controls.

**Decision record · November 29, 2026.** Angela selected the top 10–20 map recommendations, both advertised units and dated sign observations, and an on-demand view with source links. Her pre-implementation review remains in effect. Codex proposes searching the first ten before extending to twenty, a 14-day recheck interval and a four-person-hour feasibility cap. The existing Site Selector Magic Patterns project and accepted directions carry forward from Angela’s project instructions.

**Feasibility decision · November 29.** Angela approved the four-person-hour cap and 14-day recheck and requested findings before implementation. [Read the feasibility findings](../../research/STOREFRONT_FEASIBILITY.md). Build approval remains with Angela.
