# Full-precision NYCWalks source follow-up

**Current decision · accepted November 29, 2026:** Defer the precision rebuild and proceed with the pilot using existing calculations. Retain this audit as evidence. Revisit if precision changes a meaningful site comparison or impairs location selection. Angela accepted this pilot-first recommendation in the current chat; proposed correction sections below remain historical proposals, not implementation authorization.

The strongest evidence is a **coordinate-precision problem**, not a justification for merging nearby street facilities. **17 of the 37 overlap pairs** can be reproduced from source features whose IDs, both AM values, and reprojected/quantized coordinates exactly match the export. Those 17 have no positive-length overlap at source precision, and quantizing them creates the overlap. Preserve them as distinct source records.

For the remaining 20 pairs, exact historical correspondence is not established. All 74 candidate rows match both morning values and have the same coordinate counts. Forty-two rows match every transformed/quantized coordinate exactly; the other 32 differ by at most one millionth of a degree in their corresponding coordinates (after allowing reversed direction). These small differences may reflect the historical transformation/export path, but its exact bytes and transformation pipeline are unavailable. Do not label all 37 as proven historical rounding artifacts.

## Reproducible counts

| Measure | Result |
|---|---:|
| Fresh official source features streamed | 315,577 |
| Candidate source IDs found | 74 / 74 |
| Candidate rows matching both morning values | 74 / 74 |
| Candidate rows matching exact transformed quantized coordinates and values | 42 / 74 |
| Remaining rows differing by at most 1 millionth degree | 32 |
| Candidate pairs with exact correspondence for both rows | 17 / 37 |
| Exactly corresponding pairs where quantization creates positive-length overlap | 17 |
| Equal-export-geometry pairs in the exactly corresponding subset | 3 / 7 |
| Full-precision source positive-length overlap pairs | 0 / 37 |
| Full-precision source equal-geometry pairs | 0 / 37 |
| Fresh-source quantized reconstruction with positive-length overlap | 36 / 37 |

All 37 fresh-source pairs intersect at points (zero distance), but none share positive line length. Point intersections are legitimate network connectivity, not duplicate line coverage. The fresh official source is EPSG:6538 in meters; pyproj 3.3.0 transforms it to EPSG:4326 for the export comparison. Reconstructed quantized geometry uses the product's local metric plane. A numerical tolerance of 0.000001 m excludes floating-point dust; no proximity snapping or identity rule was used.

## Source semantics and remaining authority

The supplied attributes include IDs/GUIDs, six modeled period values, observed-count fields, trip-component values and length fields. They do not include an explicit facility-type, side-of-street or travel-direction field that establishes equivalence of overlapping paths. Distinct IDs and GUIDs alone are not proof of equivalent or different physical facilities. Neither attribute equality on a few numeric columns nor similar coordinates authorizes deduplication.

The [MIT City Form Lab project page](https://cityform.mit.edu/projects/nycwalks) provides the official downloadable network and describes segment-level peak-period estimates. It does not authorize combining these candidate records. Source JSON retains all candidate properties and source geometries to support review.

## Reproduction and provenance

```sh
python3 scripts/audit_traffic_source_precision.py --source nycwalks-source.geojson --audit docs/coordination/evidence/traffic-overlap/audit.json --network /Users/angelaorthmeyer/.codex/worktrees/segment-overlap-audit/site-selector/prototype/brooklyn-morning.js --out source-audit.json
```

The source was downloaded from the official project's linked GeoJSON, SHA256 `7502e07f5c4f172c98e30a6d9fffbd9a9811ae477294aa1c4e8f49ada1eb9c0b`. Script SHA256 `06b9e4b3af558d73767fa45b14a56e90419c4013d68b4d559fe8c19ee7c10ecf`. `source-audit.json` records input hashes, runtime, per-row correspondence and per-pair full-precision and reconstructed overlap. It does not claim that the fresh download is byte-identical to the historical input.

## Recommended review checkpoint

Keep source identity and separate facilities intact. Proposed for review: retain full-precision analysis geometry separately from rounded display geometry; retain source IDs and legitimate disjoint clipped fragments; reject repeated equivalent contribution records during rebuild without merging distinct facilities. Demonstrate overlap, before/after aggregate changes and ranking stability against this evidence, and resolve the 20 non-exact historical pairs before treating them as proved. Before/after model estimates were not generated here; they remain a future acceptance requirement. Any revised precision or counting behavior remains a proposed implementation for Angela's approval. No product algorithm/data was changed and no altered rankings were produced in this audit.
