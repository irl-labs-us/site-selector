"""Phase 11 inputs (CAFE_AUTOFIT_VALIDATION_PLAN.md, variable group 6: ground-floor storefront capacity). For every frame
stretch: merged street-facing frontage of store-building lots (K, RK) and of residential-with-store lots (S, C7, D6, D7) as
a share of both sides of the trimmed centerline, 2025 registered storefronts per 100 m, and the share of them reported
vacant on December 31, 2025. Writes group6-frontage-v1/: the per-stretch table, set ADB2F for the 2,756 Phase 10 training
stretches (same rows, labels and folds as shortlist_train_ADB2.csv), the same columns for the 9,463 frame stretches, and a
prep record. Local sources only; no café data, catalogue, label or score is read to build the columns. No model calls."""
import csv, glob, gzip, hashlib, json, math, sys
from collections import defaultdict
from pathlib import Path
import numpy as np
from shapely.geometry import Point, shape
from shapely.ops import transform
from shapely.strtree import STRtree

csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
import build_sample_expansion as bse  # noqa: E402  (frame build: units, trimming, store classes, radius)

D = HERE / "dataset/cafe-presence"; EXP = D / "sample-expansion-v1"; SL = D / "shortlist-v1"; OUT = D / "group6-frontage-v1"
REG = ROOT / "docs/research/data/dof-storefront-properties-2025.json.gz"
EDGE_M, ANGLE_DEG = 30.0, 30.0
NEW = ["frontStoreShare", "frontResStoreShare", "storefronts100m", "storefrontVacantShare"]
STORE_BLDG = {"RK"}  # plus every K class
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def group(c):
    return "store" if c.startswith("K") or c in STORE_BLDG else "res_store"


def units():
    """The frame build's eligible units and trimmed centerlines (build_sample_expansion.main, step 1)."""
    rows = {}
    for r in csv.DictReader(open(D / "street-stretches.csv", newline="")):
        rows[r["stretch_id"]] = {k: r[k] for k in bse.ALLOWED_COLUMNS}
    geoms = {f["properties"]["stretch_id"]: transform(bse.TX, shape(f["geometry"]))
             for f in json.loads((D / "street-stretches.geojson").read_text())["features"]}
    keep = []
    for sid, r in rows.items():
        classes = set(json.loads(r["road_classes"] or "[]"))
        if (r["between_two_intersections"].lower() != "true" or r["unit_exclusion_reason"] or not classes
                or not classes <= bse.ROAD_CLASSES or float(r["length_m"] or 0) <= bse.MIN_LENGTH_M
                or r["possible_parallel_stretch_ids"] not in ("", "[]")):
            continue
        keep.append(sid)
    trims = {s: bse.trimmed(geoms[s]) for s in keep}
    keep = [s for s in keep if trims[s] is not None]
    return geoms, keep, trims


def merged(iv):
    tot, cur = 0.0, None
    for a, b in sorted(iv):
        if cur is None or a > cur[1]:
            if cur:
                tot += cur[1] - cur[0]
            cur = [a, b]
        else:
            cur[1] = max(cur[1], b)
    return tot + (cur[1] - cur[0] if cur else 0.0)


