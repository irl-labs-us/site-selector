"""Phase 13 (CAFE_AUTOFIT_VALIDATION_PLAN.md, "logistic regression benchmark for the shortlist model"), as pre-registered.
Two logistic versions on the 14 ADB2 inputs: L (median impute, standardise, LogisticRegression C=1, max_iter=3000) and
L-log (log1p on the skewed non-negative inputs first). (1) Cross-validated on the 2,756 shortlist stretches with the
Phase 10 folds, against TabPFN 089e28's out-of-fold predictions. (2) Retrospective test3: fitted once on the 737
development stretches, scored once on test3, against TabPFN 8cad95 (pred_ADB2.csv); primary = as-first-labelled labels
(776/39), secondary = relabelled (775/41). (3) Standardised coefficients from a fit on all 2,756, with their spread over
the 9 training-fold fits. Paired case bootstrap default_rng(0), 5000 resamples. Writes logistic-benchmark-v1/. No model
API calls; no TabPFN tokens."""
import csv, glob, hashlib, json, os
from pathlib import Path
import numpy as np
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import FunctionTransformer, StandardScaler
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; SL = D / "shortlist-v1"; G5 = D / "group5-business-v1"; T3 = D / "test3-validation-v1"
OUT = D / "logistic-benchmark-v1"
AUTOFIT_HOME = os.path.expanduser(os.environ.get("AUTOFIT_HOME", "~/.autofit"))
CV_SESSION, BASE_T3, B_N, SEED = "089e28", 0.0407, 5000, 0
LOG = ["weekdayTrafficContext", "weekendTrafficContext", "householdDensityContext", "jobsDensityContext",
       "destinationsDensityContext", "retailProperties400m", "incomeMedianD5", "restaurants400m", "bakeries400m",
       "restaurantsOnStretch", "bakeriesOnStretch"]
RAW = ["transitWalkMinutesContext", "length_m", "incomeShare100kD5"]
COLS = ["weekdayTrafficContext", "weekendTrafficContext", "householdDensityContext", "jobsDensityContext",
        "destinationsDensityContext", "transitWalkMinutesContext", "retailProperties400m", "length_m", "incomeMedianD5",
        "incomeShare100kD5", "restaurants400m", "bakeries400m", "restaurantsOnStretch", "bakeriesOnStretch"]
assert sorted(COLS) == sorted(LOG + RAW)
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
ci = lambda v: [float(np.percentile(v, 2.5)), float(np.percentile(v, 97.5))]


def read(path, labelled=True):
    rows = list(csv.reader(open(path))); head, body = rows[0], rows[1:]
    nf = len(head) - 2 if labelled else len(head)
    X = np.array([[float(v) if v != "" else np.nan for v in r[:nf]] for r in body])
    assert head[:nf] == COLS, head
    extra = (np.array([int(r[-2]) for r in body]), np.array([int(r[-1]) for r in body])) if labelled else None
    return head[:nf], X, extra


def models(cols):
    li = [cols.index(c) for c in LOG]
    def tx(X):
        X = X.copy(); v = X[:, li]
        assert np.all(np.isnan(v) | (v >= 0)), "log1p inputs must be non-negative"
        X[:, li] = np.log1p(v); return X
    lr = lambda: LogisticRegression(C=1.0, max_iter=3000)
    return {"Logistic L": lambda: make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), lr()),
            "Logistic L-log": lambda: make_pipeline(FunctionTransformer(tx), SimpleImputer(strategy="median"), StandardScaler(), lr())}


def score(y, P, base, ref, k10, k20):
    n = len(y); rng = np.random.default_rng(SEED); boots = [rng.choice(n, n) for _ in range(B_N)]
    ok = [i for i in boots if 0 < y[i].sum() < n]
    top = lambda p, k: int(y[np.argsort(-p, kind="stable")[:k]].sum())
    out = {"n": n, "positives": int(y.sum()), "k10": k10, "k20": k20, "models": {}, f"{ref} minus": {},
           "bootstrap": {"rng": "numpy.default_rng(0)", "resamples": B_N, "auc_resamples_used": len(ok)}}
    for m, p in P.items():
        e = (p - y) ** 2 - (base - y) ** 2
        out["models"][m] = {"auc": float(roc_auc_score(y, p)), "auc_ci": ci([roc_auc_score(y[i], p[i]) for i in ok]),
                            "top10": top(p, k10), "top20": top(p, k20), "brier": float(((p - y) ** 2).mean()),
                            "brier_minus_base_rate": float(e.mean()), "brier_minus_base_rate_ci": ci([e[i].mean() for i in boots])}
    for m in P:
        if m == ref:
            continue
        d = (P[ref] - y) ** 2 - (P[m] - y) ** 2
        out[f"{ref} minus"][m] = {
            "auc_diff": out["models"][ref]["auc"] - out["models"][m]["auc"],
            "auc_diff_ci": ci([roc_auc_score(y[i], P[ref][i]) - roc_auc_score(y[i], P[m][i]) for i in ok]),
            "top10_diff": out["models"][ref]["top10"] - out["models"][m]["top10"],
            "top20_diff": out["models"][ref]["top20"] - out["models"][m]["top20"],
            "brier_diff": float(d.mean()), "brier_diff_ci": ci([d[i].mean() for i in boots])}
    return out


