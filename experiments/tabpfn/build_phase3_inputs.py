"""Phase 3 inputs (CAFE_AUTOFIT_VALIDATION_PLAN.md, "Phase 3 — round 2 development set"): 240 random-sample
cases + 60 café-based cases, sets A and C, pre-registered CD-group folds, local baselines. No API calls.
"""
import csv, hashlib, json, sys
from collections import Counter
from pathlib import Path
import numpy as np
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"
EXP = D / "sample-expansion-v1"
P2 = D / "phase2-expanded-v1"
OUT = D / "phase3-round2-v1"
SEED = 20261205
CTX = ["weekdayTrafficContext", "weekendTrafficContext", "householdDensityContext", "jobsDensityContext",
       "destinationsDensityContext", "transitWalkMinutesContext", "retailProperties400m", "length_m"]
MIT = ["mit_predwkdyAM", "mit_predwkdyMD", "mit_predwkdyPM", "mit_predwkndAM", "mit_predwkndMD", "mit_predwkndPM"]
SETS = {"A": CTX, "C": CTX + MIT}
T = "independent_cafe"


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def fnum(v):
    return float(v) if v not in (None, "", "None") else np.nan


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    cases = {}
    for r in csv.DictReader(open(P2 / "row-map.csv")):  # Phase 2's 110, with their CD and group inputs
        cases[r["stretch_id"]] = {"label": int(r[T]), "sample": "random", "origin": r["origin"], "cd": r["cd"]}
    smp = {r["stretch_id"]: r for r in csv.DictReader(open(EXP / "round2/round2-development-all.csv"))}
    for r in csv.DictReader(open(EXP / "labelling-v1/round2/proposed-labels.csv")):
        if r["proposed_label"] in ("positive", "negative"):
            s = smp[r["stretch_id"]]
            cases[r["stretch_id"]] = {"label": int(r["proposed_label"] == "positive"), "sample": s["sample"],
                                      "origin": "round2", "cd": s["cd"]}
    ids = sorted(cases)
    ctx = {r["stretch_id"]: r for r in csv.DictReader(open(D / "street-stretches.csv")) if r["stretch_id"] in cases}
    mit = {r["stretch_id"]: r for r in csv.DictReader(open(EXP / "mit-pedestrian-features.csv"))}
    mit.update({r["stretch_id"]: r for r in csv.DictReader(open(EXP / "round2/round2-mit-features.csv"))})
    assert all(s in ctx and s in mit for s in ids)
    rnd = [s for s in ids if cases[s]["sample"] == "random"]
    caf = [s for s in ids if cases[s]["sample"] == "cafe_based"]
    assert len(rnd) == 240 and len(caf) == 60, (len(rnd), len(caf))
    bgs = {s: set(json.loads(ctx[s]["source_group_ids"] or "[]")) for s in ids}
    parent = {c: c for c in {cases[s]["cd"] for s in ids}}
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if bgs[a] & bgs[b] and cases[a]["cd"] != cases[b]["cd"]:
                parent[find(cases[a]["cd"])] = find(cases[b]["cd"])
    group = {s: find(cases[s]["cd"]) for s in ids}
    y_r = np.array([cases[s]["label"] for s in rnd])
    fold = {}
    for k, (_, te) in enumerate(StratifiedGroupKFold(10, shuffle=True, random_state=SEED).split(np.zeros(len(rnd)), y_r, [group[s] for s in rnd])):
        for i in te:
            fold[rnd[i]] = k + 1
    gfold = {group[s]: fold[s] for s in rnd}
    orphan = []
    for s in caf:
        g = group[s]
        if g not in gfold:
            sizes = Counter(fold.values())
            gfold[g] = min(range(1, 11), key=lambda k: (sizes[k], k))
            orphan.append(g)
        fold[s] = gfold[g]
    rows = []
    for s in ids:
        r = {k: fnum(ctx[s][k]) for k in CTX}
        r.update({k: fnum(mit[s].get(k)) for k in MIT})
        rows.append({"stretch_id": s, **cases[s], "group": group[s], "fold": fold[s], T: cases[s]["label"], **r})
    outs = {}
    for name, cols in SETS.items():
        for variant, keep in (("without", lambda r: r["sample"] == "random"), ("with", lambda r: True)):
            fn = f"phase3_set{name}_{variant}_cafe.csv"
            sub = [r for r in rows if keep(r)]
            with open(OUT / fn, "w", newline="") as fh:
                w = csv.writer(fh)
                w.writerow(cols + [T, "fold"])
                for r in sub:
                    w.writerow(["" if np.isnan(r[c]) else r[c] for c in cols] + [r[T], r["fold"]])
            outs[fn] = [r["stretch_id"] for r in sub]
    with open(OUT / "row-map.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["stretch_id", "sample", "origin", "cd", "group", "fold", T])
        w.writeheader()
        for r in rows:
            w.writerow({k: r[k] for k in w.fieldnames})
    # Local baselines; primary metric on random rows
    ri = np.array([r["sample"] == "random" for r in rows])
    y = np.array([r[T] for r in rows]); f = np.array([r["fold"] for r in rows])
    def score(p):
        return {"brier_random240": float(brier_score_loss(y[ri], p[ri])), "roc_auc_random240": float(roc_auc_score(y[ri], p[ri])),
                "log_loss_random240": float(log_loss(y[ri], np.column_stack([1 - p[ri], p[ri]]), labels=[0, 1]))}
    base, per = {}, {}
    prev = np.zeros(len(y))
    for k in range(1, 11):
        prev[f == k] = y[ri & (f != k)].mean()
    base["training_prevalence_random"] = score(prev); per["prevalence"] = prev.tolist()
    for name, cols in SETS.items():
        X = np.array([[r[c] for c in cols] for r in rows])
        for variant in ("without", "with"):
            p = np.full(len(y), np.nan)
            for k in range(1, 11):
                tr = (f != k) & (ri if variant == "without" else True)
                te = f == k
                m = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(C=1.0, max_iter=3000)).fit(X[tr], y[tr])
                p[te] = m.predict_proba(X[te])[:, 1]
            base[f"logistic_set{name}_{variant}_cafe"] = score(p); per[f"logistic_set{name}_{variant}_cafe"] = p.tolist()
    rep = {"n_random": len(rnd), "pos_random": int(y_r.sum()), "n_cafe": len(caf), "pos_cafe": int(sum(cases[s]["label"] for s in caf)),
           "fold_sizes_random": dict(sorted(Counter(fold[s] for s in rnd).items())),
           "fold_pos_random": {k: int(sum(cases[s]["label"] for s in rnd if fold[s] == k)) for k in range(1, 11)},
           "fold_sizes_cafe": dict(sorted(Counter(fold[s] for s in caf).items())),
           "orphan_cafe_groups": orphan,
           "train_has_both_classes_random": all(len({cases[s]["label"] for s in rnd if fold[s] != k}) == 2 for k in range(1, 11)),
           "groups_split_across_folds": sum(len({fold[s] for s in ids if group[s] == g}) > 1 for g in set(group.values())),
           "block_groups_shared_across_folds": sum(1 for i, a in enumerate(ids) for b in ids[i + 1:] if bgs[a] & bgs[b] and fold[a] != fold[b]),
           "missing_mit": [s for s in ids if any(np.isnan(fnum(mit[s].get(k))) for k in MIT)],
           "baselines": base, "per_case": {"stretch_id": ids, "sample": [cases[s]["sample"] for s in ids], "label": y.tolist(), "fold": f.tolist(), **per},
           "file_rows": outs, "hashes": {n: sha(OUT / n) for n in list(outs) + ["row-map.csv"]}, "script_sha256": sha(__file__)}
    (OUT / "phase3-prep.json").write_text(json.dumps(rep, indent=1) + "\n")
    print(json.dumps({k: rep[k] for k in ["n_random", "pos_random", "n_cafe", "pos_cafe", "fold_sizes_random", "fold_pos_random", "fold_sizes_cafe",
                                         "orphan_cafe_groups", "train_has_both_classes_random", "groups_split_across_folds",
                                         "block_groups_shared_across_folds", "missing_mit"]}))
    for k, v in base.items():
        print(k, {m: round(x, 4) for m, x in v.items()})


if __name__ == "__main__":
    main()
