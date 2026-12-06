"""Test3 inputs (CAFE_AUTOFIT_VALIDATION_PLAN.md, "Test3"): set AD (build_test2_inputs.py code: Phase 6 columns, D5
income) and set ADB2 (AD plus the leakage-corrected restaurant and bakery counts of build_group5_inputs.py
--exclude-catalogue-matches: same DOHMH pages, filters and exclusion list) for all 859 test3 stretches. The group 5
code path is checked by reproducing group5_setADB2.csv for the 737 development cases. Labels are written to a separate
file and never enter the input CSVs. No model calls."""
import csv, glob, hashlib, json, math, sys
from collections import Counter
from pathlib import Path
import numpy as np
from shapely.geometry import Point, shape
from shapely.ops import transform
from shapely.strtree import STRtree
csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from build_phase4b_income_d5 import percentile, SRC, A
import build_group5_inputs as g5
D = HERE / "dataset/cafe-presence"; L = D / "sample-expansion-v1/labelling-v1"; OUT = D / "test3-validation-v1"; G5 = D / "group5-business-v1"
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def business_counts(ids, geo):
    rows = [r for f in sorted(glob.glob(str(G5 / "sources/page-*.json"))) for r in json.load(open(f))]
    latest = {}
    for r in rows:
        if r.get("inspection_date") and (r["camis"] not in latest or r["inspection_date"] > latest[r["camis"]]["inspection_date"]):
            latest[r["camis"]] = r
    leak = {m["camis"] for m in json.loads((G5 / "leakage-check.json").read_text())["matches"]}
    coffee = {r["camis"] for r in json.load(open(L / "sources/dohmh-coffee-donuts-bk.json"))}
    keep = [r for r in latest.values() if r["inspection_date"][:10] >= g5.STALE_BEFORE and r.get("latitude") not in (None, "", "0", "0.0")
            and r.get("cuisine_description") not in g5.EXCL_CUISINE and not g5.EXCL_NAME.search(r.get("dba") or "")
            and r["camis"] not in coffee and r.get("cuisine_description") not in (None, "Not Listed/Not Applicable") and r["camis"] not in leak]
    pts = [Point(g5.TX(float(r["longitude"]), float(r["latitude"]))) for r in keep]
    bak = np.array([r["cuisine_description"] == "Bakery Products/Desserts" for r in keep]); tree = STRtree(pts)
    out = {}
    for s in ids:
        line = transform(g5.TX, shape(geo[s])); v = []
        for r_m in (400, 35):
            k = np.array(tree.query(line, predicate="dwithin", distance=r_m), dtype=int)
            v += [int((~bak[k]).sum()), int(bak[k].sum())]
        out[s] = v
    return out, len(keep)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    labels = {r["stretch_id"]: r["proposed_label"] for r in csv.DictReader(open(L / "test3-SEALED/proposed-labels.csv"))}
    draw = {r["stretch_id"] for r in csv.DictReader(open(D / "sample-expansion-v1/test3/test3-SEALED.csv"))}
    ids = sorted(labels)
    assert len(ids) == 859 and set(ids) == draw
    ver = json.loads((L / "test3-final-review-verification.json").read_text())
    assert ver["passed"] and ver["hashes"]["proposed-labels.csv"] == sha(L / "test3-SEALED/proposed-labels.csv")
    geo = {g["properties"]["stretch_id"]: g["geometry"] for g in json.loads((D / "street-stretches.geojson").read_text())["features"]}
    # reproduce the development ADB2 columns with this code path
    dev = list(csv.reader(open(G5 / "group5_setADB2.csv"))); dh = dev[0]
    dev_ids = json.loads((D / "phase6-drawn-v1/phase6-prep.json").read_text())["per_case"]["stretch_id"]
    dc, kept = business_counts(dev_ids, geo)
    j = dh.index(g5.NEW[0])
    assert all([int(x) for x in r[j:j + 4]] == dc[s] for s, r in zip(dev_ids, dev[1:])), "group 5 code path does not reproduce ADB2"
    bc, _ = business_counts(ids, geo)
    ctx = {r["stretch_id"]: r for r in csv.DictReader(open(D / "street-stretches.csv")) if r["stretch_id"] in labels}
    src = json.loads(SRC.read_text())["data"]
    bg = {g.replace("15000US", ""): [row["B19001"]["estimate"][f"B19001{c:03d}"] or 0 for c in range(2, 18)] for g, row in src.items()}
    fnum = lambda v: float(v) if v not in (None, "", "None") else math.nan
    fmt = lambda v: "" if math.isnan(v) else v
    with open(OUT / "test3_setAD.csv", "w", newline="") as fd, open(OUT / "test3_setADB2.csv", "w", newline="") as fb:
        wd, wb = csv.writer(fd), csv.writer(fb)
        head = A + ["incomeMedianD5", "incomeShare100kD5"]
        assert dh[:-2] == head + g5.NEW
        wd.writerow(head); wb.writerow(head + g5.NEW)
        miss_a = miss_i = 0
        for s in ids:
            gs = [g for g in json.loads(ctx[s]["source_group_ids"] or "[]") if g in bg]
            counts = np.sum([bg[g] for g in gs], axis=0) if gs else np.zeros(16)
            n = float(counts.sum())
            med, share = (percentile(list(counts), 50)[0], float(counts[12:].sum() / n)) if n > 0 else (math.nan, math.nan)
            a = [fnum(ctx[s][c]) for c in A]; miss_a += sum(math.isnan(v) for v in a); miss_i += math.isnan(med)
            row = [fmt(v) for v in a] + ["" if math.isnan(med) else round(med), "" if math.isnan(share) else round(100 * share, 1)]
            wd.writerow(row); wb.writerow(row + bc[s])
    with open(OUT / "test3-labels.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(["stretch_id", "label"])
        for s in ids:
            w.writerow([s, labels[s]])
    B = np.array([bc[s] for s in ids])
    rep = {"n": len(ids), "missing_A": miss_a, "missing_income": miss_i, "dohmh_kept": kept,
           "adb2_reproduced_on_development": True,
           "business_summary": {k: {"median": float(np.median(B[:, i])), "zero_share": float((B[:, i] == 0).mean())} for i, k in enumerate(g5.NEW)},
           "row_order": "sorted stretch_id; same order in test3_set*.csv and test3-labels.csv",
           "labels_verification": "labelling-v1/test3-final-review-verification.json (passed; proposed-labels.csv hash matches)",
           "hashes": {f: sha(OUT / f) for f in ("test3_setAD.csv", "test3_setADB2.csv", "test3-labels.csv")}, "script_sha256": sha(__file__)}
    (OUT / "test3-inputs.json").write_text(json.dumps(rep, indent=1) + "\n")
    print(json.dumps({k: rep[k] for k in ("n", "missing_A", "missing_income", "dohmh_kept", "business_summary")}))


if __name__ == "__main__":
    main()
