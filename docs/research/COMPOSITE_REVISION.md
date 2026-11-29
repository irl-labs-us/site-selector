# Composite revision: walking access, income and stable shares

Historical v2 evaluation, pinned to pre-commercial commit 78574588eceb29192575000ded1743c8c43d702c. Current commercial screening and retail-supply changes are documented in COMMERCIAL_CAPACITY.md. Implemented November 28, 2026 following Angela’s authorization. Existing private preview and draft PR only. Human business interpretation, final acceptance and merge decisions remain with Angela.

## Current behavior

Rent starts off and remains available through its checkbox, map layer and two-block cost comparison. Income uses one measure: ACS 2020–24 median annual household income in 2024 dollars. Raw values and relative-to-median comparisons show dollars and percentages. The old combined income-context index is retired.

Transit now means **Walk to subway**, the modeled walking time to the nearest entry-enabled MTA entrance. It replaces station-record density in scoring, controls and the component dropdown. The label deliberately specifies subway: this version does not include bus access or service frequency.

Weight controls use a fixed 100% budget. Adjusting one share redistributes the remainder proportionally among other enabled components. Optional components remain off until selected. Sliders use 0.1 percentage-point steps. A sole active component holds 100%, with its slider disabled until another is enabled. All-off produces no score. Whole-component toggles can cause larger changes, while any 1-percentage-point adjustment with another active component changes a score by at most one point. Close scores may still reorder, and streets in one group still share a score.

Default shares: traffic 30%, households 20%, jobs 15%, household income 10%, schools/libraries 10%, walk to subway 5%, cafés 10%, income trend off, rent off. These retain the relative proportions of the previous non-rent defaults. No sales-outcome calibration is claimed.

## Walking method and source quality

1. Use [MTA Subway Entrances and Exits: 2024](https://data.ny.gov/Transportation/MTA-Subway-Entrances-and-Exits-2024/i9wp-a4ja). Archive the needed fields in `docs/research/data/mta-subway-entrances-2024.json`. The source has 2,120 rows, of which 2,072 allow entries; exit-only rows are excluded.
2. Build an undirected graph from [Census TIGER/Line 2025 Kings County EDGES](https://www2.census.gov/geo/tiger/TIGER2025/EDGES/tl_2025_36047_edges.zip), retaining TNIDF/TNIDT topology and complete line lengths. Include S1200 secondary roads, S1400 local streets, S1710 walkways, S1720 stairs and S1730 alleys. Exclude primary highways and ramps. The filtered graph contains 22,552 edges.
3. Snap entrance and origin points to their nearest retained edge within 75 meters. Include connector length and distance along the edge, with same-edge entrances handled directly. Preserve network topology instead of connecting every geometric crossing. A multi-source Dijkstra search finds the shortest modeled route. 575 entry-enabled entrance rows snap into the Brooklyn network. Other citywide entrance rows lie outside it or beyond the snap tolerance.
4. Use eligible candidate street midpoints as origins and take the group median of shortest walking distances. For the 135 groups without candidate stretches, use one representative point on the masked non-park land polygon. 1,971 groups use candidate midpoints. Group boundaries do not constrain destination entrances. At least 80% of a group’s origins must route successfully; otherwise its component is missing and uses the observed median fallback.
5. Convert distance to minutes at an assumed 80 meters/minute. Of 9,755 origins, 9,744 route and 11 do not. 2,095 of 2,106 eligible groups have observed modeled values; 11 use the median. The observed median is 6.14 minutes. Shorter minutes receive higher inverse-percentile fit.

These are static network estimates. TIGER road classes do not certify sidewalk availability or pedestrian access on every segment. Short off-network connectors can misrepresent a barrier. The graph stops at Kings County, so routes leaving and re-entering the borough may be missed. The median of street midpoints describes a group, not a surveyed storefront entrance. No assumption about exact waiting times, bus service, service frequency, current opening, step-free access or live closures is included. Verify promising sites on foot.

## Before/after and sensitivity evidence

Reproduce with `node scripts/analyze_composite_revision.cjs /private/tmp/ss-composite-revision.json`. The prior model is loaded from tracked commit `9b702487fff89666af9c2c0defdea0a766c2b519`. The comparisons use the same seven locations, weekday traffic and fewer-competitor preference. Differences combine the authorized rent, income and transit revisions, so this is not a causal attribution to any single change.

| Search | Prior top-ten distinct groups retained | Leading group changed after revision | Largest score move for ±1 percentage point | Minimum top-ten groups retained after ±1 point |
|---|---:|---|---:|---:|
| Brooklyn | 7/10 | Yes | 0.929 | 9/10 |
| Downtown Brooklyn | 10/10 | Yes | 0.929 | 9/10 |
| Williamsburg | 9/10 | No | 0.922 | 9/10 |
| Park Slope | 9/10 | Yes | 0.834 | 9/10 |
| Sunset Park | 8/10 | No | 0.739 | 10/10 |
| Bay Ridge | 10/10 | No | 0.742 | 10/10 |
| Flatbush | 9/10 | No | 0.725 | 10/10 |

Ran 98 one-percentage-point perturbations. The largest candidate score movement was 0.929 points. All scenarios retained at least nine of ten leading distinct groups. One perturbation changed the Brooklyn-wide winner; none changed the local neighborhood winner. This bounds score movements, not rank movements.

The previous low-total stress case (traffic 0.1 → 0.2, rent held at 0.1) moved scores by up to 16.54 points. The revised equivalent control test starts with equal 50/50 shares and moves traffic to 51%, producing at most 0.993 points of score movement. A 0.1-percentage-point step has a theoretical bound of 0.1 score points.

Observed coverage: transit 2,095 groups, income 1,778 groups, rent 1,271 groups. Median substitutions remain 11, 328 and 835 respectively. Optional rent’s data quality has not improved merely because it starts off. Other component values, geography, Overture confidence filtering and financial-data boundaries remain unchanged.

## Rebuild and verification

Requires Python with Shapely 2.1.2 and GDAL/ogr2ogr for the source conversion. Download the Census ZIP above, then:

```sh
ogr2ogr -f GeoJSON /private/tmp/walk-edges.geojson /vsizip//private/tmp/tl_2025_36047_edges.zip/tl_2025_36047_edges.shp -where "MTFCC IN ('S1200','S1400','S1710','S1720','S1730')" -select TLID,TNIDF,TNIDT,MTFCC,FULLNAME
python scripts/build_transit_access.py prototype/census-data.js prototype/discovery-data.js prototype/land-eligibility.js /private/tmp/walk-edges.geojson docs/research/data/mta-subway-entrances-2024.json
python scripts/tests/transit_access.py
node scripts/tests/composite_metric.cjs
node scripts/tests/radius_discovery.cjs
node scripts/analyze_composite_revision.cjs
```

Input SHA-256:

- Census ZIP: `75c080c36cdd5f91460be31a0de816a0fcc5d490504157e8543a1a3efa78d3c9`
- Archived MTA fields: `d7abce8b443deb71a85079a32d6b027077624e604edb7a5bed52c98b4472b13f`

Routing tests cover a network detour versus a highway shortcut, exit-only exclusion, same-edge routing, disconnected streets, far snaps and built-data coverage. Composite tests cover income units, lower-walk-time direction, optional rent, share redistribution, score-change bounds, median fallback, all-off and re-enabling components. Desktop and 390-pixel browser checks cover live changes, isolated filter drafts/cancel/apply, a sole active component, all-off recovery, reset, component layers and the comparison table. Human review of actual walking routes and commercial relevance remains pending.
