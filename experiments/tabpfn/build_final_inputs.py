"""Final validation inputs (CAFE_AUTOFIT_VALIDATION_PLAN.md, frozen test): sets A and AD for all 589 sealed reserve
stretches, built exactly as in Phase 6 (same columns, same D5 income code). Labels are written to a separate file and
never enter the input CSVs. No model calls."""
import csv, hashlib, json, math, sys
from pathlib import Path
import numpy as np
csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from build_phase4b_income_d5 import percentile, SRC, A
D = HERE / "dataset/cafe-presence"; L = D / "sample-expansion-v1/labelling-v1"; OUT = D / "final-validation-v1"
POOLS = ("reserve-SEALED", "round2-reserve-SEALED", "round5-reserve-SEALED")
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    labels = {}
    for pool in POOLS:
        for r in csv.DictReader(open(L / pool / "proposed-labels.csv")):
            labels[r["stretch_id"]] = (pool, r["proposed_label"])
    ids = sorted(labels)
    assert len(ids) == 589
    ctx = {r["stretch_id"]: r for r in csv.DictReader(open(D / "street-stretches.csv")) if r["stretch_id"] in labels}
    assert all(s in ctx for s in ids)
    src = json.loads(SRC.read_text())["data"]
    bg = {g.replace("15000US", ""): [row["B19001"]["estimate"][f"B19001{c:03d}"] or 0 for c in range(2, 18)] for g, row in src.items()}
    fnum = lambda v: float(v) if v not in (None, "", "None") else math.nan
    rows = []
    for s in ids:
        gs = [g for g in json.loads(ctx[s]["source_group_ids"] or "[]") if g in bg]
        counts = np.sum([bg[g] for g in gs], axis=0) if gs else np.zeros(16)
        n = float(counts.sum())
        med, share = (percentile(list(counts), 50)[0], float(counts[12:].sum() / n)) if n > 0 else (math.nan, math.nan)
        rows.append(([fnum(ctx[s][c]) for c in A], med, share))
    fmt = lambda v: "" if math.isnan(v) else v
    with open(OUT / "reserve_setA.csv", "w", newline="") as fa, open(OUT / "reserve_setAD.csv", "w", newline="") as fd:
        wa, wd = csv.writer(fa), csv.writer(fd)
        wa.writerow(A); wd.writerow(A + ["incomeMedianD5", "incomeShare100kD5"])
        for a, med, share in rows:
            wa.writerow([fmt(v) for v in a])
            wd.writerow([fmt(v) for v in a] + ["" if math.isnan(med) else round(med), "" if math.isnan(share) else round(100 * share, 1)])
    with open(OUT / "reserve-labels.csv", "w", newline="") as fh:
        w = csv.writer(fh); w.writerow(["stretch_id", "pool", "label"])
        for s in ids:
            w.writerow([s, *labels[s]])
    rep = {"n": len(ids), "missing_A": int(sum(math.isnan(v) for a, _, _ in rows for v in a)), "missing_income": int(sum(math.isnan(m) for _, m, _ in rows)),
           "row_order": "sorted stretch_id; same order in reserve_set*.csv and reserve-labels.csv",
           "hashes": {f: sha(OUT / f) for f in ("reserve_setA.csv", "reserve_setAD.csv", "reserve-labels.csv")}, "script_sha256": sha(__file__)}
    (OUT / "final-inputs.json").write_text(json.dumps(rep, indent=1) + "\n")
    print({k: rep[k] for k in ("n", "missing_A", "missing_income")})


if __name__ == "__main__":
    main()
