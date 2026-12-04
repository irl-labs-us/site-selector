"""Independent checks of sample-expansion-v1 outputs (no rebuild; reads outputs and sources)."""
import ast, csv, hashlib, json, sys
from collections import Counter
from pathlib import Path
csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent; O = HERE / "dataset/cafe-presence/sample-expansion-v1"
m = json.loads((O / "sampling-manifest.json").read_text())
rd = lambda n: list(csv.DictReader(open(O / n)))
frame, dev, res, mit = rd("frame.csv"), rd("sample-development.csv"), rd("sample-reserve-SEALED.csv"), rd("mit-pedestrian-features.csv")
reserve = set(json.loads((O / "reserve-corridors-SEALED.json").read_text()))
checks = {}
checks["output_hashes_match_manifest"] = all(hashlib.sha256((O / n).read_bytes()).hexdigest() == h for n, h in m["outputs"].items())
checks["source_hashes_match_manifest"] = all(hashlib.sha256((O / "sources" / n).read_bytes()).hexdigest() == h for n, h in m["sources"].items())
src = (HERE / "build_sample_expansion.py").read_text()
checks["script_hash_matches"] = hashlib.sha256(src.encode()).hexdigest() == m["script_sha256"]
# outcome blindness: builder never names a cafe/label/google/review column
banned = ["cafe_presence", "label_status", "assigned_cafe", "google_", "reviewed_presence", "review_", "training_eligible", "proposed_binary", "commercial_cohort", "primary_business_activity"]
code = "\n".join(l for l in src.splitlines() if not l.strip().startswith("#") and '"""' not in l)
checks["no_outcome_columns_in_builder"] = not [b for b in banned if b in code.replace("existing_cases", "")]
reg = json.loads((O / "sources/storefront-registry-bk.json").read_text())
checks["registry_has_no_activity_field"] = not any("primary_business_activity" in r for r in reg)
fids = {r["stretch_id"] for r in frame}; fmap = {r["stretch_id"]: r for r in frame}
checks["frame_ids_unique"] = len(fids) == len(frame)
checks["frame_rule_holds"] = all(int(r["store_parcels"]) + int(r["registered_storefronts"]) > 0 for r in frame)
checks["drawn_in_frame_and_unique"] = all(r["stretch_id"] in fids for r in dev + res) and len({r["stretch_id"] for r in dev + res}) == len(dev + res)
checks["pools_split_by_corridor"] = all(r["corridor"] not in reserve for r in dev) and all(r["corridor"] in reserve for r in res)
checks["sizes"] = (len(dev), len(res)) == (110, 40)
checks["corridor_cap_3"] = max(Counter(r["corridor"] for r in dev + res).values()) <= 3
labels = json.loads((HERE / "dataset/cafe-presence/independent-ownership-v1/independent-cafe-labels-current.json").read_text())["rows"]
plan = json.loads((HERE / "dataset/cafe-presence/google-review/spatial-holdout-plan.json").read_text())
existing = {s for f in plan["folds"] for s in f["test_stretch_ids"]} | {r["stretch_id"] for r in labels}
checks["existing_not_drawn"] = not existing & {r["stretch_id"] for r in dev + res}
checks["existing_corridors_not_reserved"] = not {fmap[s]["corridor"] for s in existing if s in fmap} & reserve
checks["reserve_share_ge_25pct"] = len(reserve) >= 0.25 * len({r["corridor"] for r in frame})
alloc = m["allocation"]
checks["strata_counts_match_allocation"] = Counter(r["stratum"] for r in dev) == Counter({k: v for k, v in alloc["development"].items() if v}) and Counter(r["stratum"] for r in res) == Counter({k: v for k, v in alloc["reserve"].items() if v})
ids_mit = {r["stretch_id"] for r in mit}
checks["mit_covers_drawn_and_existing"] = ids_mit == {r["stretch_id"] for r in dev + res} | existing
checks["mit_values_present"] = all(r["mit_predwkdyAM"] not in ("", None) for r in mit)
out = {"checks": checks, "passed": all(checks.values())}
(O / "verification.json").write_text(json.dumps(out, indent=1) + "\n"); print(json.dumps(out, indent=1))
