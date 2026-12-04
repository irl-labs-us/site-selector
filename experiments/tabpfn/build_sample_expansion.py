"""Sample expansion step 1: commercially plausible frame, strata, corridors, sealed
corridor reserve, stratified draw, and MIT NYCWalks pedestrian features.

Outcome-blind by construction: from street-stretches.csv only ALLOWED_COLUMNS are read,
and from the GeoJSON only stretch_id and geometry. The storefront registry was fetched
without its business-activity field. No cafe data enters any rule.

Usage: python3 build_sample_expansion.py   (writes dataset/cafe-presence/sample-expansion-v1/)
"""
import csv, glob, hashlib, json, math, random, sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from pyproj import Transformer
from shapely.geometry import LineString, Point, shape
from shapely.ops import substring, transform
from shapely.strtree import STRtree

csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
DATA = HERE / "dataset/cafe-presence"
OUT = DATA / "sample-expansion-v1"
SRC = OUT / "sources"
SEED = 20261204  # fixed before any draw; recorded in the manifest
TX = Transformer.from_crs(4326, 32618, always_xy=True).transform
MIT_TX = Transformer.from_crs(6538, 32618, always_xy=True).transform

ALLOWED_COLUMNS = ["stretch_id", "street_name", "road_classes", "between_two_intersections",
                   "unit_exclusion_reason", "length_m", "possible_parallel_stretch_ids",
                   "midpoint_lon", "midpoint_lat", "source_group_ids"]
ROAD_CLASSES = {"S1200", "S1400"}          # secondary and local streets; no walkways, stairs, alleys
STORE_CLASS = ("K", "S")                   # store buildings; residence multiple use (with store)
STORE_EXTRA = {"C7", "D6", "D7", "RK"}     # walk-up/elevator apartments with stores; retail condo
END_GUARD_M = 12.0                          # trim each end so cross-street corners do not count
PARCEL_BUFFER_M = 18.0                      # parcel polygon within this of the trimmed centerline
STOREFRONT_RADIUS_M = 30.0                  # registry point to nearest trimmed centerline
REGISTRY_YEAR = "2025"                      # latest complete filing year
MIN_LENGTH_M = 60.0                         # same >30 m midblock window rule as the original cohort
DEV_TARGET, RESERVE_TARGET, RESERVE_SHARE, PER_CORRIDOR_CAP = 110, 40, 0.25, 3
MIT_BUFFER_M, MIT_MAX_ANGLE = 20.0, 30.0
MIT_FIELDS = ["predwkdyAM", "predwkdyMD", "predwkdyPM", "predwkndAM", "predwkndMD", "predwkndPM"]


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def trimmed(line):
    L = line.length
    return substring(line, END_GUARD_M, L - END_GUARD_M) if L > 2 * END_GUARD_M + 1 else None


def store_class(c):
    return bool(c) and (c.startswith(STORE_CLASS) or c in STORE_EXTRA)


