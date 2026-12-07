"""Phase 12 comparison (CAFE_AUTOFIT_VALIDATION_PLAN.md, group ablation of the shortlist model): each drop-one run and
the full-model replicate against the Phase 10 full model (session 089e28) on the same 2,756 cases and 9 folds. Per run:
out-of-fold AUC, AUC full minus run, top-10%/top-20% capture and their difference, Brier minus the training-fold base
rate, Brier run minus full. Paired case bootstrap default_rng(0), 5000 resamples. Descriptive; no decision rule.
Writes ablation-v1/comparison.json. No model calls."""
import csv, glob, hashlib, json, os
from pathlib import Path
import numpy as np
from sklearn.metrics import roc_auc_score
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; OUT = D / "ablation-v1"; SL = D / "shortlist-v1"
AUTOFIT_HOME = os.path.expanduser(os.environ.get("AUTOFIT_HOME", "~/.autofit"))
FULL = "089e28"
RUNS = {"foot_traffic": "d5da28", "density_access": "38c15d", "retail": "8d7d6a", "income": "0d13a5",
        "restaurants_bakeries": "2b0a46", "replicate": "333754"}
FILES = {"replicate": "replicate_ADB2.csv", **{g: f"ablate_{g}.csv" for g in RUNS if g != "replicate"}}
B_N, SEED = 5000, 0
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def oof(s, n):
    d = glob.glob(f"{AUTOFIT_HOME}/sessions/{s}/work/experiments_*/001_baseline")[0]
    idx = np.load(d + "/oof_indices.npy"); pr = np.load(d + "/oof_probas.npy")[0]
    p = np.full(n, np.nan); p[idx] = pr[:, 1]; assert not np.isnan(p).any(); return p


def main():
    inp = json.loads((OUT / "ablation-inputs.json").read_text())
    for f, h in inp["hashes"].items():
        assert sha(OUT / f) == h, f
    tm = list(csv.DictReader(open(SL / "shortlist-train-map.csv")))
    y = np.array([int(m["label"]) for m in tm]); f = np.array([int(m["fold"]) for m in tm]); n = len(y)
    for g, s in RUNS.items():  # each session must have scored its own pre-registered file
        cfg = json.loads(Path(f"{AUTOFIT_HOME}/sessions/{s}/session.json").read_text())
        assert Path(cfg["data"]["csv"]).name == FILES[g], (g, s)
    base = np.array([y[f != k].mean() for k in f])
    rng = np.random.default_rng(SEED); boots = [rng.choice(n, n) for _ in range(B_N)]
    ok = [i for i in boots if 0 < y[i].sum() < n]
    ci = lambda v: [float(np.percentile(v, 2.5)), float(np.percentile(v, 97.5))]
    top = lambda p, k: int(y[np.argsort(-p, kind="stable")[:k]].sum())
    k10, k20 = round(0.1 * n), round(0.2 * n)
    P = {"full": oof(FULL, n), **{g: oof(s, n) for g, s in RUNS.items()}}
    full_auc_b = np.array([roc_auc_score(y[i], P["full"][i]) for i in ok])
    res = {}
    for m, p in P.items():
        e = (p - y) ** 2 - (base - y) ** 2
        r = {"auc": float(roc_auc_score(y, p)), "top10": top(p, k10), "top20": top(p, k20), "brier": float(((p - y) ** 2).mean()),
             "brier_minus_base_rate": float(e.mean()), "brier_minus_base_rate_ci": ci([e[i].mean() for i in boots])}
        if m != "full":
            ab = np.array([roc_auc_score(y[i], p[i]) for i in ok])
            db = (p - y) ** 2 - (P["full"] - y) ** 2
            r.update({"auc_full_minus_run": float(roc_auc_score(y, P["full"]) - r["auc"]), "auc_full_minus_run_ci": ci(full_auc_b - ab),
                      "top10_run_minus_full": r["top10"] - top(P["full"], k10), "top20_run_minus_full": r["top20"] - top(P["full"], k20),
                      "brier_run_minus_full": float(db.mean()), "brier_run_minus_full_ci": ci([db[i].mean() for i in boots])})
        res[m] = r
    out = {"n": n, "positives": int(y.sum()), "k10": k10, "k20": k20, "full_session": FULL, "sessions": RUNS, "results": res,
           "bootstrap": {"rng": "numpy.default_rng(0)", "resamples": B_N, "auc_resamples_used": len(ok)},
           "inputs": inp["hashes"], "script_sha256": sha(__file__),
           "per_case": {"stretch_id": [m["stretch_id"] for m in tm], **{k: v.tolist() for k, v in P.items()}}}
    (OUT / "comparison.json").write_text(json.dumps(out, indent=1) + "\n")
    print(f"{'run':22} {'AUC':>6} {'full-run':>9} {'95% CI':>17} {'top10':>5} {'top20':>5} {'Brier r-f':>10}")
    for m, r in res.items():
        if m == "full":
            print(f"{m:22} {r['auc']:.3f} {'':>9} {'':>17} {r['top10']:5d} {r['top20']:5d}")
        else:
            lo, hi = r["auc_full_minus_run_ci"]
            print(f"{m:22} {r['auc']:.3f} {r['auc_full_minus_run']:+9.3f} [{lo:+.3f}, {hi:+.3f}] {r['top10']:5d} {r['top20']:5d} {r['brier_run_minus_full']:+.4f} [{r['brier_run_minus_full_ci'][0]:+.4f}, {r['brier_run_minus_full_ci'][1]:+.4f}]")


if __name__ == "__main__":
    main()
