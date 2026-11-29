# Brooklyn storefront feasibility · November 29, 2026

**Decision for Angela.** A small, curated inventory and an on-demand location lookup are feasible for the private prototype. Four broker-advertised opportunities survived the first ten street searches. One disclosed rent. None had independently confirmed possession or a verified entrance. The public-source pass established neither map redistribution rights nor a supply of recent, permissioned sign observations. Decide whether to fund the map workflow using permissioned examples.

## Four offers to investigate

| Rank | Advertised premises | What the owner can use | What to check before touring |
|---|---|---|---|
| 3 | **93 Court Street**, Livingston to Schermerhorn | 2,416 sq ft ground-floor component. Price on request. | Verify whether the ground floor can be leased separately and café use is possible. [Douglas Elliman listing](https://www.elliman.com/listing/93-court-st-brooklyn-ny-11201/30347956) |
| 4 | **199 Atlantic Avenue**, between Clinton and Court | 1,800 sq ft at $14,000/month. The broker also offers 600 sq ft at $7,000 or 1,200 sq ft at $10,000. One divisible offering. | Which layout is deliverable, which expenses are additional, and is café use acceptable? [Tri State listing](https://tristatecr.com/properties/199-atlantic-avenue-brooklyn-ny-11201-zdjLd2i3cEzYu92cUwVy) |
| 5 | **275 Flatbush Avenue Extension**, at Willoughby | One inline 2,100 sq ft space, modified gross lease, price on request. | The page still references summer 2026 possession. Verify timing, costs and which door belongs to the inline space. [Tri State listing](https://tristatecr.com/properties/275-flatbush-avenue-extension-brooklyn-ny-11201-EhGUIRZOOWsfGd10a3ML) |
| 10 | **474 Atlantic Avenue**, southeast corner of Nevins | 1,356 sq ft ground floor, asking rent on request. The April 2026 brochure agrees with the listing. | Confirm the commercial unit, extras and usable area. Retire the older 1,846 sq ft figure. [RIPCO listing](https://www.ripcony.com/property-listings/474-atlantic-ave-brooklyn-ny-11217/) · [Current brochure](https://www.ripcony.com/wp-content/uploads/2019/03/474AtlanticAvenue_2026-04-02_LS_10.pdf) |

All four listings were checked November 29. The next source check falls on **December 13, 2026**, or before rehearsal if sooner. Record the page-check date separately from a broker confirmation or witnessed sign date. The desktop search produced zero permissioned, observation-dated signs. No field walk or broker outreach took place.

## Where we looked

The search used the local Scout Map at commit `47dc792` and its Brooklyn-wide weekday ranking, centered at −73.95, 40.65 with a 10-mile radius, fewer cafés preferred, and the commercial-site filter on. Weights were traffic 30%, households 15%, jobs 10%, income 10%, destinations 10%, transit 5%, cafés 10% and retail sites 10%. Rent and trend were off. An independent reviewer reproduced all 20 group IDs and scores via the UI ranking function from 1,785 eligible groups. These are representative street stretches. Results describe sources found during a desk search, not storefront counts for entire Census groups.

Ranks 1–10 received the main search. Ranks 11–20 received a secondary screen for leads. Confidence and coverage differ between the two passes.

| Rank | Census group | Representative street and bounds | Desk search disposition |
|---|---|---|---|
| 1 | 360470129014 | 5th Ave, Flatbush Ave to St Marks Ave | 42 Fifth returned conflicting borough metadata. Held. |
| 2 | 360470037001 | Nevins St, Flatbush Ave to State St | 50 Nevins surfaced in a 2022 broker flyer. No fresh corroboration. |
| 3 | 360470009001 | Court St, Joralemon St to State St | 93 Court admitted above. Across the street, 92 Court had both an offer and a [tenant ordering site](https://banhmigoscafe.com/). Exact space unresolved. |
| 4 | 360470009002 | Atlantic Ave, Clinton St to Smith St | 199 Atlantic admitted above. Historical 194 Atlantic offering excluded. |
| 5 | 360470015021 | Flatbush Ave Exn, Willoughby St to Flatbush Ave | 275 Flatbush Extension admitted above. |
| 6 | 360470035002 | S Portland Ave, Fulton St to 6th Ave | 753 Fulton appeared on a portal at South Portland. No corresponding current first-party unit verified. |
| 7 | 360470043002 | State St, Boerum Pl to Bond St | Results centered on 211 Schermerhorn. State Street frontage unverified. |
| 8 | 360470159004 | Flatbush Ave, Carlton Ave to Plaza St E | Flatbush-at-7th multi-space broker brochure surfaced. Fresh unit status and exact stretch membership unverified. |
| 9 | 360470553001 | N 4th St, Berry St to Roebling St | 202 North 4th sources disagreed on size (1,000 vs 1,200 sq ft). Held. |
| 10 | 360470039001 | Atlantic Ave, Nevins St to Flatbush Ave | 474 Atlantic admitted above. Shopping-center leasing at Atlantic Terminal did not establish another specific door on the stretch. |
| 11 | 360470069021 | Douglass St, Court St to Bond St | 299 Court result advertises Court frontage and excludes food/beverage. No qualifying Douglass frontage identified. |
| 12 | 360470575004 | Manhattan Ave, Meserole Ave to Milton St | 799 Manhattan broker circular found. Unit identity and current terms need review. |
| 13 | 360470305002 | Classon Ave, Dean St to Prospect Pl | 679 Classon appears in [broker track record](https://tristatecr.com/team/joey-bouzaglou). Older flyer held. |
| 14 | 360470005022 | Clinton St, Montague St to Aitken Pl | 160 Montague and 148 Pierrepont results describe cross-street frontages. |
| 15 | 360470235001 | Dekalb Ave, Taaffe Pl to Skillman St | Portal results included 443 DeKalb. Source and segment match unresolved. |
| 16 | 360470041001 | Atlantic Ave, Hoyt St to 3rd Ave | 384 Atlantic surfaced in a flyer. [Compass marks the offer rented](https://www.compass.com/homedetails/384-Atlantic-Ave-Unit-Undisclosed-Brooklyn-NY-11217/607078365064808209_lid/). |
| 17 | 360470043004 | Smith St, Pacific St to Wyckoff St | 110 Smith brochure surfaced in a combined Smith Street search. Frontage and current status unresolved. |
| 18 | 360470069012 | Smith St, Bergen St to Baltic St | Same Smith Street search as rank 17. No second, distinct qualifying unit established. |
| 19 | 360470130004 | 4th Ave, Bay Ridge Ave to 73rd St | 6909 Fourth surfaced on a portal. No current first-party offer verified. |
| 20 | 360470112002 | 45th St, 9th Ave to New Utrecht Ave | Ninth Avenue flyer described frontage between 45th and 46th. No verified 45th Street door. |

## What an on-demand lookup can return

**Worked example, 474 Atlantic Avenue.** The current exact-address PLUTO lookup returned no match. NYC Planning GeoSearch returned an address point at 40.685604, −73.982457 and Brooklyn tax lot 3001857504. PLUTO calls the lot **465 Pacific Street**, records a 2016 building and lists zero retail area. The owner should see the storefront address alongside the proposed parcel match before pulling building records. Preserve the door the owner selected. [NYC address match](https://geosearch.planninglabs.nyc/v2/search?text=474%20Atlantic%20Avenue%2C%20Brooklyn%2C%20NY%2011217&size=1) · [PLUTO parcel](https://data.cityofnewyork.us/resource/64uk-42ks.json?bbl=3001857504)

The permit lookup found an October 30, 2026 sprinkler permit and a February 20, 2026 general construction permit. DOB filings and 311 requests also returned parcel records. The five-year restaurant search and the ACRIS legal-index search for the billing lot returned no matches. A condo can have separate unit lots. Before a tour, identify the commercial unit, check which permit covers it, and verify the intended food-service use. [Sprinkler permit](https://data.cityofnewyork.us/resource/rbx6-tga4.json?work_permit=B01274349-I1-EW-SP) · [General construction permit](https://data.cityofnewyork.us/resource/rbx6-tga4.json?work_permit=B01187975-I1-GC)

**Address-only control, 10 Grand Army Plaza.** Brooklyn Central Library supplied a known public address independent of any offer. The exact-address search also missed here. The landmark designation identified block 1183, lot 2, which resolved to 415 Flatbush Avenue in PLUTO. Both probes illustrate the need for an alternate address or owner-reviewed parcel match. Two examples cannot estimate borough-wide match accuracy. [Library address](https://www.bklynlibrary.org/locations/central) · [Landmark designation](https://s-media.nyc.gov/agencies/lpc/lp/1963.pdf) · [PLUTO parcel](https://data.cityofnewyork.us/resource/64uk-42ks.json?bbl=3011830002)

## Smallest build for review

**Engineering estimate, 12–20 person-hours.** Allow 3–5 hours for a manually maintained inventory with distinct units, division options, source links, sign observation dates, expiry and withdrawal. Allow 3–5 hours to connect ranked areas to offer pins and reuse the existing private save/compare flow. Allow 4–6 hours to open the existing assessment from a temporary address or pin, review alternate parcel matches, and show per-source errors and dates. Allow 2–4 hours for verification on desktop and phone, including a stale offer, two suites, a geography mismatch, missing rent and sign evidence. This estimate assumes the current Scout Map code, a small permissioned sample and existing NYC endpoints. It excludes source licensing, acquisition, field collection and ongoing refresh labor.

**Source decision.** Keep these broker links as private research references. RIPCO restricts copying and automated access. Tri State reserves rights to original content. Permission to republish a broker inventory was not established for any of the four. Use owner-contributed, permissioned field observations or explicitly licensed listings for shared pins. Rechecking a broker page can renew the date an advertisement was seen. Only direct evidence can update a confirmed-availability date. A dated sign requires an identifiable frontage, an attributable observation date and permission to use the evidence. [RIPCO terms](https://www.ripcony.com/terms/) · [Tri State terms](https://tristatecr.com/terms-and-conditions)

**Handoff.** The inventory researcher reviewed first-party offers and conflicts. The property-data engineer traced both public addresses. Independent QA reproduced the ranking, reconciled the Atlantic Avenue brochures and checked sign-evidence limits. Angela retains the build decision. The pass produced research records only.
