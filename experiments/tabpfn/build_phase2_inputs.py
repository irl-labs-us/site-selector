"""Phase 2 inputs: 110 resolved development cases, input sets A (8 context) and B (6 context + 6 MIT),
pre-registered spatial folds, local baselines. No API calls.
Design: CAFE_AUTOFIT_VALIDATION_PLAN.md, "Phase 2 — expanded development set".
"""
import csv, hashlib, json, math, sys
from collections import Counter, defaultdict
from pathlib import Path
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, log_loss, balanced_accuracy_score, confusion_matrix
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"
EXP = D / "sample-expansion-v1"
OUT = D / "phase2-expanded-v1"
SEED = 20261204
TRAFFIC = ["weekdayTrafficContext", "weekendTrafficContext"]
OTHER = ["householdDensityContext", "jobsDensityContext", "destinationsDensityContext",
         "transitWalkMinutesContext", "retailProperties400m", "length_m"]
MIT = ["mit_predwkdyAM", "mit_predwkdyMD", "mit_predwkdyPM", "mit_predwkndAM", "mit_predwkndMD", "mit_predwkndPM"]
SETS = {"A": TRAFFIC + OTHER, "B": OTHER + MIT}
TARGET = "independent_cafe"


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def metrics(y, p):
    y, p = np.asarray(y), np.asarray(p)
    yh = (p >= 0.5).astype(int)
    return {"n": int(len(y)), "brier": float(brier_score_loss(y, p)),
            "log_loss": float(log_loss(y, np.column_stack([1 - p, p]), labels=[0, 1])),
            "balanced_accuracy": float(balanced_accuracy_score(y, yh)), "correct": int((yh == y).sum()),
            "confusion_actual_rows_pred_cols": confusion_matrix(y, yh, labels=[0, 1]).tolist()}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    # Cases
    cases = {}
    for r in csv.DictReader(open(EXP / "labelling-v1/proposed-labels.csv")):
        if r["proposed_label"] in ("positive", "negative"):
            cases[r["stretch_id"]] = {"label": int(r["proposed_label"] == "positive"), "origin": "expansion"}
    for r in json.loads((D / "independent-ownership-v1/independent-cafe-labels-current.json").read_text())["rows"]:
        if r.get("independent_cafe_label") in (0, 1):
            cases[r["stretch_id"]] = {"label": int(r["independent_cafe_label"]), "origin": "existing"}
    keep = ["stretch_id", "midpoint_lon", "midpoint_lat", "source_group_ids"] + TRAFFIC + OTHER
    ctx = {r["stretch_id"]: {k: r[k] for k in keep} for r in csv.DictReader(open(D / "street-stretches.csv")) if r["stretch_id"] in cases}
    mit = {r["stretch_id"]: r for r in csv.DictReader(open(EXP / "mit-pedestrian-features.csv"))}
    frame = {r["stretch_id"]: r for r in csv.DictReader(open(EXP / "frame.csv"))}
    ids = sorted(cases)
    assert len(ids) == 110 and all(s in ctx and s in mit for s in ids)
    # CD for each case: frame CD, else nearest frame stretch by midpoint (3 existing out-of-frame cases)
    fxy = [(float(f["midpoint_lon"]), float(f["midpoint_lat"]), f["cd"]) for f in frame.values()]
    def xy(s):
        lon, lat = float(ctx[s]["midpoint_lon"]), float(ctx[s]["midpoint_lat"])
        return (lon + 74) * 84500, (lat - 40.6) * 111100
    cd = {}
    for s in ids:
        if s in frame:
            cd[s] = frame[s]["cd"]
        else:
            x, y = xy(s)
            cd[s] = min(fxy, key=lambda t: ((t[0] + 74) * 84500 - x) ** 2 + ((t[1] - 40.6) * 111100 - y) ** 2)[2]
    bgs = {s: set(json.loads(ctx[s]["source_group_ids"] or "[]")) for s in ids}
    # (1) Primary rule: components of <2 km or shared block group
    parent = {s: s for s in ids}
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    def union(a, b):
        parent[find(a)] = find(b)
    P = {s: xy(s) for s in ids}
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if math.dist(P[a], P[b]) < 2000 or bgs[a] & bgs[b]:
                union(a, b)
    primary = len({find(s) for s in ids})
    # (2) Fallback: CD groups merged where a block group is shared
    rule = "primary_2km_components"
    if primary < 8:
        rule = "fallback_cd_stratified_group_10"
        parent = {c: c for c in set(cd.values())}
        def findc(a):
            while parent[a] != a:
                parent[a] = parent[parent[a]]
                a = parent[a]
            return a
        for i, a in enumerate(ids):
            for b in ids[i + 1:]:
                if bgs[a] & bgs[b] and cd[a] != cd[b]:
                    parent[findc(cd[a])] = findc(cd[b])
        group = {s: findc(cd[s]) for s in ids}
        y = np.array([cases[s]["label"] for s in ids])
        g = np.array([str(group[s]) for s in ids])
        fold = {}
        for k, (_, te) in enumerate(StratifiedGroupKFold(n_splits=10, shuffle=True, random_state=SEED).split(np.zeros(len(ids)), y, g)):
            for i in te:
                fold[ids[i]] = k + 1
    else:
        comps = sorted({find(s) for s in ids})
        fold = {s: comps.index(find(s)) + 1 for s in ids}
        group = {s: find(s) for s in ids}
    # Tables
    rows = []
    for s in ids:
        r = {k: float(ctx[s][k]) for k in TRAFFIC + OTHER}
        r.update({k: float(mit[s][k]) for k in MIT})
        rows.append({"stretch_id": s, "origin": cases[s]["origin"], "cd": cd[s], "group": group[s], "fold": fold[s], TARGET: cases[s]["label"], **r})
    for name, cols in SETS.items():
        with open(OUT / f"phase2_set{name}_folds.csv", "w", newline="") as fh:
            w = csv.writer(fh)
            w.writerow(cols + [TARGET, "fold"])
            for r in rows:
                w.writerow([r[c] for c in cols] + [r[TARGET], r["fold"]])
    with open(OUT / "row-map.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["row", "stretch_id", "origin", "cd", "group", "fold", TARGET])
        w.writeheader()
        for i, r in enumerate(rows):
            w.writerow({"row": i, **{k: r[k] for k in ["stretch_id", "origin", "cd", "group", "fold", TARGET]}})
    # Local baselines, fold-fitted
    y = np.array([r[TARGET] for r in rows])
    f = np.array([r["fold"] for r in rows])
    base = {}
    prev = np.zeros(len(y))
    for k in sorted(set(f)):
        tr = f != k
        prev[~tr] = y[tr].mean()
    base["training_prevalence"] = metrics(y, prev)
    per_case = {"prevalence": prev.tolist()}
    for name, cols in SETS.items():
        X = np.array([[r[c] for c in cols] for r in rows])
        p = np.zeros(len(y))
        for k in sorted(set(f)):
            tr = f != k
            m = make_pipeline(StandardScaler(), LogisticRegression(C=1.0, max_iter=2000)).fit(X[tr], y[tr])
            p[~tr] = m.predict_proba(X[~tr])[:, 1]
        base[f"logistic_set{name}"] = metrics(y, p)
        per_case[f"logistic_set{name}"] = p.tolist()
    folds = Counter(f.tolist())
    fold_pos = {int(k): int(y[f == k].sum()) for k in sorted(set(f))}
    report = {"rule_used": rule, "primary_components": primary, "n": len(y), "positives": int(y.sum()),
              "fold_sizes": {int(k): v for k, v in sorted(folds.items())}, "fold_positives": fold_pos,
              "train_has_both_classes": all(len(set(y[f != k])) == 2 for k in set(f)),
              "groups_split_across_folds": sum(len({r["fold"] for r in rows if r["group"] == g_}) > 1 for g_ in {r["group"] for r in rows}),
              "block_groups_shared_across_folds": sum(1 for i, a in enumerate(ids) for b in ids[i + 1:] if bgs[a] & bgs[b] and fold[a] != fold[b]),
              "cd_from_nearest_frame_stretch": [s for s in ids if s not in frame],
              "baselines": base, "per_case": {"stretch_id": ids, "label": y.tolist(), **per_case},
              "hashes": {n: sha(OUT / n) for n in ["phase2_setA_folds.csv", "phase2_setB_folds.csv", "row-map.csv"]},
              "script_sha256": sha(__file__)}
    (OUT / "phase2-prep.json").write_text(json.dumps(report, indent=1) + "\n")
    print(json.dumps({k: report[k] for k in ["rule_used", "primary_components", "n", "positives", "fold_sizes", "fold_positives",
                                             "train_has_both_classes", "groups_split_across_folds", "block_groups_shared_across_folds"]}))
    for k, v in base.items():
        print(k, {m: (round(v[m], 4) if isinstance(v[m], float) else v[m]) for m in ["brier", "log_loss", "balanced_accuracy", "correct", "confusion_actual_rows_pred_cols"]})


if __name__ == "__main__":
    main()
