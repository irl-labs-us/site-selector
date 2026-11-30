## Current default revision — shared demand budget (v5)

The six overlapping demand signals now share 60% of the default score (formerly 80%); income and café preference each receive 20%. The percentile weighted mean, owner-editable 100% controls and saved custom weights retain their meaning. This is a default policy hypothesis, not a hard cap or outcome-calibrated model. [Full before/after ranks and sensitivity](SHARED_DEMAND_BUDGET.md). Earlier sections below describe their stated historical versions.

# Area opportunity composite v4

Competition revision (November 29, 2026): cafe scoring and its map layer now use the lower median count within 400 straight-line meters of eligible candidate midpoints, crossing Census boundaries. Groups without candidates use a masked-land representative point. Build with `python3 scripts/build_cafe_catchments.py` after other census enrichments. All group candidates retain one shared score; a particular entrance can differ. Historical inside-polygon cafe counts remain in source data. Defaults are unchanged. The controlled shared-budget comparison and address-specific tenure evidence do not establish survival prediction or justify a new default. See [competition and tenure validation](COFFEE_TENURE_VALIDATION.md).

Historical follow-up: [registry cohort and signal audit](COFFEE_HISTORICAL_VALIDATION.md) tests 465 baseline locations with a common 4.85-year endpoint. Available historical features do not improve held-out forecasts; administrative records cannot certify operating survival. The audit identifies a broader overlap family inside modeled foot traffic, so the earlier four-component budget does not fully address redundancy. This research changes no defaults.

## Historical v3 specification


Current implementation as of November 28, 2026. Commercial-capacity revision: [COMMERCIAL_CAPACITY.md](COMMERCIAL_CAPACITY.md). Near-retail screening starts on, and retail-property supply contributes 10% with households 15% and jobs 10%. The prior v2 starting weights below are historical. Compact direction arrows now sit beside component control names; longer explanations are in info cards. Angela authorized optional rent, walking access to transit, simplified income and less sensitive weight sliders. Detailed evaluation and rebuild instructions: [COMPOSITE_REVISION.md](COMPOSITE_REVISION.md).

- Default shares: foot traffic 30%, households 20%, jobs 15%, median household income 10%, schools/libraries 10%, walk to subway 5%, cafés 10%. Income trend and rent start off.
- Each slider sets a percentage share of a fixed 100% budget. Other enabled shares redistribute proportionally. Disabled components remain off. Switches explicitly enable optional components. A sole selection holds 100% with its slider disabled until another is enabled. All-off produces no score. Filters use an isolated draft, and Cancel preserves applied preferences.
- Scoring remains the weighted mean of Brooklyn component percentiles. A one-percentage-point adjustment changes each score by at most one point while another component is enabled. The slider step is 0.1 percentage points. Close scores can still swap ranks. Toggling a whole component or making a large adjustment can have a larger effect.
- Income now uses ACS B19013 median annual household income in 2024 dollars. The previous combined income/share/burden index is retired. Details show actual dollars and percent relative to the observed median. ACS uncertainty remains available on the income layer.
- Walk to subway uses shortest Census street-network distances to entry-enabled MTA subway entrances. Lower modeled minutes receive higher fit. Group values are the median across candidate street midpoints, with a land representative point for groups without candidates. No polygon-boundary restriction is imposed on entrances. Assumed pace: 80 meters/minute. It excludes buses, frequency, live closures and accessibility routing. The station-density component and map option are retired.
- Rent remains in the comparison table, monthly-area scenario and standalone layer. It affects scores only when enabled. Its existing-lease source limitations and median fallback remain visible.
- Missing values continue to use observed Brooklyn medians, with imputation labels and observed coverage retained. All other sources, source periods, Overture confidence > 0.70, land exclusions, saved identifiers and local financial-input boundaries remain as documented below.

## Recommendation presentation and map interaction

