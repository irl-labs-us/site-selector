"""Score Phase 5 (CAFE_AUTOFIT_VALIDATION_PLAN.md): TabPFN A/AD out-of-fold probabilities from Autofit sessions,
local logistic A/AD and base rate, on the 483 drawn cases. Paired case bootstrap default_rng(0), 5000 resamples.
Reads sessions from AUTOFIT_HOME (default ~/.autofit). Writes dataset/cafe-presence/phase5-drawn-v1/comparison.json."""
import glob, json, os
from pathlib import Path
import numpy as np
import sys; sys.path.insert(0, str(Path(__file__).resolve().parent))
from compare_phases_2_4 import evaluate
HERE = Path(__file__).resolve().parent
OUT = HERE / "dataset/cafe-presence/phase5-drawn-v1"
AUTOFIT_HOME = os.path.expanduser(os.environ.get("AUTOFIT_HOME", "~/.autofit"))
SESS = {"TabPFN A": "35e38e", "TabPFN AD": "895712"}


def main():
    prep = json.loads((OUT / "phase5-prep.json").read_text())["per_case"]
    y, f = np.array(prep["label"]), np.array(prep["fold"])
    P = {"prevalence": np.array(prep["prevalence"]), "logistic A": np.array(prep["logistic A"]), "logistic AD": np.array(prep["logistic AD"])}
    for k, s in SESS.items():
        d = glob.glob(f"{AUTOFIT_HOME}/sessions/{s}/work/experiments_*/001_baseline")[0]
        idx = np.load(d + "/oof_indices.npy"); pr = np.load(d + "/oof_probas.npy")[0]
        p = np.full(len(y), np.nan); p[idx] = pr[:, 1]; assert not np.isnan(p).any(); P[k] = p
    pairs = [("TabPFN AD", "TabPFN A"), ("TabPFN A", "prevalence"), ("TabPFN AD", "prevalence"), ("TabPFN A", "logistic A"),
             ("TabPFN AD", "logistic AD"), ("logistic AD", "logistic A")]
    res = {"drawn_483": evaluate("drawn_483", y, f, P, pairs, np.ones(len(y), bool)),
           "round3_only_258": evaluate("round3_258", y, f, P, pairs, np.array([r == "3" for r in prep["round"]])),
           "sessions": SESS, "per_case": {"stretch_id": prep["stretch_id"], **{k: v.tolist() for k, v in P.items()}}}
    (OUT / "comparison.json").write_text(json.dumps(res, indent=1) + "\n")
    for s in ("drawn_483", "round3_only_258"):
        print("==", s)
        for k, v in res[s]["models"].items():
            print(f"  {k:14} n={v['n']} pos={v['positives']} Brier {v['brier']:.4f} AUC {v['roc_auc']:.3f} logloss {v['log_loss']:.4f}")
        for k, v in res[s]["comparisons"].items():
            print(f"  {k:30} {v['brier_diff']:+.4f} [{v['lo']:+.4f}, {v['hi']:+.4f}] folds {v['folds_first_better']}/{v['folds_scored']}")


if __name__ == "__main__":
    main()
