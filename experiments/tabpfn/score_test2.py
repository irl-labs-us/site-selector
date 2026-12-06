"""Score the frozen test2 test (CAFE_AUTOFIT_VALIDATION_PLAN.md, "Test2 — frozen test"): TabPFN AD (primary) and A predictions on test2,
scored on labelled stretches (unknowns excluded). Primary: Brier of AD minus the development base rate
(30/737, constant). Paired case bootstrap default_rng(0), 5000 resamples. No model calls."""
import csv, json, sys
from pathlib import Path
import numpy as np
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score
HERE = Path(__file__).resolve().parent
OUT = HERE / "dataset/cafe-presence/test2-validation-v1"
BASE = 30 / 737


def main():
    lab = list(csv.DictReader(open(OUT / "test2-labels.csv")))
    pa = np.array([float(r["proba_1"]) for r in csv.DictReader(open(OUT / "pred_A.csv"))])
    pd_ = np.array([float(r["proba_1"]) for r in csv.DictReader(open(OUT / "pred_AD.csv"))])
    assert len(lab) == len(pa) == len(pd_) == 806
    keep = np.array([r["label"] in ("positive", "negative") for r in lab])
    y = np.array([r["label"] == "positive" for r in lab], int)[keep]
    P = {"TabPFN AD": pd_[keep], "TabPFN A": pa[keep], "development base rate": np.full(keep.sum(), BASE)}
    def m(p):
        out = {"brier": float(brier_score_loss(y, p)), "log_loss": float(log_loss(y, np.column_stack([1 - p, p]), labels=[0, 1])),
               "mean_p": float(p.mean())}
        if np.ptp(p) > 1e-12:
            out["roc_auc"] = float(roc_auc_score(y, p))
        return out
    rng = np.random.default_rng(0); boots = [rng.choice(len(y), len(y)) for _ in range(5000)]
    def diff(a, b):
        e = (P[a] - y) ** 2 - (P[b] - y) ** 2; bs = [e[i].mean() for i in boots]
        return {"brier_diff": float(e.mean()), "lo": float(np.percentile(bs, 2.5)), "hi": float(np.percentile(bs, 97.5))}
    res = {"n_scored": int(keep.sum()), "positives": int(y.sum()), "unknown_excluded": int((~keep).sum()), "base_rate_constant": BASE,
           "observed_rate": float(y.mean()), "models": {k: m(v) for k, v in P.items()},
           "comparisons": {"TabPFN AD minus development base rate (primary)": diff("TabPFN AD", "development base rate"),
                           "TabPFN AD minus TabPFN A": diff("TabPFN AD", "TabPFN A"),
                           "TabPFN A minus development base rate": diff("TabPFN A", "development base rate")},
           "positives_rank_AD": sorted(int((P["TabPFN AD"] > v).sum()) + 1 for v in P["TabPFN AD"][y == 1]),
           "inputs": json.loads((OUT / "test2-inputs.json").read_text())["hashes"]}
    (OUT / "test2-results.json").write_text(json.dumps(res, indent=1) + "\n")
    print(json.dumps({k: v for k, v in res.items() if k != "inputs"}, indent=1))


if __name__ == "__main__":
    main()