The current shortlist has one representative street per Census block group. It keeps the first (highest scored, then closest) eligible street in each group from the existing street ranking. Numbered area ranks refer to these unique group recommendations. The full street catalog and all composite calculations remain unchanged. Nearby listed recommendations consolidate into labeled map clusters such as “3 areas”, with zoom-in selection and a choice list at maximum detail.

Hovering or focusing a list card highlights its map label/cluster, area outline and representative point. Selecting a map recommendation highlights and scrolls to its card. Selecting a group outside the initial shortlist reveals its representative as one extra card, without expanding hundreds of intermediate ranks. Comparison changes recalculate popup dimensions, reserve space below the zoom controls and reveal the map when necessary on phone.

## Implementation history

The following v1 record preserves the earlier source decisions and build history. Its starting weights, income-index definition, station-density metric and relative-vote controls are superseded by the current rules above.

### Initial v1 specification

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

For a missing component, substitute the median of observed Brooklyn block-group values for that component, then use the fit score at that median. Preserve the original missing value and mark the substitution. Observed-only medians and comparison distributions are fixed before substitutions, so imputed rows cannot change the baseline. Keep the same enabled weights across groups. Zero mapped cafés or stations is a recorded catalog count with incomplete real-world coverage possible. All-off produces no score. Observed income context requires all three underlying measures. Otherwise the whole income-context component uses its observed Brooklyn median. Published income MOEs remain available on the raw income layer.

The component layers remain selectable with fixed legends. Raw layers describe amounts, while the composite expresses preference. Selecting a component changes the map display. Applying sliders changes the shared composite.

## Criteria carried into storefront review

Rent, additional charges, availability, usable indoor area, seating, bathroom/plumbing, kitchen/refrigeration needs, build-out cost and timeline, legal use, outdoor rights, ownership, prior occupants and relevant 311/DOB records require evidence about the specific unit. The composite popup explicitly lists these unresolved checks.

Other useful criteria found in the history include actual entrance counts during business hours, late-weekend demand, park entrance approaches, competitor hours and seating, distance from Lowlands and novel versus already-considered areas. Their coverage or owner preferences are insufficient for a consistent borough-wide metric in this pass. The map does not substitute invented values for them. The owner can still inspect individual leads and record field observations. Higher scores earn attention for a visit or inquiry while these site checks remain open.

## Rebuild and verification

Run build_census_heatmap.py on the existing source polygon, ACS and Brooklyn network inputs, then run:
`python scripts/build_composite_inputs.py prototype/census-data.js acs.json wac.csv.gz prototype/brooklyn-places.js`.

The enrichment assigns 758,503 primary jobs with zero unmatched Brooklyn block-group IDs and all 1,077 selected cafés. Boundary points use polygon covers and lowest GEOID tie-breaking. Source categories are retained in the versioned Places snapshot.

Run `node scripts/tests/composite_metric.cjs` and `node scripts/tests/radius_discovery.cjs`. Verify the weighted sum, bounds, missingness, same score for map and recommendation, weekday/weekend choice, competition direction and disabled-component invariance. Browser checks cover the default layer, all components, evidence popups, seven sliders and block exploration.

## Live controls and historical income

Each component now has an independent switch directly above the map. Switches immediately recompute the map and recommendations, preserve map position, and restore the previous positive weight when re-enabled. Switching a component returns the display to the composite layer. Filters retain numeric weight sliders. No enabled components produces an unavailable score.

Polygon summaries show the score and two strongest signals. The full contribution list is collapsed under “Show calculation”. Search-this-area appears after a deliberate map drag or zoom, so popup auto-panning does not place it over the summary.

An eighth component, resident income trend, starts off. It compares non-overlapping ACS 2015–2019 and 2020–2024 B19013 estimates. Historical data comes from official ACS sequence 0058, absolute column 177, linked through the geography LOGRECNO. Both estimates are in 2024 dollars after multiplying the older value by BLS annual CPI-U 313.689 / 255.657. This uses the US city-average annual CPI-U series.

