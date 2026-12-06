"""Phase 8 inputs (CAFE_AUTOFIT_VALIDATION_PLAN.md, variable group 5): non-cafe restaurants and bakeries from DOHMH
inspections (43nn-pn8j, Brooklyn) within 400 m and 35 m of each of the 737 Phase 6 stretches, added to set AD.
Same cases, labels and folds as Phase 6; fold-fitted logistic AD vs ADB. No model API calls. test2 is not touched."""
import csv, glob, hashlib, json, re, sys
from collections import Counter
from pathlib import Path
import numpy as np
from pyproj import Transformer
from shapely.geometry import Point, shape
from shapely.ops import transform
from shapely.strtree import STRtree
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; P6 = D / "phase6-drawn-v1"; OUT = D / "group5-business-v1"
T = "independent_cafe"; STALE_BEFORE = "2025-06-01"
EXCL_CUISINE = {"Coffee/Tea", "Donuts", "Juice, Smoothies, Fruit Salads", "Bottled Beverages"}
EXCL_NAME = re.compile(r"caf[eé]|caffe|coffee|espresso|cafeteria|\btea\b|boba|kava", re.I)
# --exclude-catalogue-matches: post-hoc leakage correction (plan, Phase 8 leakage check); writes set ADB2
V2 = "--exclude-catalogue-matches" in sys.argv
NEW = ["restaurants400m", "bakeries400m", "restaurantsOnStretch", "bakeriesOnStretch"]
TX = Transformer.from_crs(4326, 32618, always_xy=True).transform
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    rows = [r for f in sorted(glob.glob(str(OUT / "sources/page-*.json"))) for r in json.load(open(f))]
    latest = {}
    for r in rows:
        if r.get("inspection_date") and (r["camis"] not in latest or r["inspection_date"] > latest[r["camis"]]["inspection_date"]):
            latest[r["camis"]] = r
    LEAK = {m["camis"] for m in json.loads((OUT / "leakage-check.json").read_text())["matches"]} if V2 else set()
    coffee = {r["camis"] for r in json.load(open(D / "sample-expansion-v1/labelling-v1/sources/dohmh-coffee-donuts-bk.json"))}
    why = Counter(); keep = []
    for r in latest.values():
        if r["inspection_date"][:10] < STALE_BEFORE: why["stale"] += 1; continue
        if r.get("latitude") in (None, "", "0", "0.0"): why["no_coordinates"] += 1; continue
        if r.get("cuisine_description") in EXCL_CUISINE: why["cafe_cuisine"] += 1; continue
        if EXCL_NAME.search(r.get("dba") or ""): why["cafe_name"] += 1; continue
        if r["camis"] in coffee: why["in_coffee_extract"] += 1; continue
        if r.get("cuisine_description") in (None, "Not Listed/Not Applicable"): why["not_listed"] += 1; continue
        if V2 and r["camis"] in LEAK: why["catalogue_cafe_match"] += 1; continue
        keep.append(r)
    pts = [Point(TX(float(r["longitude"]), float(r["latitude"]))) for r in keep]
    bak = np.array([r["cuisine_description"] == "Bakery Products/Desserts" for r in keep])
    tree = STRtree(pts)
    prep = json.loads((P6 / "phase6-prep.json").read_text())
    ids, y, f = prep["per_case"]["stretch_id"], np.array(prep["per_case"]["label"]), np.array(prep["per_case"]["fold"])
    allr = list(csv.reader(open(P6 / "phase6_setAD.csv"))); head, body = allr[0], allr[1:]
    assert len(body) == len(ids) == 737 and head[-2:] == [T, "fold"]
    assert [int(r[-2]) for r in body] == y.tolist() and [int(r[-1]) for r in body] == f.tolist()
    geo = {g["properties"]["stretch_id"]: g["geometry"] for g in json.loads((D / "street-stretches.geojson").read_text())["features"]}
    F = []
    for s in ids:
        line = transform(TX, shape(geo[s])); v = []
        for r_m in (400, 35):
            k = np.array(tree.query(line, predicate="dwithin", distance=r_m), dtype=int)
            v += [int((~bak[k]).sum()), int(bak[k].sum())]
        F.append(v)
    F = np.array(F, float)
    with open(OUT / ("group5_setADB2.csv" if V2 else "group5_setADB.csv"), "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(head[:-2] + NEW + head[-2:])
        for r, v in zip(body, F):
            w.writerow(r[:-2] + [int(x) for x in v] + r[-2:])
    XAD = np.array([[np.nan if c == "" else float(c) for c in r[:-2]] for r in body]); XADB = np.column_stack([XAD, F])
    per, scores = {}, {}
    for name, M in (("logistic AD", XAD), ("logistic ADB2" if V2 else "logistic ADB", XADB)):
        p = np.zeros(len(y))
        for k in sorted(set(f.tolist())):
            m = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(C=1.0, max_iter=3000)).fit(M[f != k], y[f != k])
            p[f == k] = m.predict_proba(M[f == k])[:, 1]
        per[name] = p.tolist(); scores[name] = {"brier": float(brier_score_loss(y, p)), "roc_auc": float(roc_auc_score(y, p))}
    rep = {"n": len(ids), "positives": int(y.sum()), "features": NEW, "source_rows": len(rows), "establishments": len(latest),
           "excluded": dict(why), "kept": len(keep), "kept_bakeries": int(bak.sum()),
           "feature_summary": {c: {"min": float(F[:, i].min()), "median": float(np.median(F[:, i])), "max": float(F[:, i].max()), "zero_share": float((F[:, i] == 0).mean())} for i, c in enumerate(NEW)},
           "local": scores, "per_case": {"stretch_id": ids, "label": y.tolist(), "fold": f.tolist(), **per},
           "source_sha256": {Path(p).name: sha(p) for p in sorted(glob.glob(str(OUT / "sources/page-*.json")))},
           "hashes": {n: sha(OUT / n) for n in (["group5_setADB2.csv"] if V2 else ["group5_setADB.csv"])}, "script_sha256": sha(__file__)}
    (OUT / ("group5-prep-v2.json" if V2 else "group5-prep.json")).write_text(json.dumps(rep, indent=1) + "\n")
    print(json.dumps({k: rep[k] for k in ("source_rows", "establishments", "excluded", "kept", "kept_bakeries", "feature_summary", "local")}, indent=1))


if __name__ == "__main__":
    main()
