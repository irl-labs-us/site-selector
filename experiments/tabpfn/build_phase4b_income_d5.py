"""Phase 4b inputs (CAFE_AUTOFIT_VALIDATION_PLAN.md): set A + income derived per D5 from pooled ACS B19001 bins,
on the Phase 3 development rows and folds. Also fold-fitted logistic AD. No model API calls."""
import csv, hashlib, json, math, sys
from pathlib import Path
import numpy as np
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; P3 = D / "phase3-round2-v1"; OUT = D / "income-d5-v1"
SRC = OUT / "sources/acs2024-5yr-B19001-kings-bg.json"
A = ["weekdayTrafficContext", "weekendTrafficContext", "householdDensityContext", "jobsDensityContext",
     "destinationsDensityContext", "transitWalkMinutesContext", "retailProperties400m", "length_m"]
EDGES = [0, 10e3, 15e3, 20e3, 25e3, 30e3, 35e3, 40e3, 45e3, 50e3, 60e3, 75e3, 100e3, 125e3, 150e3, 200e3]  # lower edges, bins 2..17
DF = 1.5
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def percentile(counts, q):
    """Income at percentile q (0-100) by linear interpolation within bins; returns (value, topcoded)."""
    n = sum(counts); target = n * q / 100; cum = 0.0
    for i, c in enumerate(counts):
        if c > 0 and cum + c >= target:
            if i == len(counts) - 1:
                return 200e3, True
            lo, hi = EDGES[i], EDGES[i + 1]
            return lo + (target - cum) / c * (hi - lo), False
        cum += c
    return 200e3, True


def main():
    src = json.loads(SRC.read_text())["data"]
    bg = {}
    for geo, row in src.items():
        est, err = row["B19001"]["estimate"], row["B19001"]["error"]
        bg[geo.replace("15000US", "")] = ([est[f"B19001{c:03d}"] or 0 for c in range(2, 18)], [err[f"B19001{c:03d}"] or 0 for c in range(2, 18)])
    rows = list(csv.DictReader(open(P3 / "phase3_setA_without_cafe.csv")))
    ids = json.loads((P3 / "phase3-prep.json").read_text())["file_rows"]["phase3_setA_without_cafe.csv"]
    groups = {r["stretch_id"]: json.loads(r["source_group_ids"] or "[]") for r in csv.DictReader(open(D / "street-stretches.csv")) if r["stretch_id"] in set(ids)}
    feats, sens = {}, {}
    for s in ids:
        gs = [g for g in groups[s] if g in bg]
        counts = np.sum([bg[g][0] for g in gs], axis=0) if gs else np.zeros(16)
        n = float(counts.sum())
        if n <= 0:
            feats[s] = (math.nan, math.nan); sens[s] = None; continue
        med, top = percentile(list(counts), 50)
        share = float(counts[12:].sum() / n)
        se = DF * math.sqrt(99 / n * 50 ** 2)
        lo, _ = percentile(list(counts), max(0.0, 50 - 1.645 * se)); hi, _ = percentile(list(counts), min(100.0, 50 + 1.645 * se))
        feats[s] = (med, share); sens[s] = {"households": n, "topcoded": top, "half_width": (hi - lo) / 2, "block_groups": len(gs)}
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / "phase4b_setAD.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(A + ["incomeMedianD5", "incomeShare100kD5", "independent_cafe", "fold"])
        for s, r in zip(ids, rows):
            m, sh = feats[s]
            w.writerow([r[c] for c in A] + ["" if math.isnan(m) else round(m), "" if math.isnan(sh) else round(100 * sh, 1)] + [r["independent_cafe"], r["fold"]])
    X = np.array([[float(r[c]) for c in A] + list(feats[s]) for s, r in zip(ids, rows)])
    y = np.array([int(r["independent_cafe"]) for r in rows]); f = np.array([int(r["fold"]) for r in rows])
    p = np.zeros(len(y))
    for k in range(1, 11):
        mdl = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(C=1.0, max_iter=3000)).fit(X[f != k], y[f != k])
        p[f == k] = mdl.predict_proba(X[f == k])[:, 1]
    ok = [v for v in sens.values() if v]
    rep = {"n": len(y), "missing": sum(v is None for v in sens.values()), "topcoded": sum(v["topcoded"] for v in ok),
           "half_width_over_half_median": sum(1 for s, v in sens.items() if v and v["half_width"] > feats[s][0] / 2),
           "half_width_median": float(np.median([v["half_width"] for v in ok])),
           "median_income_by_label": {str(l): float(np.nanmedian(X[y == l, len(A)])) for l in (0, 1)},
           "logistic_setAD_dev240": {"brier": float(brier_score_loss(y, p)), "roc_auc": float(roc_auc_score(y, p))},
           "per_case": {"stretch_id": ids, "logistic_setAD": p.tolist(), "sensitivity": sens},
           "design_factor": DF, "hashes": {"source": sha(SRC), "phase4b_setAD.csv": sha(OUT / "phase4b_setAD.csv")}, "script_sha256": sha(__file__)}
    (OUT / "phase4b-prep.json").write_text(json.dumps(rep, indent=1) + "\n")
    print({k: rep[k] for k in ("n", "missing", "topcoded", "half_width_over_half_median", "half_width_median", "median_income_by_label", "logistic_setAD_dev240")})


if __name__ == "__main__":
    main()
