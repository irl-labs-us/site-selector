# Overlapping pedestrian-network segments: audit evidence

**Current decision · accepted November 29, 2026:** Defer the precision rebuild and proceed with the pilot using existing calculations. Retain this audit as evidence. Revisit if precision changes a meaningful site comparison or impairs location selection. Angela accepted this pilot-first recommendation in the current chat; proposed correction sections below remain historical proposals, not implementation authorization.

## Full-precision follow-up

See [TRAFFIC_SOURCE_PRECISION.md](TRAFFIC_SOURCE_PRECISION.md): 17 of 37 pairs are verified quantization-created overlaps using exact coordinate/value correspondence. All 37 fresh-source pairs have no positive-length overlap, but 20 lack exact historical coordinate correspondence. This narrows the candidate-duplicate interpretation below; it does not authorize merging source records.

## Result and decision

The audit found no exact repeated input rows and no material cross-group boundary-length duplication for the fresh TIGER2024 inputs tested. Thirty-seven distinct-ID pairs overlap in the checked-in network export, affecting thirty block groups. Seventeen pairs are reproducibly introduced by coordinate quantization; the remaining twenty lack exact historical coordinate correspondence. These are not thirty-seven proven duplicate pedestrian observations. Preserve distinct source records; the proposed correction is to retain calculation geometry precision, then verify numerical impact. No product data, calculation or displayed estimate changed.

## Scope and reproducibility

Baseline: `10c501d52c56c06c683aeebe8453c036b0aaacd9`. Runtime: Python 3.9.9, Shapely 2.0.7 (actual runtime versions recorded in audit.json). Run:

```sh
python3 scripts/audit_traffic_overlaps.py --repo . --out /private/tmp/traffic-overlap-rerun --blockgroups /private/tmp/segment-overlap-data/kings-tiger2024.geojson
```

`docs/coordination/evidence/traffic-overlap/audit.json` contains row-level findings, affected GEOIDs, measured lengths, runtime and SHA256 input/script hashes. `docs/coordination/evidence/traffic-overlap/summary.json` contains the compact machine-readable result. `provenance.json` documents the official Census source and conversion.

Boundaries are a fresh official same-vintage TIGER2024 Kings County extraction (2,156 groups), not attested byte-identical to the unavailable historical build input. Checked-in display boundaries were clipped, simplified and rounded and are unsuitable for certifying original aggregation; the unfinished display pass was deliberately terminated. Results below use the fresh original-vintage polygons only. No exact rebuild of historical estimates is claimed.

## Deterministic findings

| Measure | Result |
|---|---:|
| Network rows | 85,431 |
| Unique source IDs | 85,404 |
| IDs with multiple rows | 26 |
| Exact repeated rows beyond first | 0 |
| Same-ID positive-length overlap pairs | 0 |
| Exact/reversed coordinate geometry clusters | 5 |
| All positive-length overlap pairs | 37 |
| Topologically equal geometry pairs | 7 |
| Overlap pairs with different weekday or weekend values | 36 |
| Equal geometry pairs with different values | 7 |
| Self-retracing rows | 3 |
| Groups containing positive-length pair overlaps | 30 |
| Original-vintage polygon area overlap pairs | 0 |
| Shared-boundary positive-length network pairs | 0 |

Total row length is 5,455,423.3567 m; geometric union length is 5,455,313.7003 m, a difference of 109.6564 m. This is geometric excess, not proven duplicate pedestrian volume. Candidate-overlap rows cover 3,104.1565 m across groups; that is the full affected-row coverage, not the overlap length. Three self-retracing rows have excess lengths approximately 0.2022, 0.1690 and 0.5190 m (source IDs 17485, 55728 and 98381).

The sum of group-clipped row lengths is 5,455,085.951630516 m; the sum of each row's union of group-clipped portions is 5,455,085.951630456 m. Their difference is about 0.00000006 m, below the 0.000001 m numerical tolerance. Thus this polygon vintage shows no material cross-group coverage duplication from polygon overlap or shared boundaries under exact geometry intersection. This is not a proof against within-group row overlap or against other source/polygon versions.

## Interpretation and limits

