"""Phase 4 inputs: set A + 2 ACS income inputs on the Phase 3 random 240, Phase 3 folds. No API calls."""
import csv, hashlib, json, sys
from pathlib import Path
import numpy as np
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]
D = HERE / "dataset/cafe-presence"; P3 = D / "phase3-round2-v1"; OUT = D / "phase4-income-v1"
A = ["weekdayTrafficContext", "weekendTrafficContext", "householdDensityContext", "jobsDensityContext",
     "destinationsDensityContext", "transitWalkMinutesContext", "retailProperties400m", "length_m"]
INC = ["incomeMedianHH", "incomeShare100k"]
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
def main():
    OUT.mkdir(parents=True, exist_ok=True)
    t = (ROOT / "prototype/discovery-data.js").read_text()
    s = t.index("const discoveryGroups=") + len("const discoveryGroups="); groups = json.loads(t[s:t.index(";\n", s)])
    src = list(csv.DictReader(open(P3 / "phase3_setA_without_cafe.csv")))
    rm = [r for r in csv.DictReader(open(P3 / "row-map.csv")) if r["sample"] == "random"]
    prep = json.loads((P3 / "phase3-prep.json").read_text()); ids = prep["file_rows"]["phase3_setA_without_cafe.csv"]
    assert [r["stretch_id"] for r in sorted(rm, key=lambda r: r["stretch_id"])] == ids
    bg = {r["stretch_id"]: json.loads(r["source_group_ids"] or "[]") for r in csv.DictReader(open(D / "street-stretches.csv")) if r["stretch_id"] in set(ids)}
    def avg(s, i):
        v = [groups[g][i] for g in bg[s] if g in groups and groups[g][i] is not None]
        return float(np.mean(v)) if v else np.nan
    inc = {s: (avg(s, 0), avg(s, 2)) for s in ids}
    with open(OUT / "phase4_setAI.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(A + INC + ["independent_cafe", "fold"])
        for s, r in zip(ids, src):
            w.writerow([r[c] for c in A] + ["" if np.isnan(x) else round(x, 1) for x in inc[s]] + [r["independent_cafe"], r["fold"]])
    rows = list(csv.DictReader(open(OUT / "phase4_setAI.csv")))
    X = np.array([[float(r[c]) if r[c] != "" else np.nan for c in A + INC] for r in rows]); y = np.array([int(r["independent_cafe"]) for r in rows]); f = np.array([int(r["fold"]) for r in rows])
    p = np.zeros(len(y))
    for k in range(1, 11):
        m = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(C=1.0, max_iter=3000)).fit(X[f != k], y[f != k]); p[f == k] = m.predict_proba(X[f == k])[:, 1]
    miss = {c: int(np.isnan(X[:, len(A) + i]).sum()) for i, c in enumerate(INC)}
    rep = {"n": len(y), "positives": int(y.sum()), "missing": miss, "income_by_label_median": {str(l): float(np.nanmedian(X[y == l, len(A)])) for l in (0, 1)},
           "logistic_setAI": {"brier": float(brier_score_loss(y, p)), "log_loss": float(log_loss(y, np.column_stack([1 - p, p]), labels=[0, 1])), "roc_auc": float(roc_auc_score(y, p))},
           "per_case": {"stretch_id": ids, "logistic_setAI": p.tolist()}, "hashes": {"phase4_setAI.csv": sha(OUT / "phase4_setAI.csv"), "discovery-data.js": sha(ROOT / "prototype/discovery-data.js")}, "script_sha256": sha(__file__)}
    (OUT / "phase4-prep.json").write_text(json.dumps(rep, indent=1) + "\n")
    print({k: rep[k] for k in ("n", "positives", "missing", "income_by_label_median", "logistic_setAI")})
if __name__ == "__main__":
    main()
