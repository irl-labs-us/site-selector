# Site Selector Lightweight Mission — Autofit validation plan for independent cafés

Status: **D1–D5 decided by Angela, December 4, 2026; Phase 1 completed within its limits (see "Phase 1 completed run").** No Google sources or field visits have been used. Phase 2, Phase 3, Google sources and field visits each need a separate decision.

## Outcome and non-goals

- **Strategy reference:** Site Selector Strategy Constitution v1.0.
- **Objective:** Decide whether Prior Labs Autofit can be used on the independent-café presence target without changing the validation design, and set out the next data collection and feature sequence toward a composite location score for Long Shadow.
- **Required outcome (this deliverable):** (1) Autofit-compatible validation plan, (2) bounded call budget, (3) sample-expansion design, (4) prioritized feature definitions.
- **Priority rationale:** On 15 eligible cases (8 positive, 7 negative), the latest TabPFN run was level with the training-prevalence baseline (same-14 Brier 0.2982 with Argyle, 0.2936 without; prevalence 0.2985/0.2953). More automated feature search on this sample would mostly fit noise. The largest gain is from more labelled stretches and better-defined features. Autofit is worth adopting only if it reproduces the frozen folds and its calls can be bounded.
- **Target meaning:** Presence of an independent café on the stretch is a preliminary suitability proxy. It does not measure profitability or future business success.
- **Non-goals:** No unrestricted Autofit search, composite weights, frontage revision, income/311 extraction or new labels in this phase.

## 1. Autofit inspection (completed offline, December 4, 2026)

| Item | Finding |
| --- | --- |
| Installed version | `autofit` 0.1.1 plugin from the `priorlabs` marketplace, under `~/.claude/plugins/cache/priorlabs/autofit/0.1.1`. `core/evaluate.py` sha256 `8d21ee91…855b`. |
| Runtime environment | Provisioned December 4, 2026: the plugin installed its own uv-managed environment (`autofit`/`autofit-python` on PATH; installed `autofit/core/evaluate.py` sha256 `8d21ee91…855b`, identical to the source checked below). TabPFN sign-in completed; `/af doctor` all ok. The existing `experiments/tabpfn/.venv` and all prior artifacts stay unchanged. The fold check below imported only two pure functions from Autofit's source, using the existing venv read-only. |
| Model | TabPFN-4, `model_path="v4_default"`, `n_estimators=4` (both fixed). The prior experiments used **v3.5_default**, also with 4 estimators. A plain Autofit baseline therefore changes the model version. |
| Folds | A `fold` column (any capitalisation) gives predefined splits: validation = rows equal to that value, training = all other rows. Negative values only train. Repeats are disabled. Fold IDs are used as given, not re-indexed. The column is dropped before every fit and prediction, and the CV settings are locked at the baseline. |
| Fitting inside folds | Each fold clones the whole sklearn pipeline and fits it on that fold's training rows only. Autofit refuses steps whose outputs depend on which validation rows are transformed together. |
| Scoring | One score from the pooled out-of-fold predictions over all validated rows (one repeat). Out-of-fold probabilities and row indices are saved per experiment, so other metrics can be recomputed offline. |
| Metric | No built-in Brier score. Built-in metrics are log loss, ROC AUC, accuracy and others. Brier needs a locked metric file (`brier_metric.py`, drafted). |
| Extra calls the user does not request | (a) **Portfolio runs** (3 preset TabPFN setups after the baseline) apply only when the budget is ≥8 *and* review mode is off. Review mode turns them off. (b) **Ensemble** blending uses saved out-of-fold predictions only and makes no API calls. (c) **Final model**: one fit on all rows per ensemble member. (d) **Retries**: up to 15 automatic retries on HTTP 429/500/529, 2 on expired upload URLs, and a fallback from one server CV job to fold-by-fold calls if that job fails. These retries conflict with the earlier no-automatic-retry rule (decision D3). |
| Data sent | The TabPFN API receives the numeric training rows and labels. Autofit's agent runs in a separate local Claude Code instance, reads the CSV and context, and is billed to Angela's Claude account. |

## 2. Validation plan

### 2.1 Fold adapter (validated offline)

Files are in `experiments/tabpfn/autofit-adapter-v1/`:

- `cafe_independent_with_argyle_folds.csv`: 15 rows, 13 features, `independent_cafe`, `fold`.
- `cafe_independent_without_argyle_folds.csv`: 14 rows.
- `row-map-*.csv`: row index → `stretch_id`/fold. **Never passed to Autofit.** These maps join per-case probabilities back to stretches.
- `verify_autofit_folds.py` → `fold-verification.json`. It runs Autofit's own `_extract_fold_column` and `_predefined_fold_splits` on the CSVs as Autofit reloads them and compares the result with `google-review/spatial-holdout-plan.json`, restricted to eligible cases.

| Variant | Rows | Pos/Neg | Folds Autofit produces | Empty, omitted | Exact match | Every train set has both classes |
| --- | --- | --- | --- | --- | --- | --- |
| With Argyle | 15 | 8/7 | 1,2,3,5,6,7,8,9,10 (sizes 1,4,3,2,1,1,1,1,1) | 4 | yes | yes |
| Without Argyle | 14 | 8/6 | 1,2,3,5,6,7,8,10 | 4, 9 | yes | yes |

The model CSVs contain only the 13 frozen numeric inputs, the label and `fold`. IDs, coordinates, street and business names, label-review notes and evidence status are excluded. The fold column is stripped by Autofit before every model call. The check confirms the remaining model columns are exactly the 13 inputs.

**Rerun gate:** before any approved session, rerun `verify_autofit_folds.py` in the provisioned Autofit environment, using its installed `evaluate.py`. Proceed only if the hash and the exact match hold. Any later Autofit upgrade requires the same check.

**Rerun gate result (December 4, 2026, offline, no API calls):** passed. Run with `autofit-python -I` against the installed `evaluate.py` (same sha256), writing to a scratch directory so the committed adapter files were untouched. Both variants matched exactly (folds and omitted folds as in the table above; every row validated once; every train set has both classes), and the regenerated CSVs were byte-identical to the adapter's (same sha256). `brier_metric.py` passed Autofit's `check_custom_metric` on the with-Argyle CSV: perfect predictions 0.0001, constant class-share guess 0.2489 (lower is better).

### 2.2 Metric (decision D1)

- **Primary, locked before experiments:** Brier score on pooled out-of-fold probabilities, lower is better, using `brier_metric.py` with label 1 = independent café. Sanity check: perfect predictions score 0.0, constant 0.5 scores 0.25.
- **Diagnostics, computed offline from saved out-of-fold probabilities:** log loss (clipped as in the prior runs), balanced accuracy and the confusion matrix at threshold 0.5, and per-case probabilities.
- No post-processing step (threshold or temperature): on 14–15 rows it would be tuned on the same rows it is scored on.

### 2.3 Same-14 comparison and Argyle

Autofit's own score for the with-Argyle session covers 15 rows, so it is **not comparable** with the without-Argyle session's 14-row score. The comparison adapter (extending `compare_independent_cafe_roads.py`) will:

1. Read each session's baseline out-of-fold probabilities and row indices.
2. Map rows to stretches through `row-map-*.csv`.
3. Score both variants on the same 14 non-Argyle cases.
4. Report Argyle's own held-out probability, from fold 9 of the with-Argyle session, separately.

### 2.4 Separating model version from features

The current 13 inputs, folds and labels stay unchanged. Comparisons are made in this order:

1. **Prior v3.5 run** (existing outputs, no new calls).
2. **Autofit baseline, v4**: plain TabPFN on the same CSV and folds. The difference between 1 and 2 is the **model-version effect** only.
3. **Feature experiments**, compared only against step 2, never against step 1.

The local prevalence, majority and fold-fitted logistic baselines are rerun offline on the adapter CSVs for each step.

### 2.5 Leakage rules carried into the Autofit agent context

- Learned transforms and aggregations go inside the pipeline (fit on training folds only).
- No café-derived fields from the focal stretch: no café counts, café-inspection records or chain/independent flags. Complementary-business counts must exclude all cafés (see feature group 5, complementary businesses).
- No new columns are joined from outside the CSV inside Autofit. New feature groups are prepared, frozen and audited outside Autofit, then supplied as a new CSV version.

## 3. Proposed bounded budget (decision D2)

Call unit: one fold fit and one fold prediction. A server CV job counts as all of its folds.

**Phase 1 — Autofit baselines only (authorized by Angela, December 4, 2026; D2, D3 option A)**

| Item | Fits | Predictions |
| --- | --- | --- |
| Session W (with Argyle), `max_iterations=1`, review mode on | 9 | 9 |
| Session O (without Argyle), `max_iterations=1`, review mode on | 8 | 8 |
| Final full-data model per session (1 member each) | 2 | 0 |
| **Nominal total** | **19** | **17** |

- No portfolio runs (review mode on), and no agent experiments (budget = baseline only). The Autofit agent should not start; this is confirmed via session status. The ensemble makes no calls.
- **Hard stop:** 25 elapsed minutes. Stop the sessions if either one reports more than its nominal fold count, if any fallback or retry appears in the log, or on any TabPFN usage limit. No restart without a new decision.
- **Retry exposure:** Autofit 0.1.1 has no setting to turn off its retries. The worst case is bounded only by those retries and the server-CV fallback (up to roughly 2× the folds per experiment before retries). Angela chose (D3) to accept this exposure for Phase 1 with the monitoring stop above, so the baseline lives in the Autofit sessions that Phase 2 continues. Code check of the installed 0.1.1: `_MAX_RETRIES = 15` and `_MAX_EXPIRED_RETRIES = 2` in `core/models.py`; portfolio runs require `max_iterations >= 8` (`_PORTFOLIO_MIN_ITERATIONS` in `core/prompt.py`), so `max_iterations=1` runs none.

**Phase 2 — one feature group per approved experiment (later, separate approval).** Per group: one approved experiment in each of sessions W and O = 17 fits + 17 predictions, plus ≤2 final fits. A cap of 3 groups gives ≤57 fits / 51 predictions, plus Autofit agent usage on Angela's Claude account. Review mode stays on; each experiment is approved individually. The ensemble is set to single best (`single`), so no extra final-model fits accumulate.

**Phase 3 — expanded sample.** Re-plan after collection. The fold count rises to roughly 10–12 spatial groups, and calls scale with folds, not rows.

## 4. Sample-expansion design (first collection round, 100–200 stretches)

This is a practical first round, not a sample-size calculation. All rules are frozen in a sampling manifest (with hashes) **before** any new labels or outcomes are viewed.

1. **Sampling frame.** All Brooklyn street stretches between consecutive intersections (LION segments merged to intersection-to-intersection) that are commercially plausible. Proposed rule: ≥1 ground-floor parcel on either side with a store-class or mixed residential-with-store building class, or a registered storefront. The rule uses parcel/use data only, never café data. Highways, ramps and service roads are excluded.
2. **Strata.** Community district crossed with a commercial-intensity tercile (count of store-capable parcels on the stretch). Sampling within strata is by random seed. This includes commercially plausible stretches without independent cafés by design, with no outcome-based balancing.
3. **Clusters.** Corridors are named streets within a community district. Sample 1–3 stretches per corridor to limit near-duplicate neighbours.
4. **Untouched final validation.** Before labelling, randomly reserve ~25% of *corridors* (not stretches) from the new frame, sealed by seed and hash, and exclude them from the 2 km/block-group components of every development fold. The existing 17 stretches are development data only.
5. **Development folds.** Use the same frozen rule (connected components: <2 km midpoint or shared block group). If components become too large to give ≥8 folds, fall back to a pre-registered community-district grouping. The grouping is chosen before any outcome is seen.
6. **Labelling protocol.** Apply the same accepted definition (locally owned multi-location groups count; national chains and franchises excluded). Outcomes are positive, negative or unknown; a stretch with only a chain stays unknown, never negative. Sources are open data first (DOHMH inspections as a candidate list, business websites, storefront registry). Any Google or field verification needs separate authorization. Each label records its evidence strength, and the strength of negative-label evidence is analysed as a sensitivity check.
7. **Target size.** About 150 stretches, about 110 for development and 40 reserved. The design accepts 100–200 depending on labelling throughput. Stop rules: labelling-time cap per stretch, and prevalence monitored only as a count, never used to re-sample.

## 5. Prioritized feature definitions

Order accepted by Angela, December 4, 2026, changed from the proposal (old priorities 2, 5, 3, 4, 6, 1, then 311). Each group is defined in advance with a fixed catchment and source vintage. Groups are tested **one at a time** on a frozen core, against prevalence, a fold-fitted L2 logistic regression (fixed C, standardised in-fold) and the plain Autofit baseline.

| Priority | Group | Proposed definition (stretch-level) | Source candidates | Known limitations |
| --- | --- | --- | --- | --- |
| 1 | Pedestrian activity by time of day | Pedestrian volume index for weekday AM / midday / PM and weekend midday. Missing or modelled values are flagged. | DOT pedestrian counts (sparse), existing traffic-context fields, licensed mobility data only if approved | Count locations are sparse. The existing `*TrafficContext` fields need documentation of what they measure. |
| 2 | Household income with uncertainty (Phase 4 departed from this definition; see the correction section) | Catchment income-bin counts (B19001) → derived median, with an MOE-based interval kept as a feature or as a sensitivity check | ACS 5-year | Seven MOEs exceed half the estimate. There is a $250k top-code. Avenue S has no estimate. Never average block-group medians. |
| 3 | Households and workers in walking catchments | Households and jobs within a 400 m and 800 m network walk of the stretch, the same for every case | ACS (block group, area-weighted), LEHD LODES WAC | Areal weighting error. LODES vintage lag. |
| 4 | Route position | Number of shortest walking paths from residential blocks to subway entrances, park entrances and schools that use the stretch (catchment-limited betweenness). Network distance to the nearest subway entrance. | LION network, MTA entrances, Parks properties | Sensitive to network cleaning. Choose the catchment radius before fitting. |
| 5 | Complementary businesses (not cafés) | Counts within 400 m, and on the stretch, of restaurants, bakeries, grocers and fitness/personal services, **excluding all coffee/tea and café establishments** | DOHMH inspections (cuisine filter), DCWP licences | Any café leakage contaminates the target. Categories are frozen before fitting. |
| 6 | Ground-floor storefront capacity | Store-capable frontage length per side ÷ street-edge length excluding intersection openings. Count of ground-floor commercial units. Share vacant. Use classes kept separate (store/retail; residential-with-store; office/bank; auto/industrial; unknown). | MapPLUTO (bldg class, RetailArea), DOF storefront registry, building footprints | Per the frontage audit, RetailArea is floor area, not frontage, and zero may mean unavailable. The current frontage proxy is unrevised; the audit's revision must be implemented and applied to all stretches before this group is tested. |
| Lower | 311 conditions | Sidewalk-condition and street-cleanliness requests per 100 m over one fixed prior year. Café, restaurant and noise categories excluded. | NYC 311 | Reflects reporting behaviour. Not yet extracted. |

**Compact score check (after expansion only).** Build one standardised summary per group, then fit a fold-fitted logistic model on ≤6 group summaries. Proceed to composite weights only if its out-of-fold Brier on development folds is not worse than the best full model's by more than a margin Angela pre-specifies, *and* the result holds on the untouched reserve. Weights are reported with fold-to-fold variation, not as point values.

## Human authority and open decisions

- **Accountable human / acceptance owner:** Angela Orthmeyer.
- **D1:** Lock Brier as the primary metric, with diagnostics as in §2.2 — *accepted by Angela, December 4, 2026 (chat answer to the metric question)*.
- **D2:** Authorize Phase 1 (19 fits / 17 predictions, 25 minutes, Autofit v4 baselines) — *accepted by Angela, December 4, 2026 (chat). Start awaits her go-ahead.*
- **D3:** Accept Autofit's built-in retries and fallback with a monitoring stop, or run the v4 baseline through the existing bounded runner — *accepted by Angela, December 4, 2026 (chat): option A, Autofit with the monitoring stop in §3. One-time exception to the earlier no-automatic-retry rule, for Phase 1 only.*
- **D4:** Approve the sampling frame rule, strata and 25% corridor reserve before any new labelling — *accepted as proposed by Angela, December 4, 2026 (chat)*. *Amended by Angela, December 4, 2026: street base is the existing Census two-intersection stretches instead of LION. Step 1 done: see `CAFE_SAMPLE_EXPANSION_V1.md`.*
- **D5:** Feature priority order and definitions (§5) — *accepted with change by Angela, December 4, 2026 (chat): order pedestrian activity, household income, households and workers, route position, complementary businesses, storefront capacity, then 311; definitions as proposed.* *Amended by Angela, December 4, 2026: pedestrian activity uses MIT City Form Lab NYCWalks modelled estimates (weekday/weekend AM/MD/PM), not DOT counts.*

## Risk and handoff

- **Risk:** Low for this planning phase (offline only). Phase 1 sends 14–15 rows of numeric features to the TabPFN API, the same as prior runs. Autofit's agent uses Angela's Claude account.
- **Stop condition:** Any start of a session, model call or new source requires an explicit decision recorded here.
- **Handoff:** D1–D5 decided. Fold-check rerun gate passed (§2.1). Phase 1 completed (below); results go to Angela for interpretation. Any Phase 2 experiment needs a separate decision.

## Phase 1 completed run

