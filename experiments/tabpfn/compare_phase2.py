"""Phase 2 comparison: Autofit TabPFN-4 baselines for set A (8 context) and set B (6 context + 6 MIT), plus the
alongside test set C (8 context + 6 MIT), against local prevalence and logistic baselines, same 110 cases and folds. Offline."""
import csv, glob, json, os, sys
AUTOFIT_HOME = os.path.expanduser(os.environ.get("AUTOFIT_HOME", "~/.autofit"))  # Autofit session root
from pathlib import Path
import numpy as np
from sklearn.metrics import brier_score_loss, log_loss, balanced_accuracy_score, confusion_matrix
HERE = Path(__file__).resolve().parent; O = HERE / "dataset/cafe-presence/phase2-expanded-v1"
SESS = {"A": "f7ec89", "B": "ef89e9", "C": "5f2b0c"}  # C: alongside test, logistic C in logistic-setC.json
prep = json.loads((O / "phase2-prep.json").read_text())
rm = list(csv.DictReader(open(O / "row-map.csv")))
y = np.array([int(r["independent_cafe"]) for r in rm])
def m(p):
    yh = (p >= 0.5).astype(int)
    return {"brier": float(brier_score_loss(y, p)), "log_loss": float(log_loss(y, np.column_stack([1 - p, p]), labels=[0, 1])),
            "balanced_accuracy": float(balanced_accuracy_score(y, yh)), "correct": int((yh == y).sum()),
            "confusion_actual_rows_pred_cols": confusion_matrix(y, yh, labels=[0, 1]).tolist(),
            "mean_p_positives": float(p[y == 1].mean()), "mean_p_negatives": float(p[y == 0].mean())}
out = {"tabpfn_v4": {}, "local": prep["baselines"], "per_case": {"stretch_id": [r["stretch_id"] for r in rm], "origin": [r["origin"] for r in rm], "fold": [int(r["fold"]) for r in rm], "label": y.tolist()}}
for k, s in SESS.items():
    d = glob.glob(f"{AUTOFIT_HOME}/sessions/{s}/work/experiments_*/001_baseline")[0]
    idx = np.load(f"{d}/oof_indices.npy"); P = np.load(f"{d}/oof_probas.npy")[0]
    assert sorted(idx.tolist()) == list(range(len(y)))
    p = np.zeros(len(y)); p[idx] = P[np.arange(len(idx)), 1] if P.shape[0] == len(idx) else P[idx, 1]
    out["tabpfn_v4"][f"set{k}"] = m(p); out["per_case"][f"tabpfn_set{k}"] = p.tolist()
for k in ("logistic_setA", "logistic_setB", "prevalence"):
    p = np.array(prep["per_case"][k]); key = k if k != "prevalence" else "training_prevalence"
    out["local"][key].update({"mean_p_positives": float(p[y == 1].mean()), "mean_p_negatives": float(p[y == 0].mean())})
lc = json.loads((O / "logistic-setC.json").read_text())
out["local"]["logistic_setC"] = lc["logistic_setC"]
(O / "comparison.json").write_text(json.dumps(out, indent=1) + "\n")
rows = [("TabPFN-4 set A (8 context)", out["tabpfn_v4"]["setA"]), ("TabPFN-4 set B (6 context + MIT)", out["tabpfn_v4"]["setB"]),
        ("Logistic set A", out["local"]["logistic_setA"]), ("Logistic set B", out["local"]["logistic_setB"]), ("Training prevalence", out["local"]["training_prevalence"])]
for n, r in rows:
    print(f"{n:34} Brier {r['brier']:.4f}  LL {r['log_loss']:.4f}  BA {r['balanced_accuracy']:.3f}  {r['correct']}/110  CM {r['confusion_actual_rows_pred_cols']}  mean p pos/neg {r['mean_p_positives']:.3f}/{r['mean_p_negatives']:.3f}")
