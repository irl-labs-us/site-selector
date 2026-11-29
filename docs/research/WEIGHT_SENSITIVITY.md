# Historical component weight sensitivity — November 28, 2026

This report evaluates the pre-revision model at commit 9b70248. The analysis script loads that historical snapshot explicitly. For the current fixed-share controls and revised components, see [COMPOSITE_REVISION.md](COMPOSITE_REVISION.md).

The default model is locally stable, but the controls can become sensitive when total active weight is small. Shared block-group scores and map marker selection can amplify visible changes. This analysis diagnoses the current model. It does not validate commercial outcomes or select economically optimal weights.

## Scope and method

Evaluated all 2,106 eligible Brooklyn block groups using the checked-in weekday model and “Fewer competitors” preference. Street rankings include 9,620 stretches in 1,971 of those groups. Tested the Brooklyn-wide search plus half-mile searches centered on the resolver’s Downtown Brooklyn, Williamsburg, Park Slope, Sunset Park, Bay Ridge and Flatbush anchors. Percentile baselines remain Brooklyn-wide.

Ran 112 one-tick scenarios (±0.1 from default, within the 0–3 slider limits) and 1,953 one-component sweep scenarios (0–3 in 0.1 steps), holding all other weights fixed. Report top-ten membership separately for streets and distinct block groups. Sweep arithmetic is checked against the production scorer for each component. These scenarios do not cover all combinations, user-specific custom settings, weekend data or the café-cluster preference.

Reproduce from the repository root: `node scripts/analyze_weight_sensitivity.cjs /private/tmp/ss-sensitivity-results.json`. The output contains every scenario, component distributions and fit-score correlations.

## Findings

At defaults, the largest one-tick score movement was **0.723 points out of 100**. The winning block group stayed the same in every one-tick scenario. All six neighborhood searches retained their ten leading distinct block groups. Brooklyn-wide membership retained at least nine of ten. Street-card membership was less stable: Bay Ridge retained as few as six of ten cards, even while retaining all ten leading groups.

| Search | Stretches | Distinct groups | Groups among first 10 streets | Minimum streets retained after one tick | Minimum groups retained |
|---|---:|---:|---:|---:|---:|
| Brooklyn | 9620 | 1971 | 4 | 9 | 9 |
| Downtown Brooklyn | 95 | 30 | 3 | 10 | 10 |
| Williamsburg | 187 | 26 | 2 | 10 | 10 |
| Park Slope | 152 | 46 | 5 | 9 | 10 |
| Sunset Park | 181 | 51 | 3 | 7 | 10 |
| Bay Ridge | 119 | 32 | 3 | 6 | 10 |
| Flatbush | 96 | 32 | 4 | 9 | 10 |

### Component influence and data limitations

“Mean score swing” is the mean absolute difference across all eligible groups between weight zero and weight three, with other weights at defaults. It measures response to the control, not predictive value. “Zero” means a recorded value of zero in the source, which is not proof of complete place coverage. Missing inputs use the observed median.

| Component | Default share | Mean score swing, 0→3 | Median substituted | Recorded zeros among observed |
|---|---:|---:|---:|---:|
| Foot traffic | 27.3% | 6.26 pts | 0.0% | 0.0% |
| Households | 18.2% | 6.55 pts | 0.0% | 2.2% |
| Jobs | 13.6% | 5.35 pts | 0.0% | 1.1% |
| Income context | 9.1% | 4.97 pts | 16.2% | 0.0% |
| Schools & libraries | 9.1% | 4.88 pts | 0.0% | 68.1% |
| Transit stations | 4.5% | 3.05 pts | 0.0% | 90.2% |
| Cafés | 9.1% | 6.06 pts | 0.0% | 70.2% |
| Income trend | 0.0% | 4.39 pts | 30.3% | 0.0% |
| Commercial rent | 9.1% | 5.14 pts | 39.6% | 0.0% |

1. **Weights are relative votes.** Every movement changes all normalized shares. With only traffic = 0.1 and rent = 0.1 active, raising traffic to 0.2 changes shares from 50/50 to 66.7/33.3. This produced a maximum 16.54-point score change and a mean 5.37-point change. At defaults, total votes are 11, so the same 0.1 movement is much smaller. Turning a component off is a larger change than moving one tick.

2. **Sparse place counts create tied percentiles.** Transit has 90.2% recorded zeros, schools/libraries 68.1%, and cafés 70.2%. Most groups therefore move together when those weights change. A small set of groups with recorded places behaves differently. Transit has the smallest average full-sweep effect, but can still change winners over a large sweep. In Park Slope, transit has only four distinct fit scores among candidate groups.

3. **Median fallback reduces differentiation.** Rent is substituted for 39.6% of groups, income trend for 30.3%, and income context for 16.2%. Including observed ties, 53.1% of groups have exactly the same rent fit. Increasing rent importance cannot distinguish two groups with that same fit. Rent is also a tract benchmark shared across block groups.