- **Go-ahead:** Angela, December 4, 2026 (chat, "start phase 1"), after confirming the exact setup (two sessions, metric file, `fold` column, `max_iterations=1`, review on, context text).
- **Sessions:** W `6aadce` (with Argyle, 15 rows) and O `62b127` (without Argyle, 14 rows), Autofit 0.1.1, `metric_file` `brier_metric.py`, `use_portfolio: false`, approval on, audience expert. Started 15:50:47 UTC; both finished by 15:51:17 UTC (`stop_reason: budget`), inside the 25-minute stop.
- **Calls:** one server CV job per session (W 9 folds, 8.4 s; O 8 folds, 5.1 s) plus the final full-data model. No retry, fallback or usage-limit line in either log. TabPFN tokens used: 204,000 (4,830,000 → 4,626,000), equal to Autofit's own estimate (108,000 + 96,000). Individual fits and predictions cannot be counted from the client side; the token total is consistent with no extra calls. Autofit agent never started (agent spend $0.00); no experiment pending.
- **Model:** `v4_default`, 4 estimators, `random_state` 0, temperature 1.0. Folds used exactly as given (W 1,2,3,5–10; O 1,2,3,5–8,10).
- **Autofit's own scores:** W Brier 0.2979 (15 rows), O 0.3051 (14 rows); not comparable with each other. Recomputed offline with identical results.

**Same-14 comparison** (offline, `experiments/tabpfn/compare_autofit_phase1_v4.py` → `dataset/cafe-presence/autofit-phase1-v4/comparison.json`, sha256 `7c4ddb90…a669`; rerun reproduces it):

| Model | Variant | Brier | Log loss | Bal. acc. | Correct |
| --- | --- | ---: | ---: | ---: | ---: |
| v3.5 (prior run) | with Argyle | 0.2982 | 0.7927 | 0.292 | 4/14 |
| v4 (Autofit baseline) | with Argyle | 0.2978 | 0.7982 | 0.417 | 6/14 |
| v3.5 (prior run) | without Argyle | 0.2936 | 0.7836 | 0.250 | 4/14 |
| v4 (Autofit baseline) | without Argyle | 0.3051 | 0.8190 | 0.333 | 5/14 |
| Training prevalence (prior) | with / without | 0.2985 / 0.2953 | 0.7909 / 0.7853 | 0.208 / 0.312 | 3 / 5 |
| Fold-fitted logistic (prior) | with / without | 0.2563 / 0.2956 | 0.7430 / 0.8229 | 0.562 / 0.500 | 8 / 7 |

- v4 confusion matrices (actual rows, predicted columns, 0 then 1): with Argyle [[2,4],[4,4]]; without Argyle [[1,5],[4,4]]. Threshold 0.5.
- Argyle's own held-out probability: v4 0.5467, v3.5 0.5826 (accepted label 0).
- Per §2.4, the v3.5 → v4 rows are the model-version effect only (inputs, labels and folds unchanged). Later feature experiments are compared only with the v4 rows. Interpretation is Angela's.
- **Artifacts** in `dataset/cafe-presence/autofit-phase1-v4/`: `comparison.json` (metrics and per-case probabilities for all four model/variant pairs), each session's baseline `result.json` and `host.log`, and Autofit's report and live pages under `reports/` (moved from the main checkout, where Autofit wrote them). Session folders remain under `~/.autofit/sessions/`. Nothing committed.


## Phase 2 — expanded development set (authorized December 4, 2026)

- **Authority (Angela, chat):** go ahead with the next steps. Core = 8 context inputs; the MIT pedestrian group **replaces** the two Census traffic proxies (rather than being added alongside); no buffer around reserve corridors; Phase 2 authorized with the same stop rules (≤24 fits / ≤22 predictions, 25-minute stop, review on, no agent experiments, Autofit retries accepted with monitoring stop for this phase); preparation cap 45 minutes from 17:09:14 UTC.
- **Cases:** 110 resolved development cases: 95 new (8 positive, 87 negative) plus the 15 existing (8/7). Unknowns and the sealed reserve are excluded. Prevalence 16/110.
- **Inputs:** set A (core): `weekdayTrafficContext, weekendTrafficContext, householdDensityContext, jobsDensityContext, destinationsDensityContext, transitWalkMinutesContext, retailProperties400m, length_m`. Set B (MIT replaces traffic): the six non-traffic core inputs plus `mit_predwkdyAM/MD/PM, mit_predwkndAM/MD/PM`. No IDs, coordinates, names or label fields.
- **Pre-registered folds (written before any model or baseline is run):** (1) D4 #5 primary rule: connected components linking cases with midpoints < 2 km apart or a shared Census source block group. (2) If that gives fewer than 8 groups, use the pre-registered fallback: community district, merged with any CD sharing a source block group, then `StratifiedGroupKFold(n_splits=10, shuffle=True, random_state=20261204)` over those groups. Folds are fixed for both input sets.
- **Comparison:** Brier (primary), log loss, balanced accuracy, confusion matrix, per-case probabilities, on the same 110 cases; local training-prevalence and fold-fitted L2 logistic (C=1, standardised in fold) baselines for both sets.

### Phase 2 completed run

- **Preparation** (`experiments/tabpfn/build_phase2_inputs.py` → `dataset/cafe-presence/phase2-expanded-v1/`): the 2 km / shared-block-group rule linked all 110 cases into **1 component**, so the pre-registered fallback was used: CD groups (merged where a block group is shared) in `StratifiedGroupKFold(10, seed 20261204)`. Fold sizes 5–17; positives per fold 0–5; every training set has both classes; no CD group or shared block group is split across folds. CDs for the three out-of-frame existing cases come from the nearest frame stretch. Autofit's own fold functions (installed `evaluate.py`, same sha256) reproduced all 10 folds exactly for both sets (`autofit-fold-check.json`); the Brier metric passed `check_custom_metric`.
- **Sessions:** A `f7ec89` (8 context inputs), B `ef89e9` (6 context + 6 MIT), Autofit 0.1.1, `v4_default`, `max_iterations=1`, review on, `use_portfolio: false`. Started about 17:11:10 UTC and finished by 17:11:44 UTC (`stop_reason: budget`). One 10-fold server CV job each (6.4 s and 6.2 s). No retry, fallback or limit line in either log. TabPFN tokens used 240,000 (4,626,000 → 4,386,000), equal to Autofit's estimate (2 × 120,000). No experiment was written and none is pending. Each session shows a small amount of Claude use (`llm_cost_usd` about 0.01 at API prices, counted against Angela's plan); its source was not determined (in Phase 1 it was 0).
- **Results** (offline, `compare_phase2.py` → `comparison.json`; same 110 cases and folds):

| Model | Brier | Log loss | Bal. acc. | Correct | Confusion (actual rows) | Mean p, positives / negatives |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| TabPFN-4, set A (8 context) | 0.1101 | 0.3606 | 0.500 | 94/110 | [[94,0],[16,0]] | 0.229 / 0.124 |
| TabPFN-4, set B (6 context + MIT) | 0.1138 | 0.3556 | 0.515 | 92/110 | [[91,3],[15,1]] | 0.238 / 0.124 |
| Logistic, set A | 0.1063 | 0.3616 | 0.588 | 96/110 | [[93,1],[13,3]] | 0.296 / 0.117 |
| Logistic, set B | 0.1119 | 0.3691 | 0.552 | 94/110 | [[92,2],[14,2]] | 0.266 / 0.108 |
| Training prevalence | 0.1281 | 0.4304 | 0.500 | 94/110 | [[94,0],[16,0]] | 0.131 / 0.145 |

- Prevalence is 16/110, so always predicting the base rate in each fold gives the 0.1281 reference. Threshold metrics at 0.5 are shown for continuity, but with 15% prevalence almost every model predicts 0 for most rows.
- **Artifacts:** `phase2_set{A,B}_folds.csv`, `row-map.csv`, `phase2-prep.json`, `autofit-fold-check.json`, `comparison.json`, each set's baseline `result.json` and `host.log`, and Autofit's pages under `reports/` (moved from the main checkout). Interpretation is Angela's. Nothing committed.

### Alongside test (authorized by Angela, December 4, 2026)

- **Set C** = 8 core context + 6 MIT (14 inputs), same 110 cases and 10 folds. Session `5f2b0c`, started about 17:21 UTC, one 10-fold server job (6.0 s). No retry, fallback or limit line. TabPFN tokens used 120,000 (4,386,000 → 4,266,000), equal to the estimate. No experiment written. The local logistic baseline for C was computed before the call.
- **Results:** TabPFN C Brier 0.1123, AUC 0.783 (A: 0.1101 / 0.766; B: 0.1138 / 0.795). C minus A: +0.0022 Brier (95% case-bootstrap −0.0054 to +0.0104; C better in 4 of 10 folds). C minus B: −0.0015 (−0.0050 to +0.0018; C better in 7 of 10 folds). Logistic C: Brier 0.1137, AUC 0.759. Stored in `phase2-expanded-v1/comparison.json`.

## Phase 3 — round 2 development set (pre-registered before any input file was built)

**Authority:** Angela, December 4, 2026: four Autofit baseline sessions; at most 44 fits / 40 predictions, 25-minute stop, review on, no agent experiments, retries accepted with the monitoring stop.

**Cases:**
- **Random sample (primary evaluation set):** the 110 Phase 2 cases plus 130 resolved round 2 random cases, 240 in all (20 positive). *Corrected after independent review: this set is not all random. It includes the 15 original hand-picked cases (8 positive, 7 negative); the drawn-at-random part is 225 cases (12 positive). See "Correction after independent review" below.*
- **Café-based sample:** 60 resolved cases (49 positive, 11 negative).

**Inputs:**
- **Set A:** the 8 context inputs.
- **Set C:** set A plus the 6 MIT periods.
- **Missing MIT values:** left blank for TabPFN; median-imputed inside each training fold for logistic.

**Sessions:**
- A-without and C-without: the 240 random cases (development set: 225 drawn + 15 original cases; see the correction section).
- A-with and C-with: the 240 random cases (development set: 225 drawn + 15 original cases; see the correction section) plus the 60 café-based cases.

**Folds:**
- **Rule:** the Phase 2 fallback rule, applied to the 240 random cases (development set: 225 drawn + 15 original cases; see the correction section). *As built, the CD-group merge used block groups shared among all 300 cases, café-based rows included; fold assignment itself used the 240 only. No group or block group is split across folds.* Community-district groups are merged where a block group is shared, then split by `StratifiedGroupKFold(10, shuffle=True, random_state=20261205)` on label. The 2 km rule linked everything at 110 cases, so it is not retried.
- **Café-based cases:** each takes the fold of its CD group, so a CD is never in training and test at once. A group with no random case goes to the fold with the fewest rows.

**Metrics:**
- **Primary:** Brier on the 240 random cases (development set: 225 drawn + 15 original cases; see the correction section), computed from each session's out-of-fold predictions.
- **Secondary:** ROC AUC, log loss, and Autofit's own score over all rows. The with-sessions' score includes café rows, so it is labelled secondary.

**Comparisons:**
- A-with vs A-without, and C-with vs C-without: does the café-based sample help?
- C vs A: does MIT help?
- Local baselines: logistic with and without café rows, and training prevalence (random rows only).
- **Reporting:** paired case bootstrap plus fold win counts, with no verdict attached.

## Phase 3 completed run (December 4, 2026)

**Run:**
- **Sessions:** 699120 (A-without), 01c662 (A-with), 067531 (C-without), 870af6 (C-with). Each ran one 10-fold server job (about 6 s) and finished by 17:40:46 UTC.
- **Calls:** no retry, fallback or limit lines in any host log; 40 fold fits, within the cap. TabPFN tokens about 480,000, as estimated.
- **Agent:** no agent experiments.
- **Files:** reports moved to `phase3-round2-v1/reports/`. Results and per-case probabilities are in `phase3-round2-v1/comparison.json`.
- **Prep checks:** `phase3-prep.json` and `autofit-fold-check.json`, with an exact fold match for all four files.

**Folds:** 10 CD-group folds of very unequal size, 5 to 42 random cases each. Positives per fold were 1, 0, 0, 6, 4, 6, 1, 0, 1, 1. No group or shared block group is split across folds.

**Primary metric:** Brier on the 240 random-sample cases (20 positive). *Development set: 225 drawn + 15 original cases; see the correction section.*

| Model | Brier | Log loss | ROC AUC | Mean p pos / neg |
| --- | ---: | ---: | ---: | --- |
| TabPFN A, without café rows | 0.0750 | 0.2643 | 0.733 | 0.126 / 0.080 |
| TabPFN A, with café rows | 0.0983 | 0.3246 | 0.710 | 0.299 / 0.190 |
| TabPFN C, without café rows | 0.0746 | 0.2612 | 0.750 | 0.132 / 0.079 |
| TabPFN C, with café rows | 0.0944 | 0.3110 | 0.745 | 0.293 / 0.171 |
| Logistic A, without / with | 0.0764 / 0.1053 | 0.2639 / 0.3421 | 0.766 / 0.768 | |
| Logistic C, without / with | 0.0778 / 0.0957 | 0.2692 / 0.3177 | 0.758 / 0.768 | |
| Training prevalence (random rows) | 0.0783 | 0.2999 | 0.216 | |

**Paired differences** (first minus second, Brier; 95% case bootstrap over the 240; folds where the first is better):

| Comparison | Difference | 95% interval | Folds first better |
| --- | ---: | --- | --- |
| A-with minus A-without | +0.0234 | +0.0084 to +0.0378 | 2/10 |
| C-with minus C-without | +0.0198 | +0.0049 to +0.0345 | 2/10 |
| C-without minus A-without | −0.0004 | −0.0026 to +0.0018 | 6/10 |
| C-with minus A-with | −0.0040 | −0.0135 to +0.0053 | 4/10 |
| A-without minus prevalence | −0.0033 | −0.0095 to +0.0022 | 7/10 |
| TabPFN A-without minus logistic A-without | −0.0015 | −0.0120 to +0.0085 | 6/10 |

**Secondary:** Autofit's own scores, with café rows included in the with-sessions, were 0.0750, 0.1581, 0.0746 and 0.1506. The café-based rows raise the training share of positives from about 8% to about 23%. The pre-registered design applied no reweighting or recalibration for that.

### Phase 3b — prior correction for the café-based rows (pre-registered before computing; no model calls)

Angela, December 4, 2026: "go ahead with your suggested next steps".

- **Method:** standard prior correction for outcome-based sampling (King and Zeng 2001), applied to the saved out-of-fold probabilities of the with-café sessions (TabPFN A, TabPFN C, logistic A, logistic C).
- **Formula:** for each test fold k, let π_r be the positive share among random-sample training rows (folds ≠ k) and π_t the positive share among all training rows, café-based rows included. Corrected odds = odds(p) × [π_r/(1−π_r)] / [π_t/(1−π_t)].
- **Scoring:** Brier, log loss and AUC on the same 240 random cases (development set: 225 drawn + 15 original cases; see the correction section), compared with the without-café sessions using the same paired bootstrap and fold counts. AUC cannot change, because the correction is monotone within a fold; it is reported anyway.

**Phase 3b result (240 random cases (development set: 225 drawn + 15 original cases; see the correction section)):**

| With-café model, prior-corrected | Brier | Log loss | AUC | Minus without-café (95% interval; folds corrected better) |
| --- | ---: | ---: | ---: | --- |
| TabPFN A | 0.0758 | 0.2682 | 0.707 | +0.0008 (−0.0021 to +0.0039; 6/10) |
| TabPFN C | 0.0759 | 0.2676 | 0.738 | +0.0013 (−0.0035 to +0.0059; 5/10) |
| Logistic A | 0.0764 | 0.2639 | 0.760 | −0.0000 (−0.0099 to +0.0093; 6/10) |
| Logistic C | 0.0754 | 0.2625 | 0.760 | −0.0024 (−0.0144 to +0.0098; 6/10) |

Pooled AUC moves slightly because each fold gets its own correction factor. Stored under `prior_correction` in `phase3-round2-v1/comparison.json`.

## Phase 4 — household income (D5 group 2; pre-registered before the input file was built)

Angela, December 4, 2026: "go ahead with your suggested next steps". Café-based rows stay out of training.

- **Source:** ACS 2020–24 5-year block-group estimates already in the repo (`prototype/discovery-data.js`, built by `scripts/build_discovery_evidence.py` from Census Reporter, tables B19013 and B19001). No new download.
- **Inputs:**
  - `incomeMedianHH`: B19013 median household income, averaged over the stretch's `source_group_ids` block groups, ignoring suppressed values.
  - `incomeShare100k`: share of households at $100k or more (B19001 cols 14–17), averaged the same way.
  - A stretch with no valid block-group value is left blank. Logistic median-imputes inside each training fold.
- **Set AI:** set A plus the 2 income inputs (10 inputs), on the same 240 random cases (development set: 225 drawn + 15 original cases; see the correction section) and the same Phase 3 folds.
- **Run:** 1 Autofit baseline session with the same stop rules (at most 11 fits / 10 predictions, 15 minutes, review on, no agent experiments). Plus local logistic AI.
- **Primary comparison:** AI vs A-without, Brier on the 240 cases, with paired bootstrap and fold counts.

## Phase 4 completed run (December 4, 2026)

**Run:**
- Session `a6d1d2`: one 10-fold server job (6.5 s), no retry, fallback or limit line, about 120,000 tokens, no agent experiments.
- Report moved to `phase4-income-v1/reports/`; results in `phase4-income-v1/comparison.json`.
- Inputs: 16 of 240 stretches have no valid block-group median income. Median of the income input: $136,711 on café stretches, $83,266 on the others.

**Results (240 random cases (development set: 225 drawn + 15 original cases; see the correction section), 20 positive):**

