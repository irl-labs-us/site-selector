# Current implementation: retail replaces café preference

Angela's November30 instruction supersedes the café-cluster choice below. The current profile is **60% modeled traffic,20% household income,20% nearby retail properties**. Cafés, subway access and rent are context only; the retail eligibility filter remains removed. See the [retail comparison](RETAIL_SUBSTITUTION.md) for the measured ranking effect and source limits. The remainder records the earlier café proposal and implementation history.

---

# Approved implementation: 60/20/20 with café clusters

Angela approved this profile for implementation: modeled traffic60%, household income20%, nearby cafés20%, café clusters favored by default. Subway access and commercial rent are context only; all other components are excluded from scoring and the retail eligibility filter is removed. The three remaining weights and café direction stay owner-adjustable. The implementation records and verification are in the [mission](../coordination/missions/THREE_FACTOR_COMPOSITE.md). The following sections preserve the recommendation and analytical evidence as history; their earlier “no runtime changes” status describes those analytical stages, not the current implementation phase.

---

# Revised recommendation: established café market

**Proposed after Angela rejected the Avenue F-led shortlist. No runtime changes.** The previous recommendation and its evidence remain below as history. This amendment changes the preferred café direction, not the three included components, their weights, or the no-retail-screen decision.

Use **60% modeled morning traffic, 20% household income, 20% café-cluster fit**. Nearby cafés increase this fit instead of reducing it. Treat that as a preference for an established café market, not as evidence that additional competitors cause success. Keep all previously excluded components out of scoring and commercial rent as context only. Do not reintroduce retail eligibility or the five reinforcing activity weights.

## Why the earlier proposal missed the intended market

Its fewer-competitors default rewarded scarce mapped café supply. In the group summaries Court Street has 16 mapped nearby cafés and Avenue F has one. This gave Avenue F a 13.14-point café advantage. Court Street's traffic and income advantages together contributed only 5.82 points, leaving Avenue F 7.31 points ahead. The model was expressing a scarcity preference, not demonstrating an unmet café opportunity.

The percentile transformation also compresses differences near the top: modeled traffic of 514.18 for Court Street versus 268.84 for Avenue F becomes 99.95 versus 98.05 traffic fit. Those are modeled group-average pedestrians/hour/segment, not observed entrance counts. At 60% weight, that large raw traffic difference contributes only 1.14 points. This is a separate reason to avoid treating exact score gaps as precise market assessments; changing this transformation would require a separate comparison.

## Controlled alternative

The existing fixed evaluation already tested both café directions. This alternative was not selected by searching weights until Court Street wins. Both lists use weekday morning, the identical 1,971-group candidate population, no retail screen and 60/20/20 weights. Only café direction changes.

| Representative stretch | Previous proposal rank | Café-cluster rank | Cluster fit /100 |
|---|---:|---:|---:|
| N 4th St (Berry St–Roebling St) | 28 | 1 | 99.20 |
| Court St (Joralemon St–State St) | 21 | 2 | 98.73 |
| Atlantic Ave (Nevins St–Flatbush Ave) | 26 | 3 | 97.67 |
| Nevins St (Flatbush Ave–State St) | 29 | 4 | 97.46 |
| Atlantic Ave (Clinton St–Smith St) | 44 | 5 | 97.43 |
| Willoughby St (Jay St–Duffield St) | 15 | 6 | 97.38 |
| State St (Boerum Pl–Bond St) | 52 | 7 | 97.26 |
| Smith St (Bergen St–Baltic St) | 48 | 8 | 97.15 |
| 5th Ave (Flatbush Ave–St Marks Ave) | 24 | 9 | 96.96 |
| 10th St (4th Ave–7th Ave) | 50 | 10 | 96.03 |

Avenue F moves #1 → #191; Court Street moves #21 → #2. North 4th Street scores 99.20 versus Court Street's 98.73. A 0.47-point preference-score gap does not support a confident claim that one is commercially superior. Present them as close alternatives rather than force Court Street to #1. In weekend/clusters mode Court Street is already #1; that is a different operating-time setting, not a way to repair the weekday result.

Across the previously fixed 50/25/25, 60/20/20 and 70/15/15 cluster alternatives, North 4th Street remains the weekday leader and Court Street remains the weekend leader. This is limited sensitivity evidence, not validation of the weights, café direction or success prediction.

## Recommendation limits

Recommend the cluster direction for the first product's initial established-market profile. It better matches Angela's stated reaction to the shortlist, but does not establish that Avenue F lacks opportunity or that Court Street is the best location. More mapped cafés can reflect activity, saturation, source coverage or modeled-traffic overlap. Household income still measures resident income rather than spending, and 328 of the 2,106 baseline groups still require income fallback. Raw counts, dates and missingness should remain visible. No new signal, new data collection, operator outreach or runtime change was performed.

