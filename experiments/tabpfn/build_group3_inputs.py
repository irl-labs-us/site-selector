"""Phase 7 inputs (CAFE_AUTOFIT_VALIDATION_PLAN.md, variable group 3): households and jobs within 400 m and 800 m
(straight line) of each of the 737 Phase 6 development stretches, added to set AD. Same cases, labels and 9 folds as
Phase 6; fold-fitted logistic AD vs ADW and base rate. No model API calls. test2 is not touched."""
import csv, hashlib, json, sys
from pathlib import Path
import numpy as np
from pyproj import Transformer
from shapely.geometry import shape
from shapely.ops import transform
from shapely.strtree import STRtree
from shapely.validation import make_valid
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; P6 = D / "phase6-drawn-v1"; OUT = D / "group3-walk-v1"
ROOT = HERE.parents[1]; T = "independent_cafe"; RADII = (400, 800)
NEW = ["households400m", "households800m", "jobs400m", "jobs800m"]
TX = Transformer.from_crs(4326, 32618, always_xy=True).transform
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    prep = json.loads((P6 / "phase6-prep.json").read_text())
    ids, y, f = prep["per_case"]["stretch_id"], np.array(prep["per_case"]["label"]), np.array(prep["per_case"]["fold"])
    rows = list(csv.reader(open(P6 / "phase6_setAD.csv"))); head, body = rows[0], rows[1:]
    assert len(body) == len(ids) == 737 and head[-2:] == [T, "fold"]
    assert [int(r[-2]) for r in body] == y.tolist() and [int(r[-1]) for r in body] == f.tolist()
    t = (ROOT / "prototype/census-data.js").read_text(); i = t.index("{"); j = t.index("}]}", i) + 3
    allbg = json.loads(t[i:j])["features"]; bgs = [b for b in allbg if b.get("geometry")]  # 50 have no geometry (excluded groups)
    raw = [transform(TX, shape(b["geometry"])) for b in bgs]; polys = [p if p.is_valid else make_valid(p) for p in raw]
    n_repaired = sum(not p.is_valid for p in raw)
    hh = np.array([b["properties"]["households"] or 0.0 for b in bgs]); jobs = np.array([b["properties"]["jobs"] or 0.0 for b in bgs])
    area = np.array([p.area for p in polys]); tree = STRtree(polys)
    geo = {g["properties"]["stretch_id"]: g["geometry"] for g in json.loads((D / "street-stretches.geojson").read_text())["features"]}
    feats, cover = [], {r: [] for r in RADII}
    for s in ids:
        line = transform(TX, shape(geo[s])); out = []
        for r in RADII:
            buf = line.buffer(r); w = np.zeros(len(polys)); cov = 0.0
            for k in tree.query(buf, predicate="intersects"):
                a = polys[k].intersection(buf).area; w[k] = a / area[k]; cov += a
            out += [float(w @ hh), float(w @ jobs)]; cover[r].append(cov / buf.area)
        feats.append([out[0], out[2], out[1], out[3]])  # households400, households800, jobs400, jobs800
    F = np.array(feats)
    with open(OUT / "group3_setADW.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(head[:-2] + NEW + head[-2:])
        for r, v in zip(body, F):
            w.writerow(r[:-2] + [round(x, 1) for x in v] + r[-2:])
    def X(cols_rows):
        return np.array([[np.nan if c == "" else float(c) for c in r] for r in cols_rows])
    XAD = X([r[:-2] for r in body]); XADW = np.column_stack([XAD, F])
    per, scores = {}, {}
    for name, M in (("logistic AD", XAD), ("logistic ADW", XADW)):
        p = np.zeros(len(y))
        for k in sorted(set(f.tolist())):
            m = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(C=1.0, max_iter=3000)).fit(M[f != k], y[f != k])
            p[f == k] = m.predict_proba(M[f == k])[:, 1]
        per[name] = p.tolist(); scores[name] = {"brier": float(brier_score_loss(y, p)), "roc_auc": float(roc_auc_score(y, p))}
    base = np.array([y[f != k].mean() for k in f]); per["base rate"] = base.tolist(); scores["base rate"] = {"brier": float(brier_score_loss(y, base))}
    rep = {"n": len(ids), "positives": int(y.sum()), "features": NEW, "polygons_repaired": n_repaired, "block_groups_without_geometry": {"n": len(allbg) - len(bgs), "households": float(sum(b["properties"]["households"] or 0 for b in allbg if not b.get("geometry"))), "jobs": float(sum(b["properties"]["jobs"] or 0 for b in allbg if not b.get("geometry")))},
           "feature_summary": {c: {"min": float(F[:, i].min()), "median": float(np.median(F[:, i])), "max": float(F[:, i].max())} for i, c in enumerate(NEW)},
           "buffer_covered_share": {str(r): {"min": float(min(v)), "n_below_0.9": int(sum(x < 0.9 for x in v))} for r, v in cover.items()},
           "local": scores, "per_case": {"stretch_id": ids, "label": y.tolist(), "fold": f.tolist(), **per},
           "phase6_setAD_sha256": sha(P6 / "phase6_setAD.csv"), "hashes": {"group3_setADW.csv": sha(OUT / "group3_setADW.csv")}, "script_sha256": sha(__file__)}
    (OUT / "group3-prep.json").write_text(json.dumps(rep, indent=1) + "\n")
    print(json.dumps({k: rep[k] for k in ("n", "positives", "feature_summary", "buffer_covered_share", "local")}, indent=1))


if __name__ == "__main__":
    main()
