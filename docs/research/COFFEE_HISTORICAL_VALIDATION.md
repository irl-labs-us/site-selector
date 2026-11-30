# Historical coffee-location validation and signal audit

## Decision

Do not calibrate or market the composite as a coffee-shop success score. A materially stronger historical test now covers 465 Brooklyn cafe/tea permits over a common 4.85-year interval, including businesses absent from the endpoint. None of the tested historical feature sets improves the main held-out-neighborhood Brier score over a simple prevalence forecast. Source audits also expose administrative status lag and overlapping demand inputs. These findings support a clearer evidence model; they do not establish new production weights.

**The outcome is administrative location persistence, not verified operating survival or profitability.** The source includes a demonstrably already-closed shop at baseline. We therefore have not completed a reliable operating-survival validation. The distinction is central, not a footnote to the results.

## What was tested

The original [November 6, 2020 capture](https://web.archive.org/web/20201106020601id_/https://data.cityofnewyork.us/api/views/43nn-pn8j/rows.csv?accessType=DOWNLOAD) contains city records dated November 5. The [September 13, 2025 capture](https://web.archive.org/web/20250913150157id_/https://data.cityofnewyork.us/api/views/43nn-pn8j/rows.csv?accessType=DOWNLOAD) contains records dated September 12. Follow-up is common to every cohort location: 1,772 days by either pair of dates. The [official dataset documentation](https://data.cityofnewyork.us/Health/DOHMH-New-York-City-Restaurant-Inspection-Results/43nn-pn8j/about_data) describes active administrative records and a rolling inspection window. It does not certify live trading.

We selected all Brooklyn permits with the baseline cuisine label Café/Coffee/Tea, valid coordinates and an actual inspection dated by baseline. The newer Coffee/Tea label is handled as a schema alias, rather than selecting establishments by their later cuisine. Of 473 baseline permits, four lack usable coordinates and four have no valid baseline inspection, leaving 465. No opening cohort or exact opening dates are invented. The cohort includes tea shops, counters and other formats not distinguishable from the administrative category; it is broader than the independent specialty-coffee pilot.

Source rows are deduplicated by permit before proximity calculations. Same-permit, normalized-name and normalized-address agreement defines retention. Name normalization handles accents, punctuation and cosmetic descriptors, such as Variety becoming Variety Coffee Roasters. An apparent same-brand continuation under a different permit is kept separate. Building-number letter variants may generate possible-continuation flags, never an automatic positive. Street addresses can contain multiple units, so another registered business there is not proof of a replacement in the same space. A changed recorded address may be a correction rather than a physical move.

| Administrative outcome | Locations |
|---|---:|
| Same permit, compatible name and same recorded address retained | 229 |
| Original permit absent; another business registered at the street address | 115 |
| Original permit absent; no address evidence in the endpoint | 88 |
| Possible same-brand/address continuation under another permit | 20 |
| Same permit/address with a non-cosmetic name change | 12 |
| Same permit with a different recorded address | 1 |
| Total | 465 |

The 229/465 match fraction is **not a survival rate**, and the 236 unmatched identities are not 236 confirmed closures. Fifty-five cohort permits carry one of the named national-chain labels. The primary pilot-adjacent analysis excludes those, leaving 410 locations and 189 matches. This does not certify that all 410 are independently owned: ownership, franchises and institutional counters are not fully resolved.

The [external archive project](https://github.com/CharlesFainLehman/nyc-cuisine-atlas) led us to the original captures. Its display estimates dates and excludes coffee, so it is not used as the cohort or closure ground truth. We use only its first archived permit-presence dates as a lower bound on documented permit history, with the exact consolidated-source SHA retained. This is not an opening date, minimum same-location tenure or fitted CAMIS-age estimate.

## Preventing look-ahead and selection bias

The protocol was recorded before outcome modeling in `scripts/coffee_history/protocol.json`. Predictors come from baseline business records: surrounding registered cafes and food businesses, cuisine diversity, cafe share, contemporaneous multi-location brand size, national-chain flag, and the lower bound on pre-baseline permit history. Own permits are excluded from proximity counts at 200, 400 and 800 straight-line meters. The primary radius is 400 m, specified before fitting. Permit-history dates after baseline are excluded. We do not use later inspection results, grades or latest identities as baseline predictors.

The current composite cannot be honestly replayed at this baseline. ACS 2020–24, jobs 2023, retail 2026, cafes 2026 and rent 2024 are later observations. NYCWalks was published in 2026 and uses some 2020 population inputs, despite being calibrated against 2018–19 pedestrian counts. Using these as baseline-available predictors would leak future information. The current score is therefore audited for provenance and redundancy separately, not given a misleading historical AUC.

ACS 2014–18 was publicly released in 2019 and would be eligible. Its retrieval was blocked: Census Reporter returned 403; the official Census API redirected to a missing-key page. The two-attempt source limit was respected. **Income and household effects remain unvalidated**, rather than being assigned zero benefit. No credentials were requested or exposed.

## Held-out results

We used fixed, regularized logistic regression, with five baseline-neighborhood folds and all shared normalized brands removed from each training fold. The primary subset spans 45 neighborhoods. Scaling is fitted only on training records. We also tested brand-held-out folds, alternative radii, recent baseline inspections, and identity/address-evidence subsets. No coefficients or hyperparameters were selected for the production composite, and no model was chosen from the results.

Brier score is mean squared probability error; lower is better. AUC measures ordering, with 0.5 representing uninformative ranking. The prevalence forecast has no within-fold ordering, so its pooled AUC is omitted: varying fold prevalences can make that number misleading.

| Historical predictors, primary 410 locations | Held-out AUC | Brier score |
|---|---:|---:|
| Training-fold prevalence only | — | 0.2514 |
| Nearby cafes + food businesses | 0.394 | 0.2561 |
| Activity + documented permit history | 0.398 | 0.2584 |
| Activity + brand/context measures | 0.492 | 0.2556 |
| All available historical measures | 0.473 | 0.2582 |

The full model's Brier difference from prevalence is +0.0069, with a neighborhood-resampled 95% interval from −0.0030 to +0.0195; this does not support an improvement. These bootstrap intervals hold the out-of-fold predictions fixed and do not cover full model-refitting or administrative-label uncertainty. Standard-library arithmetic independently reproduces all primary AUC and Brier values.

At 200 m and 800 m, full-model AUCs are 0.390 and 0.496; neither beats prevalence on Brier score. Brand-only holdout yields 0.539 AUC and Brier 0.2484 versus 0.2495 prevalence, with a paired interval spanning no improvement. Results also fail to improve reliably after removing the 32 ambiguous name/permit continuations, using only addresses with another endpoint registration, or requiring a recent baseline inspection. The address subset is a selected sensitivity population, not independently confirmed closures.

The weak results do not prove the measured factors never matter. They show that these definitions, this COVID-era registry cohort, these models and these outcomes do not support useful held-out prediction. This is a conditional test of already-listed permits, not an opening-cohort study, causal location experiment, or post-pandemic launch forecast.

## Overcounted signals

**1. Much of the demand score repeats context already inside modeled foot traffic.** The primary NYCWalks paper uses homes, jobs, subway entrances, schools, parks and retail amenities to generate trips. It uses 2020 Census homes and 2019 business data; its 2018–19 counts calibrate the model. It is not an independent direct observation at every frontage. See the [City Form Lab source](https://cityform.mit.edu/projects/nycwalks), its linked primary paper (methods, printed pages 8–9), and [MIT's explanation of journey types](https://news.mit.edu/2026/new-model-maps-foot-traffic-new-york-city-0206).

Our traffic 30% plus households 15%, jobs 10%, schools/libraries 10%, subway 5% and retail 10% means 80% of the default budget goes to traffic or context also represented in that model. This is an overlap-risk total, not proof that exactly 80% of the score is duplicated: definitions, dates and spatial aggregation differ. The previous four-component activity family omitted households and schools. Reducing that family to 40% redistributed weight back into those inputs, leaving 73.3% of the total in the broader overlapping set. At a 35% family budget the broader set still has 71.1%. This helps explain why changing only that cap was not a meaningful de-duplication test.

**2. Commercial activity measures are tightly related.** In the historical non-national subset, nearby cafe and food-business counts have Spearman correlation 0.845. More cafes can represent competition and an established market at once. For 0–1, 2–3, 4–6 and 7–21 nearby cafes, match fractions are 51.7%, 47.4%, 35.9% and 49.6% (87, 97, 103 and 123 locations). This is not a clean monotonic relationship. It does not validate either an unconditional competition penalty or a clustering bonus. Current positive/negative cafe preferences should remain explicitly user-controlled.

**3. More measures did not yield a more reliable forecast.** Adding brand/context/history to activity did not produce stable held-out improvement. Equal-percentile scales make heterogeneous signals look commensurate, but do not establish independent predictive evidence. This test supplies no evidence-based replacement weight vector.

## Missing measures and measurement limits

| Candidate gap | What this investigation establishes | Product implication |
|---|---|---|
| Time-of-day and frontage fit | The app uses 8–9 a.m. traffic. The source also models midday and evening; business priorities in the pilot include weekday regulars and later weekend trade. | Match observation windows to intended hours and test the actual entrance. Predictive benefit is not estimated here. |
| Store-level economics and space | No historical asking/paid rent, lease terms, usable seating/area, build-out cost or contribution margin is available. | Keep owner-held economics and usable-space checks as a separate feasibility decision; neighborhood activity cannot answer it. |
| Business format and operator context | Administrative Coffee/Tea spans tea shops, counters and cafes; national-chain records are a different population. Baseline brand/history features did not reliably solve prediction. | Curate the intended format and same-unit/operator history before learning from benchmarks. Do not transfer chain outcomes to an independent-shop location score. |
| Source coverage and uncertainty | Boundary-safe counts still miss some cafes and include changing/stale administrative identities. Census estimates and modeled traffic add their own uncertainty. | Show source, scope, date and unknowns. Low model scores at durable cafes and high scores in activity centers are not demonstrated business outcomes. |
| Actual historical operating outcomes | Archive presence lags closures and permits can change without a closure. | Resolve real closure dates and continued operation independently before survival calibration. Missing records stay unknown. |

These are measurement priorities and hypotheses, not demonstrated causal drivers or an instruction to add more weighted components.

## External outcome checks

The purposive edge-case audit is stored in `adjudication-examples.json`; it is not a random estimate of label accuracy.

- **Gimme Coffee, 495 Lorimer:** [Eater's April 7, 2020 report](https://ny.eater.com/2020/4/7/21212502/gimme-coffee-nyc-closing-coronavirus) documents permanent closure before the November baseline, yet the permit remains in that export. This directly invalidates treating every baseline record as a physically operating shop.
- **Upright Coffee, 860 Manhattan:** a [contemporaneous report](https://greenpointers.com/2025/06/06/greenpoints-upright-coffee-closing-this-month/) gives June 19, 2025 as its last day, within follow-up. The search index was readable; the full article fetch returned 403. This corroborates one real cessation, not all absence labels.
- **Cafe Regular:** [its operator site](https://www.caferegular.com/) lists 318A Eleventh Street while endpoint city records list another DBA at 318. Unit identity, site freshness and continuity remain unresolved. We do not force an operating-survival label.
- **Variety:** cosmetic DBA expansion at an unchanged permit/address must not create a death. **Little Zelda:** a new-permit same-name/address record must remain a possible continuation rather than an automatic closure.

The next valid operating-survival study requires a contemporaneously verified opening/operating cohort, independently adjudicated same-unit outcomes and ownership/name changes, predictors available before the start, and a held-out period plus neighborhood/brand validation. The archived register materially improves coverage beyond the earlier ten survivors, but does not by itself supply those operating labels.

## Reproduction and handoff

Run `python3 scripts/coffee_history/fetch_snapshots.py`, then `python3 scripts/coffee_history/analyze.py`. Original downloads remain temporary; the repository stores compressed minimal city identity/location projections and inspection-date summaries, exact archive URLs, capture/record dates and raw-response SHA-256 hashes. No phone or violation narratives are retained. The first-presence source is pinned to archive-project commit 20db98e6d2a1b2699b7a42c2e90df2edaed154e5 and file SHA-256 296143a070f5dffce509d8219031c3b55b9dc0ea66c96a9d7b5a502268c4c14a; no simulated opening/closure dates or code from that project are executed.

The primary cohort, frozen protocol, out-of-fold predictions, fold counts, all sensitivity results and environment versions are retained under `docs/coordination/evidence/coffee-history/` and `scripts/coffee_history/`. Seven ingestion/matching fixtures, including regeneration with an absent temporary cache, and no-geography/no-brand-leak assertions protect the main transformations. Installed SciPy/NumPy versions emit a compatibility warning; no dependency changes were made, and independent standard-library metric calculations match. Numerical checks cannot repair outcome misclassification.

Recommendation to Angela: retain the cross-boundary competition correction, keep weights uncalibrated and user-controlled, and treat the broader demand family as potentially overlapping. Prioritize a small externally adjudicated operating cohort and owner-specific economic/time/frontage checks before adopting a survival-calibrated score. No production scoring, UI, model-default, merge or deployment change is made by this research.
