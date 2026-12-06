"""Phase 9 inputs (CAFE_AUTOFIT_VALIDATION_PLAN.md, variable group 4: route position). For every stretch, the
household-weighted count of shortest walking routes (within 800 m) from homes to every subway entrance, park
entrance and school within reach (households split equally among them; amendment 3) that use the stretch (maximum edge flow over its TIGER edges). Writes the per-stretch table for all
stretches, set AG (set AD + the three columns) for the 737 Phase 6 development cases, and a prep record. No café data,
label or café catalogue is read to build the inputs. No model calls."""
import csv, hashlib, json, math, sys
from collections import defaultdict
from pathlib import Path
import numpy as np
from pyproj import Transformer
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from shapely.geometry import Point, shape
from shapely.ops import transform
from shapely.strtree import STRtree
from shapely.validation import make_valid

csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]
D = HERE / "dataset/cafe-presence"; P6 = D / "phase6-drawn-v1"; OUT = D / "group4-route-v1"; SRC = OUT / "sources"
T = "independent_cafe"
CUTOFF_M, SNAP_M, PARK_EDGE_M = 800.0, 100.0, 15.0
NEW = ["routesSubway800", "routesPark800", "routesSchool800"]
# Park types fixed from the source's typecategory field before any input was computed (Phase 9 pre-registration).
PARK_KEEP = {"Garden", "Triangle/Plaza", "Playground", "Jointly Operated Playground", "Neighborhood Park", "Community Park",
             "Recreational Field/Courts", "Nature Area", "Historic House Park", "Flagship Park", "Waterfront Facility"}
PARK_DROP = {"Strip", "Parkway", "Mall", "Managed Sites", "Undeveloped", "Buildings/Institutions", "Lot", "Cemetery"}
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
TX = Transformer.from_crs(4326, 32618, always_xy=True).transform
TX_EDGE = Transformer.from_crs(4269, 32618, always_xy=True).transform


def network():
    feats = json.loads((D / "sources/walkable-streets-2025.geojson").read_text())["features"]
    TX_EDGE(-73.98, 40.67, errcheck=True)
    nodes, xy, best = {}, [], {}
    tl_pair = {}
    for f in feats:
        p = f["properties"]
        if p["MTFCC"] not in {"S1200", "S1400", "S1710", "S1720", "S1730"}:
            continue
        g = transform(TX_EDGE, shape(f["geometry"]))
        ends = []
        for nid, c in ((int(p["TNIDF"]), g.coords[0]), (int(p["TNIDT"]), g.coords[-1])):
            if nid not in nodes:
                nodes[nid] = len(xy); xy.append(c)
            ends.append(nodes[nid])
        a, b = sorted(ends)
        if a == b:
            continue
        tl_pair[str(p["TLID"])] = (a, b)
        if (a, b) not in best or g.length < best[(a, b)]:
            best[(a, b)] = g.length
    pairs = list(best)
    n = len(xy)
    r = [a for a, b in pairs] + [b for a, b in pairs]; c = [b for a, b in pairs] + [a for a, b in pairs]
    w = [best[p] for p in pairs] * 2
    return np.array(xy), csr_matrix((w, (r, c)), shape=(n, n)), tl_pair, n


def snap(points, xy, tree_pts):
    out, dropped = [], 0
    tree = STRtree(tree_pts)
    for pt in points:
        i = int(tree.nearest(pt)); d = tree_pts[i].distance(pt)
        if d <= SNAP_M:
            out.append(i)
        else:
            dropped += 1
    return sorted(set(out)), dropped


def flows(G, n, sources, weight):
    """Phase 9 amendment 3: each origin's households are split equally among all destinations of this type within
    CUTOFF_M of network distance; each share is added to every edge on the shortest path to that destination."""
    edge = defaultdict(float)
    if not sources:
        return edge
    dist, pred = dijkstra(G, directed=False, indices=sources, return_predecessors=True, limit=CUTOFF_M + 1e-6)
    within = dist <= CUTOFF_M
    reach = within.sum(0)
    share = np.where(reach > 0, weight / np.maximum(reach, 1), 0.0)
    for k in range(len(sources)):
        d, p = dist[k], pred[k]
        through = share * within[k]
        order = np.argsort(-np.where(within[k], d, -1.0))
        for v in order:
            if not within[k][v]:
                break
            u = p[v]
            if u < 0:
                continue
            edge[(min(u, v), max(u, v))] += through[v]
            through[u] += through[v]
    return edge


