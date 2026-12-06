"""Leakage check for Phase 8 (variable group 5): which kept DOHMH restaurants/bakeries coincide with a cafe in the
cafe catalogues (Overture cafe contract; DOHMH coffee/donut extract), and how many fall on the 737 development
stretches' own counts, by label. Match: within 40 m and similar name (normalized equality, containment, or token
Jaccard >= 0.5). No model calls; test2 is not touched."""
import csv, glob, json, re, sys
from pathlib import Path
import numpy as np
from pyproj import Transformer
from shapely.geometry import Point, shape
from shapely.ops import transform
from shapely.strtree import STRtree
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
import build_group5_inputs as g5
D = HERE / "dataset/cafe-presence"; ROOT = HERE.parents[1]; OUT = D / "group5-business-v1"
TX = Transformer.from_crs(4326, 32618, always_xy=True).transform
STOP = {"cafe", "café", "coffee", "the", "inc", "llc", "corp", "shop", "and", "bakery", "restaurant", "nyc", "bk", "brooklyn"}
def toks(n): return {t for t in re.findall(r"[a-z0-9]+", (n or "").lower().replace("é", "e")) if t not in STOP}
def similar(a, b):
    A, B = toks(a), toks(b)
    if not A or not B: return False
    na, nb = "".join(sorted(A)), "".join(sorted(B))
    return na == nb or A <= B or B <= A or len(A & B) / len(A | B) >= 0.5


def main():
    rows = [r for f in sorted(glob.glob(str(OUT / "sources/page-*.json"))) for r in json.load(open(f))]
    latest = {}
    for r in rows:
        if r.get("inspection_date") and (r["camis"] not in latest or r["inspection_date"] > latest[r["camis"]]["inspection_date"]):
            latest[r["camis"]] = r
    coffee = json.load(open(D / "sample-expansion-v1/labelling-v1/sources/dohmh-coffee-donuts-bk.json"))
    keep = [r for r in latest.values() if r["inspection_date"][:10] >= g5.STALE_BEFORE and r.get("latitude") not in (None, "", "0", "0.0")
            and r.get("cuisine_description") not in g5.EXCL_CUISINE and not g5.EXCL_NAME.search(r.get("dba") or "")
            and r["camis"] not in {c["camis"] for c in coffee} and r.get("cuisine_description") not in (None, "Not Listed/Not Applicable")]
    assert len(keep) == json.loads((OUT / "group5-prep.json").read_text())["kept"]
    t = (ROOT / "prototype/brooklyn-places.js").read_text(); places = json.loads(t[t.index("{"): t.rindex("}") + 1])["places"]
    cats = [(p["name"], p["lon"], p["lat"], "overture") for p in places if p.get("kind") == "cafe"]
    cats += [(c["dba"], float(c["longitude"]), float(c["latitude"]), "dohmh_coffee") for c in coffee if c.get("latitude") not in (None, "", "0", "0.0")]
    cp = [Point(TX(lo, la)) for _, lo, la, _ in cats]; tree = STRtree(cp)
    matches = []
    for i, r in enumerate(keep):
        pt = Point(TX(float(r["longitude"]), float(r["latitude"])))
        for k in tree.query(pt, predicate="dwithin", distance=40):
            if similar(r["dba"], cats[k][0]):
                matches.append({"i": i, "camis": r["camis"], "dba": r["dba"], "cuisine": r["cuisine_description"], "cafe": cats[k][0], "source": cats[k][3],
                                "distance_m": round(pt.distance(cp[k]), 1)}); break
    mi = {m["i"] for m in matches}
    # effect on the 737 development stretches' own counts
    prep = json.loads((D / "phase6-drawn-v1/phase6-prep.json").read_text())["per_case"]
    geo = {g["properties"]["stretch_id"]: g["geometry"] for g in json.loads((D / "street-stretches.geojson").read_text())["features"]}
    kp = [Point(TX(float(r["longitude"]), float(r["latitude"]))) for r in keep]; kt = STRtree(kp)
    bak = np.array([r["cuisine_description"] == "Bakery Products/Desserts" for r in keep])
    eff = {"positive": {"stretches": 0, "with_match_35m": 0, "with_match_400m": 0, "matched_35m": 0, "matched_400m": 0},
           "negative": {"stretches": 0, "with_match_35m": 0, "with_match_400m": 0, "matched_35m": 0, "matched_400m": 0}}
    for s, y in zip(prep["stretch_id"], prep["label"]):
        e = eff["positive" if y else "negative"]; e["stretches"] += 1; line = transform(TX, shape(geo[s]))
        for r_m in (35, 400):
            k = [j for j in kt.query(line, predicate="dwithin", distance=r_m) if j in mi]
            e[f"matched_{r_m}m"] += len(k); e[f"with_match_{r_m}m"] += bool(k)
    rep = {"kept": len(keep), "matched": len(matches), "matched_bakeries": int(sum(bak[m["i"]] for m in matches)),
           "by_cuisine": {}, "development_effect": eff, "matches": matches}
    for m in matches: rep["by_cuisine"][m["cuisine"]] = rep["by_cuisine"].get(m["cuisine"], 0) + 1
    (OUT / "leakage-check.json").write_text(json.dumps(rep, indent=1) + "\n")
    print(json.dumps({k: v for k, v in rep.items() if k != "matches"}, indent=1))
    for m in matches[:40]: print(f"  {m['dba'][:34]:34} | {m['cuisine'][:22]:22} | {m['cafe'][:30]:30} {m['source']} {m['distance_m']}")


if __name__ == "__main__":
    main()
