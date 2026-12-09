# SS-BK-17 · Blocks ranked by the café model

## Outcome and non-goals

- **Strategy:** Brooklyn v1.0. This continues the accepted Scout Map. The Blocks ranking moves from an owner-weighted composite to the validated café-presence model (`CAFE_AUTOFIT_VALIDATION_PLAN.md`, Phases 10–13).
- **Objective:** an owner opening Blocks sees Brooklyn's commercial block faces ranked by how much each resembles streets where independent cafés are. They can filter by whether a café is already listed there, open any block to see what the model sees, and reweight the ranking if they choose.
- **Required outcome of this mission:**
  - an accepted design;
  - a specified data export;
  - an implementation plan that Angela can approve or change.
- **Not in this mission:** product code, a deployment, or new model work. Each needs its own approval after this design is accepted.
- **Priority rationale:**
  - **Why now:** the validation plan's phases are all recorded and merged, and the ranked shortlist exists. Angela asked on December 8 that Blocks use the café model's criteria, rather than sit beside it as a second ranking.
  - **Why this score:** the same inputs, in the version trained on 737 development stretches, ranked the sealed test3 stretches at AUC 0.802. Today's composite, by its own record, is an owner-weighted profile and was not fitted to outcomes.
  - **Revisit if:** owners read the ranking as a forecast of how a new café will do, or the pilot shows the adjustable weights are not used.
- **Non-goals:**
  - a forecast of sales or survival;
  - new variables, labels or model refits;
  - changes to Listing leads, the rent calculator or saved places, beyond carrying them into the new block detail;
  - Magic Patterns frames, for which the agent has no access;
  - production release.

## Human authority and decisions

Accountable human: Angela Orthmeyer. She keeps design acceptance, the implementation go-ahead, merge and any release.

Decisions, December 8, 2026 (chat):

| # | Decision | Source / status |
| --- | --- | --- |
| 1 | The score reaches the product as score bands on the Scout Map and a ranked list, scoped first through these design steps, with no product code until the design is accepted. | Angela / accepted |
| 2 | Wording: a high score means the block "looks like a café street". No claim about opportunity or success. | Angela / accepted |
| 3 | Sketches are private HTML design artifacts at iPhone size (390 × 844), because the agent cannot operate Magic Patterns. | Angela / accepted |
| 4 | Blocks and the café view become **one tab**. Blocks opens ranked by the café model's own score. | Angela / accepted |
| 5 | Owners can still reweight the ranking from a "Filters & priorities" panel. The panel's defaults are the model. Once anything is changed, the view says the order is the owner's, not the model's, and offers "Restore the café model's order". | Angela / accepted (option recommended by the agent) |
| 6 | Blocks ranks the model's own units: 9,463 commercial block faces between two intersections in districts 301–318. Today's 9,700 three-edge MIT stretches are replaced, and stretches without commercial frontage leave Blocks. | Angela / accepted |
| 7 | Layout A (map first, with a pull-up ranked list) is chosen. A block opens to a detail screen that shows the model's inputs. | Angela / accepted |
| 8 | The detail screen names the café behind a "café listed" or "unclear" flag, from the catalogues. | Angela / accepted |
| 9 | This replaces the 60/20/20 composite in `THREE_FACTOR_COMPOSITE.md`: accepted on November 29 with café clusters as the third factor; on November 30, nearby retail replaced that factor (traffic 60, income 20, retail 20). Owners' saved custom weights for that composite need a migration (see Open items). | Angela / accepted (consequence stated by the agent before the decision) |
| 10 | Blank Street Coffee counts as a chain; 311 and the compact score check are dropped. | Angela / accepted (recorded in `CAFE_AUTOFIT_VALIDATION_PLAN.md`) |

## Design

