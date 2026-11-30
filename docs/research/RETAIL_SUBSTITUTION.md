# Replace café preference with nearby retail properties

Angela requested retail instead of favoring café clusters, and asked whether the ranking effect is similar. The implemented candidate uses **60% modeled morning traffic, 20% household income, 20% nearby retail properties**. Café counts, subway access and commercial rent remain context only. The retail eligibility filter stays off. No schools/libraries, income trend, household density or jobs receive score weight.

## Comparison

Replace only the 20% café fit with the 20% retail-property fit. Keep source snapshots, the 2,106-group Brooklyn percentile baseline, search anchors and eligibility unchanged. The default Brooklyn search contains 1,971 distinct groups in both cases. The café reference is the previous draft profile, not an assertion about Angela's deployed browser state.

**Nine of the weekday top ten remain.** North 4th Street stays #1 and Court Street stays #2. Avenue F moves from #191 under café clusters to#56 under retail; it does not become the leader. Weekends retain eight of ten, with Court Street still#1. Retention is evidence of similar ranking behavior, not improved business prediction.

| Representative stretch | Café-cluster rank | Retail rank | Retail fit /100 |
|---|---:|---:|---:|
| N 4th St (Berry St–Roebling St) | 1 | 1 | 99.09 |
| Court St (Joralemon St–State St) | 2 | 2 | 98.26 |
| Nevins St (Flatbush Ave–State St) | 4 | 3 | 97.91 |
| Atlantic Ave (Nevins St–Flatbush Ave) | 3 | 4 | 97.81 |
| State St (Boerum Pl–Bond St) | 7 | 5 | 97.25 |
| 5th Ave (Flatbush Ave–St Marks Ave) | 9 | 6 | 97.22 |
| Atlantic Ave (Clinton St–Smith St) | 5 | 7 | 97.19 |
| Smith St (Bergen St–Baltic St) | 8 | 8 | 97.18 |
| Willoughby St (Jay St–Duffield St) | 6 | 9 | 95.99 |
| Atlantic Ave (Hoyt St–3rd Ave) | 21 | 10 | 95.74 |

The only weekday entrant is Atlantic Avenue between Hoyt Street and Third Avenue, formerly#21; Tenth Street leaves the top ten. Half-mile neighborhood-anchor weekday top-ten retention is 9/10 in Downtown Brooklyn, Williamsburg, Park Slope and Bay Ridge; 7/10 in Sunset Park and 8/10 in Flatbush. These are search circles, not administrative neighborhood boundaries.

## Meaning and limits

Retail is the typical number of distinct tax properties with recorded retail floor area or a registered storefront within 400 straight-line meters of candidate midpoints, summarized at Census-group level. Source: PLUTO 26v3 / November 2026 and NYC DOF 2025 storefront registrations. It measures recorded commercial capacity, not active shop counts, customer spending, currently available units or frontage-specific footfall. Café context remains the corrected cross-boundary 400 m count.

The replacement avoids choosing whether more competitors help or hurt. It still overlaps with modeled traffic, whose inputs already include retail amenities. The resulting 80% allocation to traffic plus commercial setting is an explicit product preference, not 80% independent demand evidence and not proof of a quantified duplication rate. The properties and modeled amenities differ in definition/date/grain. Do not restore further separate activity inputs on top of this score.

Income still uses ACS 2020–24 resident median income, with the existing observed-median fallback and coverage labels. No additional observation, owner confirmation, outreach, live listing claim or success coefficient is introduced.

## Implementation and reproducibility

Only traffic/income/retail can contribute points. The café-direction control is removed. Profile version 3 explicitly replaces older profiles with the retail default and a visible notice; version 3 custom weights and all-off states survive reload/history. Subway, rent and café count are unscored context in block comparisons. Actual listing requirements, research visibility, bookmarks, notes and failed-save recovery from merged PR41 are preserved.

Run `node scripts/evaluate_retail_substitution.cjs`. The [complete ledger](../coordination/evidence/retail-substitution.json) retains full before/after scores and ranks for seven anchors and both days. Source functions/data are pinned to8bcd6704087a753a8ffc83e7f46d50d39fa32362, which supports both counterfactual weight sets. The script checks identical populations, every weighted score, every café-to-retail score difference and independent empirical percentiles from raw values, including ties/missing-income fallback. Runtime tests compare every Brooklyn rank against this ledger. Earlier café/shared-budget ledgers remain pinned and unchanged.
