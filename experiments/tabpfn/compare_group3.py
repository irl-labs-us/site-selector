"""Score Phase 7 (CAFE_AUTOFIT_VALIDATION_PLAN.md, variable group 3): TabPFN ADW (session ee5b11) against TabPFN AD
(Phase 6 session 105068), local logistic AD/ADW and the Phase 6 base rate, on the 737 drawn cases and 9 folds.
Paired case bootstrap default_rng(0), 5000 resamples. Writes group3-walk-v1/comparison.json. No model calls."""
import glob, json, os
from pathlib import Path
import numpy as np
import sys; sys.path.insert(0, str(Path(__file__).resolve().parent))
from compare_phases_2_4 import evaluate
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; OUT = D / "group3-walk-v1"
AUTOFIT_HOME = os.path.expanduser(os.environ.get("AUTOFIT_HOME", "~/.autofit"))
SESS = {"TabPFN AD": "105068", "TabPFN ADW": "ee5b11"}


def main():
    p6 = json.loads((D / "phase6-drawn-v1/phase6-prep.json").read_text())["per_case"]
    g3 = json.loads((OUT / "group3-prep.json").read_text())["per_case"]
    assert g3["stretch_id"] == p6["stretch_id"] and g3["label"] == p6["label"] and g3["fold"] == p6["fold"]
    y, f = np.array(p6["label"]), np.array(p6["fold"])
    P = {"prevalence": np.array(p6["prevalence"]), "logistic AD": np.array(g3["logistic AD"]), "logistic ADW": np.array(g3["logistic ADW"])}
    for k, s in SESS.items():
        d = glob.glob(f"{AUTOFIT_HOME}/sessions/{s}/work/experiments_*/001_baseline")[0]
        idx = np.load(d + "/oof_indices.npy"); pr = np.load(d + "/oof_probas.npy")[0]
        p = np.full(len(y), np.nan); p[idx] = pr[:, 1]; assert not np.isnan(p).any(); P[k] = p
    pairs = [("TabPFN ADW", "TabPFN AD"), ("logistic ADW", "logistic AD"), ("TabPFN ADW", "prevalence"), ("TabPFN AD", "prevalence")]
    res = {"drawn_737": evaluate("drawn_737", y, f, P, pairs, np.ones(len(y), bool)), "sessions": SESS,
           "per_case": {"stretch_id": p6["stretch_id"], **{k: v.tolist() for k, v in P.items()}}}
    (OUT / "comparison.json").write_text(json.dumps(res, indent=1) + "\n")
    for k, v in res["drawn_737"]["models"].items():
        print(f"  {k:14} Brier {v['brier']:.4f} AUC {v['roc_auc']:.3f} logloss {v['log_loss']:.4f}")
    for k, v in res["drawn_737"]["comparisons"].items():
        print(f"  {k:30} {v['brier_diff']:+.4f} [{v['lo']:+.4f}, {v['hi']:+.4f}] folds {v['folds_first_better']}/{v['folds_scored']}")


if __name__ == "__main__":
    main()
