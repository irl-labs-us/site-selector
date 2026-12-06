"""Score Phase 9 (CAFE_AUTOFIT_VALIDATION_PLAN.md, variable group 4: route position): TabPFN AG (session 3df237) against
TabPFN AD (Phase 6 session 105068) on the 737 drawn cases and 9 folds, and apply the pre-registered decision rule:
carry group 4 forward if AUC(AG) - AUC(AD) >= 0.010 and AG's top-20% capture (147 stretches) is not below AD's.
Paired case bootstrap default_rng(0), 5000 resamples. Writes group4-route-v1/comparison.json. No model calls."""
import csv, glob, json, os
from pathlib import Path
import numpy as np
from sklearn.metrics import roc_auc_score
import sys; sys.path.insert(0, str(Path(__file__).resolve().parent))
from compare_phases_2_4 import evaluate
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; OUT = D / "group4-route-v1"
AUTOFIT_HOME = os.path.expanduser(os.environ.get("AUTOFIT_HOME", "~/.autofit"))
SESS = {"TabPFN AD": "105068", "TabPFN AG": "3df237", "TabPFN ADB2": "8cad95"}
B_N, SEED = 5000, 0


def topk(y, p, k):
    return int(y[np.argsort(-p, kind="stable")[:k]].sum())


def main():
    p6 = json.loads((D / "phase6-drawn-v1/phase6-prep.json").read_text())["per_case"]
    rows = list(csv.reader(open(OUT / "group4_setAG.csv")))[1:]
    assert [int(r[-2]) for r in rows] == p6["label"] and [int(r[-1]) for r in rows] == p6["fold"]
    y, f = np.array(p6["label"]), np.array(p6["fold"])
    P = {"prevalence": np.array(p6["prevalence"])}
    for k, s in SESS.items():
        d = glob.glob(f"{AUTOFIT_HOME}/sessions/{s}/work/experiments_*/001_baseline")[0]
        idx = np.load(d + "/oof_indices.npy"); pr = np.load(d + "/oof_probas.npy")[0]
        p = np.full(len(y), np.nan); p[idx] = pr[:, 1]; assert not np.isnan(p).any(); P[k] = p
    brier = evaluate("drawn_737", y, f, P, [("TabPFN AG", "TabPFN AD"), ("TabPFN AG", "prevalence"), ("TabPFN ADB2", "TabPFN AD")], np.ones(len(y), bool))
    rng = np.random.default_rng(SEED); boots = [rng.choice(len(y), len(y)) for _ in range(B_N)]
    def auc_diff(a, b):
        d = roc_auc_score(y, P[a]) - roc_auc_score(y, P[b])
        bs = [roc_auc_score(y[i], P[a][i]) - roc_auc_score(y[i], P[b][i]) for i in boots if 0 < y[i].sum() < len(i)]
        return {"auc_diff": float(d), "lo": float(np.percentile(bs, 2.5)), "hi": float(np.percentile(bs, 97.5))}
    k10, k20 = round(0.10 * len(y)), round(0.20 * len(y))
    rank = {m: {"auc": float(roc_auc_score(y, P[m])), "top10": topk(y, P[m], k10), "top20": topk(y, P[m], k20)} for m in SESS}
    auc = {"TabPFN AG minus TabPFN AD": auc_diff("TabPFN AG", "TabPFN AD"), "TabPFN ADB2 minus TabPFN AD": auc_diff("TabPFN ADB2", "TabPFN AD")}
    rule = {"auc_gain_at_least_0.010": auc["TabPFN AG minus TabPFN AD"]["auc_diff"] >= 0.010,
            "top20_not_lower": rank["TabPFN AG"]["top20"] >= rank["TabPFN AD"]["top20"]}
    rule["carry_forward"] = all(rule.values())
    res = {"n": int(len(y)), "positives": int(y.sum()), "k10": k10, "k20": k20, "ranking": rank, "auc_comparisons": auc, "decision_rule": rule,
           "brier": brier, "sessions": SESS, "inputs": json.loads((OUT / "group4-prep.json").read_text())["hashes"],
           "per_case": {"stretch_id": p6["stretch_id"], **{k: v.tolist() for k, v in P.items()}}}
    (OUT / "comparison.json").write_text(json.dumps(res, indent=1) + "\n")
    print(json.dumps({k: v for k, v in res.items() if k not in ("per_case", "brier", "inputs")}, indent=1))
    for k, v in brier["models"].items():
        print(f"  {k:12} Brier {v['brier']:.4f} AUC {v['roc_auc']:.3f} logloss {v['log_loss']:.4f}")
    for k, v in brier["comparisons"].items():
        print(f"  {k:28} {v['brier_diff']:+.4f} [{v['lo']:+.4f}, {v['hi']:+.4f}] folds {v['folds_first_better']}/{v['folds_scored']}")


if __name__ == "__main__":
    main()