def coefs(fits, cols, full):
    out = {}
    for j, c in enumerate(cols):
        b = np.array([f[-1].coef_[0][j] for f in fits]); bf = float(full[-1].coef_[0][j])
        out[c] = {"coef_per_sd": bf, "odds_ratio_per_sd": float(np.exp(bf)), "fold_min": float(b.min()), "fold_max": float(b.max()),
                  "fold_positive": int((b > 0).sum()), "fold_negative": int((b < 0).sum())}
    return dict(sorted(out.items(), key=lambda kv: -abs(kv[1]["coef_per_sd"])))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rec = json.loads((SL / "shortlist-inputs.json").read_text())["hashes"]
    for f in ("shortlist_train_ADB2.csv", "shortlist-train-map.csv"):
        assert sha(SL / f) == rec[f], f
    assert sha(G5 / "group5_setADB2.csv") == json.loads((G5 / "group5-prep-v2.json").read_text())["hashes"]["group5_setADB2.csv"]
    t3 = json.loads((T3 / "test3-inputs.json").read_text())["hashes"]
    assert sha(T3 / "test3_setADB2.csv") == t3["test3_setADB2.csv"] and sha(T3 / "test3-labels.csv") == t3["test3-labels.csv"]
    first = json.loads((T3 / "as-first-labelled/test3-results.json").read_text())["hashes"]
    assert sha(T3 / "as-first-labelled/test3-labels.csv") == first["test3-labels.csv"] and sha(T3 / "pred_ADB2.csv") == first["pred_ADB2.csv"]

    # (1) cross-validation on the 2,756 shortlist stretches
    cols, X, (y, f) = read(SL / "shortlist_train_ADB2.csv")
    tm = list(csv.DictReader(open(SL / "shortlist-train-map.csv")))
    assert [int(m["label"]) for m in tm] == y.tolist() and [int(m["fold"]) for m in tm] == f.tolist()
    n = len(y); M = models(cols)
    d = glob.glob(f"{AUTOFIT_HOME}/sessions/{CV_SESSION}/work/experiments_*/001_baseline")
    assert len(d) == 1, d
    idx = np.load(d[0] + "/oof_indices.npy"); pr = np.load(d[0] + "/oof_probas.npy")[0]
    P = {"TabPFN ADB2": np.full(n, np.nan)}; P["TabPFN ADB2"][idx] = pr[:, 1]; assert not np.isnan(P["TabPFN ADB2"]).any()
    fold_fits = {m: [] for m in M}
    for m, mk in M.items():
        p = np.full(n, np.nan)
        for k in sorted(set(f.tolist())):
            fit = mk().fit(X[f != k], y[f != k]); p[f == k] = fit.predict_proba(X[f == k])[:, 1]; fold_fits[m].append(fit)
        assert not np.isnan(p).any(); P[m] = p
    base = np.array([y[f != k].mean() for k in f])
    cv = score(y, P, base, "TabPFN ADB2", round(0.1 * n), round(0.2 * n))
    cv["tabpfn_session"] = CV_SESSION
    with open(OUT / "cv-predictions.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(["stretch_id", "label", "fold"] + list(P))
        for i, m in enumerate(tm):
            w.writerow([m["stretch_id"], int(y[i]), int(f[i])] + [f"{P[k][i]:.6g}" for k in P])

    # (3) coefficients: full fit plus the 9 training-fold fits
    co = {m: coefs(fold_fits[m], cols, mk().fit(X, y)) for m, mk in M.items()}

    # (2) retrospective test3: fit on the 737 development stretches, score test3 once
    c5, X5, (y5, _) = read(G5 / "group5_setADB2.csv")
    c3, X3, _ = read(T3 / "test3_setADB2.csv", labelled=False)
    assert c5 == c3 == cols
    p3 = {"TabPFN ADB2": np.array([float(r["proba_1"]) for r in csv.DictReader(open(T3 / "pred_ADB2.csv"))])}
    for m, mk in M.items():
        p3[m] = mk().fit(X5, y5).predict_proba(X3)[:, 1]
    test3 = {}
    for name, lf in (("primary_as_first_labelled", T3 / "as-first-labelled/test3-labels.csv"), ("secondary_relabelled", T3 / "test3-labels.csv")):
        lab = list(csv.DictReader(open(lf))); ids = [r["stretch_id"] for r in lab]
        assert ids == sorted(ids) and len(ids) == len(X3) == len(p3["TabPFN ADB2"])
        keep = np.array([r["label"] in ("positive", "negative") for r in lab]); yy = np.array([r["label"] == "positive" for r in lab], int)[keep]
        nn = len(yy)
        test3[name] = score(yy, {k: v[keep] for k, v in p3.items()}, np.full(nn, BASE_T3), "TabPFN ADB2", round(0.1 * nn), round(0.2 * nn))
    with open(OUT / "test3-predictions.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(["stretch_id"] + list(p3))
        for i, s in enumerate(ids):
            w.writerow([s] + [f"{p3[k][i]:.6g}" for k in p3])

    res = {"cross_validation": cv, "test3": test3, "coefficients_full_fit_2756": co,
           "transform": {"log1p": LOG, "raw": RAW},
           "inputs": {"shortlist_train_ADB2.csv": rec["shortlist_train_ADB2.csv"], "shortlist-train-map.csv": rec["shortlist-train-map.csv"],
                      "group5_setADB2.csv": sha(G5 / "group5_setADB2.csv"), "test3_setADB2.csv": t3["test3_setADB2.csv"],
                      "test3-labels.csv": t3["test3-labels.csv"], "as-first-labelled/test3-labels.csv": first["test3-labels.csv"],
                      "pred_ADB2.csv": first["pred_ADB2.csv"]},
           "outputs": {p: sha(OUT / p) for p in ("cv-predictions.csv", "test3-predictions.csv")},
           "script_sha256": sha(__file__)}
    (OUT / "benchmark.json").write_text(json.dumps(res, indent=1) + "\n")
    print(json.dumps({k: v for k, v in res.items() if k not in ("inputs", "outputs")}, indent=1))


if __name__ == "__main__":
    main()
