# Competition correction and tenure comparison

Angela authorized correcting competition, evaluating a shared budget for overlapping activity signals, and seeking location-specific coffee-shop tenure evidence on November 29, 2026. This evaluation supports the current mission, not a claim that the composite predicts business success.

## Recommendation

Retain the competition correction. Do not adopt a new shared-budget default on this evidence. The correction fixes a geographic measurement error; it does not demonstrate better economic prediction. Shared budgets of 35%, 40% and 45% all retain nine of the corrected Brooklyn-wide top ten. The sample shows no useful positive association between composite score and reported same-location tenure.

## Corrected competition

The component now uses the lower median count of mapped cafes within 400 straight-line meters of each land-eligible candidate street midpoint. The count crosses Census boundaries. Groups without candidates use a representative point on their masked land. All candidates in a group still share its composite; a particular entrance can differ. Historical inside-group `cafes` and `cafesDensity` fields remain intact for source history, while scoring and the cafe map layer use `cafesNearby400m`.

The source remains the existing Overture November 18, 2026 snapshot, cafe classification and confidence strictly above 0.70. Coordinates, distance and lower-median aggregation follow the existing commercial-capacity convention (84,500 meters per degree longitude; 111,100 per degree latitude). The original runtime places list uses a latitude-adjusted approximation, so a point at a distance threshold can differ slightly between these approximations. This measure does not certify current opening status, a network walk area, distinct ownership or complete competitor coverage. Overture record IDs are unique; real-world duplicate entities across separate IDs remain a source limitation.

Across 2,106 eligible groups, zero counts fall from 1,479 inside-group observations (70.2%) to 449 nearby observations (21.3%). The formerly leading group `360470129014` has zero inside-polygon cafes but a positive group catchment count. An independent brute-force query confirms 11 cafes within 400 m of the previously reported candidate at [-73.97681, 40.681803]. Eight of the previous Brooklyn-wide top ten remain after this correction alone.

Rebuild after upstream census enrichment: `python3 scripts/build_cafe_catchments.py`. Run it last after other builders that may overwrite the census file. Test: `python3 scripts/tests/cafe_catchments.py`. The build is deterministic from tracked inputs. No external query is necessary to regenerate the component.

## Fixed scenarios and comparison

The reference is staging `10c501d52c56c06c683aeebe8453c036b0aaacd9`. Scenarios were specified before reading tenure results: original model; corrected competition with unchanged weights; and corrected competition with a shared activity budget of 35%, 40% or 45%, versus the existing 55%. The family contains traffic, jobs, subway walking access and retail supply. Ratios inside that family stay fixed at 30:10:5:10; released share distributes proportionally across the remaining enabled components (households, income, schools/libraries and cafes). Rent and trend remain off. These are illustrative policy settings, not learned coefficients or a new slider constraint.

Candidate filters, fixed Brooklyn percentile baseline, catchment definition and source snapshots are held constant except for the identified competition correction. Rank comparisons use one recommendation per Census group, commercial screening enabled, the default Brooklyn-wide search and six half-mile neighborhood anchor searches. The initial UI lists five; tables compare ten. Both weekdays/weekends and fewer/more cafe preferences were exercised. Changing a setting does not have to change a rank to be correct.

| Search, weekday/fewer | Original top ten retained after cafe correction | Corrected top ten retained at 35% | At 40% | At 45% |
|---|---:|---:|---:|---:|
| Brooklyn | 8 | 9 | 9 | 9 |
| Downtown Brooklyn | 9 | 9 | 10 | 10 |
| Williamsburg | 10 | 9 | 9 | 10 |
| Park Slope | 8 | 6 | 6 | 7 |
| Sunset Park | 9 | 9 | 9 | 9 |
| Bay Ridge | 9 | 8 | 8 | 8 |
| Flatbush | 9 | 8 | 9 | 9 |

## Address-specific tenure evidence

Ten purposively selected locations represent seven brands and nine Census groups. The selection sought identifiable dates and addresses across multiple opening years; it is not random, comprehensive, or independent by shop. Opening ranges retain source precision. The periods below are approximate years since the reported opening as of November 29, 2026, allowing gaps and operational changes that the available evidence cannot rule out. Dates plus a current listing are not proof of uninterrupted trading or financial health.

