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