def main():
    xy, G, tl_pair, n = network()
    pts = [Point(c) for c in xy]
    ntree = STRtree(pts)
    # origins: households split equally over nodes inside each block group
    t = (ROOT / "prototype/census-data.js").read_text(); i = t.index("{"); j = t.index("}]}", i) + 3
    allbg = json.loads(t[i:j])["features"]; bgs = [b for b in allbg if b.get("geometry")]
    weight = np.zeros(n); centroid_fallback = 0; repaired = 0
    for b in bgs:
        poly = transform(TX, shape(b["geometry"]))
        if not poly.is_valid:
            poly = make_valid(poly); repaired += 1
        hh = float(b["properties"]["households"] or 0.0)
        inside = [k for k in ntree.query(poly, predicate="contains")]
        if inside:
            weight[inside] += hh / len(inside)
        else:
            weight[int(ntree.nearest(poly.centroid))] += hh; centroid_fallback += 1
    # destinations
    ent = json.loads((ROOT / "docs/research/data/mta-subway-entrances-2024.json").read_text())
    sub_pts = [Point(TX(float(e["entrance_longitude"]), float(e["entrance_latitude"]))) for e in ent
               if str(e.get("entry_allowed", "")).upper() in ("YES", "TRUE", "Y")]
    subway, sub_drop = snap(sub_pts, xy, pts)
    sch = [r for r in csv.DictReader(open(SRC / "schools/wg9x-4ke6.csv")) if r["Status_descriptions"] == "Open" and r["LATITUDE"] not in ("", "NULL") and r["LONGITUDE"] not in ("", "NULL")]
    school, sch_drop = snap([Point(TX(float(r["LONGITUDE"]), float(r["LATITUDE"]))) for r in sch], xy, pts)
    parks = json.loads((SRC / "parks/enfh-gkve.geojson").read_text())["features"]
    types = {f["properties"].get("typecategory") for f in parks if f["properties"].get("borough") == "B"}
    assert types <= PARK_KEEP | PARK_DROP, types - PARK_KEEP - PARK_DROP
    park = set(); n_parks = 0
    for f in parks:
        p = f["properties"]
        if p.get("typecategory") not in PARK_KEEP or not f.get("geometry"):
            continue
        g = transform(TX, shape(f["geometry"]))
        g = g if g.is_valid else make_valid(g)
        n_parks += 1
        park.update(int(k) for k in ntree.query(g.boundary, predicate="dwithin", distance=PARK_EDGE_M))
    park = sorted(park)
    F = {"routesSubway800": flows(G, n, subway, weight), "routesPark800": flows(G, n, park, weight),
         "routesSchool800": flows(G, n, school, weight)}
    # per stretch: max edge flow over its TIGER edges
    stretches = list(csv.DictReader(open(D / "street-stretches.csv")))
    table, missing_tl = {}, 0
    for s in stretches:
        tls = json.loads(s["source_tlids"] or "[]")
        prs = [tl_pair[t] for t in tls if t in tl_pair]
        missing_tl += len(tls) - len(prs)
        table[s["stretch_id"]] = [round(max((F[k].get(pr, 0.0) for pr in prs), default=0.0), 2) for k in NEW]
    with open(OUT / "group4-route-features.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(["stretch_id"] + NEW)
        for s in sorted(table):
            w.writerow([s] + table[s])
    # set AG for the Phase 6 development cases (same rows, labels, folds as phase6_setAD.csv)
    prep6 = json.loads((P6 / "phase6-prep.json").read_text())
    ids, y, f = prep6["per_case"]["stretch_id"], prep6["per_case"]["label"], prep6["per_case"]["fold"]
    rows = list(csv.reader(open(P6 / "phase6_setAD.csv"))); head, body = rows[0], rows[1:]
    assert len(body) == len(ids) == 737 and head[-2:] == [T, "fold"]
    assert [int(r[-2]) for r in body] == y and [int(r[-1]) for r in body] == f
    with open(OUT / "group4_setAG.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(head[:-2] + NEW + head[-2:])
        for sid, r in zip(ids, body):
            w.writerow(r[:-2] + table[sid] + r[-2:])
    X = np.array([table[s] for s in ids])
    rep = {"n": len(ids), "features": NEW, "network_nodes": n, "network_edges": int(G.nnz // 2),
           "origins": {"block_groups": len(bgs), "without_geometry": len(allbg) - len(bgs), "polygons_repaired": repaired,
                       "centroid_fallback": centroid_fallback, "households": float(weight.sum())},
           "destinations": {"subway_entrances_entry": len(sub_pts), "subway_nodes": len(subway), "subway_dropped_over_100m": sub_drop,
                            "schools_open": len(sch), "school_nodes": len(school), "school_dropped_over_100m": sch_drop,
                            "parks_kept": n_parks, "park_entrance_nodes": len(park), "park_types_kept": sorted(PARK_KEEP), "park_types_dropped": sorted(PARK_DROP)},
           "stretch_tlids_missing_from_network": missing_tl,
           "dev_summary": {k: {"median": float(np.median(X[:, i])), "min": float(X[:, i].min()), "max": float(X[:, i].max()),
                               "zero_share": float((X[:, i] == 0).mean())} for i, k in enumerate(NEW)},
           "hashes": {p: sha(OUT / p) for p in ("group4-route-features.csv", "group4_setAG.csv")},
           "source_hashes": {"schools/wg9x-4ke6.csv": sha(SRC / "schools/wg9x-4ke6.csv"), "parks/enfh-gkve.geojson": sha(SRC / "parks/enfh-gkve.geojson")},
           "script_sha256": sha(__file__)}
    (OUT / "group4-prep.json").write_text(json.dumps(rep, indent=1) + "\n")
    print(json.dumps({k: v for k, v in rep.items() if k not in ("hashes", "source_hashes")}, indent=1))


if __name__ == "__main__":
    main()