| Model | Brier | Log loss | ROC AUC | Mean p pos / neg |
| --- | ---: | ---: | ---: | --- |
| TabPFN AI (A + income) | 0.0680 | 0.2294 | 0.837 | 0.193 / 0.074 |
| TabPFN A | 0.0750 | 0.2643 | 0.733 | 0.126 / 0.080 |
| Logistic AI | 0.0763 | 0.2707 | 0.819 | 0.292 / 0.081 |
| Logistic A | 0.0764 | 0.2639 | 0.766 | 0.193 / 0.083 |
| Training prevalence | 0.0783 | 0.2999 | — | |

**Paired differences** (Brier, 95% case bootstrap, folds where the first is better; AUC difference with 95% bootstrap):

| Comparison | Brier difference | Folds first better | AUC difference |
| --- | --- | --- | --- |
| TabPFN AI minus TabPFN A | −0.0070 (−0.0139 to −0.0005) | 7/10 | +0.104 (+0.032 to +0.175) |
| Logistic AI minus logistic A | −0.0001 (−0.0134 to +0.0139) | 6/10 | +0.054 (−0.024 to +0.128) |
| TabPFN AI minus prevalence | −0.0103 (−0.0212 to −0.0003) | 7/10 | |
| TabPFN AI minus logistic AI | −0.0083 (−0.0241 to +0.0061) | 7/10 | +0.018 (−0.038 to +0.083) |

These are development scores. The bootstrap treats cases as independent, and the sealed reserve is untouched.

## Correction after independent review (December 4, 2026)

An independent read-only review of PR #54 (head b6973a0) blocked it, and its main finding is correct. The "random-sample" evaluation set in Phases 3, 3b and 4 includes the **15 original hand-picked cases** (8 positive, 7 negative). Only **225 cases (12 positive, 5.3%)** were drawn at random from the frame. The Phase 2 set of 110 likewise holds 95 drawn cases (8 positive) plus the same 15.

`experiments/tabpfn/compare_phases_2_4.py` now reproduces every comparison from the saved per-case probabilities, on both sets. The bootstrap is numpy `default_rng(0)` with 5,000 case resamples within the evaluation set. Results are in `dataset/cafe-presence/comparisons-v2.json`. Earlier tables stay as they were, read as "development set including the 15 original cases".

**Drawn-only results (Brier; paired difference with 95% bootstrap; folds where the first is better):**

| Phase | Comparison | Drawn only | As recorded (with the 15) |
| --- | --- | --- | --- |
| 2 (95 / 110) | TabPFN A minus prevalence | −0.0036 (−0.0229 to +0.0131), 7/10 | −0.0180 (−0.0379 to −0.0005) |
| 2 | TabPFN B minus A (MIT swap) | +0.0043 (−0.0046 to +0.0134), 4/10 | +0.0037 |
| 3 (225 / 240) | TabPFN A-with minus A-without | +0.0329 (+0.0198 to +0.0454), 1/10 | +0.0234 |
| 3 | TabPFN C-without minus A-without (MIT added) | −0.0002 (−0.0021 to +0.0015), 4/10 | −0.0004 |
| 3 | TabPFN A-without minus prevalence | +0.0014 (−0.0044 to +0.0068), 6/10 | −0.0033 |
| 3b | TabPFN A-with prior-corrected minus A-without | −0.0014 (−0.0052 to +0.0030), 6/10 | +0.0008 |
| 4 | TabPFN AI minus TabPFN A (income) | −0.0026 (−0.0084 to +0.0030), 6/10 | −0.0070 (−0.0139 to −0.0005) |
| 4 | TabPFN AI minus prevalence | −0.0012 (−0.0107 to +0.0073), 6/10 | −0.0103 |
| 4 | Logistic AI minus logistic A | +0.0048 (−0.0076 to +0.0182), 6/10 | −0.0001 |

**Drawn-only Brier and ROC AUC:**

| Phase | Model | Brier | AUC |
| --- | --- | ---: | ---: |
| 3/4 | Training prevalence | 0.0512 | — |
| 3/4 | TabPFN A | 0.0527 | 0.739 |
| 3/4 | TabPFN C (+MIT) | 0.0524 | 0.759 |
| 3/4 | TabPFN AI (+income) | 0.0501 | 0.812 |
| 3/4 | Logistic AI | 0.0622 | 0.813 |

Notes:
- **Prevalence baseline:** on each drawn set it uses that set's training share, recomputed per fold in Phases 2, 3 and 4 (drawn-only prevalence Brier: Phase 2 0.0781; Phases 3/4 0.0512). A first version of this section reused the 110-case baseline for Phase 2 and reported −0.0080; the re-review caught it. The models were trained with the 15 original cases included.
- **Phase 3b on the drawn set:** the correction uses the drawn-set training share as the target rate. The earlier correction used a share inflated by the 15 original cases.
- **D5 group 2 departure:** Phase 4 averaged ACS B19013 block-group medians (and $100k+ shares). It did not derive a median from B19001 bin counts, as D5 specifies ("never average block-group medians"). Angela decided to rebuild per D5 (decision 1 below); Phase 4b does so.
- **Verifier coverage:** `verify_labelling.py` covers the development pool only. The round 2 and reserve label verifications ran inline; their results are in `labelling-v1/round2/verification.json`.
- **Storefront rule:** the frame assigns a storefront to its nearest *eligible* stretch, not the nearest of all stretches.

## Decisions after the review (Angela, December 4, 2026, chat)

