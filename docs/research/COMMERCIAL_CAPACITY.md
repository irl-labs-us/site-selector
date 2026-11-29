# Commercial capacity and recorded vacancy context

Implemented for private-preview review on November 28, 2026, following Angela’s observation that high household density can coexist with little commercial space. Angela also requested compact direction arrows beside component names; longer direction and weighting explanations now live in the info cards.

## Resulting behavior

- The default **Near retail sites** filter requires a candidate street midpoint within 100 straight-line meters of a recorded retail/storefront property. It selects a representative from commercially evidenced stretches within each group. The owner can turn it off in Filters. The choropleth applies the same commercial-area mask in discovery; individual saved/block-detail exploration retains all land-eligible source areas.
- A new **Retail sites nearby** component scores the typical count of distinct retail/storefront properties within 400 straight-line meters of candidate midpoints. Group values use the lower median, selecting an observed integer count. Groups without catalog streets use their non-park land representative point. Higher counts receive higher Brooklyn percentiles.
- Starting shares: traffic 30%, households 15%, jobs 10%, income 10%, schools/libraries 10%, subway walk 5%, cafés 10%, retail sites 10%; trend and rent remain off. The new 10% is taken equally from household/job weighting. These are agent-selected pilot assumptions for the delegated improvement, not calibrated economic coefficients. All weights remain adjustable under the fixed 100% budget.
- Cards show nearby commercial evidence and separately dated reported-vacant property counts. Expanded commercial details show up to five nearby reported property addresses and their source. Vacancy is contextual and does not contribute to the composite. No vacancy rate is inferred from these nonuniform reporting populations.
- All component control names retain their canonical icon/name and show only an up/down arrow. The full direction description is in the info card. Café direction follows the draft/applied preference. These arrows describe the scoring preference, while existing metric-value arrows describe raw differences from median.

This checks commercial capacity and the possibility of finding storefronts. It does not establish current availability, legal café use, frontage, ground-floor suitability, asking terms or an accessible route. A recorded point within 100 m can be on a neighboring or parallel street. A source with no nearby record can still miss a viable property. The reversible filter is explicitly based on recorded evidence.

## Sources and quality

**PLUTO 26v3**, NYC DCP, dataset `64uk-42ks`, data updated November 23, 2026. Query selected only BBL, latitude, longitude, retailarea, address and borough for positive retail area in latitude 40.54–40.76 and longitude −74.06–−73.82. This buffered bounding box includes adjacent Manhattan/Queens property stock so commercial context can cross Brooklyn’s boundary. The result contains 42,620 distinct lots: 24,841 Brooklyn, 9,789 Manhattan and 7,990 Queens. This is a retail-property count, not the number of commercial units. The borough-wide PLUTO profile has 276,050 Brooklyn lots, 275,720 with latitude, 263,967 with recorded retailarea, and 24,854 with positive retailarea. Some missing/unlocated or out-of-box properties are consequently absent. PLUTO zero area can mean not applicable or unavailable, so zero is not treated as conclusive proof of no commercial use.

