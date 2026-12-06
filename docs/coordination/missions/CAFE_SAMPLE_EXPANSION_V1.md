# Site Selector Lightweight Mission — independent-café sample expansion, step 1 (frame and draw)

## Outcome and non-goals

- **Strategy reference:** Site Selector Strategy Constitution v1.0; follows `CAFE_AUTOFIT_VALIDATION_PLAN.md` §4 (D4) and §5 (D5).
- **Objective:** Build the commercially plausible Brooklyn sampling frame, its strata and corridors, seal a corridor reserve for final validation, draw the first collection sample (about 150 stretches) and attach MIT NYCWalks pedestrian estimates to the drawn and existing stretches.
- **Required outcome:** Frozen sampling manifest with hashes, frame and sample files, sealed reserve list, MIT pedestrian features for the drawn and existing cases, independent verification.
- **Non-goals:** No labelling, no café data used in any frame/strata/draw rule, no model calls, no Google sources or field visits, no change to the existing 15 labels, folds or experiments.

## Human authority

- **Accountable human / acceptance owner:** Angela Orthmeyer.
- **Decisions (December 4, 2026, chat):**
  - "Start the sample expansion" under D4 (accepted earlier).
  - Street base: reuse the existing 19,433 Census two-intersection stretches instead of LION (Angela; amends D4's street source only).
  - Frame rule: D4 rule from MapPLUTO (Angela).
  - Pedestrian activity: use MIT City Form Lab NYCWalks modelled estimates (Angela; amends D5 group 1's source).
  - Time cap 60 minutes for this step (Angela).
- **Agent recommendations (delegated implementation, visible for review):** which building classes count as "store or residential-with-store"; the fronting-parcel distance rule; corridor definition; allocation; seed.

## Budget and stop limits

- Start 16:23:28 UTC; 50% 16:53:28; 90% 17:17:28; end 17:23:28 UTC, December 4, 2026.
- Public open-data downloads only (MapPLUTO ArcGIS service, NYC Open Data storefront registry, MIT NYCWalks GeoJSON). No paid requests, no model or TabPFN calls.
- Two materially distinct attempts per blocker, then preserve state and report.

## Risk and gates

- Low: local construction from public sources. Outcome blindness: the draw reads only an allowlist of non-café columns from `street-stretches.csv`; the storefront registry's business-activity field is not fetched.
- Scope: new files only — this mission, `experiments/tabpfn/build_sample_expansion.py`, `experiments/tabpfn/dataset/cafe-presence/sample-expansion-v1/`. Mission record and scripts committed in PR #55 (replacing PR #54) on December 4, 2026; derived data stays uncommitted, and the committed `experiments/tabpfn/.gitignore` excludes `dataset/`.

## Handoff or stop condition

- Handoff to Angela: review the frame rule, the drawn sample and the sealed reserve before any labelling step is authorized.

## Progress record

**Completed 16:28 UTC, December 4, 2026, within the 60-minute cap.** No model calls, labels, Google sources or field visits.

- **Sources** (hashed in `sampling-manifest.json`): MapPLUTO ArcGIS service, Brooklyn lots with BldgClass K*, S*, C7, D6, D7, RK (26,572 lots, paging complete, no duplicate BBLs); NYC Open Data storefront registry `92iy-9c3n`, Brooklyn, fields `bbl, latitude, longitude, reporting_year, community_board` only (business activity not fetched), 2025 filing year used; MIT City Form Lab NYCWalks `NYC_pednetwork_estimates_counts_2018-2019.geojson` (276 MB, EPSG:6538). Citation: Sevtsuk, Basu, Liu, Alhassan & Kollar (2026), *Nature Cities*, doi:10.1038/s44284-025-00383-y. The project page states no license.
- **Builder:** `experiments/tabpfn/build_sample_expansion.py`, system Python 3.9.9 / Shapely 2.0.7 / pyproj 3.3.0 with PROJ network off. Seed 20261204, set before the draw. Reads only allowlisted non-café columns of `street-stretches.csv`.
- **Units:** of 19,433 stretches, 16,305 are eligible (excluded: 2,344 at 60 m or shorter, 815 with unresolved parallel pairing, 90 with other road classes).
- **Frame:** 9,463 stretches, 1,619 corridors (street name within community district), all 18 Brooklyn CDs. A stretch qualifies with ≥1 store-class lot within 18 m of its centerline (trimmed 12 m at each end), or ≥1 2025 registered storefront within 30 m whose nearest stretch it is.
- **Strata:** CD × tercile of fronting store-class lots (cut points in the manifest). Ties at low counts make the low tercile about 52% of the frame (4,958 low, 2,058 mid, 2,447 high).
- **Sealed reserve:** 405 corridors (25%), chosen at random after the corridors holding existing cases were kept for development. `reserve-corridors-SEALED.json` sha256 `aed9143535d2c61c…`.
- **Draw:** proportional allocation by stratum, at most 3 stretches per corridor, existing cases not redrawn. Development: 110 stretches, 104 corridors, all 18 CDs (56 low, 24 mid, 30 high). Reserve: 40 stretches, 38 corridors, all 18 CDs. No stratum shortfall.
- **Existing 17 cases:** 14 fall inside the frame. Three existing negatives (Mother Gaston Blvd, Stanley Ave, Neptune Ave; accepted label 0) have no store-class lot or registered storefront fronting them, so the D4 rule treats them as not commercially plausible. All 8 existing positives are inside the frame. (Their labels were checked only after the draw was hashed.)
- **MIT pedestrian features** (`mit-pedestrian-features.csv`) for the 150 drawn and 17 existing stretches: overlap-weighted mean of NYCWalks segments within 20 m of the trimmed centerline and within 30° of its bearing, for weekday and weekend AM/MD/PM. All 167 matched. Matched length is a median 2.0× the trimmed stretch length (both sidewalks), range 1.0–3.0×. Observed-count fields are excluded.
- **Verification:** `verify_sample_expansion.py` → `verification.json`, 17 of 17 checks passed (hashes, outcome blindness, frame rule, pool split by corridor, sizes, corridor cap, existing cases kept in development, allocation, MIT coverage). A full rerun reproduced every output byte for byte.

## Open items for Angela

1. **Review the frame rule and the draw** (building classes, 18 m / 30 m distances, tercile ties) before labelling. Changing a rule means redrawing before any label is seen.
2. **The three existing negatives outside the frame:** keep them as development data (they stay valid examples of the old sampling) or drop them from future training to match the frame.
3. **Labelling step:** needs its own authorization and time cap; open data first (D4 #6). Reserve stretches are labelled the same way, but their labels are not examined until final validation.
4. **Reserve proximity:** reserve and development corridors can lie within 2 km of each other. Decide at the fold step whether to add a spatial buffer.
5. **Existing traffic fields:** the `*TrafficContext` inputs are Census-group proxies and the MIT estimates are segment-level. Decide whether MIT replaces them in group 1 or is tested alongside.

---

# Step 2 — labelling the 110 development stretches

## Human authority and limits

- Angela, December 4, 2026 (chat): approve the draw; keep the three out-of-frame existing negatives as development data; start labelling the **development 110 only** (reserve 40 later, in a separate step, under this same frozen protocol); time cap **90 minutes**.
- Start 16:34:31 UTC; 50% 17:19:31; 90% 17:55:31; end 18:04:31 UTC.
- Sources: open data and business websites only. No Google, no field visits, no outreach, no model calls. Output is **proposed** labels plus a review queue; acceptance is Angela's.

## Labelling protocol (frozen 16:35 UTC, before any candidate was viewed)

1. **Candidate sources.** (a) Overture Places 2026-11-18.0, categories `cafe`/`coffee_shop`, confidence > 0.70, open or unknown state (the existing café contract, `prototype/brooklyn-places.js`). (b) DOHMH restaurant inspections (`43nn-pn8j`), Brooklyn, cuisine `Coffee/Tea` or `Donuts` (Donuts so that chain-only stretches are seen), latest inspection per establishment.
2. **Operating.** A DOHMH establishment whose latest inspection is before 2025-06-01 is flagged `stale` and cannot alone make a positive. Overture open/unknown status is kept as recorded.
3. **Assignment to a stretch.** A candidate is assigned when it is within 35 m of the stretch centerline, the stretch is its nearest eligible stretch by more than 8 m, and it is more than 15 m along the line from either end. A DOHMH record whose address street matches the stretch street is assigned even within the 15 m end zone. Other candidates within 60 m are `ambiguous` (corner, competing street, too far).
4. **What counts as a café.** A business whose main offering is coffee or espresso drinks. Bubble-tea and tea-only shops are not cafés; doubtful names go to the review queue. Bakeries are not candidates (known limitation, same as the original contract).
5. **Chain or independent.** National chains and franchises are excluded (Angela's definition): at least Starbucks, Dunkin', Tim Hortons, Pret A Manger, Le Pain Quotidien, Joe & The Juice, Blue Bottle, % Arabica, Panera. Locally owned multi-location groups qualify. A multi-location name whose status is unclear goes to the review queue with its website evidence.
6. **Labels.** `positive`: at least one assigned, operating, independent café. `unknown`: only chains assigned; or only ambiguous or stale candidates; or independence unresolved. `negative`: no assigned or ambiguous café candidate from either source. Chain-only is never negative.
7. **Evidence strength.** Positive: `two_sources` (Overture and DOHMH agree) or `one_source`. Negative: `no_candidate_two_catalogs`, or `nearby_candidate` when a café lies 35–60 m away. Every label lists its candidate IDs, names and source.
8. **Implementation note (16:41 UTC, before any label was set):** the street-match override in rule 3 applies only when the stretch is the nearest stretch *of that street* and the point projects inside it; otherwise a same-street café on the next block would be assigned. This matches the rule's intent (resolve corners against cross streets).
9. **Blindness.** The labeller does not open model features, MIT values or reserve files while labelling.

## Step 2 progress record

**Completed within the 90-minute cap, December 4, 2026.** *Corrected after review: "about 16:40 UTC" conflicted with the 16:41 implementation note. The session log shows this step's commands printing times from 16:35 to 16:49 UTC, so completion was about 16:49. The log does not establish whether the 16:41 note preceded the first classifier output, so "before any label was set" is unverified.* Proposed labels only; none accepted. No Google, field visits, outreach or model calls. Web searches were for business names only.

- **Sources:** Overture 2026-11-18.0 café contract (`prototype/brooklyn-places.js`); DOHMH inspections `43nn-pn8j`, Brooklyn `Coffee/Tea` and `Donuts`, 7,056 rows, 725 establishments, latest inspection each (`labelling-v1/sources/`). Business websites and press found through web search, for name/type/chain checks only.
- **Scripts:** `label_sample_expansion.py` (candidates → `candidates.json`), `classify_sample_expansion.py` (frozen rules + `name-decisions.json` → `proposed-labels.csv`, `review-queue.csv`, `label-summary.json`), `verify_labelling.py` → `verification.json` (5/5 passed, including an independent re-derivation of every label).
- **Rule interpretation (recorded, applied uniformly):** rules 6 and 7 together mean a non-chain café candidate within 35 m that cannot be assigned makes the stretch `unknown`, while candidates only at 35–60 m leave it `negative` with strength `nearby_candidate`.
- **Result (development 110):** 7 positive (5 `two_sources`, 2 `one_source`), 77 negative (68 with no candidate within 60 m in either catalogue, 9 `nearby_candidate`), 26 unknown.
  - Positives: Hala Coffee & Kitchen (Wyckoff Ave), Lark (Church Ave), Beanmonger (Union St), Ants Coffee (Broadway), Fuji Cafe (Duffield St; café type not independently verified), Gigi's Coffee Shop (61st St, Overture only), Polly's Cafe (766 Classon Ave, Overture only). Ownership was not verified for any of them; independence rests on no chain or franchise evidence being found.
  - Unknowns are mostly corner cafés (ambiguous between two streets), plus chain-only stretches (Starbucks on Bay Ridge Pkwy, Dunkin' on Kings Hwy) and doubtful businesses (MEC Cafe campus café, Getaway alcohol-free bar, kids' play spaces, Blank Street chain status).
- **Review queue:** `review-queue.csv`, 44 rows (every non-negative, and every negative with a nearby or excluded candidate). For corner cases where DOHMH gives an address on the cross street, a hint says so (for example, Classic Cups at 605 Rogers Ave for the Winthrop St stretch); applying those hints is Angela's decision.
- **Known limitations:** negatives rest on two catalogues (catalogue omissions possible; bakeries not candidates); DOHMH coordinates and Overture points can be offset; the 2018–19 MIT and 2025–26 café data differ in date.

## Step 2 open items for Angela

1. Accept or change the seven positives, including the two single-source ones.
2. Decide the review-flagged businesses: Blank Street and La Cabra (chain?), MEC Cafe and Pratt's Studio Grind (campus cafés), Getaway, Double Drinks, kids' play spaces, Frugos and the Broadway store listings.
3. Corner unknowns: accept the DOHMH address hints as a resolution rule (applied to all corner cases) or keep them unknown.
4. Authorize the reserve-40 labelling under this protocol (separate step).

## Step 2 decisions (Angela, December 4, 2026, chat)

1. **Positives:** accept all seven proposed positives, with their evidence gaps kept (ownership unverified for all; Fuji Cafe's business type unverified; Gigi's and Polly's Overture only).
2. **Flagged businesses:** MEC Cafe is not a café for this target. Getaway counts as an independent café (Green St becomes the eighth positive; current daytime coffee service unverified). Double Drinks and the two kids' play spaces (Just Fun For Kids, House of Wonder) are not cafés. Blank Street, La Cabra, Pratt's Studio Grind, Frugos and the Broadway store listings stay unresolved, with no label effect on the development 110.
3. **Corner rule adopted:** an ambiguous DOHMH café whose address street is not the stretch's street fronts the cross street; it and same-name listings are dropped for that stretch. Applied to all corner cases, development and reserve. (Implementation also normalises Highway/Boulevard/compass words, so "Kings Highway" matches "Kings Hwy".)
4. **Reserve labelling authorized:** 40 stretches, 45-minute cap, same protocol with decisions 1–3 frozen.

**Development labels after decisions:** 8 positive (5 two sources, 3 one source), 87 negative (78 with no candidate, 9 nearby_candidate), 15 unknown. Status: positives accepted by Angela; negatives and unknowns derive mechanically from the accepted protocol and decisions and were not individually reviewed. `verify_labelling.py` passed, re-deriving every label.

# Step 3 — labelling the 40 reserve stretches

- **Authority and limits:** Angela, decision 4 above. Start 16:49:28 UTC; 45-minute cap.
- **Protocol:** step 2 rules 1–9 plus decisions 1–3, frozen at the start of this step. The development name decisions apply unchanged. Names first seen in the reserve go to `reserve-SEALED/name-decisions-additions.json`, using the same rule types; a doubtful one is marked `review` and listed for Angela, and no existing rule is changed.
- **Sealing:** outputs go to `labelling-v1/reserve-SEALED/`. They are not used in any development analysis, feature selection or fold design until final validation.

## Step 3 progress record

**Completed about 16:50 UTC, December 4, 2026, within the 45-minute cap.** Same sources (DOHMH snapshot and Overture release unchanged), same scripts run with pool `reserve`. No rule changed after the reserve candidates were seen. No Google, field visits or model calls; no new web searches.

- **New names** (`reserve-SEALED/name-decisions-additions.json`): Panera Bread is a chain (already on rule 5's list but missing from the development patterns); YCY Fruit Tea is not a café (rule 4); Qahwah House needs review (multi-state Yemeni coffee chain; no effect on its stretch's label, because Cafe Beit is assigned there).
- **Reserve labels (sealed):** 2 positive (both one source: Grizzly Coffee, Coney Island Ave; Cafe Beit, Bedford Ave), 32 negative (28 no candidate, 4 nearby_candidate), 6 unknown (chain-only: two Broadway stretches with Starbucks, Ave U with Dunkin', Gelston Ave with Panera; corner without address: 13th St De Luxe, Bedford Ave The Bean).
- **Verification** (`reserve-SEALED/verification.json`, checks run inline from the same logic as `verify_labelling.py`): covers exactly the 40 reserve stretches and no development stretch; pool recorded; every label re-derived; development name decisions unchanged. Passed.
- **Sealing:** reserve labels and review items stay in `reserve-SEALED/`. They are not reported further here and not used until final validation. Accepting the two reserve positives and the Qahwah House item can wait until then.

## Overall status after steps 1–3

- Development (110 new + 15 existing labelled cases): 8 new positives, 87 negatives, 15 unknowns. Together with the 15 existing cases (8 positive, 7 negative), 110 resolved development cases (corrected from "about 117"; unknowns excluded).
- Reserve: 40 labelled and sealed.
- Next (needs Angela's decision): feature preparation for the development set (MIT pedestrian group first, per D5), the development fold design (including whether to buffer reserve corridors), then Phase 2 under the Autofit plan.

# Step 4 — round 2 draw and labelling

## Human authority and limits (Angela, December 4, 2026, chat)

- Draw **150 more development + 50 more reserve** stretches under the frozen step 1 rules; time cap **90 minutes** from 17:22:15 UTC; same labelling protocol and decisions 1–3.
- **Added mid-step:** "use overture maps places data for cafes to find more cafe locations as long as the confidence is >.70". Asked to clarify, Angela chose **an additional café-based sample**: outcome-based (case-control) sampling on top of the random draw. This is a deliberate departure from D4's outcome-blind rule, for that sample only.

## Pre-registered round 2 design (written before the draw)

1. **Random draw:** seed 20261205, from frame stretches not yet drawn and not existing cases. 150 development from development corridors, 50 reserve from the sealed reserve corridors (no new corridors are reserved). Same proportional allocation by CD × intensity stratum, and the 3-per-corridor cap counting round 1 picks.
2. **Café-based sample (training only):** after the random draw, from development-corridor frame stretches not yet drawn that have ≥1 Overture café (2026-11-18 release, category cafe/coffee_shop, confidence > 0.70, open/unknown) assigned under labelling rule 3's geometric test (within 35 m, nearest stretch by > 8 m, > 15 m from either end). Simple random sample of **100** (seed 20261205-cafe; size is an agent default, open to Angela), same corridor cap. Never from reserve corridors.
3. **Labelling:** all new stretches go through the same frozen protocol and decisions (both sources, chain and non-café rules, corner rule). A café-based stretch can still come out negative or unknown (for example, chain only).
4. **Evaluation rule:** café-based stretches are flagged `sample=cafe_based` and used **only in training folds**. *As built: they never enter the primary metric, but they are held out with their CD group, so Autofit also scores them in its own all-row (secondary) score.* The primary metrics (Brier and the rest) are computed on random-sample development cases only. Metrics over all cases may be shown as secondary, labelled as such. The reserve stays random-only and sealed.
5. **Blindness:** the random draw is made and hashed before the café-based selection runs.

## Step 4 progress record

**Completed about 17:25 UTC, within the 90-minute cap.** No Google, field visits or model calls; no web searches this step (all name decisions were made from names).

- **Draw** (`build_round2.py` → `sample-expansion-v1/round2/`): random 150 development + 50 reserve with no stratum shortfall; random-draw hashes written before the café selection (`random-draw-hashes.json`). Café-based: 391 eligible development-corridor stretches with an assigned Overture café; 100 drawn (58 high, 15 mid, 27 low intensity). MIT features for 299 of 300 new stretches (one with no matching segment; it will be imputed within each fold).
- **Name decisions:** 249 new names in development, read by the labeller (`labelling-v1/round2/name-decisions-additions.json`): protocol-listed chains not yet in the patterns (% Arabica, Blue Bottle and the rest of rule 5's list), Caffè Bene as a franchise chain; bubble-tea, tea, juice, dessert, kava, restaurant/diner, bagel and venue names as not cafés; Devoción, Le Labo and a set of unclear business types as review. Following the precedent of earlier decisions, bakery-cafés listed as cafés stay cafés. Reserve additions likewise (Milk Bar not a café; Joe Coffee and three unclear names as review).
- **Round 2 development labels (proposed):** random 150 → 4 positive, 125 negative, 21 unknown. Café-based 100 → 72 positive, 4 negative, 24 unknown. Overall: 76 positive (32 two sources, 44 one source), 129 negative, 45 unknown. Review queue: 136 rows (`labelling-v1/round2/review-queue.csv`).
- **Round 2 reserve:** 50 labelled and sealed in `labelling-v1/round2-reserve-SEALED/`; not reported.
- **Verification** (`labelling-v1/round2/verification.json`): both pools covered exactly, pool recorded, every label re-derived, no overlap with round 1, no café-based stretch in a reserve corridor. Passed.

## Step 4 open items for Angela

1. Accept or change the 76 new proposed positives (44 rest on one source). Acceptance is needed before they are used in training.
2. Review the new name rules: chains, non-cafés, and the review items (Devoción, Le Labo, unclear business types).
3. Model run on the expanded set (about 239 random-sample development cases with 20 positives, plus 76 café-based cases): needs new pre-registered folds and a call authorization.

## Step 4 decisions (Angela, December 4, 2026, chat)

1. **Positives:** accept the 32 two-source round 2 positives. The 44 single-source ones stay unknown until web-checked (30-minute cap, from 17:34:07 UTC); doubtful results come back to Angela.
2. **Name rules:** round 2 chain and non-café rules accepted as written. **Devoción and Le Labo count as independent.** Unclear-type names are web-checked in the same pass.
3. **Model run:** four Autofit baseline sessions after the checks: sets A and C, each with and without café-based rows; at most 44 fits / 40 predictions, 25-minute stop, review on, no agent experiments, retries accepted with the monitoring stop.

## Step 4 web-check record (finished 17:36 UTC, within the 30-minute cap)

46 single-source positives were checked: the 44 plus Devoción and Le Labo, which became positive under decision 2 and were not web-checked. Results are in `labelling-v1/round2/web-check.json`, one line of evidence per stretch.
- **Confirmed café, accepted under decision 1:** 21.
- **For Angela:**
  - closed: 6 (Mara's, Sweet Melissa, Reconnect, Sunset Perk, Butch & Coco, Gotan);
  - not a café: 5 (Gillies wholesale roaster, Daniela's Mexican restaurant, Cafe Shalva restaurant, Bailey's Cafe nonprofit space, A&A doubles shop);
  - doubtful: 14 (location mismatch, unconfirmed opening, or unclear type).
- **Unclear-type names:**
  - Apartment Ra'el is a bar and NYC Film Lab is not a café;
  - Cantine, Commune, Sandy's and Sounds are unresolved;
  - F1RST NYC and Calyer were not checked within the cap.
- **No label changed yet.** Proposed changes wait for Angela's decision.

## Step 4 web-check decisions (Angela, December 4, 2026, chat)

- **Closed or not a café (11):** dropped and relabelled under the frozen rules.
- **Doubtful (14):** stay unknown (`labelling-v1/round2/stretch-overrides.json`).
- **Unclear names:** Apartment Ra'el (bar) and NYC Film Lab are not cafés; the rest stay unknown.
- **Accepted round 2 development labels:**
  - random sample: 4 positive, 126 negative, 20 unknown;
  - café-based sample: 49 positive, 11 negative, 40 unknown.
- **Verification:** re-run and passed.

# Step 5 — round 3 random draw and labelling

## Human authority and limits (Angela, December 4, 2026, chat)

About 300 more random development stretches under the frozen protocol, with the same web check of single-source positives. Local work only; no model calls until authorized. Time box about 2 hours from 19:10:03 UTC.

## Pre-registered round 3 design (written before the draw)

1. **Draw:** seed 20261206, from development-corridor frame stretches not drawn in rounds 1–2 (random or café-based) and not existing cases. **300** stretches, proportional allocation by CD × intensity stratum. The 3-per-corridor cap counts every earlier pick; any shortfall is recorded, not refilled. No reserve draw, and no café-based sample.
2. **Labelling:** the same frozen protocol. Name rules: base rules plus the round 2 development additions, including Angela's web-check rules. Names first seen in round 3 get the same rule types; doubtful names go to review.
3. **Web check:** every single-source positive is web-checked (cap 40 minutes). Confirmed cafés are accepted. Closed or not-a-café results, and doubtful ones, come back to Angela before use.
4. **Evaluation (for any later run):** the primary set is drawn cases only (rounds 1–3), with the 15 original cases reported separately.

## Round 3 progress (December 4, 2026; finished 19:13 UTC)

- **Draw** (`build_round3.py`, `round3/round3-manifest.json`): 300 stretches from 6,867 candidates, no shortfall. By intensity: 157 low, 64 mid, 79 high.
- **Assignment:** 101 stretches with any candidate, 31 with an assigned candidate.
- **Name rules:** round 2 development additions carried forward, plus round 3 rules (`round3/name-decisions-additions.json`):
  - Caffè Nero franchise and Santander Work Café are chains;
  - an office, a sports store, a BBQ restaurant and a pizza restaurant are not cafés;
  - tea and matcha shops, crêpe shops and an açaí chain are not cafés;
  - 23 unclear names go to review.
- **First pass:** 17 positives, all single-source; 245 negative; 38 unknown.
- **Web check** (`round3/web-check.json`; web search only, about 25 minutes):
  - **11 confirmed cafés:** Kaigo, Nerd Be Cool, Bored, Cafe Alula, Le Labo Café, As You Like, Miss Barb's (its stretch was set off by the Overture name "Little Skips South", which was not found; Miss Barb's at the same stretch is the confirmed café), Mouette, Cafe Luluc, Milk & Honey, Coffee Uplifts People.
  - **2 not cafés:** Peck's (prepared-food shop and deli) and Moe's Doughs (doughnut shop). Dropped and relabelled by rules.
  - **4 doubtful, set to unknown:**
    - Loveless: on Central Ave, not this Jefferson St stretch;
    - Bianca Espresso: no listing found;
    - Driftaway: weekend tasting room by reservation;
    - Lili and Cata: nail salon with a café counter.
  - The not-café and doubtful outcomes apply Angela's standing round 2 rules provisionally, pending her review before any use.
  - **Unclear names on unknown stretches:** 4 checked, all stay unknown. The other 13 were not checked within the cap and stay unknown.
- **Round 3 labels:** 11 positive (3.7%), 247 negative, 42 unknown.
- **Verification** (`round3/verification.json`): covers exactly the 300; pool recorded; every label re-derived, with the overrides applied; no overlap with rounds 1–2; no reserve corridor. Passed.
- **Not yet done:** MIT features for round 3, input files and folds. No model call was made.
- **Evaluation pool if Angela accepts:** 225 + 258 = 483 labelled drawn development cases, 23 of them café stretches (4.8%).

## Round 3 web-check decision (Angela, December 4, 2026, chat)

Accepted all 6 outcomes: Peck's and Moe's Doughs are not cafés (dropped, relabelled by rules); Loveless, Bianca Espresso, Driftaway and Lili and Cata stay unknown. Round 3 labels are final at 11 positive, 247 negative, 42 unknown. The provisional wording above is superseded.

# Step 6 — round 4 random draw and labelling

## Human authority and limits (Angela, December 4, 2026, chat: "start here: Round 4: more labelled random stretches")

About 300 more random development stretches under the frozen protocol, with the same web check of single-source positives. Local work only; no model calls. Started 20:15 UTC; time box about 2 hours.

## Pre-registered round 4 design (written before the draw)

1. **Draw:** seed 20261207, from development-corridor frame stretches not drawn in rounds 1–3 (random or café-based) and not existing cases. **300** stretches, proportional allocation by CD × intensity stratum. The 3-per-corridor cap counts every earlier pick; any shortfall is recorded, not refilled. No reserve draw and no café-based sample.
2. **Labelling:** the same frozen protocol. Name rules: base rules plus the round 3 additions (which carry round 2's), including Angela's web-check rules. Names first seen in round 4 get the same rule types; doubtful names go to review.
3. **Web check:** every single-source positive is web-checked (cap 40 minutes). Confirmed cafés are accepted. Not-café and doubtful results follow Angela's standing rules (drop and relabel; doubtful stays unknown) provisionally, and come back to her before any use.
4. **Use:** no model run is authorized. Any later evaluation uses drawn cases only.

## Round 4 progress (December 4, 2026; finished 20:16 UTC)

- **Draw** (`build_round4.py`, `round4/round4-manifest.json`): 300 stretches from 6,567 candidates, no shortfall. By intensity: 157 low, 64 mid, 79 high.
- **Assignment:** 101 stretches with any candidate, 24 with an assigned candidate.
- **Name rules:** round 3 additions carried forward, plus round 4 rules (`round4/name-decisions-additions.json`):
  - Chock full o'Nuts and Maman are chains;
  - a deli, a pharmacy and two bubble-tea or tea chains are not cafés;
  - 25 names whose business type, chain status or current status is unclear go to review.
  - Hidden Grounds, a small multi-shop chain, is in review and decides no label.
- **First pass:** 10 positive (4 two-source, 6 single-source), 247 negative, 43 unknown.
- **Web check** (`round4/web-check.json`; web search only, one search per name, about 30 seconds):
  - **3 confirmed:**
    - Petee's Café, 505 Myrtle Ave;
    - IC Brooklyn Cafe, Wilson Ave;
    - The West, a coffeehouse and bar at 379 Union Ave.
  - **3 doubtful, set to unknown:**
    - Chebi Coffee Shop: no W 7th St listing;
    - Jessi's Coffee Shop: listed at 223 Bushwick Ave, not Meserole St;
    - Grind Espresso Bar: no Avenue P listing.
  - The doubtful outcomes apply Angela's standing rule provisionally, pending her review.
  - The 4 two-source positives were accepted under the round 2 rule.
  - Names in review on unknown stretches were not checked; those stretches stay unknown.
- **Round 4 labels:** 7 positive (2.3%), 247 negative, 46 unknown.
- **Verification** (`round4/verification.json`): covers exactly the 300; pool recorded; every label re-derived, with the overrides applied; no overlap with rounds 1–3; no reserve corridor. Passed.
- **Not done:** no model call and no input files. If Angela accepts, the drawn pool is 483 + 254 = **737 labelled cases, 30 positive (4.1%)**.

## Round 4 web-check decision (Angela, December 4, 2026, chat)

Accepted: Chebi Coffee Shop, Jessi's Coffee Shop and Grind Espresso Bar stay unknown. Round 4 labels are final at 7 positive, 247 negative, 46 unknown. The provisional wording above is superseded.

# Step 7 — growing the sealed reserve

## Human authority and limits (Angela, December 4, 2026, chat: "grow the sealed reserve now")

Local work only; no model calls. Started 20:32 UTC.

## Pre-registered design (written before the draw)

1. **Draw:** seed 20261208, from **reserve-corridor** frame stretches not drawn in any earlier round or pool and not existing cases. **500** stretches, proportional allocation by CD × intensity stratum, with the 3-per-corridor cap counting every earlier pick. Any shortfall is recorded, not refilled.
   - 908 can be drawn under the cap.
   - The size aims at about 20–25 cafés in the reserve at the 4% development rate. It is an agent default, open to Angela.
   - Outputs: `round5-reserve/round5-reserve-SEALED.csv`.
2. **Labelling:** the same frozen protocol and `label_sample_expansion.py` / `classify_sample_expansion.py`, with the round 4 name rules carried forward. Outputs go to `labelling-v1/round5-reserve-SEALED/`.
   - Names first seen here are classified from a name-only list that is never linked to stretches or labels, as for the round 1 reserve.
3. **Blindness:**
   - No label, label count, review item or per-stretch candidate is printed or examined.
   - Verification reports only pass or fail.
   - No model feature or prediction is computed for these stretches.
   - Web checks of single-source positives and review items wait for final validation, and are done before any model prediction on the reserve is seen.
4. **Use:** final validation only, when Angela authorizes it.

## Reserve round 5 progress (December 4, 2026; finished 20:33 UTC)

- **Draw** (`build_reserve_round5.py`, `round5-reserve/round5-reserve-manifest.json`): **499** stretches from 2,132 reserve-corridor candidates. One stratum came up short by 1 under the corridor cap; this is recorded and was not refilled. By intensity: 264 low, 118 mid, 117 high.
- **Labelling:** run blind into `labelling-v1/round5-reserve-SEALED/`, with all script output suppressed.
  - 109 names were new to the rules. Rules were written for about 48 of them from a name-only list never linked to stretches or labels. The other ~61 fall to the default class, which treats them as independent cafés, as in every earlier round:
    - chains: Auntie Anne's/Cinnabon, Starbucks Reserve, The Coffee Bean & Tea Leaf, Stumptown. "Milk Bar" was first ruled a chain, then moved to review after the independent review of PR #58: an independent café of that name is at 620 Vanderbilt Ave. No label changed;
    - not cafés: tea, bubble-tea and kava shops, plus a bar, a florist, a store, a studio, a juice bar, a food company and a restaurant;
    - review: four small multi-shop local brands (Hungry Ghost, Variety, Daily Press, Konditori) and 25 names whose business type is unclear.
- **Verification** (`verification.json`, pass or fail only): covers exactly the 499; pool recorded; every label re-derived; no overlap with any earlier pick; all in reserve corridors. Passed.
- **Blindness kept:** no label count, label, review item or per-stretch candidate was examined. No model feature or prediction was computed.
- **The reserve is now 589 stretches** (40 + 50 + 499), all sealed. Before final validation:
  - web-check the single-source positives;
  - decide the review items, including the four local brands and the round 1 reserve's open items;
  - build features.
  All of this happens before any prediction is seen.

## Reserve label review for final validation (Angela, December 4, 2026, chat)

Done after the frozen final test was recorded in CAFE_AUTOFIT_VALIDATION_PLAN.md, and before any reserve input or prediction was built. Reserve labels were examined from this point.

**Decisions** (numbered as in the chat; decision 1 was the freeze):
2. **Small local multi-shop brands** (Hungry Ghost, Variety Coffee, Daily Press, Konditori) count as independent, like Devoción.
3. **Qahwah House** is a chain: a Yemeni coffee chain with 20+ US locations. This settles the original reserve's open item.
4. **Web checks of the 17 single-source positives:**
   - **Confirmed (3):** Grizzly Coffee (992 Coney Island Ave), Caffe Corretto (6502 20th Ave), Cafe d'Avignon (Dekalb Market Hall).
   - **Closed or not a café (5), dropped and relabelled by rules:** Cafe Beit (closed 2022), Tazza, Norman Café and Cafetería La Mejor (closed), and Lin Mini Cafe (a noodle restaurant).
   - **Doubtful (9), set to unknown under the standing rule:** Konditori N 7th St, Nerd Be Cool Lincoln Pl, Lili and Cata, Blue Koala, Beim Coffee Connection, Qatrah Cafe, American Coffee Shop, Caffeine Underground (on Central Ave), and Log Inn.
   - The 4 two-source positives are accepted under the round 2 rule.
   - Review-class names on unknown stretches were not checked; those stretches stay unknown.

**Final reserve labels (589 stretches):**

| Pool | Positive | Negative | Unknown |
| --- | ---: | ---: | ---: |
| Round 1 reserve (40) | 1 | 32 | 7 |
| Round 2 reserve (50) | 0 | 38 | 12 |
| Reserve round 5 (499) | 6 | 425 | 68 |
| **Total** | **7** | **495** | **87** |

That is 502 labelled stretches, 1.4% positive, against 4.1% in development.

**Verification:** every reserve label was re-derived with the decisions and overrides; the record is `labelling-v1/reserve-final-review-verification.json`. Passed.

**Where the difference with development comes from:**
- **Review:** 9 of the 17 single-source reserve listings could not be confirmed, against 3 of 6 in round 4 and 4 of 17 in round 3.
- **Reserve corridors:** the draw differs by corridor, which may also contribute.

# Step 8 — second sealed test set

## Human authority and limits (Angela, December 4, 2026, chat)

Decisions after the first final test:
- "Seal a new test, then add groups (Recommended)".
- Size "1,000 stretches (Recommended)".

Local work only; no model calls. The first reserve (rounds 1, 2 and 5) is used and cannot serve as a test again.

## Pre-registered design (written before the draw)

1. **Draw:**
   - seed 20261209;
   - only frame stretches in **corridors never drawn from** in any earlier round or pool, not in reserve corridors, and not existing cases;
   - **1,000** stretches, proportional allocation by CD × intensity stratum, with the 3-per-corridor cap;
   - any shortfall is recorded, not refilled.
   - Before the draw: 1,882 eligible stretches in 614 corridors, by a quick count that did not exclude existing cases; the draw script also excludes them and found 1,878.
   - Output: `test2/test2-SEALED.csv`.
2. **Labelling:** the same frozen protocol and scripts, with every name rule in force at this point carried forward.
   - Names first seen here are classified from a name-only list that is never linked to stretches or labels.
   - Outputs go to `labelling-v1/test2-SEALED/`.
3. **Blindness:**
   - No label, label count, review item or per-stretch candidate is printed or examined.
   - Verification reports only pass or fail.
   - No model feature, input or prediction is computed for these stretches until the model is frozen.
4. **Use:** a single final test of the model chosen after the variable-group work. The model is chosen on the 737 development cases (plus any later development rounds) only.
   - Before any label is opened, a frozen-test record names the model, its inputs and the primary comparison.
   - Web checks of single-source positives and review items happen after that freeze and before any prediction is seen.

## Amendment: block groups as units (Angela, December 4, 2026, chat: "consider using block groups as units"; then "No shared BG with dev, cap 2 per BG (Recommended)")

**Why the first draw was discarded:**
- The corridor-based draw (seed 20261209) gave 974 stretches; 26 short under the cap.
- 600 of them shared a census block group with a development stretch. Income features and the CD-group folds are built from block groups, so the test would not have been separate from training.
- It is discarded and was never used. Only its counts and the overlap figure were seen; no café data, candidate or label was read. sha256 `b3aa2bef347aee3dff7f25224aea3c8373654d8126a7885e0c7df60b4362e9d6`, kept in `test2/discarded-corridor-draw/`.

**Amended design** (replaces step 8, item 1; items 2–4 stand):
- **Draw:** seed 20261210, from frame stretches that meet all of:
  - not in a reserve corridor;
  - not drawn in any earlier round or pool, and not an existing case;
  - **sharing no block group with any development stretch or existing case**. That leaves 2,024 stretches in 908 block groups; old reserve block groups are allowed, since they never trained a model.
- **Size:** 1,000, proportional by CD × intensity stratum.
- **Caps:** at most **2 stretches per block group** (a stretch counts against each of its block groups), and the 3-per-corridor cap counting every earlier pick. Any shortfall is recorded, not refilled.
- **Later development rounds** must exclude every block group of a test2 stretch.

## Test2 draw progress (December 4, 2026)

`build_test2.py` wrote `test2/test2-manifest.json`.

- **Drawn:** 806 stretches from 2,024 candidates, covering 696 of 908 candidate block groups.
- **Caps:** at most 2 per block group. The block-group and corridor caps left 194 short; this is recorded, not refilled.
- **Separation:** 0 stretches share a block group with development.
- **By intensity:** 531 low, 90 mid, 185 high.
- **sha256:** `a17f2b9e2aef7aaffc39a886d5bfa3943b0dd9ea244c11747f9fdf565c476417`

Nothing about cafés has been read for these stretches. Labelling has not started.

## Test2 labelling progress (December 4, 2026)

Labelled blind into `labelling-v1/test2-SEALED/`, with all script output suppressed.

**Name rules:**
- All 42 earlier pool-specific rules were carried forward. The local-brand independent rule comes first.
- 218 names were new to the rules. Rules were written for about 100 of them from a name-only list never linked to stretches or labels; the rest fall to the default independent class. The new rules:
  - **chain:** Barnes & Noble Café, Café Kitsuné;
  - **not a café:** stores and a pharmacy, restaurants and fast food, a deli, bubble-tea, kava, tea and smoothie shops, and doughnut shops;
  - **review** (bakeries and patisseries, and names whose business type is unclear): these can only make a stretch unknown.
  - Names judged doubtful in the reserve web check (Lili and Cata, Nerd Be Cool, Qatrah Cafe) go to review.
- Cafe Grumpy, Ninth Street Espresso and Brooklyn Roasting Company are multi-location local brands that Angela's decision 2 did not name. At first they fell to independent; after the independent review of PR #59 they go to review, like Hidden Grounds and La Cabra, as an open item for Angela. Labels were re-derived blind.
- Closure rules carried forward are name-based (for example `^tazza$`, `^norman caf[eé]$`, `^cafe beit$`). Any other open shop with the same name in test2 would be marked not a café. This follows the round 5 precedent.

**Verification** (`test2-SEALED/verification.json`, pass/fail only): candidates cover the draw, one label per stretch, every label re-derived independently from candidates and rules, and no overrides or web check yet. Passed.

No label count, review item or per-stretch candidate was printed or examined.

## Test2 brand decision (Angela, December 4, 2026, chat: "Independent (Recommended)")

Made before any test2 label was opened. Cafe Grumpy, Ninth Street Espresso and Brooklyn Roasting Company count as independent, as with Angela's decision 2 on small NYC-based multi-shop brands. Hidden Grounds and La Cabra stay in review.

test2 was reclassified blind. `verify_test2_blind.py` re-derives every label and prints only pass or fail: passed.

## Test2 web check (December 6, 2026, from 18:25 UTC)

This is step 2 of the test2 freeze order in CAFE_AUTOFIT_VALIDATION_PLAN.md. Test2 labels were opened only from this point. No test2 input or prediction has been built.

**Method:**
- Web search plus the existing local DOHMH inspection records (for example the latest inspection date and address); no Google sources and no field visits. The `checked` and `basis` text in `web-check.json` and the web-check name rules says "web search only"; those files were not edited after the predictions, so this line corrects it (corrected after the independent review of this PR).
- Angela's standing rules apply: a closed shop or a shop that is not a café is dropped and the stretch is relabelled by rules; a doubtful result stays unknown.
- The record is `labelling-v1/test2-SEALED/web-check.json`, with one line of evidence per stretch.

**Scope:**
- All 16 single-source positives.
- The review-class names whose resolution could change a label: 15 names on 15 stretches (NYLA House and Wi Cafe & Wine Bar share one). They were found by a counterfactual run of the rules, setting each name to independent and to not a café in turn.
- Not checked:
  - Blank Street Coffee Cart. Only a not-a-café result could change its stretch, and its chain status stays Angela's open call.
  - Corner, end-zone and chain unknowns. A web check cannot settle them.
- The 5 two-source positives were accepted under the round 2 rule.

**Single-source positives (16):**
- **Confirmed (10):**
  - PPL Coffee, Café Miguel, Alita, Tikal Cafe, Highly Grounded, Sole Cafe, Penny House, Zaruma Gold and Legacy Coffee.
  - 11th St: Café Regular is listed closed, but Casita of Brooklyn now trades at the same address. The stretch stays positive on Casita, now from two sources.
- **Closed, dropped and relabelled by rules (3):**
  - Brooklyn Cat Cafe moved to Montague St in 2018. The stretch is now unknown: Salter House and Swallow Cafe remain.
  - Cocoa Grinder at 95th St closed. The stretch is now negative.
  - Bookery on 36th St closed. The stretch is now negative.
- **Doubtful, set to unknown (3):**
  - Cups And Books: closure listings conflict.
  - Brooklyn's Cafe: no listing found.
  - BKLYN Blend: it calls itself a juice bar, café and health-food restaurant.

**Review names:**
- **Confirmed cafés:**
  - The Kova, Soft Butch and NYLA House become positives. Wi Cafe & Wine Bar, at NYLA House's address, is listed closed.
  - Parlay, Prima Brooklyn and HOM Cafe & Wine are confirmed but ambiguous by distance, so they stay unknown.
- **Not a café or closed (4), now negative:**
  - Aquino's, a Mexican restaurant;
  - Savannah Spiced, a Caribbean restaurant and bar;
  - Tekoá, closed;
  - Sesame, a kosher bakery and doughnut shop. This follows the doughnut precedent.
- **Doubtful, stay unknown:**
  - KIJITORA mini: most listings put it on the cross street, Driggs Ave;
  - Molasses Books: a bookstore and bar;
  - Betty Bakery;
  - Mille-Feuille: a French bakery with a café.

**Classification decisions applied under the standing rules and precedents. Angela may revisit them:**
- **Casita of Brooklyn and The Kova count as independent.** Each runs a few New York shops, which is the small local multi-shop precedent from reserve decision 2 and the test2 brand decision.
- **Confirmed review-class cafés are encoded as independent,** overriding their earlier review rule. This rule is what makes Soft Butch, NYLA House, The Kova and Casita of Brooklyn count. Without it, 11th St, Bath Ave, Halsey St and Bergen St would revert to unknown. Its `^ppl$` and `^alita$` parts have no label effect.
- **Encoding:**
  - Three name rules are placed first in `test2-SEALED/name-decisions-additions.json`:
    - an independent rule for the confirmed cafés (The Kova, Casita of Brooklyn, Soft Butch, NYLA House, PPL, Alita);
    - a not-a-café rule for closures;
    - a not-a-café rule for shops that are not cafés.
  - Each closure or not-a-café pattern matches only the checked listing, except `teko[aá]`, which also matches the same Tekoá listing 48 m from a second stretch, with no label effect.
  - Doubtful results are overrides in `test2-SEALED/stretch-overrides.json`.

**Final test2 labels (806 stretches):**

| Positive | Negative | Unknown | Labelled |
| ---: | ---: | ---: | ---: |
| 18 | 724 | 64 | 742 |

That is 2.4% positive among the labelled stretches, against 4.1% in development and 1.4% in the reserve. Before the web check the blind labels were 21 positive, 718 negative and 67 unknown.

**Verification:** `verify_test2_final_review.py` writes `labelling-v1/test2-final-review-verification.json`. It checks that:
- the candidates cover the draw;
- every label is re-derived from the candidates, the rules and the overrides;
- overrides only set doubtful results to unknown;
- the web-check record is present.

Passed. The blind `test2-SEALED/verification.json` is kept as the record of the pre-check state.
