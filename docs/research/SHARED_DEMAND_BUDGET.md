# Shared demand budget comparison

The revised default gives the overlapping demand family 60% of the score, down from 80%. It preserves the original proportions within that family. Income and the chosen café preference each receive 20%, up from 10%; rent and income trend remain off. This reduces repeated emphasis on activity context, while increasing the influence of income and café context. It does not remove all correlation, orthogonalize the inputs or establish a better predictor of shop success.

The 60% allocation is an agent-recommended starting hypothesis authorized for implementation by Angela’s request to revise the composite. It was chosen before running the ranking comparison, not selected to produce rank churn. Historical persistence validation did not identify a reliable outcome-fitted allocation. Income is a neighborhood purchasing-power proxy, not proof of café spending; fewer cafés is a preference, not an empirically established survival advantage.

| Component | Prior default | Revised default |
|---|---:|---:|
| Modeled traffic | 30% | 22.5% |
| Households | 15% | 11.25% |
| Jobs | 10% | 7.5% |
| Schools/libraries | 10% | 7.5% |
| Subway access | 5% | 3.75% |
| Retail sites | 10% | 7.5% |
| **Combined demand** | **80%** | **60%** |
| Income | 10% | 20% |
| Café preference | 10% | 20% |
| Rent / income trend | Off | Off |

This is a shared **default** budget, not a hard cap. Individual controls continue to express literal shares of the complete 100% score. The combined demand share is shown in both sets of controls and updates with edits. Saved custom weights are retained; Filters → Reset adopts the revised defaults. No saved-state migration silently changes owner choices. Displayed component percentages round to one decimal, but scoring uses the full shares above.

## Brooklyn ranking changes

Comparison holds the corrected cross-boundary café measure, weekday morning setting, fewer-competitors preference, commercial-site filter, percentile baseline and candidate geography fixed. Brooklyn’s default 10-mile search includes 1,785 distinct eligible block groups. Street labels identify the representative candidate; these are group rankings, not storefront scores. Scores from different weight sets are preference fits, not comparable probabilities.

| Representative street | Block group | Prior rank | Revised rank | Prior score | Revised score |
|---|---|---:|---:|---:|---:|
| Court St | 360470009001 | 2 | 1 | 86.80 | 77.54 |
| Nevins St | 360470037001 | 1 | 2 | 86.89 | 77.16 |
| 51st St | 360470220003 | 33 | 3 | 77.35 | 76.34 |
| 4th Ave | 360470074003 | 13 | 4 | 80.16 | 76.29 |
| Flatbush Ave Exn | 360470015021 | 3 | 5 | 86.02 | 76.16 |
| N 4th St | 360470553001 | 6 | 6 | 84.50 | 75.46 |
| 5th Ave | 360470129014 | 9 | 7 | 82.70 | 75.24 |
| 6th Ave | 360470100004 | 15 | 8 | 80.07 | 75.21 |
| State St | 360470043002 | 4 | 9 | 85.33 | 75.17 |
| Atlantic Ave | 360470009002 | 5 | 10 | 84.84 | 75.14 |

Seven of the prior top ten remain. Court Street overtakes Nevins Street; 51st Street, Fourth Avenue and Sixth Avenue enter. A block can rise in rank while its numerical score falls, because the competing groups lose more weighted demand credit. For 51st Street the demand reallocation costs 15.67 points, while stronger income and fewer-café fits add 7.81 and 6.86 points respectively; its net change is −1.01. This is the explicit income/competition tradeoff, not new evidence of success.

## Neighborhood and budget sensitivity

The same half-mile resolver anchors used in the prior diagnostic are retained. Counts show how many prior top-ten groups remain under each shared demand budget; no candidate is added or removed by reweighting.

| Search | Eligible groups | 50% demand | 60% demand | 70% demand |
|---|---:|---:|---:|---:|
| Brooklyn | 1785 | 2 | 7 | 9 |
| Downtown Brooklyn | 29 | 8 | 10 | 10 |
| Williamsburg | 26 | 9 | 9 | 10 |
| Park Slope | 46 | 7 | 7 | 9 |
| Sunset Park | 51 | 6 | 8 | 9 |
| Bay Ridge | 29 | 7 | 9 | 9 |
| Flatbush | 23 | 6 | 8 | 10 |

Park Slope examples: 8th Ave (360470167001) moves #14 → #1; 4th Ave (360470121001) moves #3 → #2; 9th St (360470137003) moves #2 → #3; Prospect Park W (360470165004) moves #19 → #4; 8th St (360470153003) moves #1 → #5.

The large difference between 50% and 70% shows that top-ten membership is sensitive to this policy choice. Stability is not a correctness target. Rent remains absent unless enabled; this revision does not resolve affordability, time-of-day demand, frontage, operator format or unit economics. The historical study remains evidence against claiming validated predictive success.

## Evidence and reproduction

Run `node scripts/evaluate_shared_demand.cjs`. The [complete comparison ledger](../coordination/evidence/shared-demand-budget.json) includes every rank before and after for seven search areas, both days and both café directions, with top-ten sensitivity and exact score-change attribution. Compact rank rows are `[geoid, priorRank, revisedRank, priorScore, revisedScore]`. Previous model/data are pinned to merged staging commit `9013f952294f5f515b9c49a0ddaf40c555957321`. The script verifies that current code with prior weights reproduces that baseline exactly, that candidate membership is identical, and that component deltas sum to every reported score change. No observed shop outcome enters the calculation.

The earlier ten-shop experiment is now pinned to its original corrected-model commit, preserving its reported results after this default revision. See [historical validation](COFFEE_HISTORICAL_VALIDATION.md) for source overlap and outcome limitations.