Sources: [PLUTO public data](https://data.cityofnewyork.us/d/64uk-42ks), [DCP field documentation](https://github.com/NYCPlanning/data-engineering-doc/blob/master/products/pluto.md).

**DOF Storefronts Reported Vacant or Not**, dataset `92iy-9c3n`, data updated October 13, 2026. Query selected only 2025 Brooklyn reporting rows and the fields reporting_year, borough_block_lot, property address, coordinates and vacant_on_12_31. It excludes ownership, lease expiration and financial fields. There are 16,427 rows across 8,801 distinct properties. Raw statuses: 1,690 YES, 14,399 NO, 338 missing. Several storefronts can share a property, so rows are collapsed by BBL. A property is counted as reported vacant if any row says YES for December31,2025. Missing status does not become a confirmed absence of vacancy.

The 2026 reporting cohort has only 329 Brooklyn rows versus 16,427 for 2025, so 2026 is not mixed into the snapshot. Properties whose only records lack usable coordinates and have no matching positive-retail PLUTO point are omitted (five properties). The resulting inventory has 44,894 distinct properties, including DOF registrations absent from the positive-retail PLUTO subset. Of these, 1,113 located Brooklyn properties have at least one storefront reported vacant on December31,2025. Counts of unregistered properties do not imply occupied status.

Sources: [DOF data and period definition](https://data.cityofnewyork.us/City-Government/Storefronts-Reported-Vacant-or-Not/92iy-9c3n/about_data), [NYC storefront reporting scope](https://portal.311.nyc.gov/article/?kanumber=KA-03275). Class 1 properties leased for the entire reporting year need not file, so the registration cohort is not a complete stock or vacancy census. Adjacent-borough PLUTO stock is included, while vacancy context uses Brooklyn registrations.

Coordinates prefer PLUTO for a matched positive-retail BBL. Otherwise use the median valid geocoded coordinates among the property’s registration rows. Geocoding/parcel centroids are approximate points. Distances use the same local metric plane as existing builds (84,500 meters per longitude degree, 111,100 per latitude degree). No walking-network, zoning or frontage claim is made. The prior Overture confidence>0.70 filter and all park/water exclusions remain unchanged.

## Evaluation

The 100 m filter retains 6,802 of 9,620 eligible catalog stretches and 1,785 of 1,971 groups with candidate streets. Across the 2,106 land-eligible Census groups, 321 have no qualifying candidate; 135 of those already lack catalog streets. This removes weakly supported residential candidates from the default list while preserving the full catalog for exploration and comparison.

| Search | Stretches before → screened | Groups before → screened | Prior top 10 groups retained after revised defaults | Max score move for ±1 percentage point |
|---|---:|---:|---:|---:|
| Brooklyn | 9620 → 6802 | 1971 → 1785 | 8/10 | 0.938 |
| Downtown Brooklyn | 95 → 89 | 30 → 29 | 9/10 | 0.933 |
| Williamsburg | 187 → 186 | 26 → 26 | 9/10 | 0.938 |
| Park Slope | 152 → 145 | 46 → 46 | 7/10 | 0.841 |
| Sunset Park | 181 → 180 | 51 → 51 | 10/10 | 0.760 |
| Bay Ridge | 119 → 89 | 32 → 29 | 9/10 | 0.738 |
| Flatbush | 96 → 76 | 32 → 23 | 8/10 | 0.682 |

In the household-only stress case, three of the ten prior representative stretches had no recorded retail property within 100 m. The screened top 10 have zero such stretches. There are 29 groups in the top household-density quintile with candidate streets but no qualifying commercial candidate. The screen therefore addresses the reported failure beyond merely adding a small score weight.

Reproduce: `node scripts/analyze_commercial_capacity.cjs`. The baseline is tracked commit `78574588eceb29192575000ded1743c8c43d702c`. Comparisons combine revised weights and commercial screening; they do not attribute the change to one factor or establish economic prediction. The prior subway/fixed-share report and its script are now explicitly pinned to that pre-commercial snapshot, retaining their earlier reproducibility.

## Rebuild and checks

Archived minimal public snapshots are gzip JSON. SHA-256:

- `pluto-retail-26v3.json.gz`: `7944ba35cd2a5075a7255845713800e10f110bd1df5831fbff1c0b93632be853`
- `dof-storefront-properties-2025.json.gz`: `bfaf5877259aba869e70b1da0041e00a85a6066035444f9233cf07703918c6c3`

```sh
python scripts/build_commercial_sites.py prototype/census-data.js prototype/discovery-data.js prototype/land-eligibility.js docs/research/data/pluto-retail-26v3.json.gz docs/research/data/dof-storefront-properties-2025.json.gz prototype/commercial-sites.js
python scripts/tests/commercial_sites.py
node scripts/tests/composite_metric.cjs
node scripts/tests/radius_discovery.cjs
node scripts/analyze_commercial_capacity.cjs
```

Checks cover BBL deduplication and decimal normalization, vacancy aggregation rather than unit counts, missing coordinates, rejecting the incomplete2026 period, cross-boundary 100/400 m proximity, unique groups, the screened candidate/grain counts, preserved scores when only the filter changes, median fallback and bounded share sensitivity. Desktop/390px browser checks cover compact arrows, info, draft café direction, filter cancel/apply/reset, map-mask consistency, dated vacancy layer/details and retained optional rent. The linked-list/map and popup suite also passes. Financial inputs remain local and saved catalog identifiers are not deleted. Human review of threshold/weight choices, actual leasing availability and site suitability remains pending.
