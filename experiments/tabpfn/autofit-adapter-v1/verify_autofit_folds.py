"""Offline check: do Autofit 0.1.1's own fold functions reproduce the frozen
spatial holdouts exactly? No model or API calls. Writes candidate adapter CSVs
and a row map to the output dir given as argv[3]."""
import ast, csv, hashlib, json, sys
from pathlib import Path
import numpy as np
import pandas as pd

evaluate_py, repo_ds, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)

# Load the two real functions from Autofit's source without importing its deps.
tree = ast.parse(evaluate_py.read_text())
wanted = {"_extract_fold_column", "_predefined_fold_splits"}
mod = ast.Module(body=[n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in wanted], type_ignores=[])
from typing import Iterator
ns = {"np": np, "pd": pd, "Iterator": Iterator}
exec(compile(mod, str(evaluate_py), "exec"), ns)

rows = json.loads((repo_ds / "experiment-independent-cafe-v1-roads/joined-inputs.json").read_text())["rows"]
plan = json.loads((repo_ds / "google-review/spatial-holdout-plan.json").read_text())
FEATURES = ["weekdayTrafficContext", "weekendTrafficContext", "householdDensityContext",
            "jobsDensityContext", "destinationsDensityContext", "transitWalkMinutesContext",
            "retailProperties400m", "length_m", "recordedRetailShareAmongClassifiedFrontage",
            "parcelFrontageRecordCoverage", "roadWidthMinFt", "travelLanesMean", "twoWayRoadShare"]
labels = json.loads((repo_ds / "independent-ownership-v1/independent-cafe-labels-current.json").read_text())["rows"]
ARGYLE = next(r["stretch_id"] for r in labels if r["street"].startswith("Argyle"))  # test_cases order != sorted ids

report = {"autofit_source": str(evaluate_py), "autofit_source_sha256": hashlib.sha256(evaluate_py.read_bytes()).hexdigest(), "variants": {}}
for variant, keep in (("with_argyle", lambda r: True), ("without_argyle", lambda r: r["stretch_id"] != ARGYLE)):
    sub = [r for r in rows if keep(r)]
    ids = [r["stretch_id"] for r in sub]
    df = pd.DataFrame([{**{k: r[k] for k in FEATURES}, "independent_cafe": int(r["label"]), "fold": int(r["fold"])} for r in sub])
    assert df[FEATURES].notna().all().all() and np.isfinite(df[FEATURES].to_numpy(float)).all()
    csv_path = out / f"cafe_independent_{variant}_folds.csv"
    df.to_csv(csv_path, index=False)
    # Reload as Autofit does (row order preserved) and split with its functions.
    X = pd.read_csv(csv_path).drop(columns=["independent_cafe"])
    X2, fv = ns["_extract_fold_column"](X)
    assert "fold" not in [c.lower() for c in X2.columns] and list(X2.columns) == FEATURES
    got = {int(fv[v][0]): sorted(ids[i] for i in v) for _, v in ns["_predefined_fold_splits"](fv)}
    trains = {int(fv[v][0]): t for t, v in ns["_predefined_fold_splits"](fv)}
    eligible = set(ids)
    want = {f["fold"]: sorted(s for s in f["test_stretch_ids"] if s in eligible) for f in plan["folds"]}
    want_nonempty = {k: v for k, v in want.items() if v}
    y = df["independent_cafe"].to_numpy()
    report["variants"][variant] = {
        "rows": len(df), "positives": int(y.sum()), "negatives": int((1 - y).sum()),
        "folds_expected": sorted(want_nonempty), "folds_autofit": sorted(got),
        "empty_folds_omitted": sorted(k for k, v in want.items() if not v),
        "exact_match": got == want_nonempty,
        "every_row_validated_once": sorted(sum(got.values(), [])) == sorted(ids),
        "every_train_has_both_classes": all(len(set(y[t])) == 2 for t in trains.values()),
        "fold_sizes": {k: len(v) for k, v in got.items()},
        "model_columns": list(X2.columns),
        "csv_sha256": hashlib.sha256(csv_path.read_bytes()).hexdigest(),
    }
    with open(out / f"row-map-{variant}.csv", "w", newline="") as fh:  # kept OUT of the model CSV
        w = csv.writer(fh); w.writerow(["row", "stretch_id", "fold"])
        for i, r in enumerate(sub): w.writerow([i, r["stretch_id"], r["fold"]])
(out / "fold-verification.json").write_text(json.dumps(report, indent=1))
print(json.dumps(report, indent=1))
