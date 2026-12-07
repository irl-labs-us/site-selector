"""Step 2: assign cafe candidates (Overture + DOHMH) to the 110 development stretches under the
frozen protocol in CAFE_SAMPLE_EXPANSION_V1.md. Writes candidates.json; labels come from
classify_candidates (names reviewed by the labeller and recorded in name-decisions.json).
Never reads features, MIT values or reserve files.
"""
import csv, hashlib, json, re, sys
from pathlib import Path
from pyproj import Transformer
from shapely.geometry import Point, shape
from shapely.ops import transform
from shapely.strtree import STRtree

csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DATA = HERE / "dataset/cafe-presence"
EXP = DATA / "sample-expansion-v1"
POOL = sys.argv[1] if len(sys.argv) > 1 else "development"
LAB = EXP / "labelling-v1"
OUT = {"development": LAB, "reserve": LAB / "reserve-SEALED", "round2-development": LAB / "round2",
       "round2-reserve": LAB / "round2-reserve-SEALED", "round3-development": LAB / "round3", "round4-development": LAB / "round4", "round5-reserve": LAB / "round5-reserve-SEALED", "test2": LAB / "test2-SEALED", "test3": LAB / "test3-SEALED", "frame": LAB / "frame-flags"}[POOL]
SAMPLE_CSV = {"development": EXP / "sample-development.csv", "reserve": EXP / "sample-reserve-SEALED.csv",
              "round2-development": EXP / "round2/round2-development-all.csv",
              "round2-reserve": EXP / "round2/round2-reserve-SEALED.csv",
              "round3-development": EXP / "round3/round3-development.csv",
              "round4-development": EXP / "round4/round4-development.csv",
              "round5-reserve": EXP / "round5-reserve/round5-reserve-SEALED.csv",
              "test2": EXP / "test2/test2-SEALED.csv",
              "test3": EXP / "test3/test3-SEALED.csv",
              "frame": EXP / "frame.csv"}[POOL]  # Phase 10b catalogue flags; candidates only, no labels
TX = Transformer.from_crs(4326, 32618, always_xy=True).transform
ASSIGN_M, NEAR_M, MARGIN_M, END_M, STALE_BEFORE = 35.0, 60.0, 8.0, 15.0, "2025-06-01"


def norm(s):
    s = (s or "").upper()
    for a, b in ((r"\bAVENUE\b", "AVE"), (r"\bSTREET\b", "ST"), (r"\bBOULEVARD\b", "BLVD"), (r"\bPLACE\b", "PL"),
                 (r"\bROAD\b", "RD"), (r"\bPARKWAY\b", "PKWY"), (r"\bEAST\b", "E"), (r"\bWEST\b", "W"),
                 (r"\bNORTH\b", "N"), (r"\bSOUTH\b", "S"), (r"\bHIGHWAY\b", "HWY"), (r"(\d+)(ST|ND|RD|TH)\b", r"\1")):
        s = re.sub(a, b, s)
    return re.sub(r"[^A-Z0-9]", "", s)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    dev = list(csv.DictReader(open(SAMPLE_CSV)))
    dev_ids = [r["stretch_id"] for r in dev]
    names = {r["stretch_id"]: r["street_name"] for r in dev}
    feats = json.loads((DATA / "street-stretches.geojson").read_text())["features"]
    all_ids = [f["properties"]["stretch_id"] for f in feats]
    all_names = {f["properties"]["stretch_id"]: f["properties"]["street_name"] for f in feats}
    lines = [transform(TX, shape(f["geometry"])) for f in feats]
    tree = STRtree(lines)
    idx = {s: i for i, s in enumerate(all_ids)}

    text = (ROOT / "prototype/brooklyn-places.js").read_text()
    places = json.loads(text[text.index("{"): text.rindex("}") + 1])
    ov = [p for p in places["places"] if p.get("kind") == "cafe" and p["category"] in {"cafe", "coffee_shop"}
          and p["confidence"] > 0.7 and p.get("status") in {None, "open"}]
    rows = json.loads((LAB / "sources/dohmh-coffee-donuts-bk.json").read_text())
    latest = {}
    for r in rows:
        if r.get("latitude") in (None, "0", "0.0") or not r.get("inspection_date"):
            continue
        if r["camis"] not in latest or r["inspection_date"] > latest[r["camis"]]["inspection_date"]:
            latest[r["camis"]] = r
    cands = [{"source": "overture", "id": p["id"], "name": p["name"], "lon": p["lon"], "lat": p["lat"],
              "street": None, "stale": False, "detail": {"category": p["category"], "confidence": round(p["confidence"], 3)}}
             for p in ov]
    cands += [{"source": "dohmh", "id": r["camis"], "name": r["dba"], "lon": float(r["longitude"]), "lat": float(r["latitude"]),
               "street": r.get("street"), "stale": r["inspection_date"][:10] < STALE_BEFORE,
               "detail": {"cuisine": r["cuisine_description"], "address": f"{r.get('building','')} {r.get('street','')}".strip(),
                          "latest_inspection": r["inspection_date"][:10]}} for r in latest.values()]
    per = {s: {"assigned": [], "ambiguous": []} for s in dev_ids}
    for c in cands:
        pt = Point(TX(c["lon"], c["lat"]))
        near = tree.query(pt, predicate="dwithin", distance=NEAR_M)
        if not len(near):
            continue
        d = sorted((lines[i].distance(pt), all_ids[i]) for i in near)
        for dist, sid in d:
            if sid not in per:
                continue
            line = lines[idx[sid]]
            along = line.project(pt)
            nearest = d[0][1] == sid
            margin = (d[1][0] - dist) if len(d) > 1 else 99
            same = [x for x in d if norm(all_names[x[1]]) == norm(names[sid])]
            street_match = (c["street"] is not None and norm(c["street"]) == norm(names[sid])
                            and same[0][1] == sid and 0 < along < line.length)
            rec = {**c, "distance_m": round(dist, 1), "along_from_end_m": round(min(along, line.length - along), 1),
                   "street_match": street_match}
            if dist <= ASSIGN_M and ((nearest and margin > MARGIN_M and rec["along_from_end_m"] > END_M) or street_match):
                per[sid]["assigned"].append(rec)
            else:
                per[sid]["ambiguous"].append(rec)
    out = {"protocol": "CAFE_SAMPLE_EXPANSION_V1.md step 2", "pool": POOL, "sources": {
        "overture": hashlib.sha256((ROOT / "prototype/brooklyn-places.js").read_bytes()).hexdigest(),
        "dohmh": hashlib.sha256((LAB / "sources/dohmh-coffee-donuts-bk.json").read_bytes()).hexdigest()},
        "script_sha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        "stretches": [{"stretch_id": s, "street_name": names[s], **per[s]} for s in dev_ids]}
    (OUT / "candidates.json").write_text(json.dumps(out, indent=1) + "\n")
    n_any = sum(1 for s in dev_ids if per[s]["assigned"] or per[s]["ambiguous"])
    print("stretches with any candidate:", n_any, "| with assigned:", sum(1 for s in dev_ids if per[s]["assigned"]))


if __name__ == "__main__":
    main()