Evidence: the same pinned [complete ledger](../coordination/evidence/three-factor-composite.json), Brooklyn weekday/more versus weekday/fewer, scenario `three-60`. Both use source commit `8bcd6704087a753a8ffc83e7f46d50d39fa32362`. Candidate membership and the café-only score difference for all ten reported leaders were checked against the earlier proposal. The ledger's `priorRank` is the interim six-signal default under its own café direction; the comparison table above explicitly uses the previous three-factor/fewer-cafés ranking instead.

---

# Previous three-factor proposal: fewer-cafés direction (superseded recommendation)

**Analytical recommendation; no runtime changes.** This replaces the earlier local recommendation to score households/jobs/subway. Angela accepted modeled traffic, household income and nearby cafés, excluded retail sites, schools/libraries and income trend, and clarified that the retail eligibility filter should also go. Commercial rent is context only. Operator confirmation and survival research are stopped; no contacts were made.

## Recommended components and starting weights

| Component | Starting share | Treatment |
|---|---:|---|
| Modeled foot traffic | 60% | The single scored representation of activity demand; retain weekday/weekend selection. |
| Household income | 20% | Higher median household income receives higher preference fit. Retain ACS uncertainty and missing-value labels. It does not measure coffee spending. |
| Nearby cafés | 20% | Use corrected cross-boundary 400 m counts. Keep an explicit fewer-competitors / café-clusters choice; neither direction is a validated survival effect. |
| Households, jobs, subway access | 0% | Remove separate score weights; these reinforce inputs already represented in modeled traffic. Raw context may remain available. |
| Retail sites | 0% | Exclude from scoring and remove the retail proximity eligibility filter. Recorded retail supply does not establish availability. |
| Schools/libraries | 0% | Exclude the separate component from scoring. |
| Income trend | 0% | Exclude from scoring. |
| Commercial-rent benchmark | 0% | Context only, without an enable-to-score control. Actual asking rent and unit economics remain separate storefront checks. |

Use the existing Brooklyn percentile transformations: **0.60 × modeled-traffic fit + 0.20 × income fit + 0.20 × chosen café fit**. Owner adjustments should redistribute a single 100% budget across these three components. Retired factors should not remain available as additive weights, or saved settings could silently reintroduce double counting.

The exact 60/20/20 split is an agent recommendation, stated before this run. It keeps the interim 60% activity budget and the 20% income/café preferences, but represents demand with one measure instead of six. Angela has selected the components, not approved these precise percentages. Fixed 50/25/25 and 70/15/15 alternatives test sensitivity; none is fitted to shop outcomes.

## What this removes—and what stays embedded

