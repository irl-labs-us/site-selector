# Area opportunity composite v1

Angela requested a composite of the relevant site-selection measures and a default choropleth using it on November 28, 2026. The implementation continues the accepted private preview, existing Leaflet map and filter-panel design. Initial weights and normalization are agent recommendations delegated by Angela's request to create the metric. Human acceptance is pending.

## Evidence review

Reviewed this chat, the complete accessible message history of “Research commercial real estate app” (01a222e9-78fc-70a2-9123-524b6b5d20f5), and “Review SS-BK-02 follow-ups” (01a22386-e7f6-7980-a7f6-463f5e519a4e), alongside strategy v1.0 and the source/build records. The original research chat establishes income distribution, household budget pressure, regular customers, workplace customers, transit/park approaches, competitor hours and seating, physical layout, build-out, rent, availability and property-history checks. This chat clarifies that Airbnb was an interface reference.

## Formula and geographic meaning

Rank each measured raw component against all measured Brooklyn Census block groups using average-rank percentiles for ties. Higher density or volume has higher fit for demand components. Fewer cafés reverses the café-density percentile, and the owner can choose café clusters instead. Multiply each enabled fit percentile by its share of the total slider votes and add the contributions. Scores range from 0 to 100. They are pilot relative-fit indices.

| Component | Default weight | Evidence and transformation |
|---|---|---|
| Morning traffic | 30% | Selected weekday/weekend 8–9 a.m. NYCWalks line–polygon intersection mean, 2018–19 |
| Resident base | 20% | Occupied households per km² of block-group land, ACS B25003 2020–24 |
| Workplace base | 15% | Primary jobs per km², Census LODES 2023 WAC C000, workplace block GEOIDs rolled up to their block groups |
| Resident income context | 10% | Equal mean of Brooklyn percentiles for median income B19013, $100k+ household share B19001, and inverse renter housing-cost-burden share B25070 |
| Schools and libraries | 10% | Selected Overture education/library records per km², November 18, 2026 release |
| Transit access context | 5% | Selected mapped station records per km² from the same Overture snapshot |
| Café competition | 10% | Mapped café/coffee-shop records per km², direction chosen by the owner |

All Overture records retain confidence strictly above 0.70. Station records can represent differently modeled station features. Education/library and transit densities describe local context. They do not establish customer visits. Income and housing burden describe resident households and are not measurements of coffee spending. Renter burden describes household housing costs.

The composite has seven adjustable components. Starting votes are 3, 2, 1.5, 1, 1, 0.5 and 1. Nearby demand measures can be correlated. The starting weights express a hypothesis to test with owners rather than a model calibrated to sales.

## Map, recommendations and uncertainty

The choropleth and recommendations use the same score. A street stretch receives the score of its containing block group, preserving its saved catalog ID. Stretches in one group share a score and are ordered by distance for ties. Changing location changes eligible streets while the borough comparison baseline stays fixed. Each popup shows raw component values, fit percentiles, weight, contribution and evidence coverage.

Require every enabled component to be available before publishing a composite. Missing enabled evidence produces gray polygons and unranked streets. We do not renormalize weights per polygon. Zero mapped cafés or stations is a recorded catalog count with incomplete real-world coverage possible. All-off produces no score. Income context requires all three underlying measures. Published income MOEs remain available on the raw income layer.

The component layers remain selectable with fixed legends. Raw layers describe amounts, while the composite expresses preference. Selecting a component changes the map display. Applying sliders changes the shared composite.

## Criteria carried into storefront review

Rent, additional charges, availability, usable indoor area, seating, bathroom/plumbing, kitchen/refrigeration needs, build-out cost and timeline, legal use, outdoor rights, ownership, prior occupants and relevant 311/DOB records require evidence about the specific unit. The composite popup explicitly lists these unresolved checks.

Other useful criteria found in the history include actual entrance counts during business hours, late-weekend demand, park entrance approaches, competitor hours and seating, distance from Lowlands and novel versus already-considered areas. Their coverage or owner preferences are insufficient for a consistent borough-wide metric in this pass. The map does not substitute invented values for them. The owner can still inspect individual leads and record field observations. Higher scores earn attention for a visit or inquiry while these site checks remain open.

## Rebuild and verification

Run build_census_heatmap.py on the existing source polygon, ACS and Brooklyn network inputs, then run:
`python scripts/build_composite_inputs.py prototype/census-data.js acs.json wac.csv.gz prototype/brooklyn-places.js`.

The enrichment assigns 758,503 primary jobs with zero unmatched Brooklyn block-group IDs and all 1,077 selected cafés. Boundary points use polygon covers and lowest GEOID tie-breaking. Source categories are retained in the versioned Places snapshot.

Run `node scripts/tests/composite_metric.cjs` and `node scripts/tests/radius_discovery.cjs`. Verify the weighted sum, bounds, missingness, same score for map and recommendation, weekday/weekend choice, competition direction and disabled-component invariance. Browser checks cover the default layer, all components, evidence popups, seven sliders and block exploration.
