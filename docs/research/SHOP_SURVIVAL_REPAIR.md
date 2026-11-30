# Ten-case documentary repair — review handoff

**Recommendation: stop short of model fitting and do not expand public-only labeling yet.** This pass revisited exactly 10 of the existing 22 unresolved cases, chosen by evidence gap before research. It produced two additional **source-supported continuity proposals**, leaving 20 unknowns across the original 27. These are technical research proposals, not human-accepted ground truth or a population survival estimate.

The new sources enriched operator/format descriptions in 8 cases, but **no field’s public availability before actual opening was confirmed to the protocol’s standard**. Several documents describe pre-opening plans; their meeting/reference dates do not establish the original online publication date. That is a coverage/verification limit, not proof the facts were unknowable at opening or that operator/format signals have no predictive value.

## Before and after

| Proposal category across original 27 | Initial audit | After this repair |
|---|---:|---:|
| Supported continuity through 36months | 2 | 4 |
| Supported original-business exit before 36months | 3 | 3 |
| Unknown | 22 | 20 |
| Human-accepted outcome labels | 0 | 0 |

The 2/10 recovery describes verification yield in a purposively selected subset. It is not a model accuracy, survival rate or unbiased estimate of how easy the other cases are to verify. No location was added, replaced or dropped, and the five original supported proposals were not re-audited in this pass.

## What changed in the ten cases

| ID / case | Repair result | Outcome proposal |
|---|---|---|
| 03 · Uptown Roasters | Candidate-domain archive was parked; no permanent-exit timing. Prior operator facts reused, not newly discovered. | Unknown |
| 04 · East One Coffee Roasters | Primary 2016license minutes recover planned coffee/light-fare format and closing stipulations; no 2020continuity evidence. | Unknown |
| 07 · Devocion | Architectural documentation places 276Livingston inside 33Bond, resolving the address discrepancy without establishing a three-year outcome. | Unknown |
| 09 · Alice's Teacup To-Go | A May 2022operator-page capture recovers advertised bakery/cafe format and weekday hours. It predates the latest horizon and still carries grand-opening wording. | Unknown |
| 11 · Win Son Bakery | Firsthand 2022accounts bracket the latest horizon at164Graham. Useful dated operation evidence, but no explicit continuous-history claim or authenticated historical page version. | Unknown |
| 12 · Daymoves | Original/archived branded pages do not establish trading; nightclub continuation does not prove daytime cafe continuation. Opening-period preview clarifies the intended hybrid. | Unknown |
| 18 · Land to Sea | First-party fifth-anniversary catalogue describes five years this cafe has been open; official history and 2024archive tie it to original 402Graham. | Supported 36-month continuity |
| 19 · Alex Coffee Roasters | Official records identify predecessor Rosarito, not Alex’s later unit or uniquely attributable closure. Earlier operator experience reused. | Unknown |
| 23 · Rita & Maria | Full board minutes separate meeting March 7 from submission March 18, 2022; recover plans, not actual hours or public-release date. | Unknown |
| 27 · Rhythm Zero | First-party artist retrospective ties2022first customer, three-year history and the same original Greenpointroom. Conflicting legacy/newCMSdates remain explicitly untrusted as original-publication dates. | Supported 36-month continuity |

The [repair ledger](data/shop-survival/repair-audit.json) retains every new source path, claim, date, limitation and four feature groups. The [frozen repair protocol](../../scripts/shop_survival/repair-protocol.json) records selection and input hashes. Initial audit/frame remain unchanged; this is an overlay, preserving the previous evidence.

## Why the two continuity proposals changed

