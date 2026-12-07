"""Score Phase 11 (CAFE_AUTOFIT_VALIDATION_PLAN.md, variable group 6: storefront capacity): TabPFN ADB2F (session 467beb)
against the Phase 10 TabPFN ADB2 (session 089e28) on the same 2,756 labelled stretches and 9 folds, and apply the
pre-registered decision rule: carry group 6 forward if AUC(ADB2F) - AUC(ADB2) >= 0.010 and ADB2F's top-20% capture (551)
is not below ADB2's. Also: top-10% capture, Brier against each case's training-fold base rate, AUC by pool. Paired case
bootstrap default_rng(0), 5000 resamples. Writes group6-frontage-v1/comparison.json. No model calls."""
import csv, glob, hashlib, json, os
from pathlib import Path
import numpy as np
from sklearn.metrics import roc_auc_score
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; OUT = D / "group6-frontage-v1"; SL = D / "shortlist-v1"
AUTOFIT_HOME = os.path.expanduser(os.environ.get("AUTOFIT_HOME", "~/.autofit"))
SESS = {"TabPFN ADB2": "089e28", "TabPFN ADB2F": "467beb"}
A, B = "TabPFN ADB2F", "TabPFN ADB2"
B_N, SEED = 5000, 0
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    prep = json.loads((OUT / "group6-prep.json").read_text())
    for f, h in prep["hashes"].items():
        assert sha(OUT / f) == h, f
    tm = list(csv.DictReader(open(SL / "shortlist-train-map.csv")))
    rows = list(csv.reader(open(OUT / "group6_setADB2F.csv")))[1:]
    assert [r[-2] for r in rows] == [m["label"] for m in tm] and [r[-1] for r in rows] == [m["fold"] for m in tm]
    y = np.array([int(m["label"]) for m in tm]); f = np.array([int(m["fold"]) for m in tm]); n = len(y)
    pool = np.array([m["pool"] for m in tm])
    P = {}
    for k, s in SESS.items():
        d = glob.glob(f"{AUTOFIT_HOME}/sessions/{s}/work/experiments_*/001_baseline")[0]
        idx = np.load(d + "/oof_indices.npy"); pr = np.load(d + "/oof_probas.npy")[0]
        p = np.full(n, np.nan); p[idx] = pr[:, 1]; assert not np.isnan(p).any(); P[k] = p
    base = np.array([y[f != k].mean() for k in f])
    rng = np.random.default_rng(SEED); boots = [rng.choice(n, n) for _ in range(B_N)]
    ok = [i for i in boots if 0 < y[i].sum() < n]
    ci = lambda v: [float(np.percentile(v, 2.5)), float(np.percentile(v, 97.5))]
    k10, k20 = round(0.1 * n), round(0.2 * n)
    top = lambda p, k: int(y[np.argsort(-p, kind="stable")[:k]].sum())
    models = {}
    for m, p in P.items():
        e = (p - y) ** 2 - (base - y) ** 2
        models[m] = {"auc": float(roc_auc_score(y, p)), "auc_ci": ci([roc_auc_score(y[i], p[i]) for i in ok]),
                     "top10": top(p, k10), "top20": top(p, k20), "brier": float(((p - y) ** 2).mean()),
                     "brier_minus_base_rate": float(e.mean()), "brier_minus_base_rate_ci": ci([e[i].mean() for i in boots]),
                     "auc_by_pool": {q: float(roc_auc_score(y[pool == q], p[pool == q])) for q in sorted(set(pool))}}
    d_auc = models[A]["auc"] - models[B]["auc"]
    d_brier = (P[A] - y) ** 2 - (P[B] - y) ** 2
    cmp = {"auc_diff": float(d_auc), "auc_diff_ci": ci([roc_auc_score(y[i], P[A][i]) - roc_auc_score(y[i], P[B][i]) for i in ok]),
           "top10_diff": models[A]["top10"] - models[B]["top10"], "top20_diff": models[A]["top20"] - models[B]["top20"],
           "brier_diff": float(d_brier.mean()), "brier_diff_ci": ci([d_brier[i].mean() for i in boots]),
           "brier_folds_first_better": int(sum(d_brier[f == k].mean() < 0 for k in sorted(set(f.tolist()))))}
    rule = {"auc_gain_at_least_0.010": d_auc >= 0.010, "top20_not_lower": models[A]["top20"] >= models[B]["top20"]}
    rule["carry_forward"] = all(rule.values())
    res = {"n": n, "positives": int(y.sum()), "k10": k10, "k20": k20, "models": models, f"{A} minus {B}": cmp,
           "decision_rule": rule, "sessions": SESS, "bootstrap": {"rng": "numpy.default_rng(0)", "resamples": B_N, "auc_resamples_used": len(ok)},
           "inputs": prep["hashes"], "script_sha256": sha(__file__),
           "per_case": {"stretch_id": [m["stretch_id"] for m in tm], **{k: v.tolist() for k, v in P.items()}}}
    (OUT / "comparison.json").write_text(json.dumps(res, indent=1) + "\n")
    print(json.dumps({k: v for k, v in res.items() if k not in ("per_case", "inputs")}, indent=1))


if __name__ == "__main__":
    main()
