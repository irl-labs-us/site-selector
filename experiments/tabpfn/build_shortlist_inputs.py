"""Phase 10 inputs (CAFE_AUTOFIT_VALIDATION_PLAN.md, "Phase 10 — ranked shortlist from ADB2"): set ADB2 for every drawn
stretch with a positive or negative label (Phase 6 development, the reserve pools as scored in the final validation,
test2 final labels, test3 current labels) with pre-registered folds, and for all 9,463 frame stretches. The restaurant and
bakery counts come from build_test3_inputs.business_counts; the set AD lines repeat build_test3_inputs.py and are checked
by reproducing the existing development, reserve, test2 and test3 input files exactly. No model calls."""
import csv, hashlib, json, math, sys
from collections import Counter
from pathlib import Path
import numpy as np
csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from build_phase4b_income_d5 import percentile, SRC, A
import build_group5_inputs as g5
from build_test3_inputs import business_counts
D = HERE / "dataset/cafe-presence"; EXP = D / "sample-expansion-v1"; OUT = D / "shortlist-v1"
T = "independent_cafe"; N_FALLBACK, MIN_GROUPS = 9, 5
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
HEAD = A + ["incomeMedianD5", "incomeShare100kD5"] + g5.NEW


def labelled():
    """(stretch_id -> (pool, 0/1)) for every drawn stretch with a positive or negative label, with hash checks."""
    out = {}
    def add(s, pool, y):
        assert s not in out, f"{s} appears in {out[s][0]} and {pool}"
        out[s] = (pool, y)
    p6 = json.loads((D / "phase6-drawn-v1/phase6-prep.json").read_text())["per_case"]
    for s, y in zip(p6["stretch_id"], p6["label"]):
        add(s, "development", int(y))
    for pool, folder, labf, inpf, col in (("reserve", "final-validation-v1", "reserve-labels.csv", "final-inputs.json", None),
                                          ("test2", "test2-validation-v1", "test2-labels.csv", "test2-inputs.json", "label"),
                                          ("test3", "test3-validation-v1", "test3-labels.csv", "test3-inputs.json", "label")):
        f = D / folder / labf
        assert json.loads((D / folder / inpf).read_text())["hashes"][labf] == sha(f), f"{labf} hash differs from {inpf}"
        for r in csv.reader(open(f)):
            if r[0] == "stretch_id":
                continue
            lab = r[-1]
            if lab in ("positive", "negative"):
                add(r[0], pool, int(lab == "positive"))
    return out


def ad_rows(ids, ctx, bg):
    fnum = lambda v: float(v) if v not in (None, "", "None") else math.nan
    fmt = lambda v: "" if math.isnan(v) else v
    rows = {}
    for s in ids:
        gs = [g for g in json.loads(ctx[s]["source_group_ids"] or "[]") if g in bg]
        counts = np.sum([bg[g] for g in gs], axis=0) if gs else np.zeros(16)
        n = float(counts.sum())
        med, share = (percentile(list(counts), 50)[0], float(counts[12:].sum() / n)) if n > 0 else (math.nan, math.nan)
        rows[s] = [fmt(fnum(ctx[s][c])) for c in A] + ["" if math.isnan(med) else round(med), "" if math.isnan(share) else round(100 * share, 1)]
    return rows