def existing_cases():
    labels = json.loads((DATA / "independent-ownership-v1/independent-cafe-labels-current.json").read_text())["rows"]
    plan = json.loads((DATA / "google-review/spatial-holdout-plan.json").read_text())
    ids = {s for f in plan["folds"] for s in f["test_stretch_ids"]}
    return sorted(ids | {r["stretch_id"] for r in labels})


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    # 1. Units (allowlisted columns only)
    rows = {}
    with open(DATA / "street-stretches.csv", newline="") as fh:
        for r in csv.DictReader(fh):
            rows[r["stretch_id"]] = {k: r[k] for k in ALLOWED_COLUMNS}
    geoms = {f["properties"]["stretch_id"]: transform(TX, shape(f["geometry"]))
             for f in json.loads((DATA / "street-stretches.geojson").read_text())["features"]}
    unit_reason = {}
    for sid, r in rows.items():
        why = []
        if r["between_two_intersections"].lower() != "true" or r["unit_exclusion_reason"]:
            why.append("not_two_intersection_unit")
        classes = set(json.loads(r["road_classes"] or "[]"))
        if not classes or not classes <= ROAD_CLASSES:
            why.append("road_class")
        if float(r["length_m"] or 0) <= MIN_LENGTH_M:
            why.append("too_short")
        if r["possible_parallel_stretch_ids"] not in ("", "[]"):
            why.append("parallel_pairing_unresolved")
        unit_reason[sid] = why
    units = [s for s, w in unit_reason.items() if not w]
    trims = {s: trimmed(geoms[s]) for s in units}
    units = [s for s in units if trims[s] is not None]
    tree = STRtree([trims[s] for s in units])

    # 2. Store-class parcels fronting each unit
    parcels = {}
    for f in sorted(glob.glob(str(SRC / "pluto-store-*.json"))):
        for feat in json.loads(Path(f).read_text())["features"]:
            p = feat["properties"]
            if feat["geometry"] and store_class(p["BldgClass"]):
                parcels[p["BBL"]] = (transform(TX, shape(feat["geometry"])), p["BldgClass"], p["CD"])
    fronting = defaultdict(set)
    for bbl, (poly, _, _) in parcels.items():
        for i in tree.query(poly, predicate="dwithin", distance=PARCEL_BUFFER_M):
            fronting[units[i]].add(bbl)
    # 3. Registered storefronts (latest year), nearest unit within radius
    reg = [r for r in json.loads((SRC / "storefront-registry-bk.json").read_text())
           if r.get("reporting_year") == REGISTRY_YEAR and r.get("latitude") and r.get("longitude")]
    storefronts = defaultdict(list)
    for r in reg:
        pt = Point(TX(float(r["longitude"]), float(r["latitude"])))
        i = tree.query_nearest(pt, max_distance=STOREFRONT_RADIUS_M)
        if len(i):
            storefronts[units[int(i[0])]].append(r)
    # 4. Frame, CD, intensity
    frame = []
    for s in units:
        bbls, sf = fronting.get(s, set()), storefronts.get(s, [])
        if not bbls and not sf:
            continue
        cds = Counter(parcels[b][2] for b in bbls if parcels[b][2]) or \
              Counter(int(r["community_board"]) for r in sf if (r.get("community_board") or "").isdigit())
        cd = sorted(cds.items(), key=lambda kv: (-kv[1], kv[0]))[0][0] if cds else None
        frame.append({"stretch_id": s, "street_name": rows[s]["street_name"], "cd": cd,
                      "store_parcels": len(bbls), "registered_storefronts": len(sf),
                      "length_m": float(rows[s]["length_m"]), "midpoint_lon": rows[s]["midpoint_lon"],
                      "midpoint_lat": rows[s]["midpoint_lat"]})
    frame = [f for f in frame if f["cd"] is not None and 301 <= int(f["cd"]) <= 318]
    counts = np.array([f["store_parcels"] for f in frame])
    q1, q2 = np.quantile(counts, [1 / 3, 2 / 3])
    for f in frame:
        c = f["store_parcels"]
        f["intensity"] = "low" if c <= q1 else ("mid" if c <= q2 else "high")
        f["stratum"] = f"{int(f['cd'])}-{f['intensity']}"
        f["corridor"] = f"{f['street_name']}|{int(f['cd'])}"
    # 5. Existing cases stay development; their corridors cannot be reserved
    existing = existing_cases()
    in_frame = {f["stretch_id"] for f in frame}
    fmap = {f["stretch_id"]: f for f in frame}
    dev_forced = {fmap[s]["corridor"] for s in existing if s in fmap}
    # 6. Sealed corridor reserve
    rng = random.Random(SEED)
    corridors = sorted({f["corridor"] for f in frame})
    order = corridors[:]
    rng.shuffle(order)
    n_reserve = math.ceil(RESERVE_SHARE * len(corridors))
    reserve = set([c for c in order if c not in dev_forced][:n_reserve])
    # 7. Stratified draw per pool, proportional allocation (largest remainder), corridor cap
    def draw(pool, target, tag):
        cands = [f for f in frame if (f["corridor"] in reserve) == (tag == "reserve") and f["stretch_id"] not in existing]
        by = defaultdict(list)
        for f in cands:
            by[f["stratum"]].append(f)
        total = len(cands)
        quota = {k: target * len(v) / total for k, v in by.items()}
        alloc = {k: int(q) for k, q in quota.items()}
        for k in sorted(quota, key=lambda k: (-(quota[k] - alloc[k]), k))[: target - sum(alloc.values())]:
            alloc[k] += 1
        r = random.Random(f"{SEED}-{tag}")
        used, picked, short = Counter(), [], {}
        for k in sorted(by):
            items = sorted(by[k], key=lambda f: f["stretch_id"])
            r.shuffle(items)
            got = 0
            for f in items:
                if got == alloc[k]:
                    break
                if used[f["corridor"]] >= PER_CORRIDOR_CAP:
                    continue
                used[f["corridor"]] += 1
                picked.append({**f, "pool": tag})
                got += 1
            if got < alloc[k]:
                short[k] = alloc[k] - got
        return picked, alloc, short, total
    dev, dev_alloc, dev_short, dev_n = draw(frame, DEV_TARGET, "development")
    res, res_alloc, res_short, res_n = draw(frame, RESERVE_TARGET, "reserve")

    # 8. MIT NYCWalks features for drawn + existing cases
    targets = {f["stretch_id"]: geoms[f["stretch_id"]] for f in dev + res}
    targets.update({s: geoms[s] for s in existing})
    mit = json.loads((SRC / "nycwalks-2018-2019.geojson").read_text())
    segs, vals = [], []
    xs = [g.bounds for g in targets.values()]
    bx = (min(b[0] for b in xs) - 50, min(b[1] for b in xs) - 50, max(b[2] for b in xs) + 50, max(b[3] for b in xs) + 50)
    for feat in mit["features"]:
        g = feat["geometry"]
        if not g or g["type"] != "LineString":
            continue
        line = transform(MIT_TX, shape(g))
        b = line.bounds
        if b[2] < bx[0] or b[0] > bx[2] or b[3] < bx[1] or b[1] > bx[3]:
            continue
        segs.append(line)
        vals.append([feat["properties"].get(k) for k in MIT_FIELDS])
    del mit
    stree = STRtree(segs)

    def bearing(l):
        (x0, y0), (x1, y1) = l.coords[0], l.coords[-1]
        return math.degrees(math.atan2(y1 - y0, x1 - x0)) % 180

    mit_rows = []
    for sid, g in sorted(targets.items()):
        t = trimmed(g) or g
        zone = t.buffer(MIT_BUFFER_M, cap_style=2)
        sb = bearing(t)
        w, acc, n = 0.0, np.zeros(6), 0
        for i in stree.query(zone, predicate="intersects"):
            part = segs[i].intersection(zone)
            if part.length < 1:
                continue
            d = abs(bearing(segs[i]) - sb)
            if min(d, 180 - d) > MIT_MAX_ANGLE or any(v is None for v in vals[i]):
                continue
            acc += part.length * np.array(vals[i], float)
            w += part.length
            n += 1
        row = {"stretch_id": sid, "mit_segments": n, "mit_matched_length_m": round(w, 1)}
        row.update({f"mit_{k}": (round(float(v), 1) if w > 0 else None) for k, v in zip(MIT_FIELDS, acc / w if w else [None] * 6)})
        mit_rows.append(row)

    # 9. Write outputs and the manifest
    def write(name, items, fields):
        with open(OUT / name, "w", newline="") as fh:
            wr = csv.DictWriter(fh, fieldnames=fields, extrasaction="ignore")
            wr.writeheader()
            wr.writerows(items)
    ffields = ["stretch_id", "street_name", "cd", "intensity", "stratum", "corridor", "store_parcels",
               "registered_storefronts", "length_m", "midpoint_lon", "midpoint_lat"]
    write("frame.csv", sorted(frame, key=lambda f: f["stretch_id"]), ffields)
    write("sample-development.csv", sorted(dev, key=lambda f: f["stretch_id"]), ffields + ["pool"])
    write("sample-reserve-SEALED.csv", sorted(res, key=lambda f: f["stretch_id"]), ffields + ["pool"])
    (OUT / "reserve-corridors-SEALED.json").write_text(json.dumps(sorted(reserve), indent=1) + "\n")
    write("mit-pedestrian-features.csv", mit_rows, list(mit_rows[0].keys()))
    manifest = {
        "frozen_before_labels": True, "seed": SEED, "rules": {
            "unit": "existing Census two-intersection stretches; road classes S1200/S1400; length > 60 m; no unresolved parallel pairing",
            "end_guard_m": END_GUARD_M, "store_classes": "BldgClass K*, S*, C7, D6, D7, RK",
            "parcel_buffer_m": PARCEL_BUFFER_M, "registry_year": REGISTRY_YEAR, "storefront_radius_m": STOREFRONT_RADIUS_M,
            "frame": ">=1 store-class parcel fronting the trimmed centerline, or >=1 registered storefront nearest to it",
            "cd": "majority MapPLUTO CD of fronting store parcels, else registry community board",
            "intensity_terciles_store_parcels": [float(q1), float(q2)], "stratum": "CD x intensity tercile",
            "corridor": "street name within CD", "reserve_share_of_corridors": RESERVE_SHARE,
            "targets": {"development": DEV_TARGET, "reserve": RESERVE_TARGET}, "per_corridor_cap": PER_CORRIDOR_CAP,
            "existing_cases": "development only; their corridors never reserved; not redrawn",
            "mit": {"fields": MIT_FIELDS, "buffer_m": MIT_BUFFER_M, "max_angle_deg": MIT_MAX_ANGLE,
                    "aggregate": "overlap-length-weighted mean of segments within the buffer of the trimmed centerline",
                    "excluded": "observed count fields (CountLoc, *_CT)"}},
        "allowed_stretch_columns": ALLOWED_COLUMNS,
        "counts": {"stretches": len(rows), "units": len(units), "frame": len(frame), "corridors": len(corridors),
                   "reserve_corridors": len(reserve), "development_candidates": dev_n, "reserve_candidates": res_n,
                   "development_drawn": len(dev), "reserve_drawn": len(res),
                   "existing_cases": len(existing), "existing_in_frame": sum(s in in_frame for s in existing),
                   "unit_exclusions": dict(Counter(w for ws in unit_reason.values() for w in ws)),
                   "intensity": dict(Counter(f["intensity"] for f in frame)),
                   "mit_matched": sum(r["mit_segments"] > 0 for r in mit_rows), "mit_targets": len(mit_rows)},
        "allocation": {"development": dev_alloc, "reserve": res_alloc,
                       "shortfall": {"development": dev_short, "reserve": res_short}},
        "existing_not_in_frame": [s for s in existing if s not in in_frame],
        "sources": {p.name: sha(p) for p in sorted(SRC.iterdir()) if p.is_file() and not p.name.endswith(".done")},
        "script_sha256": sha(__file__),
        "mit_citation": "Sevtsuk, Basu, Liu, Alhassan & Kollar (2026). Spatial Distribution of Foot-traffic in New York City and Applications for Urban Planning. Nature Cities. doi:10.1038/s44284-025-00383-y. Data: MIT City Form Lab NYCWalks, NYC_pednetwork_estimates_counts_2018-2019.geojson. No license stated on the project page.",
    }
    for name in ["frame.csv", "sample-development.csv", "sample-reserve-SEALED.csv", "reserve-corridors-SEALED.json", "mit-pedestrian-features.csv"]:
        manifest.setdefault("outputs", {})[name] = sha(OUT / name)
    (OUT / "sampling-manifest.json").write_text(json.dumps(manifest, indent=1) + "\n")
    print(json.dumps({k: manifest[k] for k in ("counts", "existing_not_in_frame")}, indent=1))
    print("shortfall", manifest["allocation"]["shortfall"])


if __name__ == "__main__":
    main()