Canvas: [Café street view sketches](https://claude.ai/artifact/GC521J5FVggoVVwNp796Zy). It is private to Angela, and every name, rank and value on it is illustrative.

- **A · Blocks (chosen):**
  - The Scout Map keeps two tabs, Blocks and Listing leads.
  - The map colours block faces in three bands: top 10%, top 20% and the rest. A legend reads "Looks like a café street".
  - A pull-up sheet, "Ranked blocks", has filter chips (All, No listed café, Unclear, Café listed), a "Filters & priorities" button and the ranked rows.
  - A method line says the order is the café model's and is not a forecast.
- **Filters & priorities:**
  - Five sliders over the model's input groups, from 0× to 2× in steps of 0.25, with 1× as the model:
    - restaurants and bakeries nearby;
    - household income;
    - foot traffic;
    - households, jobs and subway access;
    - nearby retail.
  - Moving any slider shows "Adjusted ranking". "Restore the café model's order" resets them.
  - The existing minimum-traffic and maximum-rent filters stay.
- **Block detail:**
  - a small map with the block outlined;
  - the street and its cross streets, the neighbourhood, the community district and the block face's length;
  - rank and band, for example "Top 10% · rank 41 of 9,463";
  - the café flag, with the café's name and source when one is listed;
  - one sentence on what the score means;
  - Save block, Compare rent;
  - "What the model sees": every input, grouped, each with its value and a bar for the block's percentile among the 9,463. A line says the model weighs them together and no single value explains the rank;
  - Listing leads near this block, carried over from today's detail.
- **B · List first:** kept on the canvas for reference only.

Flag wording, for blocks without a verified café status:

| Flag (shortlist-v1) | Chip | Detail line |
| --- | --- | --- |
| `no_catalogue_cafe` | No listed café | Neither Overture places nor city inspection records list a café on this block. |
| `catalogue_uncertain` | Unclear | Names each nearby café, its source and why it is unclear: a chain, a name not yet reviewed, an old inspection, or a corner café. |
| `catalogue_cafe` | Café listed | Names each café, its source and its latest inspection date; it is not verified open. |
| labelled café | Independent café here | Verified in the labelling for this model, with its date. |
| labelled no café | No café found | Checked in the labelling for this model, with its date. |

## Data export (specification; built only after the implementation go-ahead)

There is one static file for the prototype, generated by a script in `experiments/tabpfn/`, so that no model runs in the browser. Each of the 9,463 block faces carries:

- **Identity:** `stretch_id`, the street and cross-street names, community district, neighbourhood, and a simplified centreline in WGS84.
- **Ranking:** score, rank, `top10` and `top20`. For the 2,756 stretches the model was trained on, the refit's scores are in-sample. The export uses their Phase 10 out-of-fold scores (session `089e28`) instead, so a known café block is not ranked on data it was fitted to. This is an agent recommendation, to be accepted with the design.
- **Café status:** the label status and flag, plus each catalogue café's name, source, assignment kind and class. Stale DOHMH records keep their latest inspection date.
- **Inputs:** the 14 model inputs, each with its percentile among the 9,463.
- **Reweighting:** the Phase 13 L-log regression fitted on all 2,756 stretches. This means its intercept, its coefficient per input, the training medians used for imputation, and the means and standard deviations used for standardisation. Under "Adjusted ranking" the browser multiplies each group's coefficients by its slider value, sums the linear score, and ranks.
  - With every slider at 1×, the product shows the TabPFN order, not the regression order. The two differ: in Phase 13 the regression's cross-validated AUC was 0.795, against 0.808.
- **Provenance:** model session, input hashes and generation date.

Size estimate: about 2 MB uncompressed with simplified lines. The prototype already ships data files of 1–8 MB.

## Open items for Angela

1. Accept the design (A, Filters & priorities and the block detail) or ask for changes.
2. Accept or change the export rule above: out-of-fold scores for the training stretches.
3. **Saved custom weights.** Owners who saved custom 60/20/20 weights can either have them reset to the café model, with a one-time notice, or have them kept as an old profile they can switch back to. The agent recommends a reset, because the old weights are on a different scale and different units.
4. **Coverage.** Areas outside districts 301–318, or blocks with no commercial frontage, will show no ranked blocks. Either show an empty-state line for them, or keep today's composite for them only. The agent recommends the empty-state line, because two scoring systems in one tab would confuse owners.
5. **What moving a slider does.** Moving any slider off 1× switches the order from the café model to the regression, so even a small move can reorder many blocks at once. Stretch length, one of the 14 inputs, has no slider and keeps its fitted weight. Either accept this, with the "Adjusted ranking" notice explaining it, or change it, for example by blending the two orders.
6. The go-ahead for implementation: the export script, the prototype changes and tests. That will be a separate approval and its own PR.

## Budget and stop limits

- **This mission:** design and specification only. No numerical token or hour ceiling was supplied.
- **Implementation:** needs a separate go-ahead. It will be one bounded implementation session with tests and the required read-only independent review.
- **Blockers:** two materially different attempts per blocker, then escalate.

## Product lifecycle

- **Stage:** Design. Phase lead: Claude Code session.
- **Next owner:** Angela, for design acceptance and the implementation go-ahead.
- **Exit evidence:** the canvas link, this packet, and Angela's answers to the open items.

## Evidence and acceptance

- **Model evidence:** `CAFE_AUTOFIT_VALIDATION_PLAN.md`.
  - **The model that ships** is the refit on all 2,756 labelled stretches (session `089e28`). Its cross-validated AUC is 0.808; the top 10% held 42 of 96 cafés and the top 20% held 63. The plan records that this refit has no untouched test.
  - **Held-out evidence for the same inputs** comes from test3. It was scored once by the version trained on the 737 development stretches (session `8cad95`):
    - with the labels as first set (776 stretches, 39 cafés): AUC 0.802, with 18 cafés in the top 10% and 23 in the top 20%;
    - after Angela's coffee-shop decision (775 stretches, 41 cafés): AUC 0.787, with 18 and 23.
  - The test3 labels came from blind labelling and a web check.
- **What it measures:** resemblance to blocks with an independent café, not café success. The design's wording and the "not a forecast" line carry this.
- **Acceptance owner:** Angela.

## Risk and gates

- **Risk tier:** medium for the product change, because it changes what owners see as the main ranking.
- **This PR:** documentation only, with independent exact-head review, as a draft to `staging`. The agent does not merge it or mark it ready.
- **Data:** café names come from Overture places, already shipped in `prototype/brooklyn-places.js` under the terms and notices in `prototype/licenses/` (CDLA-Permissive-2.0, CC0 and the Foursquare notice), and from NYC DOHMH inspections (NYC Open Data). No private data, no Google sources, no outreach.

## Handoff

- **Recipient:** Angela, through this PR and the canvas.
- **Completion:** Angela's answers to the open items.
- **Stop condition:** if she rejects the design direction, the work returns to sketches.

## Decisions on the open items (Angela, December 8, 2026, chat)

These were taken after Angela merged PR #68, in answer to one question each.

| # | Decision | Source / status |
| --- | --- | --- |
| 1 | The design is accepted as drawn: A, Filters & priorities and the block detail. | Angela / accepted |
| 2 | The 2,756 training stretches show their Phase 10 out-of-fold scores; the other 6,707 show the refit's. | Angela / accepted (agent recommendation) |
| 3 | Saved custom 60/20/20 weights are reset to the café model, with a one-time notice. Area, day, listing and saved places are kept. | Angela / accepted (agent recommendation) |
| 4 | Areas with no ranked commercial block show an empty-state line, not the old score. | Angela / accepted (agent recommendation) |
| 5 | The sliders nudge the model's score rather than switch to the regression. The adjusted logit is logit(score) plus the sum over groups of (slider − 1) × the group's regression contribution. At 1× the order is exactly the model's. Stretch length keeps its fitted weight. | Angela / accepted (agent recommendation) |
| 6 | Build the export first in its own PR, then the interface in a second PR. | Angela / accepted (agent recommendation) |

## Data export (built December 8, 2026)

`experiments/tabpfn/export_cafe_blocks.py` writes `prototype/cafe-blocks.js`. It runs on the uncommitted shortlist data.

- **Input checks:** the four Phase 10 model and map files match their recorded hashes. `shortlist.csv` and `catalogue-flags.csv` have no earlier hash record, so the export report (`shortlist-v1/cafe-blocks-export.json`) records their hashes. Nothing in the interface loads the file yet; the interface PR will.

- **Contents:**
  - 9,463 rows, each with:
    - the block's street, cross streets and district, and its centreline;
    - rank, band and score;
    - café status, and the cafés behind it;
    - the 14 inputs and their percentiles;
    - the five group contributions to the regression's linear score.
  - A `meta` block carries the field names, score rule, slider rule, regression weights and sources.
- **Size:** 3.19 MB (3,191,363 bytes), against the 2 MB estimated above. Each block's café list and percentiles take more room than expected.
- **Café status:**

  | Status | Blocks | Cafés named |
  | --- | ---: | --- |
  | Labelled café | 145 | all |
  | Labelled no café | 2,671 | — |
  | Café listed | 377 | all |
  | Unclear | 1,239 | all |
  | No listed café | 5,031 | — |

  - **Named café on labelled blocks:** for a block labelled as a café, the export names its assigned catalogue cafés.
    - These include cafés that the frame-wide name rules still class as "unreviewed" (a name never read frame-wide) or "review" (type unclear from the name alone). The café label settled those cafés.
    - The first run named only 31 of the 145, which was found and fixed before review. The second missed 3 "review" names; the independent review of that version found this, and it was fixed before anything was pushed.
  - DOHMH names keep the source's capitals.
- **Effect of the out-of-fold rule:**
  - Ranks shift for 9,430 blocks, because the 2,756 rescored stretches move against the rest. The median shift is 164 places, the 90th percentile 578 and the largest 4,367.
  - 39 blocks enter the top 10% (946) and 39 leave it.
  - Labelled cafés in the top 10% fall from 85 to 51.
  - Training stretches in the top 10% fall from 152 to 143.
- **Slider check:** with every slider at 1×, the top 10% is exactly the model's.
  - Moving one group to 0.75× or 1.25× changes between 8 blocks (retail, at 1.25×) and 60 (income, at 0.75×) of the top 946.
  - Moving one group to 2× changes between 25 (retail) and 165 (income).
- **Missing inputs:**
  - 57 blocks have no income values.
  - 19 have no subway walking time.
  - 1 has no foot traffic or density values.

  Their percentiles are empty, and the regression imputes the training median.
- **Ties:** 5,857 blocks share their score, as rounded to 5 decimals, with another block. The interface must order blocks by the exported `rank` field, which breaks ties by stretch ID, not by re-sorting scores. The top 10% and top 20% sets do not depend on this.

## Interface decisions (Angela, December 8, 2026, chat)

These were taken after Angela merged PR #69 and asked for the interface build.

| # | Decision | Source / status |
| --- | --- | --- |
| 7 | Build the interface once #69 is merged; after Angela merges it, ask before updating the private preview; accept it from the PR's screenshots, then on her phone. | Angela / accepted (agent recommendation) |
| 8 | Café blocks reach the features keyed to MIT stretches (listing leads, rent comparison, saved-block context) through a precomputed link to an MIT stretch on the same street. Unlinked blocks keep Save and detail, and say why rent comparison is unavailable. The traffic filter uses the model's own foot-traffic input. | Angela / accepted (agent recommendation) |
| 9 | The map shows block faces as lines (top 10% dark green, top 20% light green, the rest thin grey from zoom 15). The block-group "Block fit" shading is removed; the census layers stay under Map display. | Angela / accepted (agent recommendation) |
| 10 | The Claude Doc gets a short "In the product" section now. | Angela / accepted; done |

## Interface (built December 8, 2026)

- **Link file:** `scripts/build_cafe_block_links.cjs` writes `prototype/cafe-block-links.js` from committed prototype files only.
  - The prototype holds no MIT line geometry, only each stretch's midpoint and its two cross-street names. The link therefore uses the street name, the cross streets and the distance from the MIT midpoint to the café block's line. It does not overlap two lines, as first described to Angela.
  - Rules, on the same street only: a shared cross street within 400 m ("cross"), else the nearest midpoint within 250 m ("nearest"), else none.
  - Result: 7,830 cross, 349 nearest, 1,284 unlinked. Of the 946 top-10% blocks, 846 are linked.
- **Ranking:** `prototype/cafe-model.js` ranks the 9,463 block faces from `cafe-blocks.js`.
  - At 1× the order is the exported rank, with ties broken as exported.
  - The sliders (0× to 2× in steps of 0.25) add (w − 1) × each group's regression contribution to the model's logit. Bands follow the adjusted rank.
- **Blocks list:** heading "Blocks ranked by the café model", the chips All / No listed café / Unclear / Café listed, one card per block face, an "Adjusted ranking" notice with "Restore the café model's order", and the empty state with "Widen the area".
  - "No listed café" includes blocks labelled as having no café; "Café listed" includes blocks labelled as having one.
  - A card names the café on the block itself. Chains and places near a corner are explained in the block detail.
- **Block detail** (`prototype/cafe-detail.js`):
  - the rank and band, the café status and the one-sentence summary;
  - Save, listing leads, and rent comparison where the block is linked;
  - the cafés behind the status, with source and the reason each is unclear;
  - "What the model sees": 13 inputs with percentile bars, grouped like the sliders, with length shown separately;
  - commercial sites, the census block group, and the line "not how a new café would do".
- **Saved settings:** `compositeProfileVersion` is now 4. A saved search from version 3 or earlier with custom 60/20/20 weights is reset to the café model and shows the reset notice once. Saved places, area, day and listing filters are kept.
- **Removed from view:**
  - the "Block fit" map layer;
  - the map's composite weight sliders;
  - the composite score row and "% weight" labels in Compare;
  - "Composite x/100" in census popups, which now name the group's highest café-model block in the search.
- **Unchanged:** the legacy area composite code (`composite-model.js`, `rankRadiusBlocks`) stays for the MIT stretch views and its own tests. It no longer orders Blocks.
- **Neighbourhood names:** not shown, because no neighbourhood field is on disk. Blocks show the community district.
- **Cards:** Angela decided on December 8 (chat, agent recommendation) that cards keep "Save this block" and the listing-leads button, as before SS-BK-17. The block detail uses the same actions as the block page before SS-BK-17: "View listing leads", "Estimate rent here" (linked blocks only), "Investigate a location" and Save. The overview stays above the map, so the actions are in the first screen. The sketch put a small map first.
- **Map popup:** a café block's popup keeps the earlier actions: "View listing leads", "Explore this block", "Add to comparison" (blocks with a linked block group) and "Compare with my figures" (linked blocks). Compare shows the two linked block groups' values.
- **Saved blocks from before SS-BK-17:** an owner's saved MIT stretches stay saved. A café block shows as saved, and appears under "Saved blocks only", when its linked MIT stretch is saved. Its Save button then removes that stretch. Several café blocks can link to one saved three-block stretch.
- **Hosted preview:**
  - `prototype/google-map-adapter.js` gains a polyline layer, so the café lines draw under the Google Maps provider.
  - `preview/server.mjs` accepts café block IDs for saved-block sync, as well as MIT stretch IDs.
  - The independent review found both gaps before this was pushed; the local preview uses Leaflet without sync, so the existing tests could not show them.
- **Older views:** a listing's "Explore block and listings" and other MIT-keyed entries open the café block linked to that MIT stretch (the highest-ranked one), else the nearest café block within 300 m.

## Tests (December 8, 2026)

- **New:**
  - `scripts/tests/cafe_blocks.cjs` covers the mapping from MIT stretch IDs, and the order at 1×, bands, the nudge arithmetic and tie-breaking, the chips, area membership, the empty coverage, the links, and the one-time reset.
  - `scripts/tests/cafe_blocks_journey.cjs` covers the phone (390×844) and desktop (1280×900) journeys, plus the Google adapter drawing a café line against a stand-in `google.maps`, with screenshots in `docs/coordination/evidence/ss-bk-17/`.
- **Updated for the new design:**
  - `explorer_journey.cjs`: the café sliders replace the composite sliders; model inputs replace composite evidence; no census overlay by default. All 29 steps pass on phone, iPad and laptop.
  - `next_block_explore.cjs`: the Listing leads tab replaces "Explore other leads", and the preview counts ranked blocks.
  - `radius_discovery.cjs`: loads the café files.
- **Unchanged and passing:** `composite_metric`, `curated_storefronts`, `inventory_facts`, `listing_search`, `local_preview`, `parcel_review`, `dynamic_listings_journey`, `inventory_journey` and `shop_location`.
- **Not run:** `google_maps.cjs` needs a live key. Its popup expectations ("Explore this block", "Add to comparison") match the café popup.
- **Failing the same way on `staging` 0657284/aab139d, and so not caused by this PR:** `three_factor_journey`, `queue_controls`, `research_queue_saved`, `local_research_journey` and `listing_streetview`.