The NYCWalks estimate synthesizes homes, jobs, transit and amenities, including schools. Removing those separate weights eliminates repeated additive votes. It does not remove schools or residential/workplace effects from the underlying traffic estimate. Completely excluding school-related traffic would require a different or disaggregated traffic input and is outside this comparison. [NYCWalks source model](https://cityform.mit.edu/projects/nycwalks); [prior source audit](COFFEE_HISTORICAL_VALIDATION.md).

Traffic, income and café counts can still correlate. This is a simpler preference model, not three statistically independent predictors. The traffic input is modeled 8–9 a.m. volume, averaged across network segments in a Census group, not an observed entrance count or all-day shop demand. Income is ACS 2020–24 median household income in 2024 dollars. The café count is a dated Overture snapshot, summarized as the lower median across candidate-centered 400 m straight-line queries; it is not a complete current walking catchment.

Removing the retail filter expands exploration to streets lacking recorded nearby commercial-property evidence. Land eligibility and candidate coverage still apply. A high-ranked street does not establish that a usable storefront exists there.

## How the rankings change

Baseline is the current interim six-signal demand default, with its retail filter on. Hold weekday morning, fewer-cafés direction, search anchors, raw inputs and the 2,106-group Brooklyn percentile baseline fixed. Results below are distinct Census groups; street labels identify a representative candidate, not an independently scored storefront.

Brooklyn’s candidate population expands from **1,785 to 1,971 groups** when the retail screen is removed. Removing that screen alone retains all ten current leaders. Applying the three-factor score while retaining the screen keeps only one current leader; removing the screen afterward preserves all ten new leaders. Thus the headline top-ten change is a weighting effect, rather than an artifact of admitting additional groups. Local searches can differ, as Flatbush illustrates below.

| Representative stretch | Census group | Current rank | Proposed rank | Proposed fit /100 | Scored evidence |
|---|---|---:|---:|---:|---|
| Ave F (Dahill Rd–E 3rd St) | 360470478001 | 31 | 1 | 87.20 | Observed scored inputs |
| Flatbush Ave Exn (Manhattan Brg–Tillary St) | 360470013001 | 30 | 2 | 84.58 | Observed scored inputs |
| 4th Ave (57th St–60th St) | 360470074003 | 4 | 3 | 84.35 | Observed scored inputs |
| 18th Ave (45th St–48th St) | 360470476002 | 155 | 4 | 82.68 | Observed scored inputs |
| Johnson Ave (Humboldt St–White St) | 360470493022 | 12 | 5 | 82.64 | Observed scored inputs |
| Marcy Ave (Myrtle Ave–Hart St) | 360470253001 | 13 | 6 | 82.38 | Observed scored inputs |
| 62nd St (10th Ave–13th Ave) | 360470214001 | 394 | 7 | 82.31 | Income median used |
| 14th Ave (Church Ave–37th St) | 360470228001 | 103 | 8 | 82.18 | Observed scored inputs |
| Farragut Rd (E 28th St–E 31st St) | 360470786011 | 102 | 9 | 81.80 | Observed scored inputs |
| Farragut Rd (E 96th St–E 99th St) | 360470974001 | 376 | 10 | 81.52 | Observed scored inputs |

Only Fourth Avenue remains from the current Brooklyn top ten. Current leaders Court Street and Nevins Street move from #1 → #21 and #2 → #29; 51st Street moves #3 → #14. Greater rank turnover is not evidence of a better success predictor.

The proposed leader, Avenue F (Dahill Road–East 3rd Street), has modeled traffic 268.84 pedestrians/hour/segment, observed median household income $115,200 and one mapped nearby café. Its corresponding preference fits are 98.05, 73.27 and 68.55, yielding 87.20/100. It moves #31 → #1 because traffic’s direct share rises from 22.5% to 60%, while the five separate reinforcing inputs lose their combined 37.5%. Income and café weights are unchanged. This is an arithmetic explanation, not a verified storefront opportunity.

The #7 group, represented by 62nd Street, lacks an observed income value. Its income fit is the existing median fallback (50), with 80% observed weighted coverage. The fallback must remain conspicuous; do not describe its substituted raw income as an observation. Across the full 2,106-group percentile population, **328 groups (15.6%) lack observed income**; traffic and café count fields are populated for all groups, which does not establish complete real-world coverage.

| Search anchor | Current eligible groups | Proposed eligible groups | Current top ten retained |
|---|---:|---:|---:|
| Brooklyn | 1785 | 1971 | 1 |
| Downtown Brooklyn | 29 | 30 | 8 |
| Williamsburg | 26 | 26 | 8 |
| Park Slope | 46 | 46 | 6 |
| Sunset Park | 51 | 51 | 6 |
| Bay Ridge | 29 | 32 | 8 |
| Flatbush | 23 | 32 | 5 |

## Weight and direction sensitivity

For Brooklyn weekday/fewer-cafés, all three fixed traffic allocations select the same Avenue F group as #1. Relative to the proposed 60/20/20 top ten, 50/25/25 retains seven and 70/15/15 retains eight. The leading group is stable within this tested range, while the rest of the shortlist remains sensitive to weights. This does not establish 60% as optimal.

Café direction is consequential: the three-factor weekday/clusters score retains eight current leaders, compared with one for weekday/fewer-cafés. Weekend/fewer-cafés retains none; weekend/clusters retains seven. Each retention comparison uses the current default weights under the same day and café direction. The corresponding proposed leaders are North 4th Street (weekday/clusters), East 22nd Street (weekend/fewer) and Court Street (weekend/clusters). Do not summarize these as a direction-independent correction or a universal competition penalty.

## Product recommendation and evidence

Use three adjustable priorities for the first product, with 60/20/20 as the proposed initial profile. Keep nearby café count and direction legible, modeled morning traffic clearly labeled, income uncertainty visible, and commercial rent available as context. Removing separate demand weights is the principal structural improvement. Household/job/transit raw context need not become additional scoring switches.

If implemented, explicitly migrate older profiles and browser-history settings: explain that excluded components and the retail screen have been retired, preserve applicable owner choices under a documented rule, and ensure old saved weights cannot reactivate them. Review missing-income presentation and the same three priorities in both map and Filters controls. None of those runtime changes has been made in this analysis.

This remains an **area-fit ranking**, not a shop-success probability. Prior historical validation did not establish useful survival prediction. No operator, format, time-of-day, rent or margin coefficients are inferred from the stopped pilot, and no further outreach is proposed.

Reproduce with `node scripts/evaluate_three_factor_composite.cjs`. All source functions/data are pinned to staging `8bcd6704087a753a8ffc83e7f46d50d39fa32362`; no live or saved browser state is assumed. The [complete rank ledger](../coordination/evidence/three-factor-composite.json) covers seven anchors × two days × two café directions × six controlled scenarios. Rank rows are `[geoid, currentRankOrNull, proposedRank, currentScoreOrNull, proposedScore]`; a null current rank means newly admitted by retail-screen removal. The script checks distinct groups, population inclusion, fixed no-retail membership, every weighted score, top-ten score-change attribution and independent raw-input empirical-percentile recomputation for every three-factor score, including ties and missing-income fallback. This checks arithmetic and comparison validity, not business outcomes. Source and scope decisions are recorded in the [mission](../coordination/missions/THREE_FACTOR_COMPOSITE.md).

Verification handoff: evaluation completed with all assertions passing; an independent rerun produced a byte-identical ledger. Script syntax check passed. No tracked runtime files changed, no commit/PR was published, and no app or browser settings were modified. This recommendation and its supporting analysis files remain local for Angela’s review.
