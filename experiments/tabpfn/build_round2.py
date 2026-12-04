"""Round 2 draw (CAFE_SAMPLE_EXPANSION_V1.md step 4): random 150 development + 50 reserve under the
frozen step 1 rules, then a café-based (case-control) sample of 100 development-corridor stretches with
an assigned Overture café (conf > 0.70). Random draw is written and hashed before the café selection.
Also attaches MIT features for all new stretches.
"""
import csv, hashlib, json, math, random, sys
from collections import Counter, defaultdict
from pathlib import Path
import numpy as np
from pyproj import Transformer
from shapely.geometry import Point, shape
from shapely.ops import transform
from shapely.strtree import STRtree

csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DATA = HERE / "dataset/cafe-presence"
EXP = DATA / "sample-expansion-v1"
OUT = EXP / "round2"
SEED = 20261205
DEV_N, RES_N, CAFE_N, CAP = 150, 50, 100, 3
TX = Transformer.from_crs(4326, 32618, always_xy=True).transform
MIT_TX = Transformer.from_crs(6538, 32618, always_xy=True).transform
sys.path.insert(0, str(HERE))
from build_sample_expansion import trimmed, MIT_FIELDS, MIT_BUFFER_M, MIT_MAX_ANGLE, existing_cases  # same rules


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    frame = list(csv.DictReader(open(EXP / "frame.csv")))
    reserve = set(json.loads((EXP / "reserve-corridors-SEALED.json").read_text()))
    r1 = list(csv.DictReader(open(EXP / "sample-development.csv"))) + list(csv.DictReader(open(EXP / "sample-reserve-SEALED.csv")))
    taken = {r["stretch_id"] for r in r1} | set(existing_cases())
    used = Counter(r["corridor"] for r in r1)

    def draw(target, tag, pool_reserve):
        cands = [f for f in frame if (f["corridor"] in reserve) == pool_reserve and f["stretch_id"] not in taken]
        by = defaultdict(list)
        for f in cands:
            by[f["stratum"]].append(f)
        quota = {k: target * len(v) / len(cands) for k, v in by.items()}
        alloc = {k: int(q) for k, q in quota.items()}
        for k in sorted(quota, key=lambda k: (-(quota[k] - alloc[k]), k))[: target - sum(alloc.values())]:
            alloc[k] += 1
        rng = random.Random(f"{SEED}-{tag}")
        picked, short = [], {}
        for k in sorted(by):
            items = sorted(by[k], key=lambda f: f["stretch_id"])
            rng.shuffle(items)
            got = 0
            for f in items:
                if got == alloc[k]:
                    break
                if used[f["corridor"]] >= CAP:
                    continue
                used[f["corridor"]] += 1
                taken.add(f["stretch_id"])
                picked.append({**f, "pool": tag, "sample": "random"})
                got += 1
            if got < alloc[k]:
                short[k] = alloc[k] - got
        return picked, short

    dev, dev_short = draw(DEV_N, "development", False)
    res, res_short = draw(RES_N, "reserve", True)
    fields = list(frame[0].keys()) + ["pool", "sample"]
    def write(name, rows):
        with open(OUT / name, "w", newline="") as fh:
            w = csv.DictWriter(fh, fieldnames=fields)
            w.writeheader()
            w.writerows(sorted(rows, key=lambda r: r["stretch_id"]))
    write("round2-random-development.csv", dev)
    write("round2-reserve-SEALED.csv", res)
    random_hashes = {n: sha(OUT / n) for n in ("round2-random-development.csv", "round2-reserve-SEALED.csv")}
    (OUT / "random-draw-hashes.json").write_text(json.dumps(random_hashes, indent=1) + "\n")

    # Café-based sample: Overture cafés assigned geometrically (labelling rule 3 test) to development-corridor frame stretches
    feats = json.loads((DATA / "street-stretches.geojson").read_text())["features"]
    ids = [f["properties"]["stretch_id"] for f in feats]
    lines = [transform(TX, shape(f["geometry"])) for f in feats]
    tree = STRtree(lines)
    text = (ROOT / "prototype/brooklyn-places.js").read_text()
    places = json.loads(text[text.index("{"): text.rindex("}") + 1])
    cafes = [p for p in places["places"] if p.get("kind") == "cafe" and p["category"] in {"cafe", "coffee_shop"}
             and p["confidence"] > 0.7 and p.get("status") in {None, "open"}]
    has_cafe = set()
    for p in cafes:
        pt = Point(TX(p["lon"], p["lat"]))
        near = tree.query(pt, predicate="dwithin", distance=60)
        if not len(near):
            continue
        d = sorted((lines[i].distance(pt), i) for i in near)
        dist, i = d[0]
        margin = d[1][0] - dist if len(d) > 1 else 99
        along = lines[i].project(pt)
        if dist <= 35 and margin > 8 and min(along, lines[i].length - along) > 15:
            has_cafe.add(ids[i])
    eligible = sorted([f for f in frame if f["corridor"] not in reserve and f["stretch_id"] not in taken and f["stretch_id"] in has_cafe],
                      key=lambda f: f["stretch_id"])
    rng = random.Random(f"{SEED}-cafe")
    rng.shuffle(eligible)
    cafe = []
    for f in eligible:
        if len(cafe) == CAFE_N:
            break
        if used[f["corridor"]] >= CAP:
            continue
        used[f["corridor"]] += 1
        taken.add(f["stretch_id"])
        cafe.append({**f, "pool": "development", "sample": "cafe_based"})
    write("round2-cafe-based-development.csv", cafe)
    write("round2-development-all.csv", dev + cafe)

    # MIT features for all new stretches (same rule as step 1)
    geoms = dict(zip(ids, lines))
    targets = {r["stretch_id"]: geoms[r["stretch_id"]] for r in dev + res + cafe}
    mit = json.loads((EXP / "sources/nycwalks-2018-2019.geojson").read_text())
    segs, vals = [], []
    for feat in mit["features"]:
        g = feat["geometry"]
        if g and g["type"] == "LineString":
            segs.append(transform(MIT_TX, shape(g)))
            vals.append([feat["properties"].get(k) for k in MIT_FIELDS])
    del mit
    st = STRtree(segs)
    def bearing(l):
        (x0, y0), (x1, y1) = l.coords[0], l.coords[-1]
        return math.degrees(math.atan2(y1 - y0, x1 - x0)) % 180
    mrows = []
    for sid, g in sorted(targets.items()):
        t = trimmed(g) or g
        zone = t.buffer(MIT_BUFFER_M, cap_style=2)
        sb = bearing(t)
        w, acc, n = 0.0, np.zeros(6), 0
        for i in st.query(zone, predicate="intersects"):
            part = segs[i].intersection(zone)
            if part.length < 1:
                continue
            dd = abs(bearing(segs[i]) - sb)
            if min(dd, 180 - dd) > MIT_MAX_ANGLE or any(v is None for v in vals[i]):
                continue
            acc += part.length * np.array(vals[i], float)
            w += part.length
            n += 1
        row = {"stretch_id": sid, "mit_segments": n, "mit_matched_length_m": round(w, 1)}
        row.update({f"mit_{k}": (round(float(v), 1) if w > 0 else None) for k, v in zip(MIT_FIELDS, acc / w if w else [None] * 6)})
        mrows.append(row)
    with open(OUT / "round2-mit-features.csv", "w", newline="") as fh:
        wr = csv.DictWriter(fh, fieldnames=list(mrows[0].keys()))
        wr.writeheader()
        wr.writerows(mrows)
    man = {"seed": SEED, "random_draw_hashes": random_hashes, "counts": {
        "random_development": len(dev), "reserve": len(res), "cafe_based": len(cafe), "cafe_eligible": len(eligible),
        "dev_shortfall": dev_short, "res_shortfall": res_short, "mit_matched": sum(r["mit_segments"] > 0 for r in mrows), "mit_targets": len(mrows),
        "random_dev_intensity": dict(Counter(r["intensity"] for r in dev)), "cafe_intensity": dict(Counter(r["intensity"] for r in cafe))},
        "outputs": {p.name: sha(p) for p in sorted(OUT.glob("*.csv"))}, "script_sha256": sha(__file__)}
    (OUT / "round2-manifest.json").write_text(json.dumps(man, indent=1) + "\n")
    print(json.dumps(man["counts"], indent=1))


if __name__ == "__main__":
    main()