**Land to Sea:** its own public catalogue contains a fifth-anniversary item, published October 9, 2026, explicitly describing five years of cafe operation. The official about page dates the opening to October 2021 and identifies 402Graham; the retrieved March 1, 2024homepage capture also identifies that address. Together these support a retrospective same-location history beyond 36months. The catalogue timestamp is first-party metadata, not independently authenticated original publication. The exact October 7/9opening-day conflict is not forced: the repair uses an October 1–31, 2021interval, preserving month-level uncertainty. [Official history](https://landtoseanyc.com/pages/about-us), [official catalogue endpoint](https://landtoseanyc.com/products.json?limit=250), [exact2024capture](https://web.archive.org/web/20240301062642id_/https://landtoseanyc.com/).

**Rhythm Zero:** the first-party Issue 20 describes the first customer during the 2022opening and an art installation three years later in the original Greenpointcafe; the artist lives directly above that original room. This supplies the location link missing from a brand-only anniversary. The issues index displays November 18, 2026 for Issue 20. Legacy/new index dates for Issue 12 disagree and cluster around apparent site migrations; they are not treated as original publication proof. This proposal is more interpretive than the five-year Land to Sea margin and remains subject to evidence acceptance. [Original-room retrospective](https://www.rhythmzero.nyc/issue/issue-20), [issue index](https://www.rhythmzero.nyc/issues).

These are explicit relative-duration narratives tied to original premises. Win Son’s separated visits are stronger than a current listing but do not make the same continuous-history assertion. That distinction remains visible rather than automatically promoting every later visit.

## What operator/format evidence is recoverable

| Evidence group | Concrete recoveries | What remains unproved |
|---|---|---|
| Prior operating experience | Devoción leasing/design reports identify earlier outlets. Daymoves preview describes the existing Four Horsemen team. | Comparable experience measures for all cases; independently verified opening-time publication. Unknown is not zero experience. |
| Format and physical setup | East One license plans describe coffee/lightfare; Rita minutes describe a small daytime-coffee/evening-wine hybrid; Win Son observations describe counter service and substantial meals. | Uniform coffee-led eligibility, observed opening-period configuration and complete seating/space data. |
| Hours/dayparts | East One closing stipulations; Rita’s differing planned schedules; Alice’s archived2022weekday08–16advertising. | Actual trading hours at opening. Planned, advertised and observed hours must stay separate. |
| Other-venue relationship | Daymoves/Nightmoves share a concept/premises; Win Son relates to a restaurant across the street; Devoción occupies residential-development retail. | Economic dependence or lease independence. A relationship is not proof of dependence. |

Rita’s public meeting record is useful evidence of a planned format at that time, but no historical capture established when the PDF became publicly retrievable. Similarly, current mirrored pre-opening articles can preserve an earlier display date without authenticating when that version was available. Those distinctions matter for an automated public-data forecast at opening. A future model using owner-entered planned format is a different input/validation design, not authorized or tested here.

## Archive and document lessons

- A Wayback availability query returns the closest capture, which may be **later** than requested. Alice’s closest opening-period capture is July 23, 2019, after the July 2 upper opening bound, so it cannot establish opening-time availability. Its body was not fetched and no content claim is made.
- A successful archive response is not necessarily a business page: Uptown’s candidate domain was parked, while the Daymoves capture was a near-empty branded builder page. Neither proves exit or continuity.
- Land to Sea’s availability endpoint timed out; a bounded CDX index query succeeded and a 2024 capture body was retrieved. An API timeout is not evidence that no archive exists.
- Meeting date, submitted date, displayed update date, archive capture and actual event date remain different fields. Unreadable/403 documents are logged, not treated as evidence of their presumed contents.
- Public documents can contain incidental personal addresses; these were not retained. No private operator or financial data was collected.

## Recommendation for the next decision

This repair improved source quality and resolved two more proposed outcomes, but seven proposals with only three original-business exits still cannot support credible temporal/brand/neighborhood holdouts or probability calibration. The original convenience-frame and eligibility problems also remain. More feature columns do not resolve that constraint.

**Do not fund another broad public-source search or start tuning survival weights on these cases.** If 36-month prediction remains the priority, the next useful investment would be a separately approved, small outcome-confirmation protocol with participating operators or a reliable longitudinal source, including exited locations and permission/retention rules. No outreach is authorized or underway. Operator/format coding can accompany verified outcomes once the intended input design is settled.

For the current Site Selector pilot, dated format/hour descriptions can support owner review and a plan for field observations, with no survival probability attached. This research does not authorize a product change. Financial success remains distinct from original-location continuity and needs its own owner-controlled evidence.

## Verification and acceptance

Seven repair tests check capture-date boundaries, case replacement, human acceptance, current-listing-only promotion and preservation of original records. The existing ten audit tests and both structural checks are run alongside them. The frozen original frame/audit hashes, exact ten selected IDs and 27-record effective population are checked. Hashes of retrieved primary catalogue/archive responses are retained where available; full source bodies remain temporary rather than copied into the repository.

Independent source/technical review will be bound to the final candidate head in its draft PR. Any proposed labels remain unaccepted (`accepted_outcome:null`) until Angela’s evidence decision. No modeling, data purchases, owner contact, cohort expansion or runtime edits occurred.
