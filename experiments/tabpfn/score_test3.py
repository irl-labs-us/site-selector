"""Score test3 (CAFE_AUTOFIT_VALIDATION_PLAN.md, "Test3") as pre-registered, on positive and negative labels only.
Primary: AUC(ADB2) - AUC(AD) and each model's top-20% capture. Secondary: each AUC and top-10% capture, Brier of each
model minus the development base rate (0.0407), Brier ADB2 - AD. Paired case bootstrap default_rng(0), 5000 resamples.
Writes test3-validation-v1/test3-results.json. No model calls."""
import csv, hashlib, json
from pathlib import Path
import numpy as np
from sklearn.metrics import roc_auc_score
HERE = Path(__file__).resolve().parent
OUT = HERE / "dataset/cafe-presence/test3-validation-v1"
BASE, B_N, SEED = 0.0407, 5000, 0
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    inp = json.loads((OUT / "test3-inputs.json").read_text())
    assert inp["hashes"]["test3-labels.csv"] == sha(OUT / "test3-labels.csv")
    lab = [r["label"] for r in csv.DictReader(open(OUT / "test3-labels.csv"))]
    P = {m: np.array([float(r["proba_1"]) for r in csv.DictReader(open(OUT / f"pred_{m}.csv"))]) for m in ("AD", "ADB2")}
    ids = [r["stretch_id"] for r in csv.DictReader(open(OUT / "test3-labels.csv"))]
    assert ids == sorted(ids) and all(len(p) == len(lab) == inp["n"] for p in P.values()), "predictions and labels must align row by row (sorted stretch_id)"
    keep = np.array([l in ("positive", "negative") for l in lab]); y = np.array([l == "positive" for l in lab], int)[keep]
    P = {m: p[keep] for m, p in P.items()}; P["base rate"] = np.full(len(y), BASE)
    n = len(y); k10, k20 = round(0.1 * n), round(0.2 * n)
    top = lambda p, k, i=slice(None): int(y[i][np.argsort(-p[i], kind="stable")[:k]].sum())
    rng = np.random.default_rng(SEED); boots = [rng.choice(n, n) for _ in range(B_N)]
    ci = lambda v: [float(np.percentile(v, 2.5)), float(np.percentile(v, 97.5))]
    ok = [i for i in boots if 0 < y[i].sum() < n]
    res = {"n": n, "positives": int(y.sum()), "unknown_excluded": int((~keep).sum()), "k10": k10, "k20": k20, "models": {}, "comparisons": {}}
    for m in ("AD", "ADB2"):
        p = P[m]
        res["models"][m] = {"auc": float(roc_auc_score(y, p)), "auc_ci": ci([roc_auc_score(y[i], p[i]) for i in ok]),
                            "top10": top(p, k10), "top10_share_ci": ci([top(p, k10, i) / max(y[i].sum(), 1) for i in boots]),
                            "top20": top(p, k20), "top20_share_ci": ci([top(p, k20, i) / max(y[i].sum(), 1) for i in boots]),
                            "brier": float(((p - y) ** 2).mean())}
        e = (p - y) ** 2 - (BASE - y) ** 2
        res["comparisons"][f"Brier {m} minus base rate"] = {"diff": float(e.mean()), "ci": ci([e[i].mean() for i in boots])}
    res["comparisons"]["AUC ADB2 minus AD"] = {"diff": res["models"]["ADB2"]["auc"] - res["models"]["AD"]["auc"],
        "ci": ci([roc_auc_score(y[i], P["ADB2"][i]) - roc_auc_score(y[i], P["AD"][i]) for i in ok])}
    e = (P["ADB2"] - y) ** 2 - (P["AD"] - y) ** 2
    res["comparisons"]["Brier ADB2 minus AD"] = {"diff": float(e.mean()), "ci": ci([e[i].mean() for i in boots])}
    res["base_rate_brier"] = float(((BASE - y) ** 2).mean())
    res["hashes"] = {f: sha(OUT / f) for f in ("pred_AD.csv", "pred_ADB2.csv", "test3-labels.csv")}; res["script_sha256"] = sha(__file__)
    (OUT / "test3-results.json").write_text(json.dumps(res, indent=1) + "\n")
    print(json.dumps({k: v for k, v in res.items() if k not in ("hashes", "script_sha256")}, indent=1))


if __name__ == "__main__":
    main()
