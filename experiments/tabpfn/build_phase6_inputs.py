"""Phase 6 inputs (CAFE_AUTOFIT_VALIDATION_PLAN.md): all 737 labelled drawn development cases (rounds 1-4),
one fold per merged CD group (9 folds), sets A and AD (D5 income), fold-fitted logistic and base rate. No model API calls."""
import csv, hashlib, json, math, sys
from collections import Counter
from pathlib import Path
import numpy as np
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, roc_auc_score
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from build_phase4b_income_d5 import percentile, SRC, A
D = HERE / "dataset/cafe-presence"; EXP = D / "sample-expansion-v1"; OUT = D / "phase6-drawn-v1"
SEED, T = 20261207, "independent_cafe"
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    cases = {}
    for r in csv.DictReader(open(D / "phase3-round2-v1/row-map.csv")):
        if r["sample"] == "random" and r["origin"] != "existing":
            cases[r["stretch_id"]] = {"label": int(r[T]), "cd": r["cd"], "round": "1-2"}
    cd3 = {r["stretch_id"]: r["cd"] for r in csv.DictReader(open(EXP / "round3/round3-development.csv"))}
    cd3.update({r["stretch_id"]: r["cd"] for r in csv.DictReader(open(EXP / "round4/round4-development.csv"))})
    for rnd in ("3", "4"):
        for r in csv.DictReader(open(EXP / f"labelling-v1/round{rnd}/proposed-labels.csv")):
            if r["proposed_label"] in ("positive", "negative"):
                cases[r["stretch_id"]] = {"label": int(r["proposed_label"] == "positive"), "cd": cd3[r["stretch_id"]], "round": rnd}
    ids = sorted(cases)
    ctx = {r["stretch_id"]: r for r in csv.DictReader(open(D / "street-stretches.csv")) if r["stretch_id"] in cases}
    assert len(ids) == 737 and all(s in ctx for s in ids), len(ids)
    bgs = {s: set(json.loads(ctx[s]["source_group_ids"] or "[]")) for s in ids}
    parent = {c: c for c in {cases[s]["cd"] for s in ids}}
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if bgs[a] & bgs[b] and cases[a]["cd"] != cases[b]["cd"]:
                parent[find(cases[a]["cd"])] = find(cases[b]["cd"])
    group = [find(cases[s]["cd"]) for s in ids]
    y = np.array([cases[s]["label"] for s in ids])
    f = np.zeros(len(ids), int)
    # Departure (Angela, December 4, 2026): only 9 merged groups exist, so one fold per group (leave one group out)
    order = {g: i + 1 for i, g in enumerate(sorted(set(group)))}
    f = np.array([order[g] for g in group])
    # D5 income
    src = json.loads(SRC.read_text())["data"]
    bg = {g.replace("15000US", ""): [row["B19001"]["estimate"][f"B19001{c:03d}"] or 0 for c in range(2, 18)] for g, row in src.items()}
    inc = []
    for s in ids:
        counts = np.sum([bg[g] for g in bgs[s] if g in bg], axis=0) if any(g in bg for g in bgs[s]) else np.zeros(16)
        n = float(counts.sum())
        inc.append((percentile(list(counts), 50)[0], float(counts[12:].sum() / n)) if n > 0 else (math.nan, math.nan))
    fnum = lambda v: float(v) if v not in (None, "", "None") else math.nan
    XA = np.array([[fnum(ctx[s][c]) for c in A] for s in ids]); XD = np.column_stack([XA, np.array(inc)])
    files = {}
    for name, X, cols in (("A", XA, A), ("AD", XD, A + ["incomeMedianD5", "incomeShare100kD5"])):
        fn = f"phase6_set{name}.csv"
        with open(OUT / fn, "w", newline="") as fh:
            w = csv.writer(fh); w.writerow(cols + [T, "fold"])
            for i in range(len(ids)):
                w.writerow(["" if math.isnan(v) else (round(v) if c == "incomeMedianD5" else round(100 * v, 1) if c == "incomeShare100kD5" else v) for v, c in zip(X[i], cols)] + [y[i], f[i]])
        files[fn] = sha(OUT / fn)
    # re-read written files so local checks see exactly what Autofit will see
    def load(fn):
        rows = list(csv.DictReader(open(OUT / fn)))
        return np.array([[fnum(r[c]) for c in rows[0] if c not in (T, "fold")] for r in rows])
    per = {"stretch_id": ids, "round": [cases[s]["round"] for s in ids], "label": y.tolist(), "fold": f.tolist()}
    prev = np.zeros(len(y))
    for k in sorted(set(f.tolist())):
        prev[f == k] = y[f != k].mean()
    per["prevalence"] = prev.tolist(); scores = {"prevalence": float(brier_score_loss(y, prev))}
    for name in ("A", "AD"):
        X = load(f"phase6_set{name}.csv"); p = np.zeros(len(y))
        for k in sorted(set(f.tolist())):
            m = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(C=1.0, max_iter=3000)).fit(X[f != k], y[f != k])
            p[f == k] = m.predict_proba(X[f == k])[:, 1]
        per[f"logistic {name}"] = p.tolist(); scores[f"logistic {name}"] = {"brier": float(brier_score_loss(y, p)), "roc_auc": float(roc_auc_score(y, p))}
    gf = {}
    for g, k in zip(group, f):
        gf.setdefault(g, set()).add(int(k))
    rep = {"n": len(ids), "positives": int(y.sum()), "by_round": dict(Counter(cases[s]["round"] for s in ids)),
           "fold_sizes": dict(sorted(Counter(f.tolist()).items())), "fold_pos": {int(k): int(y[f == k].sum()) for k in sorted(set(f.tolist()))},
           "train_has_both_classes": all(len(set(y[f != k])) == 2 for k in sorted(set(f.tolist()))),
           "groups_split_across_folds": sum(len(v) > 1 for v in gf.values()), "missing_income": int(np.isnan(XD[:, -1]).sum()),
           "missing_inputs_A": int(np.isnan(XA).sum()), "local": scores, "per_case": per, "hashes": files, "script_sha256": sha(__file__)}
    (OUT / "phase6-prep.json").write_text(json.dumps(rep, indent=1) + "\n")
    print(json.dumps({k: v for k, v in rep.items() if k not in ("per_case", "hashes")}, indent=1))


if __name__ == "__main__":
    main()