4. **Street cards repeat group scores.** Only two to five distinct groups occupy the first ten street cards in these searches. A small group-level reorder can replace several cards at once. Streets inside one group have no street-specific composite differentiation. Distance and ID break ties.

5. **Display rules add apparent discontinuities.** Map colors use five fixed 20-point bands. A small score change may leave the color unchanged or cross a band edge. Pins are greedily selected with a 55-pixel minimum separation, so a newly leading street can suppress a different set of nearby pins. Simulations at zoom 12 for Brooklyn and zoom 15 for local areas showed additional pin turnover. These are display simulations, not observations of the user’s exact viewport.

6. **Influence varies by location.** Full sweeps retained as few as three of the original ten leading distinct groups for household and income-trend weighting, and four for rent. Across all groups, traffic and jobs fit scores correlate at 0.515, suggesting some overlapping signal. Correlation does not establish double counting or justify removing a component.

For a single changed component with fit x, current composite S, total votes W and movement δ, the score change is δ(x − S)/(W + δ). This explains why identical fits, small local contrasts and low total weights produce very different responses.

## Recommended changes for review

- Show the preferred direction beside each slider and explain that moving right increases its importance. Implemented in this pass, including café preference changes.
- Make the controls operate as explicit shares with a defined redistribution rule, or clearly expose total votes and the resulting shares. Choose the rule before changing scoring behavior.
- Group street recommendations by block group and show near-tied scores as close alternatives. Keep rank changes separate from map-marker placement changes.
- Show when a component has little local variation or many median substitutions. Retain the requested median fallback, and distinguish observed zeros from verified absence.
- Improve transit/place coverage and rent resolution before interpreting a component’s current influence as its business importance. Calibrate weights against owner-reviewed site outcomes and frontage checks.

The ranking formula, weights and data remain unchanged by this analysis. The direction labels describe the model’s preference, not a claim that maximizing a metric guarantees business success. Angela retains approval of model interpretation and any future scoring changes.

## Recommended component revisions

Angela asked which variables to change or remove and whether commuting zones would improve transit measurement. These are proposed revisions for review, not implemented scoring changes.

| Current component | Recommended treatment | Reason and replacement |
|---|---|---|
| Commercial rent | Remove from the default composite; retain comparison and an optional weight | 39.6% median substitution and tract-level existing-lease medians cannot support precise block-level cost ranking. Prefer user-entered or verified storefront asking rent for cost tradeoffs. |
| Transit stations | Replace station density with pedestrian access to transit | 90.2% recorded zeros and polygon boundaries obscure nearby service. Use walk time to actual entrances, scheduled morning service frequency and bus access. A 5–10 minute network walk is a candidate analysis area to test, not an established optimal threshold. |
| Foot traffic | Retain as a core signal, flag age/model status | It is aligned with morning demand, but 2018–19 modeled network traffic requires current frontage validation. |
| Households | Retain, aggregate to a pedestrian catchment | This describes resident demand. Land density alone can produce boundary and small-area effects. |
| Jobs | Retain as daytime demand; test commuter inflows as an optional replacement | Workplace jobs do not directly measure observed sidewalk commuters or hybrid-work attendance. Avoid adding inflows and jobs as independent full-strength measures without checking redundancy. |
| Income context | Simplify and keep moderate influence | Current three-part index is harder to explain. Test inflation-adjusted median household income, with missingness and ACS uncertainty visible. This is a spending-capacity proxy, not café demand. |
| Schools and libraries | Make optional or use distance-based destinations | Recorded counts are zero in 68.1% of groups. Destinations differ in opening hours, pedestrian routes and likely customers. Nearby sites across a polygon border should count. |
| Cafés | Retain as a preference/context; avoid assuming fewer is always better | Recorded density is zero in 70.2% of groups. Competitors can indicate either saturation or an established customer cluster. Test cafés relative to resident/daytime demand within a walkable catchment. |
| Income trend | Keep off by default and show uncertainty | 30.3% median substitution plus multi-year ACS uncertainty. A rising area income can reflect population turnover and does not establish future sales growth. |

Formal USDA commuting zones group counties into regional labor markets. They are too coarse to distinguish Brooklyn storefronts. Source: [USDA ERS methodology](https://www.ers.usda.gov/data-products/commuting-zones-and-labor-market-areas/documentation). A better local alternative is a pedestrian catchment around each candidate, using [MTA entrances/stations and GTFS service schedules](https://www.mta.info/developers). [Census LODES origin–destination data](https://lehd.ces.census.gov/data/lehd-code-samples/sections/lodes.html) provides block-level home/work links and can support a modeled commuter-flow context. It does not identify actual walking paths, commute times, mode, or observed foot traffic by itself.

Proposed next comparison: evaluate current versus revised defaults at the same six neighborhoods. Compare distinct-group top-ten overlap, coverage and one-tick stability, then have Angela inspect a few familiar frontages. Do not select variables merely because they move ranks more or less. Keep the existing choropleth geography while improving the catchment used to calculate components, so display geometry and demand geography can serve different purposes.
