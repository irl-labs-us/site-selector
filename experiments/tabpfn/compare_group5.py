"""Score Phase 8 (CAFE_AUTOFIT_VALIDATION_PLAN.md, variable group 5): TabPFN ADB (session 461ae4) against TabPFN AD
(Phase 6 session 105068), local logistic AD/ADB and the Phase 6 base rate, on the 737 drawn cases and 9 folds.
Paired case bootstrap default_rng(0), 5000 resamples. Writes group5-business-v1/comparison.json. No model calls."""
import glob, json, os
from pathlib import Path
import numpy as np
import sys; sys.path.insert(0, str(Path(__file__).resolve().parent))
from compare_phases_2_4 import evaluate
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; OUT = D / "group5-business-v1"
AUTOFIT_HOME = os.path.expanduser(os.environ.get("AUTOFIT_HOME", "~/.autofit"))
SESS = {"TabPFN AD": "105068", "TabPFN ADB": "461ae4", "TabPFN ADB2": "8cad95"}  # ADB2: post-hoc leakage-corrected set


def main():
    p6 = json.loads((D / "phase6-drawn-v1/phase6-prep.json").read_text())["per_case"]
    g5 = json.loads((OUT / "group5-prep.json").read_text())["per_case"]
    assert g5["stretch_id"] == p6["stretch_id"] and g5["label"] == p6["label"] and g5["fold"] == p6["fold"]
    y, f = np.array(p6["label"]), np.array(p6["fold"])
    P = {"prevalence": np.array(p6["prevalence"]), "logistic AD": np.array(g5["logistic AD"]), "logistic ADB": np.array(g5["logistic ADB"]),
         "logistic ADB2": np.array(json.loads((OUT / "group5-prep-v2.json").read_text())["per_case"]["logistic ADB2"])}
    for k, s in SESS.items():
        d = glob.glob(f"{AUTOFIT_HOME}/sessions/{s}/work/experiments_*/001_baseline")[0]
        idx = np.load(d + "/oof_indices.npy"); pr = np.load(d + "/oof_probas.npy")[0]
        p = np.full(len(y), np.nan); p[idx] = pr[:, 1]; assert not np.isnan(p).any(); P[k] = p
    pairs = [("TabPFN ADB", "TabPFN AD"), ("logistic ADB", "logistic AD"), ("TabPFN ADB", "prevalence"), ("TabPFN AD", "prevalence"), ("TabPFN ADB2", "TabPFN AD"), ("logistic ADB2", "logistic AD"), ("TabPFN ADB2", "prevalence")]
    res = {"drawn_737": evaluate("drawn_737", y, f, P, pairs, np.ones(len(y), bool)), "sessions": SESS,
           "per_case": {"stretch_id": p6["stretch_id"], **{k: v.tolist() for k, v in P.items()}}}
    (OUT / "comparison.json").write_text(json.dumps(res, indent=1) + "\n")
    for k, v in res["drawn_737"]["models"].items():
        print(f"  {k:14} Brier {v['brier']:.4f} AUC {v['roc_auc']:.3f} logloss {v['log_loss']:.4f}")
    for k, v in res["drawn_737"]["comparisons"].items():
        print(f"  {k:30} {v['brier_diff']:+.4f} [{v['lo']:+.4f}, {v['hi']:+.4f}] folds {v['folds_first_better']}/{v['folds_scored']}")


if __name__ == "__main__":
    main()