A same-GEOID match also needs at least 98% polygon intersection-over-union between the historical and current boundary snapshots. Historical NAD83 coordinates are treated as lon/lat consistently with the source snapshot in the existing Brooklyn local metric plane. The tolerance accommodates minor boundary revisions and snapshot rounding. Large boundary changes, missing estimates and top-coded medians withhold a trend. 1,874 boundaries pass, 1,468 have comparable income estimates, and 1,467 also have both margins of error.

The raw trend layer shows 100 × (current − inflation-adjusted prior) / adjusted prior. The uncertainty of the dollar difference is approximated by the square root of the sum of the two squared 90% MOEs after adjusting the older MOE for inflation. “Increase supported at 90%” requires the dollar difference to exceed that combined MOE. 119 groups meet this threshold. The income-trend component uses the observed percent real-income change. The conservative lower bound remains available as a separate map layer to inspect uncertainty.

Income change measures the area’s household composition over time. Resident turnover can change it. The owner should relate that evidence to customers, competition and rent through field review. It is a hypothesis for opportunity discovery.

Sources:
- [Census guidance on comparing 2024 ACS data](https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data/2024.html)
- [2019 New York tract/block-group summary files](https://www2.census.gov/programs-surveys/acs/summary_file/2019/data/5_year_seq_by_state/NewYork/Tracts_Block_Groups_Only/)
- [2019 sequence lookup](https://www2.census.gov/programs-surveys/acs/summary_file/2019/documentation/user_tools/ACS_5yr_Seq_Table_Number_Lookup.txt)
- [2019 TIGER block-group boundaries](https://www2.census.gov/geo/tiger/TIGER2019/BG/tl_2019_36_bg.zip)
- [BLS annual CPI-U](https://www.bls.gov/regions/mid-atlantic/data/consumerpriceindexannualandsemiannual_table.htm)

Rebuild after composite input enrichment with:
`python scripts/build_income_trend.py prototype/census-data.js bg2019.geojson g20195ny.csv 20195ny0058000.zip`.

## On-map sliders and median substitution

Angela requested on-map weight sliders and median fallback on November 28, 2026. Each map component now pairs its switch with a continuous weight slider. Input events recompute the composite and recommendations on the next animation frame while preserving zoom and selected polygon. Displayed weight percentages renormalize as the owner changes slider values. Switching off sets weight zero and switching back on restores the last positive weight.

All 2,156 block groups now receive scores under the starting weights using observed component values or the observed Brooklyn median. Evidence coverage continues to describe observed inputs. Popups label median substitutions and omit them from strongest observed signals. Individual component choropleths also use the median for missing display values, with a substitution label in their popups. Historical income remains missing in the source record where it could not be compared. A median fallback displayed on its map is explicitly an estimate.

Comparison bullets show percent above/below the observed median. Income-context and income-trend comparisons use point differences. For a zero median, report the numeric difference instead of dividing by zero. The measured-group count is omitted from owner-facing comparison bullets. The full weighted contribution is available under Show calculation.

## Estimated commercial rent and land eligibility

Angela requested a rent component and removal of water/park-only recommendations. The ninth component uses NYC DOF 2024 Storefront Registration Class 2/4 statistics, the newest reporting year available in dataset dxru-eun8 on November 28, 2026. Its metric is the Census-tract median monthly rent received per square foot, multiplied by 12. A 2024 seven-digit tract ID uses borough 3 plus six tract digits and joins each Brooklyn block group's containing tract. 472 Brooklyn tract records exist, 438 have positive disclosed medians, and 1,282 block groups receive direct tract benchmarks before land filtering. Of those, 1,271 remain eligible. Suppressed or zero rates use the eligible Brooklyn block-group median under the existing fallback rule.

The map names the value a 2024 benchmark. It describes reported existing leases, and current asking rent and additional charges require confirmation. The popup shows units, reporting year, source tract and an illustrative monthly amount for 750 sq ft. No private worksheet inputs enter this calculation.

Lower rent receives higher fit through an inverse percentile. Rent starts at one vote, alongside the previous ten default votes. Increasing its map slider favors lower benchmarks relative to the traffic and other enabled measures. A raw rent layer remains selectable.

For geographic eligibility, the build intersects the original Census polygons with the NYC DCP Brooklyn borough land boundary, excluding water, and subtracts official NYC Parks Functional Parkland. It supplements park footprints with NYC planimetric park-outline features (feat_code 4950) and authoritative National Park Service boundaries intersecting the Brooklyn bounding rectangle. The federal boundary includes Gateway National Recreation Area and Floyd Bennett Field. It excludes Census groups with zero ALAND, residual land under 100 m², or at least 90% park coverage of land and zero occupied households. The latter treats park-road slivers as part of a park-only group while preserving mixed residential/commercial areas.

The final mask removes 50 groups and 80 catalog street stretches. Retained groups display only their non-park land portions. All group-level demographic and traffic values retain their original Census geography and definitions. The display mask does not redistribute those totals onto the residual land. Display geometry is simplified by approximately half a meter and rounded to six decimal degrees. Candidate midpoint checks use the full source mask. Previously saved identifiers are retained in storage, while excluded IDs no longer resolve in the current recommendation/detail workflow.

Sources:
- [NYC DOF storefront statistics and field definitions](https://data.cityofnewyork.us/d/dxru-eun8)
- [Functional Parkland](https://data.cityofnewyork.us/d/xhvt-s4va)
- [NYC planimetric park outlines](https://data.cityofnewyork.us/d/y6ja-fw4f)
- [NYC DCP borough boundaries with water excluded](https://data.cityofnewyork.us/d/gthc-hcne)

Rebuild after prior enrichment with:
`python scripts/build_rent_and_land_mask.py prototype/census-data.js prototype/discovery-data.js blockgroups.geojson boroughs.geojson combined-parks.geojson rent-2024.json prototype/land-eligibility.js`.

The combined parks input concatenates Brooklyn Functional Parkland records, planimetric records with feat_code 4950 excluding deleted/removed features, and NPS boundary features intersecting the Brooklyn rectangle. Both use WGS84 lon/lat. Tests check every direct rent against the source annualization, monotonic lower-rent preference, excluded group geometry, masked street eligibility, and known park/harbor points.


## Consistent component names and concise values

Angela requested matching component names across controls and explanations, small icons, actual values in bold black, and directional comparisons in green/red. prototype/component-definitions.js now supplies the shared names and icons. Each detail row shows the actual value with its unit, followed by an up/down arrow and percent or point difference from the observed median. A zero median uses an absolute difference with the same unit. The median value is available in the comparison tooltip and accessible label. Flat values show “At median”. Median substitutions remain labeled.

Arrows and color show numerical direction. The rent component continues to prefer lower values despite a downward rent change being colored red. The raw source dates and rent benchmark explanation remain available in their map-layer popups.

Additional land-mask source:
- [Authoritative National Park Service boundary service](https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/NPS_Land_Resources_Division_Boundary_and_Tract_Data_Service/FeatureServer/2)

Checks cover consistent control/detail names, icons, black value text, green positive and red negative arrows, zero-median wording, live rent weights and map masking at desktop and phone widths. Known exclusions include Prospect Park, Marine Park, Floyd Bennett Field and a harbor test point, with the Park Slope commercial-frontage test point retained.

## Comparing map selections

Select street markers or Census polygons and add two selections to comparison. The map labels them A/B. The table displays their current composite scores, component values, relative median differences, weights and median-estimate labels. Street selections use their containing block-group evidence. A same-group note explains when two streets share all values. Selection remains local and survives map/weight updates.

The tradeoff reports B's annual rent per square foot and modeled traffic differences from A. An editable common space size converts each annual rate to monthly benchmark cost via annual rate × square feet / 12. The initial 750 sq ft is a scenario assumption. This calculation cannot establish whether additional modeled traffic would cover a rent premium without an owner-supplied conversion and contribution assumption.

Info buttons expose the component definitions, units, source years and scoring direction. The controls now start closed under Component weights to prioritize map space.