def folds(ids, cd, bgs):
    """Pre-registered: merge CDs sharing a block group; one fold per group if >= 5 groups, else components to 9 folds."""
    parent = {c: c for c in set(cd[s] for s in ids)}
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]; a = parent[a]
        return a
    by_bg = {}
    for s in ids:
        for g in bgs[s]:
            by_bg.setdefault(g, []).append(s)
    for members in by_bg.values():
        for b in members[1:]:
            ra, rb = find(cd[members[0]]), find(cd[b])
            if ra != rb:
                parent[ra] = rb
    groups = sorted(set(find(cd[s]) for s in ids))
    if len(groups) >= MIN_GROUPS:
        order = {g: i + 1 for i, g in enumerate(groups)}
        return {s: order[find(cd[s])] for s in ids}, {"rule": "merged CD groups", "groups": len(groups)}
    par = {s: s for s in ids}
    def fs(a):
        while par[a] != a:
            par[a] = par[par[a]]; a = par[a]
        return a
    for members in by_bg.values():
        for b in members[1:]:
            ra, rb = fs(members[0]), fs(b)
            if ra != rb:
                par[ra] = rb
    comp = {}
    for s in ids:
        comp.setdefault(fs(s), []).append(s)
    comps = sorted(comp.values(), key=lambda m: (-len(m), min(m)))
    size, fold = [0] * N_FALLBACK, {}
    for m in comps:
        k = min(range(N_FALLBACK), key=lambda i: (size[i], i))
        size[k] += len(m)
        for s in m:
            fold[s] = k + 1
    return fold, {"rule": "fallback: block-group components to 9 folds", "merged_cd_groups": len(groups), "components": len(comps)}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    lab = labelled()
    frame = {r["stretch_id"]: r for r in csv.DictReader(open(EXP / "frame.csv"))}
    assert len(frame) == 9463 and all(s in frame for s in lab), "every training stretch must be in the frame"
    need = set(frame) | set(lab)
    ctx = {r["stretch_id"]: r for r in csv.DictReader(open(D / "street-stretches.csv")) if r["stretch_id"] in need}
    geo = {g["properties"]["stretch_id"]: g["geometry"] for g in json.loads((D / "street-stretches.geojson").read_text())["features"]}
    src = json.loads(SRC.read_text())["data"]
    bg = {g.replace("15000US", ""): [row["B19001"]["estimate"][f"B19001{c:03d}"] or 0 for c in range(2, 18)] for g, row in src.items()}
    all_ids = sorted(need)
    AD = ad_rows(all_ids, ctx, bg)
    BC, kept = business_counts(all_ids, geo)
    # reproduce existing input files exactly
    def same(path, ids, with_b):
        rows = list(csv.reader(open(path)))[1:]
        mine = [[str(x) for x in AD[s] + (BC[s] if with_b else [])] for s in ids]
        return [r[:len(m)] for r, m in zip(rows, mine)] == mine and len(rows) == len(ids)
    p6 = json.loads((D / "phase6-drawn-v1/phase6-prep.json").read_text())["per_case"]["stretch_id"]
    res_ids = [r["stretch_id"] for r in csv.DictReader(open(D / "final-validation-v1/reserve-labels.csv"))]
    t2 = [r["stretch_id"] for r in csv.DictReader(open(D / "test2-validation-v1/test2-labels.csv"))]
    t3 = [r["stretch_id"] for r in csv.DictReader(open(D / "test3-validation-v1/test3-labels.csv"))]
    checks = {"development ADB2": same(D / "group5-business-v1/group5_setADB2.csv", p6, True),
              "reserve AD": same(D / "final-validation-v1/reserve_setAD.csv", res_ids, False),
              "test2 AD": same(D / "test2-validation-v1/test2_setAD.csv", t2, False),
              "test3 ADB2": same(D / "test3-validation-v1/test3_setADB2.csv", t3, True)}
    assert all(checks.values()), checks
    ids = sorted(lab)
    cd = {s: int(frame[s]["cd"]) for s in ids}
    bgs = {s: set(json.loads(ctx[s]["source_group_ids"] or "[]")) for s in ids}
    fold, fold_rule = folds(ids, cd, bgs)
    with open(OUT / "shortlist_train_ADB2.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(HEAD + [T, "fold"])
        for s in ids:
            w.writerow(AD[s] + BC[s] + [lab[s][1], fold[s]])
    with open(OUT / "shortlist-train-map.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(["stretch_id", "pool", "label", "fold"])
        for s in ids:
            w.writerow([s, lab[s][0], lab[s][1], fold[s]])
    fids = sorted(frame)
    with open(OUT / "shortlist_frame_ADB2.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(HEAD)
        for s in fids:
            w.writerow(AD[s] + BC[s])
    with open(OUT / "shortlist-frame-map.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(["stretch_id"])
        for s in fids:
            w.writerow([s])
    y = np.array([lab[s][1] for s in ids]); f = np.array([fold[s] for s in ids])
    pools = Counter(lab[s][0] for s in ids)
    rep = {"n": len(ids), "positives": int(y.sum()),
           "by_pool": {p: {"n": pools[p], "positives": int(sum(lab[s][1] for s in ids if lab[s][0] == p))} for p in sorted(pools)},
           "folds": fold_rule, "fold_sizes": {int(k): int((f == k).sum()) for k in sorted(set(f.tolist()))},
           "fold_positives": {int(k): int(y[f == k].sum()) for k in sorted(set(f.tolist()))},
           "frame_n": len(fids), "training_in_frame": len(ids), "dohmh_kept": kept, "reproduced": checks,
           "missing_income_frame": sum(AD[s][len(A)] == "" for s in fids),
           "row_order": "sorted stretch_id; same order in shortlist_*_ADB2.csv and the matching map files",
           "hashes": {p: sha(OUT / p) for p in ("shortlist_train_ADB2.csv", "shortlist-train-map.csv", "shortlist_frame_ADB2.csv", "shortlist-frame-map.csv")},
           "script_sha256": sha(__file__)}
    (OUT / "shortlist-inputs.json").write_text(json.dumps(rep, indent=1) + "\n")
    print(json.dumps({k: v for k, v in rep.items() if k != "hashes"}, indent=1))


if __name__ == "__main__":
    main()