def frontage(sid, line, lots, ltree, all_ids, all_tree):
    L = line.length
    iv = defaultdict(list)
    for i in ltree.query(line, predicate="dwithin", distance=bse.PARCEL_BUFFER_M):
        poly, cls = lots[int(i)]
        for part in getattr(poly, "geoms", [poly]):
            c = list(part.exterior.coords)
            for p, q in zip(c[:-1], c[1:]):
                m = Point((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
                if line.distance(m) > EDGE_M:
                    continue
                t = line.project(m)
                if not 0 < t < L:
                    continue
                a, b = line.interpolate(max(t - 1, 0)), line.interpolate(min(t + 1, L))
                dx, dy = b.x - a.x, b.y - a.y; ex, ey = q[0] - p[0], q[1] - p[1]
                n1, n2 = math.hypot(dx, dy), math.hypot(ex, ey)
                if n1 == 0 or n2 == 0 or abs(dx * ex + dy * ey) / (n1 * n2) < math.cos(math.radians(ANGLE_DEG)):
                    continue
                if all_ids[int(all_tree.nearest(m))] != sid:
                    continue
                o = line.interpolate(t)
                side = "L" if dx * (m.y - o.y) - dy * (m.x - o.x) > 0 else "R"
                u, v = sorted((line.project(Point(p)), line.project(Point(q))))
                if v > u:
                    iv[(group(cls), side)].append((u, v))
    return [sum(merged(iv[(g, s)]) for s in "LR") / (2 * L) for g in ("store", "res_store")]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    geoms, unit_ids, trims = units()
    frame = {r["stretch_id"]: r for r in csv.DictReader(open(EXP / "frame.csv"))}
    assert len(frame) == 9463 and set(frame) <= set(unit_ids)
    all_ids = list(geoms); all_tree = STRtree([geoms[s] for s in all_ids])
    lots = []
    for f in sorted(glob.glob(str(EXP / "sources/pluto-store-*.json"))):
        for feat in json.loads(Path(f).read_text())["features"]:
            p = feat["properties"]
            if feat["geometry"] and bse.store_class(p["BldgClass"]):
                lots.append((transform(bse.TX, shape(feat["geometry"])), p["BldgClass"]))
    ltree = STRtree([g for g, _ in lots])
    # storefronts: the frame build's rule (nearest trimmed eligible unit within 30 m)
    utree = STRtree([trims[s] for s in unit_ids])
    reg = json.loads(gzip.open(REG).read())
    assert {r["reporting_year"] for r in reg} == {"2025"}
    with_xy = [r for r in reg if r.get("latitude") and r.get("longitude")]
    sf = defaultdict(list)
    for r in with_xy:
        i = utree.query_nearest(Point(bse.TX(float(r["longitude"]), float(r["latitude"]))), max_distance=bse.STOREFRONT_RADIUS_M)
        if len(i):
            sf[unit_ids[int(i[0])]].append(r.get("vacant_on_12_31"))
    mismatch = {s: (len(sf.get(s, [])), int(frame[s]["registered_storefronts"])) for s in frame
                if len(sf.get(s, [])) != int(frame[s]["registered_storefronts"])}
    if mismatch:
        (OUT / "reproduction-mismatch.json").write_text(json.dumps({"n": len(mismatch), "examples": dict(list(mismatch.items())[:50])}, indent=1) + "\n")
        sys.exit(f"STOP: storefront counts differ from frame.csv on {len(mismatch)} stretches (see reproduction-mismatch.json)")
    table = {}
    for s in sorted(frame):
        L = trims[s].length
        fs, fr = frontage(s, trims[s], lots, ltree, all_ids, all_tree)
        st = [v for v in sf.get(s, []) if v in ("YES", "NO")]
        table[s] = [round(fs, 4), round(fr, 4), round(100 * len(sf.get(s, [])) / L, 3),
                    round(sum(v == "YES" for v in st) / len(st), 4) if st else ""]
    with open(OUT / "group6-frontage-features.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(["stretch_id"] + NEW)
        for s in sorted(table):
            w.writerow([s] + table[s])
    tm = list(csv.DictReader(open(SL / "shortlist-train-map.csv")))
    rows = list(csv.reader(open(SL / "shortlist_train_ADB2.csv"))); head, body = rows[0], rows[1:]
    assert len(body) == len(tm) == 2756 and head[-2:] == ["independent_cafe", "fold"]
    assert all(r[-2] == m["label"] and r[-1] == m["fold"] for r, m in zip(body, tm))
    with open(OUT / "group6_setADB2F.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(head[:-2] + NEW + head[-2:])
        for m, r in zip(tm, body):
            w.writerow(r[:-2] + table[m["stretch_id"]] + r[-2:])
    fm = [r["stretch_id"] for r in csv.DictReader(open(SL / "shortlist-frame-map.csv"))]
    frows = list(csv.reader(open(SL / "shortlist_frame_ADB2.csv"))); fhead, fbody = frows[0], frows[1:]
    assert len(fm) == len(fbody) == 9463
    with open(OUT / "group6_frame_ADB2F.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(fhead + NEW)
        for s, r in zip(fm, fbody):
            w.writerow(r + table[s])

    def summ(ids):
        out = {}
        for k, name in enumerate(NEW):
            v = [table[s][k] for s in ids]; x = np.array([float(a) for a in v if a != ""])
            out[name] = {"median": float(np.median(x)), "p90": float(np.percentile(x, 90)), "max": float(x.max()),
                         "zero_share": float((x == 0).mean()), "missing": sum(a == "" for a in v)}
        return out
    rep = {"frame_n": len(table), "training_n": len(tm), "features": NEW,
           "lots_store_class": len(lots), "registry_rows": len(reg), "registry_rows_with_xy": len(with_xy),
           "registry_rows_assigned_to_frame": sum(len(sf.get(s, [])) for s in frame),
           "status_counts_assigned": {k: sum(v == k for s in frame for v in sf.get(s, [])) for k in ("YES", "NO", None)},
           "reproduction_registered_storefronts": "all 9,463 frame stretches match frame.csv",
           "summary_training_rows": summ([m["stretch_id"] for m in tm]), "summary_frame": summ(sorted(table)),
           "thresholds": {"edge_m": EDGE_M, "angle_deg": ANGLE_DEG, "parcel_buffer_m": bse.PARCEL_BUFFER_M,
                          "end_guard_m": bse.END_GUARD_M, "storefront_radius_m": bse.STOREFRONT_RADIUS_M},
           "hashes": {p: sha(OUT / p) for p in ("group6-frontage-features.csv", "group6_setADB2F.csv", "group6_frame_ADB2F.csv")},
           "source_hashes": {"dof-storefront-properties-2025.json.gz": sha(REG),
                             **{Path(f).name: sha(f) for f in sorted(glob.glob(str(EXP / "sources/pluto-store-*.json")))},
                             "shortlist_train_ADB2.csv": sha(SL / "shortlist_train_ADB2.csv"), "frame.csv": sha(EXP / "frame.csv")},
           "script_sha256": sha(__file__)}
    (OUT / "group6-prep.json").write_text(json.dumps(rep, indent=1) + "\n")
    print(json.dumps({k: v for k, v in rep.items() if k not in ("hashes", "source_hashes")}, indent=1))


if __name__ == "__main__":
    main()