1. **Income:** rebuild per D5. Derive the median from pooled B19001 bin counts over the stretch's block groups, with an MOE-based interval. Rerun one Autofit baseline on the Phase 3 folds under the same stop rules; that run replaces Phase 4 as the income result. Phase 4 stays recorded as an approximation.
2. **Experiment `.gitignore`:** add it to the PR as a scope extension (now PR #55, which replaced #54).
3. **Hard-coded local paths:** replace with an `AUTOFIT_HOME` setting (default `~/.autofit`); store home-relative paths in JSON.
4. **Git governance `startup_failure`:** diagnose read-only and report. Any `.github/` fix goes in a separate high-risk PR.
   - *Result (December 4, 2026):* the workflow file is valid and unchanged. The run page (read by Angela) says: "GitHub restricts `pull_request_target` on public repositories by default. To allow the event trigger, configure an Actions policy." GitHub's docs give December 2, 2026 as the enforcement date. The fix is an Actions policy under Settings → Actions → Policies that allows `pull_request_target`. That is Angela's setting to change; no `.github/` change is needed. Status: diagnosed; fix pending with Angela.
5. **Next:** round 3, about 300 more random development stretches under the frozen protocol, with the same web check. Local work only; no model calls until authorized.

## Phase 4b — household income per D5 (pre-registered before the input file was built)

**Source:** ACS 2020–24 5-year B19001 (household income in 16 bins) for Kings County block groups, from Census Reporter's public bulk endpoint, the same endpoint the repo's `scripts/build_discovery_evidence.py` uses. Saved as `income-d5-v1/sources/acs2024-5yr-B19001-kings-bg.json`, with its hash in the prep file.

**Inputs:**
- **Pooling:** for each stretch, add up bin counts (and combine MOEs as the root sum of squares) over its `source_group_ids` block groups.
- **`incomeMedianD5`:** median derived from the pooled bins by linear interpolation within the bin that holds the 50th percentile. If that is the open $200k+ bin, the value is 200,000 and the stretch is flagged top-coded. Block-group medians are never averaged.
- **`incomeShare100kD5`:** pooled share of households at $100k or more (bins 14–17).
- **Interval (sensitivity only, not a model input):** the ACS approximation. SE(50%) = 1.5 × sqrt(99/N × 50²), with N the pooled households and a design factor of 1.5 (stated assumption). The interval runs from the 50 ± 1.645 × SE percentiles, interpolated the same way. Reported: half-widths, the count of stretches whose half-width exceeds half the median, and the top-coded count.
- **Missing data:** a stretch with no households in its block groups is left blank.

**Set AD:** set A plus the 2 inputs, on the same 240 development rows and Phase 3 folds.

**Run:** one Autofit baseline under the same stop rules (at most 11 fits / 10 predictions, 15 minutes, review on, no agent experiments), plus local logistic AD.

**Metrics (corrected design):**
- **Primary:** Brier on the **225 drawn cases**.
- **Secondary:** the 240-case development set.
- **Comparisons:** AD vs A-without, and AD vs Phase 4 AI, with the `compare_phases_2_4.py` bootstrap and fold counts.

## Phase 4b completed run (December 4, 2026)

**Run:** session `cb4516`, one 10-fold server job (4.2 s), no retry, fallback or limit line, about 120,000 tokens, no agent experiments. Report in `income-d5-v1/reports/`. Scored by `compare_phases_2_4.py` into `comparisons-v2.json`.

**Inputs:**
- 0 missing; 7 stretches top-coded at $200k.
- Correlation with the Phase 4 averaged medians: 0.95.
- Median income: $128,576 on café stretches, $77,414 on the others.
- **Interval sensitivity:** with the pre-registered constant (99/N, design factor 1.5), the median half-width is about $93k. 222 of 240 half-widths exceed half the median, so under the assumed constant the interval is uninformative. A smaller constant would change this: one 5× smaller gives a median half-width near $42.5k against a typical half-median near $40k, and about half the stretches (111 of 240) would still exceed half the median. The 99/N constant should be checked against the ACS 5-year guidance before any later use.
- **Departure from the pre-registration:** the pre-registration said pooling would also combine the published bin MOEs as the root sum of squares. The code reads them but does not use them; the interval comes only from the 99/N approximation. Recorded as a departure, not fixed after results were seen. The interval is not a model input, so no Brier or AUC figure is affected.

**Primary: drawn 225 cases (12 positive).**

| Model | Brier | AUC |
| --- | ---: | ---: |
| TabPFN AD (income per D5) | 0.0507 | 0.785 |
| TabPFN AI (Phase 4, averaged medians) | 0.0501 | 0.812 |
| TabPFN A | 0.0527 | 0.739 |
| Logistic AD | 0.0627 | 0.816 |
| Training prevalence | 0.0512 | — |

**Paired differences on the drawn 225** (Brier, 95% bootstrap, folds where the first is better):
- AD minus A: −0.0020 (−0.0081 to +0.0041), 6/10.
- AD minus prevalence: −0.0006 (−0.0102 to +0.0081), 6/10.
- AD minus AI: +0.0006 (−0.0007 to +0.0023), 4/10.
- Logistic AD minus logistic A: +0.0053 (−0.0073 to +0.0189), 5/10.

**Secondary: 240 development set.**
- AD: 0.0684, AUC 0.823.
- AD minus A: −0.0066 (−0.0137 to +0.0002), 7/10.

Phase 4b is now the income result of record, superseding Phase 4.

## Phase 5 — all drawn cases (pre-registered before the input files were built)

**Authority:** Angela, December 4, 2026 (chat): prepare locally, then show a Start summary. No tokens are spent until she says Start.

**Cases:** every labelled development case drawn at random from the frame:
- the 225 drawn cases from Phases 3–4 (rounds 1–2);
- the 258 labelled round 3 cases (11 positive);
- 483 cases in all, 23 positive.

The 15 original hand-picked cases and the café-based sample are left out of both training and evaluation.

**Folds:** CD groups merged when they share a block group, then `StratifiedGroupKFold(10, shuffle=True, random_state=20261206)`. The folds are new, because the case set is new. Every training split must hold both classes.

**Sets:**
- **A:** the same 8 context inputs.
- **AD:** A plus `incomeMedianD5` and `incomeShare100kD5`, built with the Phase 4b code.

MIT pedestrian inputs are not needed for A or AD, so they are not built for round 3.

**Runs, if Angela says Start:** two Autofit baselines (A and AD) under the usual stop rules: at most 11 fits and 10 predictions each, 15 minutes each, review on, no agent experiments. About 240,000 TabPFN tokens. Local fold-fitted logistic A and AD are fitted first.

**Metrics:**
- **Primary:** Brier on the 483 pooled out-of-fold predictions.
- **Comparisons:** AD minus A, A minus base rate, AD minus base rate, and TabPFN minus logistic for each set.
- **Method:** paired case bootstrap with `default_rng(0)` and 5,000 resamples, plus the number of folds where the first model is better.
- **Base rate:** the training-fold share of positives.
- **Secondary:** AUC and log loss.

No result decides anything by itself; the numbers go to Angela.

## Phase 5 completed run (December 4, 2026)

**Runs:** sessions `35e38e` (A) and `895712` (AD). Each was one 10-fold server job (6.9 s and 7.4 s), with no retry, fallback or limit line, about 120,000 tokens each, and no agent experiments. Scored by `compare_phase5.py` into `phase5-drawn-v1/comparison.json`. Reports are in `phase5-drawn-v1/reports/`.

**Inputs:** 483 cases, 23 positive. Folds hold 10–135 cases; 3 folds have no positive. Missing values: 6 in set A and 4 income values.

**Primary: all 483 drawn cases**

| Model | Brier | AUC | Log loss |
| --- | ---: | ---: | ---: |
| TabPFN AD | 0.0433 | 0.799 | 0.1656 |
| TabPFN A | 0.0454 | 0.677 | 0.1841 |
| Training base rate | 0.0458 | — | 0.1966 |
| Logistic A | 0.0496 | 0.592 | 0.2108 |
| Logistic AD | 0.0508 | 0.716 | 0.2132 |

**Paired Brier differences** (95% bootstrap interval; folds where the first model is better):
- AD minus A: −0.0021 (−0.0045 to +0.0001), 7/10.
- AD minus base rate: −0.0025 (−0.0059 to +0.0005), 7/10.
- A minus base rate: −0.0004 (−0.0022 to +0.0011), 7/10.
- TabPFN A minus logistic A: −0.0042 (−0.0073 to −0.0014), 7/10.
- TabPFN AD minus logistic AD: −0.0075 (−0.0141 to −0.0017), 8/10.

**Exploratory, not pre-registered: the 258 round 3 cases only (11 positive), scored inside the same folds.** These cases were not seen when any earlier input was chosen.
- AD 0.0397; A 0.0419; base rate 0.0413.
- AD minus A: −0.0022 (−0.0055 to +0.0007).
- AD minus base rate: −0.0016 (−0.0061 to +0.0021).

The bootstrap treats cases as independent, and fold sizes are very uneven.

## Reserve decision (Angela, December 4, 2026, chat)

The sealed reserve stays sealed for now: 90 stretches, about 4 cafés expected at the development rate. The one-time test is kept until the model and inputs are final, and possibly until the reserve is larger. No reserve labels or outcomes were viewed; the draw scripts read reserve files only to exclude them.

## Phase 6 — all drawn cases after round 4 (pre-registered before the input files were built)

**Authority:** Angela, December 4, 2026 (chat): prepare locally, then show a Start summary. No tokens are spent until she says Start.

**Cases:** the 483 Phase 5 cases plus the 254 labelled round 4 cases (7 positive): **737 cases, 30 positive**. The hand-picked and café-based cases are left out of both training and evaluation.

**Folds:** CD groups merged when they share a block group, then `StratifiedGroupKFold(10, shuffle=True, random_state=20261207)`. The folds are new. Every training split must hold both classes.

**Sets:** A (8 context inputs) and AD (A plus the D5 income inputs), built exactly as in Phase 5.

**Runs, if Angela says Start:** two Autofit baselines under the usual stop rules (about 240,000 TabPFN tokens). Local logistic A and AD and the training base rate are computed first.

**Metrics:**
- **Primary:** Brier on the 737 pooled out-of-fold predictions.
- **Comparisons:** AD minus A, AD minus base rate, A minus base rate, and TabPFN minus logistic.
- **Method:** paired case bootstrap with `default_rng(0)` and 5,000 resamples, plus the number of folds where the first model is better.
- **Secondary:** AUC and log loss. The round 4 cases alone (254, not used in any earlier choice) are also reported, labelled as a secondary subset.

No result decides anything by itself.

**Departure, decided before any Phase 6 result was seen (Angela, December 4, 2026, chat).** A first build with the pre-registered 10-fold split wrote the input files, then failed on an empty fold. Only that error, the group sizes and the fold sizes were looked at before Angela decided, and the files were then rebuilt: with 737 cases, merging CDs that share a block group leaves only 9 groups (253, 194, 72, 70, 42, 39, 29, 20 and 18 cases), so 10 folds cannot be made. The folds are instead **one per merged group: 9 folds, leave one group out**, numbered by sorted group key. This keeps stretches that share a block group on the same side. One fold holds 34% of cases, and fold counts are out of 9. Everything else is as pre-registered.

## Phase 6 completed run (December 4, 2026)

**Runs:** sessions `c1a2a1` (A) and `105068` (AD). Each was one 9-fold server job (6.0 s and 6.2 s), with no retry, fallback or limit line, about 108,000 tokens each, and no agent experiments. Scored by `compare_phase6.py` into `phase6-drawn-v1/comparison.json`. Reports are in `phase6-drawn-v1/reports/`.

**Primary: all 737 drawn cases (30 positive)**

| Model | Brier | AUC | Log loss |
| --- | ---: | ---: | ---: |
| TabPFN AD | 0.0367 | 0.824 | 0.1422 |
| TabPFN A | 0.0390 | 0.713 | 0.1602 |
| Training base rate | 0.0398 | — | 0.1809 |
| Logistic AD | 0.0401 | 0.752 | 0.1679 |
| Logistic A | 0.0404 | 0.628 | 0.1791 |

**Paired Brier differences** (95% bootstrap interval; folds where the first model is better, out of 9):
- AD minus A: −0.0023 (−0.0043 to −0.0005), 8/9.
- AD minus base rate: −0.0032 (−0.0061 to −0.0006), 8/9.
- A minus base rate: −0.0009 (−0.0023 to +0.0004), 7/9.
- TabPFN AD minus logistic AD: −0.0035 (−0.0061 to −0.0009), 7/9.
- TabPFN A minus logistic A: −0.0014 (−0.0025 to −0.0005), 7/9.
- Logistic AD minus logistic A: −0.0003 (−0.0039 to +0.0032), 7/9.

**Secondary: the 254 round 4 cases (7 positive)**, scored inside the same folds and not used in any earlier choice:
- AD 0.0252 (AUC 0.850); A 0.0273; base rate 0.0279.
- AD minus base rate: −0.0027 (−0.0079 to +0.0014).

**Caveats:** the bootstrap treats cases as independent. The folds are very uneven: one holds 34% of cases, and one holds 16 of the 30 positives. The labels are a preliminary presence proxy, not profitability, and the sealed reserve is untouched.

## Final validation — frozen test (Angela, December 4, 2026, chat; recorded at 21:23 UTC, before the reserve labels were opened for review; the round 1 reserve's preliminary labels had been recorded in step 3 of the sample expansion, while the round 2 and round 5 reserve labels, 549 of 589, had not been examined)

**Models:**
- **Primary:** TabPFN with set AD (A plus D5 income).
- **Secondary:** TabPFN with set A.
- Both are trained once on all 737 drawn development cases (Phase 6 inputs), with no change to inputs or settings. They come from Autofit sessions `105068` (AD) and `c1a2a1` (A), or from a fit of the same baseline on all 737 rows.

**Test set:**
- All 589 sealed reserve stretches: the round 1 reserve (40), the round 2 reserve (50) and reserve round 5 (499).
- They are scored on the stretches labelled positive or negative after reserve label review.
- The review covers web checks of single-source positives and decisions on review items, under the same rules as development. It is done before any prediction is seen. Unknowns are excluded.

**Inputs:** set A and AD inputs for the reserve stretches are built exactly as in Phase 6, from the same sources.

**Metrics:**
- **Primary:** Brier of AD minus the development base rate (30/737 = 0.0407, a constant).
- **Secondary:** AD minus A, plus AUC and log loss.
- **Uncertainty:** paired case bootstrap, `default_rng(0)`, 5,000 resamples.

**Rules:**
- One prediction per model, with no refits after the reserve scores are seen.
- The reserve is not used for any later model choice.
- Results are reported whatever they show.

## Final validation — result (December 4, 2026)

**Run:** one prediction per frozen model through Autofit `predict`: session `105068` (AD) and session `c1a2a1` (A), both trained on all 737 drawn development cases. There was no refit and no change after scoring. Scored by `score_final_validation.py` into `final-validation-v1/final-results.json`.

**Test set:** 589 sealed reserve stretches. 502 were scored (7 positive, 1.4%); 87 unknowns were excluded. The development rate was 4.1%.

| Model | Brier | AUC | Log loss | Mean predicted probability |
| --- | ---: | ---: | ---: | ---: |
| Development base rate (0.0407, constant) | 0.0145 | — | 0.0856 | 0.041 |
| TabPFN A | 0.0146 | 0.774 | 0.0762 | 0.038 |
| TabPFN AD (primary) | 0.0149 | 0.813 | 0.0731 | 0.035 |

**Paired Brier differences** (95% bootstrap interval):
- **Primary, AD minus development base rate: +0.0005 (−0.0017 to +0.0022).**
- AD minus A: +0.0004 (−0.0006 to +0.0013).
- A minus base rate: +0.0001 (−0.0012 to +0.0010).

**AD ranks of the 7 reserve cafés among 502 stretches:** 3, 30, 39, 80, 106, 181, 237.

**Reading, without a verdict:**
- On the reserve, neither TabPFN model's Brier differs measurably from the constant development base rate. AD's point estimate is slightly worse.
- AD ranks cafés above most non-café stretches (AUC 0.81), and its log loss is lower than the constant's.
- All three predict around 3.5–4.1% against an observed 1.4%. Calibration to a lower rate dominates Brier at this prevalence.
- With 7 positives, the test has little power.
- The reserve is now used and is not available for later model choices.

## Phase 7 — variable group 3: households and jobs nearby (pre-registered before the input file was built)

**Authority:** Angela, December 4, 2026, chat:
- "Seal a new test, then add groups (Recommended)" — groups are tested one at a time, in the plan's order, on development only;
- "go ahead with the next steps";
- catchment "Straight-line circles, local (Recommended)".

No tokens are spent until she says Start.

**Departure from §5 group 3:** straight-line distance replaces the network walk, because no full walking network is on disk. Decided before any feature was computed.

**Features** (4, added to frozen set AD):
- `households400m`, `households800m`: occupied households (ACS B25003 2020–24) within 400 m and 800 m of the stretch line;
- `jobs400m`, `jobs800m`: primary jobs (LODES 2023 WAC C000) within the same distances.
- **Method:** each block group's count is shared out by the fraction of its polygon (as stored in `prototype/census-data.js`) that falls inside the buffer of the stretch line. Projection EPSG:32618.
- **Not used:** the file's café and café-density fields.

**Cases, folds and labels:** the Phase 6 737 drawn development cases and its 9 folds, unchanged. test2 is untouched: no feature is computed for it until the model is frozen.

**Comparisons** (paired case bootstrap, `default_rng(0)`, 5,000 resamples, folds won):
- **Primary:** TabPFN ADW minus TabPFN AD (session `105068`, Phase 6 out-of-fold predictions).
- **Secondary:**
  - logistic ADW minus logistic AD;
  - TabPFN ADW minus base rate.
- **Run, if Angela says Start:** one Autofit baseline for ADW under the Phase 6 settings (predefined `fold` column, `max_iterations=1`, Brier metric file), about 120,000 tokens.

**Known limitations:**
- Buffers count rivers, rail yards and highways as reachable.
- Only Brooklyn block groups are in the source, so buffers that cross into Queens are undercounted. Each buffer's covered share is reported as a diagnostic, not a feature.
- Areal weighting assumes counts are spread evenly within a block group.
- Choosing between models on the 737 development cases uses up some of their independence; only test2 can confirm a gain.

### Phase 7 inputs built (December 4, 2026; no model calls)

`build_group3_inputs.py` wrote `group3-walk-v1/group3_setADW.csv` and `group3-prep.json`. Rows, labels and folds are asserted identical to `phase6_setAD.csv`.

**Repairs:**
- 50 block groups in the source have no geometry: 0 households, 958 of 758,503 jobs. They are left out.
- 17 invalid polygons were repaired with `make_valid`.

**Feature medians (and ranges):**

| Feature | Median | Range |
| --- | ---: | ---: |
| `households400m` | 4,367 | 0–10,932 |
| `households800m` | 14,898 | 641–28,578 |
| `jobs400m` | 2,309 | 44–32,991 |
| `jobs800m` | 8,892 | 385–62,161 |

**Buffer coverage by block-group polygons:**
- 114 of 737 stretches have under 90% of their 400 m buffer covered; the minimum is 46%.
- 165 have under 90% of their 800 m buffer covered; the minimum is 28%.
- Water, parks and Queens account for the gaps.

**Local, same 9 folds** (computed before any TabPFN call):

| Model | Brier | AUC |
| --- | ---: | ---: |
| Logistic AD (reproduces Phase 6) | 0.0401 | 0.752 |
| Logistic ADW | 0.0400 | 0.765 |
| Base rate | 0.0398 | — |

## Phase 7 completed run (December 4, 2026)

**Run:** session `ee5b11` (ADW).
- One 9-fold server job (6.1 s), with no retry, fallback or limit line in the host log.
- About 108,000 TabPFN tokens; no agent experiments.
- Scored by `compare_group3.py` into `group3-walk-v1/comparison.json`; the report is in `group3-walk-v1/reports/`.

**737 drawn cases, 30 cafés, Phase 6's 9 folds:**

| Model | Brier | AUC | Log loss |
| --- | ---: | ---: | ---: |
| Base rate (per-fold training share) | 0.0398 | — | 0.1809 |
| Logistic AD | 0.0401 | 0.752 | 0.1679 |
| Logistic ADW | 0.0400 | 0.765 | 0.1619 |
| TabPFN AD (Phase 6, `105068`) | 0.0367 | 0.824 | 0.1422 |
| TabPFN ADW | 0.0370 | 0.819 | 0.1444 |

**Paired Brier differences** (95% bootstrap interval, folds where the first model wins):
- **Primary, TabPFN ADW minus TabPFN AD: +0.0004 (−0.0002 to +0.0009), 4/9.**
- Logistic ADW minus logistic AD: −0.0001 (−0.0016 to +0.0014), 4/9.
- TabPFN ADW minus base rate: −0.0028 (−0.0055 to −0.0003), 8/9.

On development, adding households and jobs within 400 m and 800 m does not lower TabPFN's Brier; the point estimate is slightly higher. test2 remains sealed.

## Phase 8 — variable group 5: complementary businesses (pre-registered before the source was fetched)

**Authority:** Angela, December 4, 2026, chat:
- "go ahead and test the next variable group";
- "Skip to group 5 now (Recommended)", because group 4 needs a street network that isn't on disk;
- "Fetch DOHMH, restaurants + bakeries (Recommended)".

No tokens are spent until she says Start.

**Departure from §5 group 5:**
- Grocers and fitness/personal services are dropped, because there is no local or single public source for them.
- DCWP licences are not used.
- Decided before any data was fetched.

**Source:** DOHMH restaurant inspections (`43nn-pn8j`, NYC Open Data), the dataset the café labels already use.
- Brooklyn, all cuisines, fetched once.
- The latest inspection per establishment (CAMIS) is kept; only establishments whose latest inspection is on or after 2025-06-01 count (the labelling protocol's staleness cut).
- Rows without coordinates are dropped.

**Café exclusion, frozen before fetching.** An establishment is removed if any of these holds:
- its cuisine is `Coffee/Tea`, `Donuts`, `Juice, Smoothies, Fruit Salads` or `Bottled Beverages`;
- its name matches `caf[eé]|caffe|coffee|espresso|cafeteria|\btea\b|boba|kava`;
- its CAMIS is in the coffee and donut extract used for labelling.

**Categories:**
- **bakeries:** cuisine `Bakery Products/Desserts`;
- **restaurants:** every other remaining cuisine except `Not Listed/Not Applicable`.

**Features** (4, added to frozen set AD):
- `restaurants400m`, `bakeries400m`: establishments within 400 m of the stretch line;
- `restaurantsOnStretch`, `bakeriesOnStretch`: within 35 m of the stretch line, the labelling assignment distance (the nearest-stretch rule is not applied).
- Projection EPSG:32618.

**Cases, folds and comparisons:** as in Phase 7.
- The Phase 6 737 cases and their 9 folds.
- **Primary:** TabPFN ADB minus TabPFN AD (`105068`).
- **Secondary:**
  - logistic ADB minus logistic AD;
  - TabPFN ADB minus base rate.
- Paired bootstrap, `default_rng(0)`, 5,000 resamples.
- **Run, if Angela says Start:** one Autofit baseline, about 108,000 tokens.
- test2 untouched.

**Known limitations:**
- DOHMH covers food-service permits only.
- A café recorded under a restaurant cuisine with no café word in its name can remain, a residual leakage risk; the number of excluded establishments is reported.
- The inspection snapshot is current, not contemporaneous with any earlier date.
- Choosing between models on development uses up some of its independence.

### Phase 8 inputs built (December 4, 2026; no model calls)

**Fetch:** DOHMH `43nn-pn8j`, Brooklyn, fetched once in 2 pages: 74,170 inspection rows, 8,025 establishments. Page hashes are in `group5-business-v1/group5-prep.json`.

**Exclusions:**

| Reason | Establishments |
| --- | ---: |
| Latest inspection before 2025-06-01 | 1,501 |
| Café cuisine | 850 |
| Café word in the name | 335 |
| No coordinates | 27 |
| Cuisine not listed | 2 |

Kept: 5,310, of which 208 are bakeries.

`build_group5_inputs.py` wrote `group5_setADB.csv`. Rows, labels and folds are asserted identical to Phase 6.

**Feature medians (and ranges):**

| Feature | Median | Range | Zero in |
| --- | ---: | ---: | ---: |
| `restaurants400m` | 18 | 0–156 | 1% |
| `bakeries400m` | 1 | 0–14 | 49% |
| `restaurantsOnStretch` | 0 | 0–16 | 52% |
| `bakeriesOnStretch` | 0 | 0–4 | 96% |

**Local, same 9 folds** (before any TabPFN call):

| Model | Brier | AUC |
| --- | ---: | ---: |
| Logistic AD | 0.0401 | 0.752 |
| Logistic ADB | 0.0403 | 0.765 |

## Phase 8 completed run (December 4, 2026)

**Run:** session `461ae4` (ADB).
- One 9-fold server job (6.2 s), with no retry, fallback or limit line in the host log.
- About 108,000 TabPFN tokens; no agent experiments.
- Scored by `compare_group5.py` into `group5-business-v1/comparison.json`; the report is in `group5-business-v1/reports/`.

**737 drawn cases, 30 cafés, Phase 6's 9 folds:**

| Model | Brier | AUC | Log loss |
| --- | ---: | ---: | ---: |
| Base rate | 0.0398 | — | 0.1809 |
| Logistic AD | 0.0401 | 0.752 | 0.1679 |
| Logistic ADB | 0.0403 | 0.765 | 0.1692 |
| TabPFN AD (`105068`) | 0.0367 | 0.824 | 0.1422 |
| TabPFN ADB | 0.0364 | 0.860 | 0.1351 |

**Paired Brier differences** (95% bootstrap interval, folds where the first model wins):
- **Primary, TabPFN ADB minus TabPFN AD: −0.0002 (−0.0019 to +0.0014), 6/9.**
- Logistic ADB minus logistic AD: +0.0002 (−0.0040 to +0.0043), 5/9.
- TabPFN ADB minus base rate: −0.0034 (−0.0069 to −0.0002), 7/9.

test2 remains sealed.

### Phase 8 leakage check (Angela, December 4, 2026, chat: "check the leakage risk"; done after the Phase 8 result was seen)

`check_group5_leakage.py` matched the 5,310 kept DOHMH businesses against both café catalogues (the Overture café contract and the DOHMH coffee/donut extract). A match is within 40 m and has a similar name. Output: `group5-business-v1/leakage-check.json`.

**Matches:** 72 businesses, 6 of them bakeries. Examples:
- Dunkin' recorded under a Jewish/Kosher cuisine;
- Bluestone Lane under Australian;
- Hungry Ghost / Impasto under American.

A few matches are probably false, such as a sibling trattoria next to a café of the same name.

**Effect on the 737 development stretches:**

| Stretches | With a match within 35 m | With a match within 400 m |
| --- | ---: | ---: |
| Positive (30) | 4 (13%) | 18 (60%) |
| Negative (707) | 3 (0.4%) | 147 (21%) |

At 35 m this is mostly the labelled café counted as a restaurant: café presence leaked into `restaurantsOnStretch` and `bakeriesOnStretch`. Phase 8's ADB result is therefore contaminated.

**Correction (post hoc; designed after the ADB result was seen):** `build_group5_inputs.py --exclude-catalogue-matches` removes the 72 matched businesses and writes `group5_setADB2.csv` and `group5-prep-v2.json`. 5,238 businesses are kept.
- Median features are unchanged.
- Logistic ADB2: Brier 0.0401, AUC 0.761.
- The original ADB file rebuilds byte for byte.

**Residual risk:** a café filed under a restaurant cuisine, with a name unlike any catalogue entry, would not be caught.

### Phase 8 corrected run (Angela, December 4, 2026, chat: "Start corrected run (Recommended)")

**Run:** session `8cad95` (ADB2, leakage-corrected).
- One 9-fold server job (5.9 s), with no retry, fallback or limit line.
- About 108,000 tokens; no agent experiments.
- Scored by `compare_group5.py` into `group5-business-v1/comparison.json`.

| Model | Brier | AUC | Log loss |
| --- | ---: | ---: | ---: |
| TabPFN AD (`105068`) | 0.0367 | 0.824 | 0.1422 |
| TabPFN ADB (contaminated) | 0.0364 | 0.860 | 0.1351 |
| TabPFN ADB2 (corrected) | 0.0370 | 0.842 | 0.1399 |
| Logistic ADB2 | 0.0401 | 0.761 | 0.1684 |

**Paired Brier differences** (95% bootstrap interval, folds where the first model wins):
- TabPFN ADB2 minus TabPFN AD: +0.0003 (−0.0011 to +0.0016), 6/9.
- Logistic ADB2 minus logistic AD: −0.0001 (−0.0040 to +0.0038), 4/9.
- TabPFN ADB2 minus base rate: −0.0029 (−0.0061 to +0.0001), 7/9.

Removing the 72 catalogue-matched businesses takes away ADB's Brier point gain, and part of its AUC gain. test2 remains sealed.

## Test2 — frozen test (Angela, December 4, 2026, chat: "Freeze current inputs, test on test2 (Recommended)"; recorded at 23:22 UTC, before any test2 label, label count or review item was opened)

**Model:** the Phase 6 TabPFN AD model, session `105068`, trained on all 737 drawn development cases (30 cafés), unchanged.
- No variable group is added: on development, groups 3 and 5 (corrected) did not lower Brier.
- **Secondary:** TabPFN A (`c1a2a1`).

**Test set:** the 806 test2 stretches.
- None shares a block group with development.
- Labels follow the frozen protocol and every rule in force now, including the test2 brand decision.
- Inputs are built exactly as in Phase 6 and the first final test, with `build_final_inputs.py` logic.
- Scored on positive and negative labels only; unknowns are excluded.

**Order:**
1. Open the test2 labels for review.
2. Web-check single-source positives and review items under Angela's standing rules (closed or not a café: drop and relabel by rules; doubtful: unknown). Angela decides any open item.
3. Build inputs.
4. One prediction per model after a Start confirmation.
5. Score.

No refits and no changes after any prediction is seen; results are reported whatever they show.

**Primary:** Brier of TabPFN AD minus the development base rate (30/737 = 0.0407, constant).

**Secondary:**
- AD minus A;
- A minus base rate;
- AUC and log loss.

**Intervals:** paired case bootstrap, `default_rng(0)`, 5,000 resamples.

**Known in advance:**
- The first reserve's café rate was 1.4% against development's 4.1%; a gap like that favours a lower constant than 0.0407.
- Test2 holds more high-intensity stretches (185 of 806) than the corridor draw had.

### Test2 inputs (step 3, December 6, 2026)

- `build_test2_inputs.py` writes sets A and AD for all 806 test2 stretches to `dataset/cafe-presence/test2-validation-v1/`: `test2_setA.csv` and `test2_setAD.csv`. It uses the same code as `build_final_inputs.py`: the Phase 6 columns and the same D5 income code.
- Labels go to a separate file, `test2-labels.csv`, and never enter the inputs.
- The script asserts two things before writing:
  - the label verification passed;
  - the label file's hash matches the verified one.
- Missing values are left blank, as in Phase 6: 1 context value and 3 income values.
- Columns match `phase6_setA.csv` and `phase6_setAD.csv`, without the target and fold columns.
- Record: `test2-inputs.json`, with hashes.
- No prediction has been made.

### Test2 result (steps 4–5, December 6, 2026)

**Run:**
- Angela confirmed Start in chat ("Start (Recommended)").
- One prediction per model on its saved Phase 6 fit: AD `105068` on `test2_setAD.csv`, A `c1a2a1` on `test2_setA.csv`. There were no refits and no Autofit agent run.
- `score_test2.py` is `score_final_validation.py` with test2 paths. Its output is `test2-validation-v1/test2-results.json`, which records the input hashes.

**Scored set:** 742 labelled stretches, 18 positive (2.4%); the 64 unknown stretches were excluded.

| Model | Brier | Log loss | AUC | Mean p |
| --- | ---: | ---: | ---: | ---: |
| TabPFN AD (primary) | 0.0237 | 0.1088 | 0.740 | 0.032 |
| TabPFN A | 0.0241 | 0.1178 | 0.641 | 0.035 |
| Development base rate (0.0407) | 0.0239 | 0.1182 | — | 0.041 |

| Comparison (paired bootstrap, 5,000) | Brier difference | 95% interval |
| --- | ---: | ---: |
| **AD minus base rate (primary)** | −0.0002 | −0.0021 to +0.0014 |
| AD minus A | −0.0004 | −0.0016 to +0.0007 |
| A minus base rate | +0.0002 | −0.0009 to +0.0011 |

**Ranks of the 18 positives under AD, out of 742:**
- the top-ranked stretch is a positive;
- 9 of the 18 fall in the top 117;
- the lowest-ranked positive is at 737.

Reported as frozen. Nothing was changed after the predictions were seen.

## Decisions after test2 (Angela, December 6, 2026, chat)

Quote: "the score is to show a ranked shortlist of stretches. write up the results. scope out adding new variables for group 4. i agree with the open label items"

1. **Purpose of the score:** a ranked shortlist of stretches.
   - Ranking measures lead from now on: AUC and the share of cafés in the top 10% and 20%.
   - Brier is secondary.
2. **Open label items, as proposed:**
   - Casita of Brooklyn and The Kova count as independent.
   - Mille-Feuille stays unknown.
   - Blank Street Coffee's chain status was not among the items proposed. It stays open.
3. **Write-up:** a Claude Doc for the team, "Café location model: validation results".
   - Its shortlist figures were computed from the saved predictions after both tests were scored. They are not pre-registered.
   - Top 10% / top 20% café capture under TabPFN AD:
     - development (out of fold): 13 / 19 of 30;
     - reserve: 3 / 4 of 7;
     - test2: 7 / 10 of 18.
   - Correction: the development interval for AD minus base rate is −0.0061 to −0.0006 (`phase6-drawn-v1/comparison.json`). It was quoted in chat as −0.0061 to −0.0001.

## Group 4 — route position: scope (proposal, December 6, 2026; not pre-registered, nothing built)

**Proposed inputs.** Per stretch, the household-weighted count of shortest walking routes that use the stretch.
- **Routes:** from residential origins to the nearest destination of each type, within 800 m network distance.
- **Destination types:** subway entrance, park entrance and school, giving three inputs: `routesSubway800`, `routesPark800` and `routesSchool800`.
- **Origins:** each block group's households are split equally across the walk-network nodes inside it.
- **Not repeated:** network distance to the subway is already in set A, as `transitWalkMinutesContext`.

**Data:**
- **On disk:**
  - Census TIGER/Line 2025 Kings County edges, the base of the stretches (`sources/tl_2025_36047_edges.zip` and the walkable-street filter);
  - MTA subway entrances, 2024 (`docs/research/data/mta-subway-entrances-2024.json`);
  - block-group households (`prototype/census-data.js`).
- **Download needed** (not yet authorized):
  - NYC Parks Properties (NYC Open Data `enfh-gkve`; metadata already in `dataset/parks-v2/sources/`);
  - school point locations (NYC Open Data).
- LION is not needed; the stretches are built on TIGER (D4 amendment).

**Known weak points:**
- Routes are sensitive to network cleaning.
- Park entrances must be approximated where walkable edges meet park polygons.
- The network is Kings County only, so stretches near the Queens border lose cross-border routes.
- The 800 m catchment and the origin rule are fixed before any fit.

**Evaluation (to pre-register before inputs are built):**
- **Development:** the same 737 cases and 9 folds, one Autofit baseline for AD plus group 4 (about 108,000 tokens).
- **Primary:** AUC of AD plus group 4 minus AD, with a paired case bootstrap.
- **Secondary:** top-10% and top-20% capture, and Brier.
- **Decision rule:** to be agreed with Angela before the run.
- **New sealed test, test3,** if group 4 is carried forward:
  - drawn from the 1,820 unused frame stretches that share no block group with development (880 block groups);
  - they may share block groups with the reserve or test2, neither of which is used for training;
  - only 167 unused stretches share no block group with any stretch used so far;
  - labelled blind, with the same web check, then one prediction per model.
- **Open question for Angela:** carry the corrected group 5 (development AUC 0.842 against 0.824) into the same test3.

## Phase 9 — variable group 4: route position (pre-registered before any source was fetched or input built)

Authorized by Angela on December 6, 2026, in chat: "yes to all three, use your decision rule". The three were the two downloads, carrying the corrected group 5 into the next sealed test, and the decision rule below.

**Inputs.** For each stretch, three counts, built from fixed rules only. No café data, label or café catalogue is read.
- **Network:** `sources/walkable-streets-2025.geojson`, the TIGER/Line 2025 edges the stretches are built from. Edges are undirected and weighted by length in UTM 18N.
- **Origins:** households from each block group in `prototype/census-data.js`.
  - They are split equally across the network nodes inside the block group's polygon. Invalid polygons are repaired with `make_valid`.
  - A block group with no node inside puts its households on the node nearest its centroid.
  - Block groups without geometry are skipped and counted.
- **Destinations:** each one is snapped to the nearest network node, and dropped if that node is more than 100 m away.
  - **Subway:** MTA entrances with entry allowed (`docs/research/data/mta-subway-entrances-2024.json`).
  - **School:** NYC DOE public school locations (NYC Open Data `3bkj-34v2`, or the point file `jfju-ynrr` if `3bkj-34v2` has no coordinates). All school records with coordinates are used.
  - **Park entrance:** every network node within 15 m of the boundary of a NYC Parks Properties polygon (NYC Open Data `enfh-gkve`).
  - **Park types:** chosen from the source's type field before any input is computed and recorded with the build. Publicly accessible property types are kept; non-park types such as strips and undeveloped lots are dropped.
- **Routes:** for each type, a multi-source shortest-path search from all destination nodes gives each origin node its nearest destination and the path to it.
  - Origins farther than 800 m of network distance from a destination of that type contribute nothing.
  - Each origin's households are added to every edge on its path.
- **Per stretch:** the maximum edge flow over the stretch's TIGER edges (`source_tlids`). This gives `routesSubway800`, `routesPark800` and `routesSchool800`.
- **Set AG:** set AD plus these three columns. Rows, labels and folds are asserted identical to `phase6_setAD.csv`.

**Development run:**
- One Autofit baseline for AG under the Phase 6 settings: the predefined `fold` column, `max_iterations=1`, about 108,000 tokens. It runs only after a Start confirmation.
- Its out-of-fold predictions are compared with AD session `105068` on the same 737 cases.

**Decision rule** (Angela's choice: "use your decision rule"). Group 4 is carried forward only if both hold:
1. Out-of-fold AUC of TabPFN AG minus TabPFN AD is **at least +0.010**.
2. AG's top-20% café capture on development (147 stretches) is **not lower** than AD's, which is 19 of 30.

Reported either way, with paired-bootstrap intervals (`default_rng(0)`, 5,000 resamples), top-10% capture and Brier. The rule is applied once; no variant of the inputs is tried after the result.

**Carried into the next sealed test (test3) regardless:** TabPFN ADB2, the corrected group 5 (session `8cad95`), as Angela decided. Test3 is pre-registered separately before it is drawn.

**Known in advance:**
- Results depend on the network cleaning, on the 15 m park-entrance approximation and on the equal split of households.
- Stretches near the Queens border lose routes that cross it.
- With 30 development cafés, an AUC difference of 0.010 is within the noise seen so far. The rule screens for direction, not significance.

### Phase 9 amendments (December 6, 2026, before any label or result was read)

1. **Schools source.** Neither pre-registered school dataset is tabular: `3bkj-34v2` is a link and `jfju-ynrr` is a 2011 file. The newest tabular DOE set with coordinates, "2019 – 2020 School Locations" (`wg9x-4ke6`), is used instead. Only records with status "Open" are kept: 1,899 schools.
2. **Park types kept** were fixed from `typecategory` before any input was computed:
   - kept: Garden, Triangle/Plaza, Playground, Jointly Operated Playground, Neighborhood Park, Community Park, Recreational Field/Courts, Nature Area, Historic House Park, Flagship Park and Waterfront Facility;
   - dropped: Strip, Parkway, Mall, Managed Sites, Undeveloped, Buildings/Institutions, Lot and Cemetery.
3. **Routes to every destination within 800 m** (Angela, in chat: "Amend to all within 800 m (Recommended)").
   - **Problem found:** in the pre-registered build, each home sent one route, to its nearest destination. On development, 60–65% of stretches scored zero on each count. Only 369 of 737 development stretches have any edge on the school shortest-path tree, although 720 lie within 800 m of a school.
   - **New rule:** each origin's households are split equally among all destinations of that type within 800 m of network distance. Each share follows the shortest path to its destination. In a check on schools, the zero share fell to about 23%.
   - Everything else stays as pre-registered, including the decision rule.
   - The original build's outputs are kept, but are not used for any comparison.

### Phase 9 result (December 6, 2026)

**Inputs** (`build_group4_inputs.py`, with amendment 3; `group4-route-v1/group4-prep.json`):
- Network: 13,522 nodes and 22,327 edges.
- Origins: 1,009,927 households in 2,106 block groups. 208 block groups fell back to their centroid node; 50 without geometry were skipped.
- Destinations:
  - 297 subway nodes;
  - 1,039 park-entrance nodes from 1,839 kept park properties;
  - 333 school nodes.
  - Records more than 100 m from the Kings County network were dropped, mostly in other boroughs.
- Zero share on development: subway 45%, parks 30%, schools 28%.
- The original nearest-destination build is kept in `group4-route-v1/original-nearest-only/` and was not run.

**Run:** Autofit baseline, session `3df237` (set AG), started after Angela confirmed ("Start (Recommended)").

**Comparison:** `compare_group4.py`, written to `group4-route-v1/comparison.json`; 737 cases, 30 cafés.

| Model | AUC | Top 10% (74) | Top 20% (147) | Brier |
| --- | ---: | ---: | ---: | ---: |
| TabPFN AD | 0.824 | 13 | 19 | 0.0367 |
| TabPFN AG (plus group 4) | 0.810 | 12 | 19 | 0.0369 |
| TabPFN ADB2 (corrected group 5, for reference) | 0.842 | 11 | 22 | 0.0370 |

- **AUC, AG minus AD:** −0.014 (−0.029 to +0.000).
- **Brier, AG minus AD:** +0.0003 (−0.0003 to +0.0008); 4 of 9 folds better.
- **AUC, ADB2 minus AD:** +0.018 (−0.020 to +0.062).

**Decision rule:**
- The AUC gain of at least 0.010 is **not met**.
- Top-20% capture not lower is met (19 against 19).

**Group 4 is not carried forward.** No variant of the inputs is tried.

## Test3 — frozen test of AD and ADB2 (pre-registered before the draw)

Authorized by Angela on December 6, 2026, in chat: "yes go ahead with test3". Earlier, "yes to all three" covered carrying the corrected group 5 into the next sealed test.

**Models.** Both are unchanged and trained on the 737 drawn development cases (30 cafés):
- **TabPFN AD**, session `105068`, the frozen model;
- **TabPFN ADB2**, session `8cad95`: set AD plus the leakage-corrected restaurant and bakery counts.

Group 4 is not included: it failed its decision rule.

**Draw** (`build_test3.py`; seed 20261211; N = 1,000):
- **Eligible:** frame stretches not used in development, the reserve or test2, and not an existing case.
- **Separation:** no block group shared with any development stretch or existing case. Block groups shared with the reserve or test2 are allowed, because neither was used for training.
- **Reserve corridors** are no longer excluded: the reserve is used up.
- **Strata:** quotas proportional to the candidates in each stratum, as in test2.
- **Caps:** at most 2 picks per block group, and at most 3 per corridor counting all earlier picks.
- **Shortfall:** recorded and not refilled.
- **Café data:** none is read in the draw.

**Labels.** The frozen protocol and every rule now in force, including the test2 web-check rules carried forward.
- Names new to the rules are classified from a name-only list never linked to stretches or labels.
- Labelling is blind into `labelling-v1/test3-SEALED/`, with pass/fail verification only.
- After this record, the labels are opened, and the single-source positives and the review names that could change a label are web-checked. The web check uses web search and the local DOHMH records, and no Google sources or field visits.
- Angela's standing rules apply: a closed shop or one that is not a café is dropped and relabelled by rules; a doubtful one becomes unknown. Angela decides any open item.

**Inputs:**
- Set AD uses `build_test2_inputs.py` logic.
- Set ADB2 uses the `build_group5_inputs.py --exclude-catalogue-matches` logic: the same DOHMH pages, filters and leakage exclusion list.
- Labels are kept in a separate file.

**Order:**
1. Draw.
2. Blind labelling and verification.
3. Open the labels, web check, Angela's open items, verification.
4. Build the inputs.
5. One prediction per model after a Start confirmation.
6. Score.

No refits and no changes after any prediction is seen; results are reported whatever they show.

**Scoring** on positive and negative labels only (unknowns excluded):
- **Primary:**
  - AUC of ADB2 minus AD;
  - each model's top-20% café capture.
- **Secondary:**
  - each model's AUC and top-10% capture;
  - Brier of each model minus the development base rate (0.0407);
  - Brier of ADB2 minus AD.
- **Intervals:** paired case bootstrap, `default_rng(0)`, 5,000 resamples.

**Known in advance:**
- Test3 stretches may lie in the same block groups as reserve or test2 stretches.
- The café rate may again sit below development's 4.1%.
- AD has now been seen on two sealed tests; ADB2's development AUC (0.842) was read after it was judged on Brier.

### Test3 draw amendment and result (December 6, 2026; no café data, label or candidate read)

- **Problem:** the pre-registered draw yielded 375 of 1,000 stretches (625 short). The cap of 3 per corridor counted every earlier pick, and earlier rounds fill most corridors.
- **Amendment** (Angela, in chat: "Amend: cap counts test3 only (Recommended)"): the corridor cap counts test3's own picks only. Everything else is unchanged.
- **Discarded draw:** the 375-stretch draw was discarded unseen. It is kept in `test3/discarded-prior-cap-draw/`.
- **Draw** (`build_test3.py`, `test3/test3-manifest.json`):
  - **859 stretches** from 1,820 candidates in 880 block groups; 141 short, not refilled.
  - 769 block groups, at most 2 picks per block group; 0 share a block group with development.
  - Intensity: 217 high, 143 mid, 499 low.

### Test3 blind labelling (December 6, 2026)

- **Candidates:** `label_sample_expansion.py test3` assigned Overture and DOHMH café candidates to the 859 stretches, with output suppressed.
- **Rules:** all 55 test2 rules were carried forward, including the test2 web-check rules.
  - 78 names were new to the rules and not covered by any. They were classified from a name-only list never linked to stretches or labels. Four new rules:
    - not a café: tea and bubble-tea shops;
    - not a café: a bar and grill, a bar and kitchen, a sandwich restaurant, a deli and an herbal shop;
    - review: bakeries;
    - review: 15 names whose business type is unclear.
  - The rest fall to the default independent class.
- **Classification:** blind; nothing printed.
- **Verification** (`verify_test3_blind.py`, `test3-SEALED/verification.json`, pass/fail only):
  - candidates cover the draw;
  - one label per stretch;
  - every label re-derived;
  - no overrides or web check yet.
  - **Passed.**
- No label count, label, review item or per-stretch candidate was examined before this point. The labels are opened next, for the web check.

### Test3 web check (December 6, 2026, 19:34–19:40 UTC)

- **Opened labels (blind stage):** 37 positive (28 from one catalogue), 724 negative, 98 unknown.
- **Checked:** the 28 single-source positives, plus 19 review names whose resolution could change a label, using web search and the local DOHMH records. No Google sources and no field visits. Evidence is in `test3-SEALED/web-check.json`.
- **Rules prepended** to `test3-SEALED/name-decisions-additions.json`:
  - **Operating cafés or bakery-cafés:** Velvette Black, IGAM, PEP Bakehouse, Saint Michel, Mattina, Botani, Appletree Gourmet, Til Death, Fiorella, Prima Brooklyn and Werkshop.
  - **Closed:** Panini Tozt, Stephlova's, Milk & Pull, Crop to Cup, Froilan, Salud, Lazy Ibis, Starliner, 109 Montrose, Zakusochnaya and Cammareri.
  - **Not a café:**
    - Cafe Zhane (bar and grill);
    - Laankee (bubble tea);
    - Petit Paulette (wine bar);
    - Isaac's Coffee Shop and Sunset Coffee Shop: diner-style coffee shops, following the round 2 restaurant and diner precedent.
- **Overrides** (`stretch-overrides.json`), all set to unknown:
  - Chocolatte at 800 Franklin Ave is closed while the brand's other shops stay open, and Starbucks is the only other candidate.
  - One Girl Cookies DUMBO is closed, and the stretch's remaining candidates cannot be assigned.
  - Cafe Ornithology (record café and jazz listening room) is doubtful.
  - Both closure overrides set the label the rules give once the closed shop is dropped; this was checked by hand. `verify_test3_final_review.py` checks only that each override sets unknown and that its reason starts "web check doubtful" or "web check closed".
- **Final labels:** 39 positive (30 from one catalogue, 9 from two), 737 negative, 83 unknown.
- **Side effects:** two stretches lost their only candidate and became negative: a Nostrand Ave stretch (Isaac's, ambiguous) and the DeKalb Ave stretch (Petit Paulette, plus Cammareri closed).
- **Verification** (`test3-final-review-verification.json`): **passed**.
- No test3 input or prediction exists at this point.

### Test3 inputs (December 6, 2026)

- **Builder:** `build_test3_inputs.py` writes `test3-validation-v1/test3_setAD.csv`, `test3_setADB2.csv` and `test3-labels.csv`, all in sorted stretch-id order. Labels are kept in their own file.
  - 859 stretches. No missing set A values; 7 stretches miss income.
- **Before building, the script asserts:**
  - the final label verification passed;
  - the label file's hash matches.
- **Group 5 code path:** checked by reproducing `group5_setADB2.csv` exactly for the 737 development cases. 5,238 DOHMH establishments were kept, with the leakage exclusion applied.
- **Restaurants within 400 m:** median 16; 1.5% zero.
- **Next:** one prediction per model (AD `105068`, ADB2 `8cad95`), after Angela confirms Start.

### Test3 result (December 6, 2026)

**Run:**
- Started after Angela confirmed ("Start (Recommended)").
- One prediction per model, no refit: AD `105068` on `test3_setAD.csv`; ADB2 `8cad95` on `test3_setADB2.csv`.
- Scored by `score_test3.py`; results in `test3-validation-v1/test3-results.json`.
- 776 stretches with a positive or negative label (39 cafés, 5.0%); 83 unknown excluded.
- Intervals are 95%, from the paired case bootstrap.

| Model | AUC | Top 10% (78) | Top 20% (155) | Brier |
| --- | ---: | ---: | ---: | ---: |
| TabPFN AD | 0.750 (0.663–0.831) | 14 of 39 | 21 of 39 | 0.0450 |
| TabPFN ADB2 | 0.802 (0.728–0.869) | 18 of 39 | 23 of 39 | 0.0432 |
| Development base rate (0.0407) | — | — | — | 0.0478 |

**Primary:**
- AUC, ADB2 minus AD: +0.051 (+0.019 to +0.086).
- Top-20% capture: AD 21 of 39 (share interval 39–70%); ADB2 23 of 39 (45–75%).

**Secondary:**
- Top-10% capture: AD 14 (22–52%); ADB2 18 (31–60%).
- Brier minus the base rate: AD −0.0028 (−0.0055 to −0.0006); ADB2 −0.0047 (−0.0082 to −0.0017).
- Brier, ADB2 minus AD: −0.0018 (−0.0035 to −0.0003).

### Test3 label decision after the result (Angela, December 6, 2026)

- **Decision:** after the result was reported, Angela decided in chat: "count Isaac's coffee shop and sunset coffee shop as coffee shops". The web check had dropped both as diner-style coffee shops, following the round 2 precedent.
- **Applied:** a rule is prepended that counts both as independent. The final verification was rerun and passed.
- **Labels:** 41 positive, 734 negative, 84 unknown.
  - Two stretches become positive.
  - The Nostrand Ave stretch with Isaac's as its only, ambiguous, candidate becomes unknown.
- **Unchanged:** the input files are byte-identical, and the predictions are the same files.
- **First result kept:** the result scored on the labels as they stood at prediction time is kept in `test3-validation-v1/as-first-labelled/` and stays the pre-registered record. The decision came after the predictions were seen.

**Rescored** (`test3-results.json`): 775 stretches, 41 cafés.

| Model | AUC | Top 10% (78) | Top 20% (155) | Brier |
| --- | ---: | ---: | ---: | ---: |
| TabPFN AD | 0.736 (0.647–0.814) | 14 of 41 | 21 of 41 | 0.0476 |
| TabPFN ADB2 | 0.787 (0.710–0.857) | 18 of 41 | 23 of 41 | 0.0457 |

- AUC, ADB2 minus AD: +0.052 (+0.019 to +0.085).
- Brier minus the base rate: AD −0.0027 (−0.0053 to −0.0004); ADB2 −0.0046 (−0.0081 to −0.0014).
- Brier, ADB2 minus AD: −0.0019 (−0.0036 to −0.0004).

## Phase 10 — ranked shortlist from ADB2 (pre-registered before any input was built)

Authorized by Angela on December 6, 2026, in chat: "yes, write the pre-registration". This followed the recommendation to adopt ADB2 for the ranked shortlist, refit on all labelled stretches.

**Purpose.** Rank every stretch in the Brooklyn sampling frame by the chance it supports an independent café, for use as a shortlist. The ranking is a screening aid, not a profitability estimate.

**Model.** Set ADB2's columns, unchanged:
- set A;
- D5 income: median and share of households over $100k;
- the four leakage-corrected DOHMH restaurant and bakery counts: `restaurants400m`, `bakeries400m`, `restaurantsOnStretch`, `bakeriesOnStretch`.

Inputs use the code paths of `build_test3_inputs.py`, which `build_shortlist_inputs.py` will import, not copy.

**Training set.** Every drawn stretch with a positive or negative label:
- the 737 Phase 6 development cases (rounds 1–4);
- the three reserve pools (reserve, round 2 reserve, round 5 reserve), on the labels they were last scored on in the final validation;
- test2, on its final labels;
- test3, on its current labels, after Angela's coffee-shop decision.

Excluded: unknown labels, the original hand-picked cases, and café-based (non-random) sample cases.

Expected: about 2,756 cases and 96 cafés. The builder records the exact counts per pool. It asserts that each pool's label file matches its recorded verification hash where one exists, and that no stretch appears twice.

**Folds** (for the out-of-fold report only):
- Primary: merge community districts that share a block group among training stretches, as in Phase 6. If that leaves at least 5 groups, use one fold per group.
- Fallback, if fewer than 5 groups remain: link stretches that share a block group into connected components. Assign the components to 9 folds, largest first, each to the fold with the fewest cases (ties go to the lower fold number). Components are ordered by size, then sorted key.
- Folds are fixed before any model runs.

**Run:**
- Training: one Autofit baseline on the combined set, under the Phase 6 settings: predefined `fold` column, `max_iterations=1`, `approval=true`, Brier metric file copied from session `105068`, `report_model="none"`, audience expert.
- Prediction: the session's final model, fit on all training rows, predicts every frame stretch once.
- Both the run and the prediction start only after Angela confirms Start; the token cost is shown first.

**Frame.** All 9,463 stretches in `sample-expansion-v1/frame.csv`: commercial-frontage stretches in community districts 301–318. Inputs are built for all of them with the same code.

**Shortlist output** (`shortlist-v1/`):
- **A CSV of all 9,463 frame stretches**, holding:
  - rank, score, and percentile within the frame;
  - street name and cross streets, community district and intensity stratum;
  - label status: café, no café, unknown, or unlabelled;
  - for training stretches, a flag that the score is in-sample;
  - the input values behind each score.
- **Markers:** the top 10% (946 stretches) and top 20% (1,893) are marked. A second view lists only stretches without a known café: labelled "no café", or unlabelled.
- **Summary file:** counts by district and intensity within the top 10% and top 20%, and the share of labelled cafés that rank in the top 20%. That last figure is in-sample, and is reported as such.

**Performance claims.**
- The only held-out evidence for this model's columns remains test3: ADB2, trained on the 737 development cases, AUC 0.802 (0.728–0.869); top-20% capture 23 of 39. The refit has no untouched test, and the record will say so.
- The out-of-fold AUC, top-k capture and Brier of the refit are reported as cross-validation results, without a decision attached.

**Order:**
1. This pre-registration.
2. Build the training and frame inputs and the folds, recording counts and hashes.
3. Angela's Start.
4. One Autofit run.
5. One frame prediction.
6. Write the shortlist and summary.
7. A PR to `staging` through the usual review.

No inputs, folds, settings or columns change after any result is seen. Any change needs a new pre-registration.

**Known in advance:**
- The training set now includes every stretch used to evaluate earlier models. No sealed data remains, apart from a pool of 167 unused stretches with no shared block group.
- Training stretches are scored in-sample.
- Unlabelled frame stretches have no verified café status.
- Web checks covered different scopes in different pools; each pool's mission record states its scope. Test2 and test3 checked every single-source positive.
- The café rate differs by pool: about 1.4% in the reserve pools, 2.4% in test2, 4.1% in development and 5.3% in test3.

### Phase 10 inputs (December 6, 2026)

- **Builder:** `build_shortlist_inputs.py` writes, into `shortlist-v1/`:
  - `shortlist_train_ADB2.csv` and `shortlist-train-map.csv`;
  - `shortlist_frame_ADB2.csv` and `shortlist-frame-map.csv`;
  - `shortlist-inputs.json`.
- **Departure (minor):**
  - The restaurant and bakery counts are imported from `build_test3_inputs.business_counts`, as planned.
  - The set A and D5 income lines are inline in `build_test3_inputs.py`, so they are repeated rather than imported.
  - The builder asserts that it reproduces the existing input files exactly. All four checks passed:
    - development ADB2 (`group5_setADB2.csv`);
    - reserve AD;
    - test2 AD;
    - test3 ADB2.
- **Label files:** each matches the hash recorded with its earlier inputs, and no stretch appears twice.
- **Training set:** 2,756 stretches, 96 cafés:

  | Pool | Stretches | Cafés |
  | --- | ---: | ---: |
  | Development | 737 | 30 |
  | Reserve | 502 | 7 |
  | Test2 | 742 | 18 |
  | Test3 | 775 | 41 |

  Every training stretch is in the frame.
- **Folds:** the fallback rule applied, because merging districts that share a block group left 1 group. 712 block-group components were assigned to 9 folds:
  - fold sizes 306–307;
  - cafés per fold: 5, 8, 13, 11, 13, 19, 8, 10 and 9.
- **Frame:** 9,463 stretches; 57 miss income. 5,238 DOHMH establishments were kept, with the leakage exclusion applied.
- **Next:** Angela's Start for the Autofit run and the frame prediction.

### Phase 10 result (December 6, 2026)

**Run:**
- Started after Angela confirmed ("Start (Recommended)").
- Autofit session `089e28`, one baseline on `shortlist_train_ADB2.csv`: 2,756 rows, 14 inputs plus the fold column, about 108,000 TabPFN tokens.
- Its final model, fit on all rows, predicted the 9,463 frame stretches once (`pred_frame.csv`).
- Written by `write_shortlist.py`: `shortlist-v1/shortlist.csv`, `shortlist-no-known-cafe.csv` and `shortlist-summary.json`. Autofit reports are in `shortlist-v1/reports/`.

**Cross-validation** (out-of-fold, 9 folds of block-group components, 96 cafés; reported without a decision):
- AUC 0.808 (0.759–0.852).
- Top 10% (276): 42 cafés. Top 20% (551): 63 cafés.
- Brier 0.0311. Against the training-fold base rate: −0.0025 (−0.0040 to −0.0012).
- AUC by pool (out-of-fold): development 0.855, reserve 0.808, test2 0.764, test3 0.793.

**Shortlist** (9,463 stretches):
- Score median 0.018. The 90th percentile is 0.138 and the 99th is 0.311.
- **Top 10% (946):**
  - by intensity: 545 high, 224 mid, 177 low;
  - by district, mostly 301 (248), 306 (204) and 302 (174);
  - by label status: 85 café, 92 no café, 99 unknown, 670 unlabelled.
- **Top 20% (1,893):**
  - by intensity: 947 high, 470 mid, 476 low;
  - by label status: 111 café, 270 no café, 165 unknown, 1,347 unlabelled;
  - all 18 districts appear; the fewest are 316 and 318 (1 each), 305 (4) and 313 (6).
- **Labelled cafés in the top 20%:** 111 of 145 (in-sample). Of the 96 cafés in training, 76 rank in the top 20%. The other 49 labelled cafés come from café-based samples not used in training, and 35 of them rank in the top 20%.
- **Label conflicts:** none between label files, outside the training labels.

**Held-out evidence:** for these columns it remains test3 (ADB2 trained on 737 cases), AUC 0.802. The refit has no untouched test.

**Limitations:**
- 6,249 frame stretches (66%) have no verified café status.
- The no-known-café view therefore includes unlabelled stretches that may already have a café. Many of its top entries are on established café corridors (Grand St in Williamsburg, 5th Ave and Bergen St in Park Slope and Prospect Heights).
- Flagging catalogue café candidates on unlabelled stretches was not pre-registered, so it was not applied here.
- **Catalogue cafés in the no-known-café view** (descriptive, found in review). 275 frame stretches that the earlier catalogue mapping (`proposed-experiment.csv`) marks as having an unverified café appear here as unlabelled. They make up:
  - 15 of the view's top 50;
  - 28 of its top 100;
  - 119 of its top 946 (6 more catalogue-café stretches there are labelled no café);
  - in the full shortlist's top 10%, 98 of the 670 unlabelled stretches.

  The view's top entries are therefore not all open sites.
- **In-sample scores in that view.** 2,660 of the view's 8,920 rows are training negatives, scored in-sample (flagged `in_training`). In-sample AUC on training rows is 0.944, against 0.808 out-of-fold. Their scores are likely pushed down and are not comparable with unlabelled stretches' scores; 128 of the view's top 946 are training stretches.

### Phase 10b pre-registration: catalogue flags on the shortlist (December 6, 2026, 22:52 UTC)

**Purpose.** Mark the frame stretches without a verified café status that the two café catalogues already place a café on, so the no-known-café view can leave them out. It is a flag, not a label: no label changes, nothing enters training, and no score or rank changes.

**Scope.** The 6,249 unlabelled frame stretches, plus the 99 labelled unknown, of the 9,463 in `shortlist-v1/shortlist.csv`. Stretches labelled café or no café keep their label and get no flag.

**Method** (fixed rules from the labelling protocol, no new judgement):
1. **Candidates.** Step 2 of `CAFE_SAMPLE_EXPANSION_V1.md` as coded in `label_sample_expansion.py`, run with a new `frame` pool covering the stretches in scope:
   - the same sources (Overture café contract, DOHMH coffee/donut extract) and the same file hashes;
   - the same thresholds: 35 m to assign, 60 m search, 8 m margin, 15 m end zone;
   - the same staleness cut-off (latest DOHMH inspection before 2025-06-01).
2. **Name rules.** The recorded name decisions of every pool, applied in this order, first match winning:
   - test3, test2, round 5 reserve, round 4, round 3, round 2 reserve, round 2, reserve additions;
   - then development `name-decisions.json`.

   Newest first, so Angela's latest rules (for example Isaac's and Sunset as independent, and the closures) win. The number of candidates whose class would differ under the classifier's development-first order is reported.
3. **Unreviewed names.** A name that matches no rule is recorded as `unreviewed`. In labelling it would default to independent, because the labeller read every name; here nobody has read it.
4. **Flag per stretch** (step 2b logic of `classify_sample_expansion.py`, corner rule included):
   - `catalogue_cafe`: at least one assigned, non-stale candidate whose class is independent or unreviewed. The flag records whether any of them was matched by an independent rule (`reviewed_name`) or only unreviewed ones.
   - `catalogue_uncertain`: no such candidate, but a café candidate within 35 m that is a chain, needs review, is stale, or is ambiguous (corner, competing stretch or end zone).
   - `no_catalogue_cafe`: neither. A café candidate 35–60 m away is noted.
   - Candidates matched by a not-café rule are dropped, as in labelling.

**Outputs** (`shortlist-v1/`, written by a new `flag_shortlist_catalogue.py`):
- `catalogue-candidates.json`: per stretch in scope, the assigned and ambiguous candidates with their class.
- `catalogue-flags.csv`: stretch id, flag, `reviewed_name`, candidate names and sources, and the reason.
- `shortlist-open-candidates.csv`: the no-known-café view without `catalogue_cafe` and `catalogue_uncertain` stretches, in the same score order. Ranks stay those of the full shortlist.
- `catalogue-flags-summary.json`: counts by flag, overall and within the full shortlist's top 10% and top 20%; the same counts for the view's top 50, top 100 and top 946; hashes and script sha.

**Descriptive checks** (reported, no decision):
- Agreement with the older mapping in `proposed-experiment.csv` (`mapped_positive_unverified` against `catalogue_cafe`), as a cross-tab.
- Where the rules can be checked against verified labels: on labelled stretches, the flag the same code would give against their final label (café, no café, unknown), as a cross-tab. This shows how often a `catalogue_cafe` flag matched a verified café in the pools.

**Not done:** no web checks, no field visits, no Google sources, no downloads, no model calls, no new inputs. Training rows stay scored in-sample, and the `in_training` flag stays in every output.

**Order:**
1. This pre-registration, committed before any flag is computed.
2. Angela's go-ahead.
3. Add the `frame` pool and write `flag_shortlist_catalogue.py`; run it once.
4. Record the result here and open a PR to `staging` through the usual review.

No rule, threshold or order changes after any flag is seen. Any change needs a new pre-registration.

**Known in advance:**
- Unreviewed names include chains and non-cafés that no rule covers, so `catalogue_cafe` without `reviewed_name` overstates café presence. Closed shops are caught only by the closure rules already recorded.
- Catalogues miss some cafés, so `no_catalogue_cafe` is not "no café".
- The view after removal still mixes in-sample training negatives with unlabelled stretches.

### Phase 10b result (December 6, 2026)

**Go-ahead:** Angela, after reading the pre-registration ("go ahead").

**Corrections to the pre-registration wording** (rules unchanged):
- **Scope count.** The scope is the 6,249 unlabelled stretches plus the 398 labelled unknown: 6,647 in all. "99 labelled unknown" was the top-10% count. The no-known-café view holds only unlabelled and no-café stretches, so flags on unknown stretches do not change it.
- **Candidate run.** The `frame` pool in `label_sample_expansion.py` reads `sample-expansion-v1/frame.csv` and covers all 9,463 frame stretches, not only the scope. A stretch's candidates do not depend on which other stretches are in the pool: nearest-stretch and margin tests use every stretch. So the scope's candidates are the same either way, and the labelled stretches get candidates for the cross-tab.

**Run:**
- `label_sample_expansion.py frame` wrote `labelling-v1/frame-flags/candidates.json`, with the same catalogue file hashes as test3 (asserted). 3,227 frame stretches have a candidate within 60 m and 858 have an assigned one.
- `flag_shortlist_catalogue.py`, run once, wrote these files to `shortlist-v1/`:
  - `catalogue-candidates.json`;
  - `catalogue-flags.csv`;
  - `shortlist-open-candidates.csv`;
  - `catalogue-flags-summary.json`.

**Flags in scope (6,647):**

| Flag | Unlabelled | Unknown | All |
| --- | ---: | ---: | ---: |
| `catalogue_cafe` | 346 | 31 | 377 |
| `catalogue_uncertain` | 879 | 360 | 1,239 |
| `no_catalogue_cafe` | 5,024 | 7 | 5,031 |

- Of the 377 `catalogue_cafe` stretches, 22 have a café whose name an independent rule matched. The other 355 rest only on unreviewed names.
- **Candidate classes in scope** (1,620 candidates):

  | Class | Candidates |
  | --- | ---: |
  | Unreviewed | 850 |
  | Chain | 361 |
  | Needs review | 191 |
  | Not a café (dropped) | 150 |
  | Independent | 68 |

- **Rule order:** under the classifier's development-first order, 10 candidates get a different class and 6 stretches a different flag.

**Within the full shortlist** (stretches in scope):

| Flag | Top 10% | Top 20% |
| --- | ---: | ---: |
| `catalogue_cafe` | 129 | 211 |
| `catalogue_uncertain` | 356 | 585 |
| `no_catalogue_cafe` | 284 | 716 |

**The no-known-café view (8,920 rows):**

| Flag or label | Top 50 | Top 100 | Top 946 |
| --- | ---: | ---: | ---: |
| `catalogue_cafe` | 17 | 28 | 144 |
| `catalogue_uncertain` | 25 | 47 | 302 |
| `no_catalogue_cafe` | 8 | 24 | 370 |
| Labelled no café | 0 | 1 | 130 |

**`shortlist-open-candidates.csv`:** the view without `catalogue_cafe` and `catalogue_uncertain` stretches.
- 7,695 rows. Of these, 376 are in the full shortlist's top 10% and 984 in its top 20%.
- Its top 946 rows: 689 unlabelled and 257 labelled no café. 255 of those are training stretches, scored in-sample (128 in the view's top 946 before removal).
- Overall, 2,660 of its rows are training stretches.

**Cross-tabs (descriptive):**
- **Older mapping** (`proposed-experiment.csv`) against the flag, for stretches in scope:

  | Older mapping | `catalogue_cafe` | `catalogue_uncertain` | `no_catalogue_cafe` |
  | --- | ---: | ---: | ---: |
  | `mapped_positive_unverified` | 230 | 137 | 5 |
  | `no_cafe_mapped_unverified` | 73 | 406 | 4,378 |
  | Not in the mapping | 74 | 696 | 648 |

- **Labelled frame stretches against the flag:**

  | Label | `catalogue_cafe` | `catalogue_uncertain` | `no_catalogue_cafe` |
  | --- | ---: | ---: | ---: |
  | Café | 142 | 3 | 0 |
  | No café | 0 | 0 | 2,671 |
  | Unknown | 31 | 360 | 7 |

  This cross-tab is close to circular. The labels were made with these catalogues and largely these rules, and the newest-first rules include decisions taken from those labels' web checks. So it mainly shows that the flagging code reproduces labelling. It does not measure how often a flag on an unlabelled stretch is a real café; the pre-registration's wording overstated what it would show.

**Limitations:**
- Only 22 `catalogue_cafe` flags rest on a reviewed name. Unreviewed names include chains and non-cafés that no rule covers, and closed shops beyond the recorded closures.
- `no_catalogue_cafe` is not "no café": the catalogues miss some cafés.
- Removing flagged stretches moves more in-sample training negatives into the top of the open-candidates list.
- No web check, field visit, Google source, download or model call was used.

## Phase 11 — variable group 6: ground-floor storefront capacity (pre-registered December 7, 2026, 19:33 UTC, before any input was built)

Authorized by Angela on December 7, 2026, in chat: "yes, write the pre-registration for group 6". Group 6 is the last feature group in §5. No source is fetched: both sources are already on disk.

**Sources** (local; their hashes are recorded with the build):
- **Lots:** MapPLUTO 26v3 lot polygons of store-class parcels in `sample-expansion-v1/sources/pluto-store-*.json`, the files the frame was built from: classes K, S, C7, D6, D7 and RK.
- **Storefronts:** DOF "Storefronts Reported Vacant or Not" (`92iy-9c3n`), 2025 Brooklyn rows, in `docs/research/data/dof-storefront-properties-2025.json.gz`: BBL, coordinates and `vacant_on_12_31` only, with no business-activity field.

**Departure from the §5 definition, fixed now:**
- Office/bank and auto/industrial frontage is left out. The cached lots hold only store-class parcels, and adding the other classes would need a new MapPLUTO download.
- "Unknown" frontage is not a column. Lots outside the cache cannot be told apart from frontage with no lot.
- Building footprints are not used: frontage is measured on lot lines.

**Inputs.** Four columns per stretch, built from fixed rules only. No café data, label, catalogue or score is read.
- **Street geometry:** the stretch centerline in UTM 18N, trimmed by 12 m at each end as in the frame build. L is the trimmed length.
- **Street-facing lot edges:** each exterior edge of a lot polygon within 18 m of the trimmed centerline counts as street-facing if:
  - its midpoint is within 30 m of the trimmed centerline;
  - it lies within 30° of the centerline's direction at the nearest point;
  - its midpoint's nearest stretch, among all stretches in `street-stretches.geojson`, is this stretch, so a corner lot's side on the cross street does not count;
  - its midpoint projects strictly inside the trimmed centerline.
- **Frontage per side:** street-facing edges are projected onto the trimmed centerline as intervals. The intervals are merged per side and per class group, so stacked condominium lots count once. The side comes from the sign of the cross product.
- **Columns:**
  - `frontStoreShare`: merged frontage of K and RK lots on both sides, ÷ 2L.
  - `frontResStoreShare`: the same for S, C7, D6 and D7 lots.
  - `storefronts100m`: 2025 storefront rows with coordinates assigned to the stretch, per 100 m of L. A row goes to the nearest trimmed frame-eligible unit within 30 m: the frame build's rule, tree and radius.
  - `storefrontVacantShare`: the share of those assigned rows reported vacant on December 31, 2025. Rows with no status count in neither part. The value is blank if no assigned row has a status.
- **Reproduction check:** the assigned row count must equal `registered_storefronts` in `frame.csv` for every frame stretch. If it does not, the build stops and the cause is reported before anything else is done.

**Set ADB2F:** `shortlist_train_ADB2.csv` (Phase 10: 2,756 labelled stretches, 96 cafés) plus the four columns. Rows, labels and the 9 Phase 10 folds are asserted identical. The same columns are built for all 9,463 frame stretches (`group6_frame_ADB2F.csv`) but not used in this phase.

**Run and comparison:**
- One Autofit baseline for ADB2F on `group6_setADB2F.csv`: the predefined `fold` column, `max_iterations=1`, the Brier metric file, about 108,000 TabPFN tokens. It runs only after Angela's Start.
- Out-of-fold predictions are compared with the Phase 10 ADB2 session `089e28`: the same 2,756 cases, the same folds and the same metric.
- Evaluation on all 2,756 rather than the 737 development cases: 96 cafés instead of 30, and group 6 has not been seen on any of them.

**Decision rule** (the Phase 9 rule, at Phase 10 scale). Group 6 is carried forward only if both hold:
1. The out-of-fold AUC of ADB2F minus ADB2 is **at least +0.010**.
2. ADB2F's top-20% capture (551 stretches) is **not lower** than ADB2's 63 of 96.

Reported either way:
- paired-bootstrap intervals (`default_rng(0)`, 5,000 resamples);
- top-10% capture (276);
- Brier against the training-fold base rate;
- AUC by pool.

The rule is applied once, and no variant of the inputs is tried after the result.

**If carried forward:** a new shortlist from ADB2F is proposed separately. It would be one frame prediction from the same session, after a Start, with the Phase 10 and 10b scripts. Nothing changes in the current shortlist in this phase.

**Order:**
1. This pre-registration, committed before any input is built.
2. Angela's go-ahead.
3. Write `build_group6_inputs.py`. Build the inputs, record counts, outcome-blind summaries and hashes, and run the reproduction check.
4. Angela's Start, then one Autofit run.
5. `compare_group6.py`, then record the result here.
6. A PR to `staging` through the usual review.

**Known in advance:**
- **No untouched test.** The 2,756 cases include test2 and test3, which were used to choose ADB2. Group 6 is new to all of them, but a gain here is cross-validated, not held out. The 167-stretch unused pool stays unused.
- **Lot lines are not storefronts.** Retail can be upstairs or on another side of the lot, and a residential-with-store lot may have one shop on a long frontage. The 30 m and 30° thresholds miss lots on very wide streets and on curved frontage.
- **The registry is not a full census.** Class 1 properties leased all year need not file, and storefronts count reported units, not observed ones.
- **Mechanical overlap:** a café's own storefront is counted as an occupied registered storefront.
- **Correlation with other inputs:** the frame was selected on store parcels and storefronts, and set A already has `retailProperties400m`, so the new columns overlap with both.
- **Noise:** with 96 cafés, an AUC difference of 0.010 is within the noise seen so far. The rule screens for direction.

### Phase 11 inputs (December 7, 2026; no model calls)

- **Go-ahead:** Angela, after reading the pre-registration ("yes").
- **Builder:** `build_group6_inputs.py` writes, into `group6-frontage-v1/`:
  - `group6-frontage-features.csv`;
  - `group6_setADB2F.csv` (2,756 rows; rows, labels and folds asserted identical to `shortlist_train_ADB2.csv`);
  - `group6_frame_ADB2F.csv` (9,463 rows, not used in this phase);
  - `group6-prep.json`.

  It imports the frame build's unit rules, trimming, store classes and storefront radius from `build_sample_expansion.py`.
- **Sources:**
  - 26,572 store-class lots;
  - 16,427 storefront rows, 16,414 with coordinates. 13,563 are assigned to frame stretches: 1,289 vacant, 12,038 not vacant, 236 without a status.
- **Reproduction check passed:** the assigned storefront count equals `registered_storefronts` in `frame.csv` on all 9,463 frame stretches.
- **Outcome-blind summary, training rows (2,756):**

  | Column | Median | 90th percentile | Zero share | Missing |
  | --- | ---: | ---: | ---: | ---: |
  | `frontStoreShare` | 0.000 | 0.249 | 64% | 0 |
  | `frontResStoreShare` | 0.095 | 0.396 | 20% | 0 |
  | `storefronts100m` | 0.00 | 3.63 | 59% | 0 |
  | `storefrontVacantShare` | 0.000 | 0.286 | 82% of non-missing | 1,635 |

- **Frame (9,463):** the zero shares are 60%, 20%, 56% and 81% of non-missing; `storefrontVacantShare` is missing on 5,339.
- **Next:** Angela's Start for the one Autofit run.

### Phase 11 result (December 7, 2026)

**Run:**
- Autofit session `467beb`, one baseline on `group6_setADB2F.csv`: 2,756 rows, 18 inputs plus the fold column, about 108,000 TabPFN tokens.
- Started after Angela confirmed ("Start (Recommended)").
- The Autofit reports were moved into `group6-frontage-v1/reports/`.

**Comparison:** `compare_group6.py` wrote `group6-frontage-v1/comparison.json`, comparing against Phase 10 ADB2 (session `089e28`): 2,756 cases, 96 cafés, the same 9 folds.

| Model | AUC | Top 10% (276) | Top 20% (551) | Brier | Brier minus base rate |
| --- | ---: | ---: | ---: | ---: | ---: |
| TabPFN ADB2 | 0.808 (0.759–0.852) | 42 | 63 | 0.0311 | −0.0025 (−0.0040 to −0.0012) |
| TabPFN ADB2F (plus group 6) | 0.825 (0.783–0.864) | 44 | 56 | 0.0305 | −0.0031 (−0.0048 to −0.0015) |

- **AUC, ADB2F minus ADB2:** +0.018 (−0.001 to +0.037).
- **Brier, ADB2F minus ADB2:** −0.0006 (−0.0012 to −0.0000); 6 of 9 folds better.
- **AUC by pool**, ADB2 against ADB2F:

  | Pool | ADB2 | ADB2F |
  | --- | ---: | ---: |
  | Development | 0.855 | 0.856 |
  | Reserve | 0.808 | 0.901 |
  | Test2 | 0.764 | 0.800 |
  | Test3 | 0.793 | 0.804 |

**Decision rule:**
- The AUC gain of at least 0.010 is **met** (+0.018).
- Top-20% capture not lower is **not met** (56 against 63).

**Group 6 is not carried forward.** No variant of the inputs is tried, and the Phase 10 shortlist stays as it is.

## Phase 12 — group ablation of the shortlist model (pre-registered December 7, 2026, 20:50 UTC, before any input was built)

Authorized by Angela on December 7, 2026, in chat: "yes, write the pre-registration for the group ablation", after asking how much each factor contributes to the ranking score.

**Purpose.** Measure how much each input group adds to the Phase 10 shortlist model (ADB2) once the other groups are present. This is descriptive: no model, input or shortlist changes, whatever the result.

**Groups** (the 14 ADB2 inputs; `length_m` stays in every run as a control and is not ablated):

| Group | Inputs dropped |
| --- | --- |
| Foot traffic | `weekdayTrafficContext`, `weekendTrafficContext` |
| Density and access | `householdDensityContext`, `jobsDensityContext`, `destinationsDensityContext`, `transitWalkMinutesContext` |
| Retail | `retailProperties400m` |
| Income | `incomeMedianD5`, `incomeShare100kD5` |
| Restaurants and bakeries | `restaurants400m`, `bakeries400m`, `restaurantsOnStretch`, `bakeriesOnStretch` |

**Inputs.** `build_ablation_inputs.py` writes into `ablation-v1/`:
- one file per group: `shortlist_train_ADB2.csv` with that group's columns removed;
- `replicate_ADB2.csv`: an unchanged copy of `shortlist_train_ADB2.csv`, for a repeat of the full model;
- `ablation-inputs.json`: hashes and column lists.

It asserts that rows, labels, folds and every kept column are identical to `shortlist_train_ADB2.csv`. No new data is read.

**Runs:** six Autofit baselines, each with the Phase 10 settings (predefined `fold` column, `max_iterations=1`, the Brier metric file, report model none), about 108,000 TabPFN tokens each and about 650,000 in all:
- five drop-one runs, one per group;
- one replicate of the full model, to measure run-to-run variation.

They run only after Angela's Start. One Start question lists all six runs.

**Comparison.** `compare_ablation.py` compares each run with the Phase 10 full model, session `089e28`, on the same 2,756 cases (96 cafés) and 9 folds. For each run:
- out-of-fold AUC, and AUC full minus run, with a paired-bootstrap interval (`default_rng(0)`, 5,000 resamples);
- top-10% (276) and top-20% (551) capture, and their difference from the full model;
- Brier minus the training-fold base rate, and Brier run minus full, with intervals.

The replicate's differences from `089e28` give the run-to-run variation; each group's differences are reported beside it.

**Reporting.** A table per group of the numbers above, with no ranking of groups beyond the numbers and no verdict. Groups are not added or removed from the shortlist model on this result; any change needs a new pre-registration.

**Order:**
1. This pre-registration, committed before any input is built.
2. Angela's go-ahead.
3. Build the inputs and record their hashes.
4. Angela's Start, then the six runs.
5. Compare and record the result here.
6. A PR to `staging` through the usual review.

**Known in advance:**
- **Drop-one measures unique contribution.** Signal that two groups share, such as foot traffic, retail and restaurants all rising on commercial corridors, is credited to neither. So the drops do not add up to the full model's AUC, and a small drop does not mean a group carries no information.
- **Out-of-fold, not held out.** The 2,756 cases include every test set, so these are cross-validated figures.
- **Noise:** with 96 cafés, differences of about 0.01 in AUC or a few cafés in capture are within the bootstrap intervals seen so far.
- **Interactions** between groups are not measured.
- The earlier group tests (income on test2, restaurants and bakeries on test3) used other training sets and baselines, so their numbers are not directly comparable with these.

### Phase 12 inputs (December 7, 2026; no model calls)

- **Go-ahead:** Angela, after reading the pre-registration ("yes").
- **Builder:** `build_ablation_inputs.py` wrote six files into `ablation-v1/`, with `ablation-inputs.json` recording their hashes and column lists:
  - `ablate_foot_traffic.csv` (12 inputs);
  - `ablate_density_access.csv` (10 inputs);
  - `ablate_retail.csv` (13 inputs);
  - `ablate_income.csv` (12 inputs);
  - `ablate_restaurants_bakeries.csv` (10 inputs);
  - `replicate_ADB2.csv` (14 inputs, byte-identical to `shortlist_train_ADB2.csv`).
- **Checks passed:**
  - the source matches the hash recorded in Phase 10;
  - the five groups plus `length_m` cover the 14 inputs exactly, with no overlap;
  - every file keeps the 2,756 rows (96 cafés), labels, folds and kept columns unchanged.
- **Next:** Angela's Start for the six runs.

### Phase 12 result (December 7, 2026)

**Runs:**
- Six Autofit baselines, started after Angela confirmed ("Start (Recommended)").
- Sessions:

  | Run | Session |
  | --- | --- |
  | Foot traffic dropped | `d5da28` |
  | Density and access dropped | `38c15d` |
  | Retail dropped | `8d7d6a` |
  | Income dropped | `0d13a5` |
  | Restaurants and bakeries dropped | `2b0a46` |
  | Replicate of the full model | `333754` |

- About 108,000 TabPFN tokens each. The Autofit reports were moved into `ablation-v1/reports/`.

**Comparison:** `compare_ablation.py` wrote `ablation-v1/comparison.json`, comparing each run with the Phase 10 full model (session `089e28`): 2,756 cases, 96 cafés, the same 9 folds. It asserts, by file name, that each session scored its own pre-registered file. The reviewer also checked the sessions' dataset hashes and column lists by hand.

| Run | AUC | AUC, full minus run (95% interval) | Top 10% (276) | Top 20% (551) | Brier, run minus full (95% interval) |
| --- | ---: | --- | ---: | ---: | --- |
| Full model (`089e28`) | 0.808 | — | 42 | 63 | — |
| Replicate | 0.808 | +0.000 | 42 | 63 | +0.0000 |
| Foot traffic dropped | 0.804 | +0.004 (−0.002 to +0.010) | 43 | 63 | −0.0001 (−0.0003 to +0.0000) |
| Density and access dropped | 0.803 | +0.005 (−0.003 to +0.012) | 41 | 59 | +0.0001 (−0.0001 to +0.0003) |
| Retail dropped | 0.807 | +0.001 (−0.002 to +0.003) | 40 | 62 | +0.0001 (−0.0000 to +0.0001) |
| Income dropped | 0.780 | +0.028 (+0.009 to +0.046) | 33 | 56 | +0.0009 (+0.0003 to +0.0015) |
| Restaurants and bakeries dropped | 0.770 | +0.038 (+0.008 to +0.068) | 38 | 58 | +0.0011 (+0.0003 to +0.0020) |

- **Brier minus the training-fold base rate** (95% interval):

  | Run | Brier minus base rate |
  | --- | --- |
  | Full model and replicate | −0.0025 (−0.0040 to −0.0012) |
  | Foot traffic dropped | −0.0026 (−0.0042 to −0.0012) |
  | Density and access dropped | −0.0024 (−0.0039 to −0.0011) |
  | Retail dropped | −0.0025 (−0.0039 to −0.0011) |
  | Income dropped | −0.0016 (−0.0028 to −0.0006) |
  | Restaurants and bakeries dropped | −0.0014 (−0.0022 to −0.0006) |

- **Run-to-run variation:** none. The replicate's out-of-fold predictions match `089e28` exactly. So the differences above are not run-to-run variation, though the bootstrap intervals still show sampling noise.
- **Limits** are as set out in the pre-registration:
  - drop-one shows only unique contribution, and signal that groups share is credited to none;
  - the figures are cross-validated, not held out;
  - interactions are not measured.
- No model, input or shortlist changes follow from this result.

## Phase 13 — logistic regression benchmark for the shortlist model (pre-registered December 7, 2026, 21:10 UTC, before any model was fitted)

Authorized by Angela on December 7, 2026, in chat: "i merged PR #65, write the regression pre-registration", after asking whether a multivariate regression should be compared with the TabPFN results.

**Purpose.** Compare the shortlist model (TabPFN ADB2) with a linear benchmark on the same 14 inputs, and report the regression's standardised coefficients. The logistic benchmark was part of every comparison through Phase 6, but was not run for the restaurant and bakery inputs, the 2,756-stretch training set or any sealed test. This is descriptive: no model, input or shortlist changes, whatever the result.

**Models** (fixed now; both are reported):
- **Logistic L:** the earlier benchmark, unchanged. A scikit-learn pipeline, fitted inside each training fold: median imputation, standardisation, then `LogisticRegression(C=1.0, max_iter=3000)`, an L2 penalty.
- **Logistic L-log:** the same pipeline, with `log1p` applied first to the skewed non-negative inputs:
  - weekday and weekend foot traffic;
  - household, jobs and destination density;
  - retail properties within 400 m;
  - median household income;
  - the four restaurant and bakery counts.

  The other three inputs, subway walking minutes, stretch length and the share over $100k, enter as they are. The script asserts that every transformed value is non-negative.

**Evaluations:**
1. **Cross-validated, 2,756 stretches.** Inputs `shortlist-v1/shortlist_train_ADB2.csv` (96 cafés), with the Phase 10 folds. Compared with TabPFN session `089e28`'s out-of-fold predictions on the same cases.
2. **Retrospective test3.** Both versions are fitted once on the 737 development stretches (`group5-business-v1/group5_setADB2.csv`) and score `test3-validation-v1/test3_setADB2.csv` once. They are compared with TabPFN ADB2's test3 prediction (session `8cad95`, `pred_ADB2.csv`).
   - Primary: the pre-registered test3 labels (776 stretches, 39 cafés).
   - Secondary: the relabelled set (775 stretches, 41 cafés).
   - Test3's labels and TabPFN's result there are already known, so this is a retrospective check, not a sealed test.
3. **Coefficients.** Each version is fitted on all 2,756 stretches, and its standardised coefficients and odds ratio per standard deviation are reported. Their spread across the 9 training-fold fits is reported as well: minimum, maximum and the number of fits with each sign.

**Measures**, for each model, in each evaluation:
- AUC;
- top-10% and top-20% capture (276 and 551 in the cross-validation; 78 and 155 on test3);
- Brier;
- Brier minus the base rate: in the cross-validation, the training-fold base rate; on test3, the development base rate (0.0407), as in the test3 record.

Differences, TabPFN minus each logistic version, use a paired case bootstrap (`default_rng(0)`, 5,000 resamples) for AUC and Brier.

**Script:** `benchmark_logistic.py` writes `logistic-benchmark-v1/benchmark.json` and per-case predictions. It checks the input hashes against those recorded in Phases 10 and test3. It makes no model API calls and uses no TabPFN tokens, so no Start is needed.

**Reporting.** The numbers above, beside TabPFN, with no verdict and no ranking of inputs beyond the coefficients themselves. Whether a regression should serve the product as a simpler model or a fallback is a separate decision for Angela.

**Order:**
1. This pre-registration, committed before any model is fitted.
2. Angela's go-ahead.
3. Write and run `benchmark_logistic.py` once.
4. Record the result here and open a PR to `staging` through the usual review.

No model, setting, transform or input changes after any result is seen. Any change needs a new pre-registration.

**Known in advance:**
- **Correlated inputs.** Foot traffic, retail, density and restaurants move together, so coefficients split shared signal unevenly and can change sign between folds. They describe the fit, not causes. Phase 12's group ablation remains the measure of what each group adds.
- **No new held-out evidence.** The cross-validation reuses data that chose ADB2, and test3 has been seen.
- **Fixed regularisation.** The L2 penalty with C = 1 is not tuned, and a tuned regression might score differently. It is kept fixed for comparability with Phases 2–6.
- **Noise.** With 96 (and on test3, 39) cafés, AUC differences of a few hundredths are within the intervals seen so far.

### Phase 13 result (run December 8, 2026)

Angela's go-ahead, in chat: "yes". `benchmark_logistic.py` ran once (script SHA-256 `c16cef7f…fba32`). An earlier invocation stopped on a bug in the script's own column-name check, before any model was fitted or any result was produced; only that check was corrected. All input hashes matched the Phase 10 and test3 records. TabPFN's numbers below reproduce those already recorded for sessions `089e28` and `8cad95`. Outputs are in `logistic-benchmark-v1/`: `benchmark.json`, `cv-predictions.csv` and `test3-predictions.csv`.

**Cross-validated, 2,756 stretches, 96 cafés, Phase 10 folds:**

| Model | AUC (95% interval) | Top 10% (276) | Top 20% (551) | Brier | Brier minus base rate |
| --- | --- | ---: | ---: | ---: | --- |
| TabPFN ADB2 | 0.808 (0.759 to 0.852) | 42 | 63 | 0.03115 | −0.0025 (−0.0040 to −0.0012) |
| Logistic L | 0.772 (0.717 to 0.821) | 37 | 56 | 0.03144 | −0.0022 (−0.0042 to −0.0003) |
| Logistic L-log | 0.795 (0.744 to 0.841) | 39 | 62 | 0.03126 | −0.0024 (−0.0042 to −0.0007) |

| TabPFN minus | AUC | Top 10% | Top 20% | Brier |
| --- | --- | ---: | ---: | --- |
| Logistic L | +0.036 (+0.013 to +0.061) | +5 | +7 | −0.0003 (−0.0012 to +0.0007) |
| Logistic L-log | +0.013 (−0.003 to +0.029) | +3 | +1 | −0.0001 (−0.0007 to +0.0005) |

**Retrospective test3: fitted on the 737 development stretches, base rate 0.0407.**

| Model | Primary, 776 / 39: AUC (95% interval) | Top 10% (78) | Top 20% (155) | Brier minus base rate | Secondary, 775 / 41: AUC | Top 10% | Top 20% |
| --- | --- | ---: | ---: | --- | --- | ---: | ---: |
| TabPFN ADB2 | 0.802 (0.728 to 0.869) | 18 | 23 | −0.0047 (−0.0082 to −0.0017) | 0.787 | 18 | 23 |
| Logistic L | 0.735 (0.646 to 0.819) | 15 | 19 | −0.0030 (−0.0078 to +0.0011) | 0.723 | 15 | 20 |
| Logistic L-log | 0.773 (0.691 to 0.846) | 17 | 22 | −0.0045 (−0.0091 to −0.0005) | 0.758 | 17 | 23 |

| TabPFN minus, test3 | Primary AUC | Primary Brier | Secondary AUC | Secondary Brier |
| --- | --- | --- | --- | --- |
| Logistic L | +0.067 (+0.022 to +0.116) | −0.0017 (−0.0042 to +0.0010) | +0.065 (+0.021 to +0.113) | −0.0016 (−0.0042 to +0.0012) |
| Logistic L-log | +0.029 (−0.003 to +0.065) | −0.0002 (−0.0019 to +0.0017) | +0.030 (−0.003 to +0.066) | −0.0002 (−0.0020 to +0.0018) |

**Coefficients per standard deviation**: full fit on 2,756 stretches, odds ratio in brackets, then the range over the 9 fold fits and the number of those fits that are positive or negative. They describe the fit, not causes (see "Known in advance").

| Input | Logistic L | Fold range (+/−) | Logistic L-log | Fold range (+/−) |
| --- | --- | --- | --- | --- |
| restaurantsOnStretch | +0.56 (1.75) | +0.51 to +0.59 (9/0) | +0.73 (2.08) | +0.69 to +0.79 (9/0) |
| incomeShare100kD5 | +0.53 (1.69) | +0.32 to +0.64 (9/0) | +0.35 (1.42) | +0.16 to +0.46 (9/0) |
| householdDensityContext | +0.22 (1.25) | +0.14 to +0.30 (9/0) | +0.49 (1.63) | +0.33 to +0.69 (9/0) |
| incomeMedianD5 | +0.06 (1.06) | −0.08 to +0.25 (7/2) | +0.26 (1.29) | +0.12 to +0.47 (9/0) |
| transitWalkMinutesContext | −0.24 (0.78) | −0.59 to −0.14 (0/9) | −0.02 (0.98) | −0.34 to +0.09 (5/4) |
| length_m | −0.15 (0.86) | −0.22 to −0.11 (0/9) | −0.20 (0.82) | −0.27 to −0.15 (0/9) |
| weekdayTrafficContext | +0.08 (1.08) | −0.00 to +0.21 (8/1) | +0.19 (1.22) | +0.12 to +0.33 (9/0) |
| weekendTrafficContext | −0.10 (0.90) | −0.24 to −0.04 (0/9) | −0.18 (0.84) | −0.29 to −0.12 (0/9) |
| bakeriesOnStretch | −0.14 (0.87) | −0.19 to −0.08 (0/9) | −0.09 (0.91) | −0.16 to −0.05 (0/9) |
| retailProperties400m | +0.13 (1.14) | −0.05 to +0.25 (8/1) | +0.11 (1.12) | −0.02 to +0.23 (8/1) |
| jobsDensityContext | +0.11 (1.12) | +0.08 to +0.14 (9/0) | +0.06 (1.06) | −0.04 to +0.15 (8/1) |
| destinationsDensityContext | +0.03 (1.04) | −0.03 to +0.11 (8/1) | +0.07 (1.08) | +0.01 to +0.20 (9/0) |
| restaurants400m | −0.05 (0.95) | −0.14 to +0.05 (2/7) | −0.07 (0.93) | −0.24 to +0.01 (2/7) |
| bakeries400m | −0.04 (0.97) | −0.12 to +0.11 (3/6) | +0.09 (1.09) | −0.00 to +0.20 (8/1) |

As pre-registered, nothing changes: the shortlist model, its inputs and the shortlist stay as they are. Whether a regression should serve the product as a simpler model or a fallback is Angela's decision.

## Decisions after Phase 13 (Angela, December 8, 2026, chat)

These were taken after Angela merged PR #66, in answer to one question each.

1. **Blank Street Coffee counts as a chain.** It is company-owned and operates in New York, Boston, DC and London.
   - **Where it is recorded:** a new name-rule file, `labelling-v1/decisions-2026-12-08/name-decisions-additions.json`. `flag_shortlist_catalogue.py` now applies it first, ahead of the other newest-first rule files.
   - **Earlier records are unchanged:** the development rule file and every pool's rule file. So is every label set, since none was rebuilt.
   - **Effect on labels:** none. Under labelling rule 6, a stretch with only a chain café is unknown, never negative, as it was when Blank Street was "needs review".
   - **Catalogue flags rerun:** no flag changed.
     - Blank Street appears on 52 of the 6,647 in-scope stretches. Its class changed from "needs review" to "chain" in the candidate text on all 52, and in the reason text on 34.
     - Candidate classes in scope went from 361 chain and 191 needs-review to 382 and 170.
     - The scope counts, the no-known-café view and `shortlist-open-candidates.csv` are identical to Phase 10b.
     - The rule-order check now finds 31 candidates classed differently under development-first order (10 before). The flag count that differs is unchanged at 6: the development file still says "needs review".
   - The Phase 10b outputs are kept in `shortlist-v1/phase10b-original/`.
2. **311 conditions dropped.** The variable search closes at the six groups tested; nothing is downloaded.
3. **Compact score check dropped.** It required confirmation on an untouched test, and none remains: the reserve, test2 and test3 are all used. Phase 12's ablation and Phase 13's coefficients describe what drives the score.

**Next:** scoping, with no product code, of how the score reaches the product. The Scout Map gets score bands (top 10%, top 20%, the rest). A ranked list of stretches without a known café, filtered by catalogue flag, pans the map to each stretch. The scoping covers the data export and a mock-up, through the AGENTS.md design steps. Angela approves the design before any product change.
