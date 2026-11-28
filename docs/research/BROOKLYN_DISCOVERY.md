# Brooklyn discovery model

The prototype ranks 9,700 connected three-edge street stretches from the Brooklyn morning traffic build. Rankings are a desk-screen for an owner-directed walk. The median traffic estimate comes from the 2018–19 MIT NYCWalks model. An ACS block group supplies area context. Typicals, shares and household counts are estimates. The model has no individual customer or transaction data.

## Evidence and meaning

- Traffic uses the weekday or weekend 8–9 a.m. modeled segment volumes. [MIT City Form Lab](https://cityform.mit.edu/projects/nycwalks)
- Occupied households use ACS B25003 in 2020–24 block groups. We allocate counts by polygon area inside a 400 m circle around the stretch midpoint. Settlement may be uneven. Barriers and crossings can make the actual walking distance longer. [ACS tenure table](https://data.census.gov/table/ACSDT5Y2024.B25003)
- Primary jobs use C000 in 2023 New York LODES8 WAC S000 JT01. We sum Kings County workplace blocks whose Census reference points fall inside that same circle. Shift times, attendance and remote work are unknown. Both catchment measures stop at Brooklyn’s boundary. [Census LODES documentation and downloads](https://lehd.ces.census.gov/data/)
- Income and housing burden describe the block group containing the midpoint. B19013 supplies the household median and its published 90% margin of error. A median of 250001 denotes the top-coded estimate of $250,000 or more. B19001 supplies the share of households earning $100,000 or more, using bins 014–017. B25070 supplies the share of renter households paying at least 30% of income in gross rent, among households with a computable ratio. These proxies express residential context. Spending on coffee, individual visitors’ incomes and available cash are unknown. [ACS income distribution](https://api.census.gov/data/2024/acs/acs5/groups/B19001.html) · [ACS housing burden](https://api.census.gov/data/2024/acs/acs5/groups/B25070.html)

## Rebuild and validation

Use Shapely 2 and the original inputs to build_brooklyn_traffic.py. To export its complete intermediate candidate list without altering the product or the upstream script, run it with runpy.run_path and the usual arguments, and save the returned namespace’s candidates as JSON. Then invoke build_discovery_evidence.py with the arguments described in its module docstring. Obtain the 2020–24 ACS via [Census Reporter’s bulk API](https://api.censusreporter.org/1.0/data/show/acs2024_5yr?table_ids=B19001%2CB19013%2CB25003%2CB25070&geo_ids=150%7C05000US36047), the [2024 Census block group shapes](https://www2.census.gov/geo/tiger/TIGER2024/BG/tl_2024_36_bg.zip), [2023 New York primary jobs](https://lehd.ces.census.gov/data/lodes/LODES8/ny/wac/ny_wac_S000_JT01_2023.csv.gz) and the [Census block crosswalk](https://lehd.ces.census.gov/data/lodes/LODES8/ny/ny_xwalk.csv.gz).

## Radius ranking in the private preview

The owner chooses an address, intersection, neighborhood anchor or device fix. Eligibility uses the great-circle distance from the chosen center to each catalog midpoint. Neighborhood suggestions name their anchor intersection. Addresses are interpolated from Census TIGER street ranges. The preview map marks street-stretch midpoints. The 400 m evidence catchment stays fixed as the search radius changes.

Compare each measured value to other measured stretches inside that circle. Average tied percentile ranks. Compute the weighted average of the active measures, with 1, 2 or 3 votes per metric. Traffic uses the selected morning. Households and jobs are independent. Café count can favor fewer competitors or established clusters. A missing active value or fewer than five measurements for an active signal withholds the score. Ties and unranked blocks use distance then catalog ID. The area median and sample count stay fixed when weights change. No spacing or distinct-street rule is applied.

The Overture Places snapshot is clipped to Brooklyn. Only named places in selected primary categories with confidence strictly above 0.70 and open or unknown operating status are included. Café and destination counts describe mapped places; coverage can end partway through the 400 m catchment at the borough boundary. The snapshot includes 1,077 cafés/coffee shops and 1,634 selected destinations. See the [query](../../scripts/build_brooklyn_places.py) and [source notices](../../prototype/licenses/NOTICE.txt).

The earlier borough-wide screen split weight between traffic and household/job proxies, used residential purchasing proxies and selected spatially separated suggestions. Saved catalog IDs continue to resolve against the same 9,700 stretches.

## Census polygon heat maps

The private preview includes all 2,156 Kings County block-group polygons from the same TIGER/Line 2024 boundary snapshot used by the corridor build. The household and income fields join ACS 2020–24 by full GEOID. Household density divides occupied households (B25003 total) by ALAND in square kilometers. Income uses B19013 in 2024 dollars and preserves the $250,000-or-more top code. Popups retain the published 90% margins of error where available.

The traffic build intersects every Brooklyn-clipped NYCWalks line portion with each block-group polygon in the existing local metric plane. For each morning period, it divides the sum of volume times intersecting line length by the measured intersecting length. A crossing segment contributes only its portion inside the polygon. Missing period values contribute no measured length for that period. Shared boundary lines can contribute to both neighbors. This produces a length-weighted mean of modeled segment volumes. It does not estimate unique pedestrians entering a block group. Popups show measured kilometers and unique intersecting segment IDs.

2,122 block groups have weekday and weekend traffic coverage. Groups without coverage display gray. Fixed breakpoints preserve the meaning of each color when the owner changes location. Heat-map layer selection and opacity are display controls, independent of street ranking.

Rebuild with Shapely 2.1.2:
`python scripts/build_census_heatmap.py blockgroups.geojson acs.json prototype/brooklyn-morning.js prototype/census-data.js`.
The block groups and ACS snapshots are the inputs documented above for the evidence build. The generated snapshot contains original polygon coordinates and joined estimates.
