"""Phase 10 output (CAFE_AUTOFIT_VALIDATION_PLAN.md, "Phase 10 — ranked shortlist from ADB2"): the out-of-fold report of
Autofit session 089e28 (AUC, top-10%/top-20% capture, Brier minus each case's training-fold base rate; paired case bootstrap
default_rng(0), 5000 resamples), and the ranked shortlist of all 9,463 frame stretches from its one frame prediction.
Writes shortlist-v1/shortlist.csv, shortlist-no-known-cafe.csv and shortlist-summary.json. No model calls."""
import csv, glob, hashlib, json, os
from collections import Counter
from pathlib import Path
import numpy as np
from sklearn.metrics import roc_auc_score
csv.field_size_limit(10 ** 9)
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; EXP = D / "sample-expansion-v1"; L = EXP / "labelling-v1"; O = D / "shortlist-v1"
SESSION, B_N, SEED = "089e28", 5000, 0
AUTOFIT_HOME = os.path.expanduser(os.environ.get("AUTOFIT_HOME", "~/.autofit"))
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
LABEL_FILES = ["proposed-labels.csv", "round2/proposed-labels.csv", "round3/proposed-labels.csv", "round4/proposed-labels.csv"]


def main():
    inp = json.loads((O / "shortlist-inputs.json").read_text())
    for f, h in inp["hashes"].items():
        assert sha(O / f) == h, f
    tm = list(csv.DictReader(open(O / "shortlist-train-map.csv")))
    y = np.array([int(r["label"]) for r in tm]); fold = np.array([int(r["fold"]) for r in tm])
    d = glob.glob(f"{AUTOFIT_HOME}/sessions/{SESSION}/work/experiments_*/001_baseline")[0]
    idx = np.load(d + "/oof_indices.npy"); pr = np.load(d + "/oof_probas.npy")[0]
    oof = np.full(len(y), np.nan); oof[idx] = pr[:, 1]; assert not np.isnan(oof).any()
    base = np.array([y[fold != k].mean() for k in fold])  # training-fold base rate per case
    n = len(y); k10, k20 = round(0.1 * n), round(0.2 * n)
    top = lambda p, k, i: int(y[i][np.argsort(-p[i], kind="stable")[:k]].sum())
    rng = np.random.default_rng(SEED); boots = [rng.choice(n, n) for _ in range(B_N)]
    ok = [i for i in boots if 0 < y[i].sum() < n]; ci = lambda v: [float(np.percentile(v, 2.5)), float(np.percentile(v, 97.5))]
    all_ = np.arange(n); e = (oof - y) ** 2 - (base - y) ** 2
    cv = {"n": n, "positives": int(y.sum()), "k10": k10, "k20": k20,
          "auc": float(roc_auc_score(y, oof)), "auc_ci": ci([roc_auc_score(y[i], oof[i]) for i in ok]),
          "top10": top(oof, k10, all_), "top20": top(oof, k20, all_), "brier": float(((oof - y) ** 2).mean()),
          "brier_base_rate": float(((base - y) ** 2).mean()), "brier_minus_base_rate": float(e.mean()), "brier_minus_base_rate_ci": ci([e[i].mean() for i in boots]),
          "by_pool_auc": {p: float(roc_auc_score(y[m], oof[m])) for p in sorted(set(r["pool"] for r in tm))
                          for m in [np.array([r["pool"] == p for r in tm])]}}
    # labels known for any frame stretch (training labels first)
    status, train = {}, {r["stretch_id"]: r for r in tm}
    for r in tm:
        status[r["stretch_id"]] = "cafe" if r["label"] == "1" else "no cafe"
    others = [(D / "final-validation-v1/reserve-labels.csv"), (D / "test2-validation-v1/test2-labels.csv"), (D / "test3-validation-v1/test3-labels.csv")] + [L / f for f in LABEL_FILES]
    conflicts = 0
    for f in others:
        col = "label" if "label" in next(csv.reader(open(f))) else "proposed_label"
        for r in csv.DictReader(open(f)):
            st = {"positive": "cafe", "negative": "no cafe", "unknown": "unknown"}[r[col]]
            s = r["stretch_id"]
            if s in status and status[s] != st:
                conflicts += s not in train; continue
            status.setdefault(s, st)
    fids = [r["stretch_id"] for r in csv.DictReader(open(O / "shortlist-frame-map.csv"))]
    pred = [float(r["proba_1"]) for r in csv.DictReader(open(O / "pred_frame.csv"))]
    assert len(pred) == len(fids) == inp["frame_n"]
    frame = {r["stretch_id"]: r for r in csv.DictReader(open(EXP / "frame.csv"))}
    ctx = {r["stretch_id"]: r for r in csv.DictReader(open(D / "street-stretches.csv")) if r["stretch_id"] in frame}
    X = list(csv.reader(open(O / "shortlist_frame_ADB2.csv"))); head = X[0]; X = X[1:]
    order = sorted(range(len(fids)), key=lambda i: (-pred[i], fids[i]))
    N = len(fids); t10, t20 = round(0.1 * N), round(0.2 * N)
    cols = ["rank", "percentile", "score", "top10", "top20", "stretch_id", "street_name", "from_cross_streets", "to_cross_streets",
            "cd", "intensity", "label_status", "in_training"] + head
    rows = []
    for r, i in enumerate(order, 1):
        s = fids[i]
        rows.append([r, round(100 * (1 - (r - 1) / N), 2), round(pred[i], 5), int(r <= t10), int(r <= t20), s, frame[s]["street_name"],
                     ctx[s]["from_cross_streets"], ctx[s]["to_cross_streets"], frame[s]["cd"], frame[s]["intensity"],
                     status.get(s, "unlabelled"), int(s in train)] + X[i])
    for name, keep in (("shortlist.csv", lambda row: True), ("shortlist-no-known-cafe.csv", lambda row: row[11] in ("no cafe", "unlabelled"))):
        with open(O / name, "w", newline="") as fh:
            w = csv.writer(fh); w.writerow(cols); w.writerows([row for row in rows if keep(row)])
    def summ(k):
        top_rows = rows[:k]
        return {"stretches": k, "by_cd": dict(sorted(Counter(row[9] for row in top_rows).items(), key=lambda kv: int(kv[0]))),
                "by_intensity": dict(Counter(row[10] for row in top_rows)), "by_label_status": dict(Counter(row[11] for row in top_rows))}
    cafes = [row for row in rows if row[11] == "cafe"]
    summary = {"session": SESSION, "cross_validation": cv, "frame_n": N, "top10": summ(t10), "top20": summ(t20),
               "label_status_frame": dict(Counter(row[11] for row in rows)), "label_conflicts_outside_training": conflicts,
               "labelled_cafes_in_top20_in_sample": {"cafes": len(cafes), "in_top20": sum(row[4] for row in cafes)},
               "score_quantiles": {q: float(np.quantile(pred, q)) for q in (0.5, 0.8, 0.9, 0.99)},
               "hashes": {f: sha(O / f) for f in ("pred_frame.csv", "shortlist.csv", "shortlist-no-known-cafe.csv")}, "script_sha256": sha(__file__)}
    (O / "shortlist-summary.json").write_text(json.dumps(summary, indent=1) + "\n")
    print(json.dumps({k: v for k, v in summary.items() if k != "hashes"}, indent=1))


if __name__ == "__main__":
    main()