| Location | Address | Reported opening | Corrected score /100 | Evidence |
|---|---|---|---:|---|
| Cafe Grumpy Greenpoint | 193 Meserole Ave | 2005 | 44.7 | [Operator location history](https://cafegrumpy.com/locations/greenpoint/) |
| Cafe Grumpy Park Slope | 383 Seventh Ave | 2009 | 66.9 | [Operator location history](https://cafegrumpy.com/locations/park-slope/) |
| Variety Graham | 368 Graham Ave | 2008 | 68.7 | [Operator timeline](https://varietycoffeeroasters.com/pages/about), [current addresses](https://varietycoffeeroasters.com/pages/locations) |
| Variety Driggs | 142 Driggs Ave | 2009 | 35.5 | Same operator timeline identifies the Greenpoint/McGolrick location; current addresses identify Driggs |
| Variety Wyckoff | 146 Wyckoff Ave | 2014 | 71.8 | Same operator timeline identifies the Bushwick cafe/roastery; current addresses identify Wyckoff |
| Kos Kaffe | 251 Fifth Ave | 2012, operator account | 71.6 | [Operator history](https://koskaffe.com/about); a [historical Bklyner report](https://bklyner.com/cafe-dada-vs-kos-kaffe-a-formerly-ozzies-face-off-parkslopestoop/) says December 2011; this discrepancy remains explicit |
| SEY | 18 Grattan St | August 2017 | 52.1 | [Contemporaneous Sprudge opening report](https://sprudge.com/sey-coffee-bushwick-125183.html), [current operator address](https://www.seycoffee.com/pages/cafe). Opening-report search index accessible; full fetch returned 403 |
| Land to Sea | 402 Graham Ave | October 2021 | 68.7 | [Operator history/address](https://landtoseanyc.com/pages/about-us), [contemporary opening report](https://greenpointers.com/2021/10/25/land-to-sea-serves-coffee-and-creativity-in-williamsburg/) |
| Villager | 841 Classon Ave | Late 2021 | 68.9 | [Supplier's account](https://us.lacabra.com/pages/villager-brooklyn), [contemporary address/opening report](https://ny.eater.com/2021/11/4/22757085/nyc-restaurant-openings-november-2021), current city inspection |
| High Beam Red Hook | 369 Van Brunt St | November 2025 | 39.5 | [Founder profile](https://www.star-revue.com/wednesdays-in-red-hook-selina-ullrich/), [current operator locations](https://highbeam.nyc/pages/locations) |

Selected inspection records independently corroborate address and coordinates. The [official DOHMH dataset](https://data.cityofnewyork.us/Health/DOHMH-New-York-City-Restaurant-Inspection-Results/43nn-pn8j/about_data) explicitly describes active establishments and inspections up to three years before each restaurant's latest inspection. We deduplicated at permit/address and excluded the 1900 sentinel; earliest-in-window dates were never used as opening dates. Park Slope Grumpy required an all-cuisines lookup, illustrating Coffee/Tea classification undercoverage. Variety Driggs' latest city inspection is October 2025, so its current operator location page is material corroboration. Active administrative status alone does not prove present trading.

City coordinates each intersect exactly one retained Census geometry. Scores use that group, not the nearest high-scoring street. Villager's group has no default commercially qualifying candidate, so its 68.9 score is available but its recommendation rank is missing; this is retained as a failure of coverage rather than silently dropping the shop. Two cases (Variety Graham and Land to Sea) share one group. Southside was excluded because the historical 652 versus current 654 Sixth Avenue address discrepancy was unresolved; original Devocion was excluded because the relationship between historical 69 Grand and current 148 Grand was unresolved. Brand founding dates do not establish tenure at a new address.

## Measured association and limits

Spearman correlations use the midpoint of each opening range only to order reported tenure, preserving ties. They are descriptive, not significance tests or estimates of success probability.

| Scenario | Tenure/score rank correlation | After removing the benchmark's own cafe record from its catchment |
|---|---:|---:|
| Original | −0.14 | Not evaluated for the retired inside-group measure |
| Competition corrected | −0.14 | −0.14 |
| Activity budget 35% | −0.09 | −0.09 |
| Activity budget 40% | −0.05 | −0.05 |
| Activity budget 45% | −0.13 | −0.05 |

The six locations whose minimum reported tenure exceeds ten years average 59.9 under corrected defaults; the three under six years average 59.0. This small difference and correlations around zero do not select a useful budget. Removing one brand at a time changes even the sign: corrected-default correlations range from −0.46 to +0.06; at a 40% budget, −0.34 to +0.14. Averaging first within brand yields +0.14 for both corrected defaults and the 40% scenario. Excluding the disputed Kos date, the indexed-only SEY opening source, or one of the two same-group observations is included in the JSON. These checks do not repair a small convenience sample.

Self-exclusion rebuilds each benchmark's group count without its known Overture ID, using the same origins or representative-point fallback. Other groups and the empirical percentile reference are held fixed; absent raw counts use linear interpolation between empirical fits. High Beam is absent from the Overture snapshot and therefore has no own record to remove. Source coverage and the unknown real-world duplicate rate remain limits. Correlation does not improve meaningfully after this check.

**What this can establish:** the geographic correction works; arbitrary polygon boundaries no longer define nearby competition; certain durable shops inhabit areas the composite ranks poorly; the tested shared budgets do not provide a reliable tenure improvement.

**What it cannot establish:** profitability, store-level sales, break-even, continuous operating tenure, causal location quality, or out-of-sample survival prediction. There are no closed-shop controls, historical opening-time features, rent paid, ownership/lease continuity or opening cohorts with equal follow-up. Current features also postdate most openings; successful shops may have helped create nearby activity and cafe clusters. A younger survivor has had less time to fail, so it is not a negative example.

A meaningful next validation would register a historical cohort of coffee-shop addresses at a fixed opening period, confirm business/address changes and closures, and compare equal follow-up (for example five-year same-location survival) against features available before opening. Hold out neighborhoods and brands before choosing budgets; compare to simple traffic-only and neighborhood baselines. Current source evidence cannot supply that cohort, so no survival-calibrated claim or default weight change is made here.

## Reproduction and release status

Inputs: `docs/research/data/coffee-tenure-cases.json`, `coffee-tenure-locations.json`, existing bundled geospatial data and the exact original commit above. Location JSON records exact public SoQL requests, source metadata and the selected response rows without contact details. Case JSON contains sources, coordinate joins, date ranges, caveats and own-record-excluded counts. Reproduce: `node scripts/evaluate_coffee_tenure.cjs`; output: `docs/coordination/evidence/coffee-tenure-evaluation.json`. This runs 140 ranking scenarios (five model/settings variants × seven searches × two day types × two cafe directions), plus benchmark-local searches. It does not train a model.

Original investigation evidence and its script remain historical and must not be regenerated against revised inputs under the same evidence filename. Production-default weights are unchanged. The implementation is for draft review; human acceptance, merge and deployment remain separate.
