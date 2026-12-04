import json, sys, glob, csv, os
AUTOFIT_HOME = os.path.expanduser(os.environ.get("AUTOFIT_HOME", "~/.autofit"))  # Autofit session root
import numpy as np
from sklearn.metrics import brier_score_loss, log_loss, balanced_accuracy_score, confusion_matrix
T, out = sys.argv[1], sys.argv[2]
prior = json.load(open(f"{T}/dataset/cafe-presence/experiment-independent-cafe-v1-roads/comparison.json"))
sess = {"with_argyle": "6aadce", "without_argyle": "62b127"}
res = {}
for v, sid in sess.items():
    d = glob.glob(f"{AUTOFIT_HOME}/sessions/{sid}/work/experiments_*/001_baseline")[0]
    idx = np.load(f"{d}/oof_indices.npy"); P = np.load(f"{d}/oof_probas.npy")[0]
    rm = list(csv.DictReader(open(f"{T}/autofit-adapter-v1/row-map-{v}.csv")))
    y = [int(r["independent_cafe"]) for r in csv.DictReader(open(f"{T}/autofit-adapter-v1/cafe_independent_{v}_folds.csv"))]
    assert sorted(idx.tolist()) == list(range(len(rm))), "each row once"
    res[v] = {rm[i]["stretch_id"]: (float(P[k, 1]), y[i], int(rm[i]["fold"])) for k, i in enumerate(idx)}
def m(ids, v):
    p = np.array([res[v][s][0] for s in ids]); y = np.array([res[v][s][1] for s in ids])
    yh = (p >= 0.5).astype(int)
    return {"n": len(ids), "brier": brier_score_loss(y, p), "log_loss": log_loss(y, np.column_stack([1-p, p]), labels=[0, 1]),
            "balanced_accuracy": balanced_accuracy_score(y, yh), "correct": int((yh == y).sum()),
            "confusion_actual_rows_pred_cols": confusion_matrix(y, yh, labels=[0, 1]).tolist()}
same14 = sorted(res["without_argyle"])
argyle = (set(res["with_argyle"]) - set(same14)).pop()
pp = {r["stretch_id"]: r for r in prior["same_14_case_paired_probabilities"]}
report = {"v4_autofit": {v: {"same_14": m(same14, v), "all": m(sorted(res[v]), v)} for v in res},
          "argyle_v4_probability": res["with_argyle"][argyle][0], "argyle_v35_probability": prior["argyle_heldout_probability"],
          "v35_prior_same_14": {v: prior["metrics"][v]["same_14_cases"] for v in res},
          "prevalence_baselines_prior": prior["baseline_metrics"],
          "per_case": [{"stretch_id": s, "fold": res["without_argyle"][s][2], "label": res["without_argyle"][s][1],
                        "v35_with": pp[s]["with_argyle_probability"], "v4_with": res["with_argyle"][s][0],
                        "v35_without": pp[s]["without_argyle_probability"], "v4_without": res["without_argyle"][s][0]} for s in same14]}
json.dump(report, open(out, "w"), indent=1)
for v in res:
    a, b = report["v4_autofit"][v]["same_14"], report["v35_prior_same_14"][v]
    print(f"{v:15} v3.5 Brier {b['brier']:.4f} LL {b['log_loss']:.4f} BA {b['balanced_accuracy']:.3f} | v4 Brier {a['brier']:.4f} LL {a['log_loss']:.4f} BA {a['balanced_accuracy']:.3f} {a['correct']}/14 CM {a['confusion_actual_rows_pred_cols']}")
    print(f"{'':15} v4 all-rows Brier {report['v4_autofit'][v]['all']['brier']:.4f} (n={report['v4_autofit'][v]['all']['n']})")
print("Argyle v3.5", round(report["argyle_v35_probability"], 4), "v4", round(report["argyle_v4_probability"], 4))
print(json.dumps({k: {kk: (round(vv['brier'],4) if isinstance(vv, dict) and 'brier' in vv else vv) for kk, vv in v.items()} for k, v in prior["baseline_metrics"].items()})[:900])
print("label v35w v4w v35o v4o"); [print(r["label"], *(f"{r[k]:.3f}" for k in ("v35_with","v4_with","v35_without","v4_without"))) for r in report["per_case"]]