- Repeated source IDs are consistent with disjoint Brooklyn-clipped fragments. Deduplicating by ID alone would drop legitimate coverage.
- The block-group build reads morningSegments directly. Overlapping three-edge discovery windows do not themselves enter this calculation.
- Full-precision NYCWalks source review reproduces seventeen pairs as export quantization artifacts; twenty remain qualified because historical coordinates do not reproduce exactly. The source follow-up below records the exact limits. Distinct paths must not be silently merged.
- Coordinates were quantized to millionths of a degree by the source builder. No snapping was applied in the audit; near overlaps are not included. Exact overlap in the export need not prove exact overlap in the original full-precision data.
- Self retracing compares each row's path length to the union of its elementary edges. Product intersection operations may already collapse retracing; no numerical traffic bias is asserted from those three cases alone.
- Length-weighted means can be biased by repeating one contribution. Averages and unique ID display counts do not establish duplicate invariance.
- The metric transform matches the product's local plane. Numerical tolerance 0.000001 m is used to exclude floating-point dust, not as a proximity-merging policy.
- No alternate counting policy, deduplicated ranking or revised traffic values were generated.

## Source evidence

The [MIT City Form Lab NYCWalks project](https://cityform.mit.edu/projects/nycwalks) identifies a citywide pedestrian network with segment-level peak period estimates and observed counts where available. That page does not settle identity or direction semantics of the 37 overlap pairs. The [official Census TIGER2024 BG ZIP](https://www2.census.gov/geo/tiger/TIGER2024/BG/tl_2024_36_bg.zip) provides the fresh original-vintage boundaries used here.

## Recommended checkpoint

The source geometry investigation is complete for this stage. Review the precision-preserving proposal and the twenty pairs without exact historical correspondence before changing aggregation inputs. Preserve distinct facilities and disjoint fragments. Duplicate-invariance and disjoint-fragment-invariance checks are proposed future gates; conflicting observations must not be silently averaged, discarded or maximized.

## Source follow-up and proposed implementation

See [full-precision findings](TRAFFIC_SOURCE_PRECISION.md). Seventeen overlap pairs reproduce exactly from corresponding source rows and are introduced by coordinate quantization. The remaining twenty pairs have non-exact historical coordinate correspondence and must remain qualified. None of the thirty-seven fresh full-precision source pairs has positive-length overlap. This does not establish historical equivalence for all rows.

Proposed rules for Angela's review: preserve source identity and disjoint fragments; keep full-precision calculation geometry separate from rounded display geometry; reject exact duplicate source contributions during rebuild validation; flag conflicting/coincident identities rather than silently averaging or dropping them. Retain the documented boundary treatment unless a separate decision changes it. These are proposals, not implemented policy.

Before implementing a precision revision, demonstrate period-specific numerator, denominator, mean and rank changes on affected groups, preserve unaffected groups and saved selections, and resolve or explicitly isolate the twenty non-exact historical pairs. No alternate model outputs were produced in this stage.

Overlapping three-edge search corridors are not input to the Census traffic aggregation. The recommendation model also emits one recommendation per GEOID; repeated corridor windows are not summed into group scores (prototype/radius-model.js). This audit concerns the pedestrian network feeding those group estimates, not unique-person counts.

## Review and product status

The independent QA review verified source/script hashes, all thirty-seven exported overlap pairs and selected group allocations. Full source precision findings received a separate follow-up review. The phone example is [Confirm Current Shop](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc?file=vFhmiMsBVCEz4Dwb2owgQr), a simulated review frame in the existing accepted project. It keeps search visible and supports Confirm / Change. Magic Patterns type checking passed and a live mobile render was inspected. Multi-step interaction automation was not completed; human interaction/copy acceptance remains pending. The default accepted map screen remains the default. No local application, generated estimates, deployment or merge changed.

## Boundary reproduction

Download the official Census ZIP linked above and verify its SHA256 against [the provenance record](../coordination/evidence/traffic-overlap/provenance.json). The audit used pyshp 2.3.1 to stream its SHP/SHX/DBF, select COUNTYFP 047, and serialize each ShapeRecord geometry through __geo_interface__ with its original properties. No display clipping, simplification or snapping was applied. The extracted GeoJSON hash is recorded in provenance.json. The raw ZIP and full MIT download remain outside Git; the checked-in scripts and selected source evidence make the analysis inspectable without duplicating hundreds of megabytes.
