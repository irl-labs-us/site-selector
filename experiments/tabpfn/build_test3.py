"""Third sealed test draw (CAFE_AUTOFIT_VALIDATION_PLAN.md, "Test3"): 1,000 random unused frame stretches that share no
block group with any development stretch or existing case (block groups shared with the reserve or test2 are allowed;
reserve corridors are no longer excluded); at most 2 per block group and 3 per corridor (test3 picks only; amendment, Angela);
seed 20261211. No features are built and no café data is read."""
import csv, hashlib, json, random, sys
from collections import Counter, defaultdict
from pathlib import Path
csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
EXP = HERE / "dataset/cafe-presence/sample-expansion-v1"; OUT = EXP / "test3"
SEED, N, CAP, BG_CAP = 20261211, 1000, 3, 2
PRIOR = ("sample-development.csv", "sample-reserve-SEALED.csv", "round2/round2-development-all.csv", "round2/round2-reserve-SEALED.csv",
         "round3/round3-development.csv", "round4/round4-development.csv", "round5-reserve/round5-reserve-SEALED.csv", "test2/test2-SEALED.csv")
sys.path.insert(0, str(HERE))
from build_sample_expansion import existing_cases
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    frame = list(csv.DictReader(open(EXP / "frame.csv")))
    prior = [r for f in PRIOR for r in csv.DictReader(open(EXP / f))]
    taken = {r["stretch_id"] for r in prior} | set(existing_cases())
    bg = {r["stretch_id"]: set(json.loads(r["source_group_ids"] or "[]")) for r in csv.DictReader(open(EXP.parent / "street-stretches.csv"))}
    dev = {r["stretch_id"] for r in prior if r.get("pool") not in ("reserve", "test2")} | set(existing_cases())
    dev_bg = set().union(*(bg[s] for s in dev if s in bg))
    cands = [f for f in frame if f["stretch_id"] not in taken and not bg[f["stretch_id"]] & dev_bg]
    by = defaultdict(list)
    for f in cands:
        by[f["stratum"]].append(f)
    quota = {k: N * len(v) / len(cands) for k, v in by.items()}
    alloc = {k: int(q) for k, q in quota.items()}
    for k in sorted(quota, key=lambda k: (-(quota[k] - alloc[k]), k))[: N - sum(alloc.values())]:
        alloc[k] += 1
    rng = random.Random(f"{SEED}-test3")
    used, bgu, picked, short = Counter(), Counter(), [], {}  # amendment: corridor cap counts test3 picks only
    for k in sorted(by):
        items = sorted(by[k], key=lambda f: f["stretch_id"]); rng.shuffle(items); got = 0
        for f in items:
            if got == alloc[k]:
                break
            if used[f["corridor"]] >= CAP or any(bgu[g] >= BG_CAP for g in bg[f["stretch_id"]]):
                continue
            bgu.update(bg[f["stretch_id"]]); used[f["corridor"]] += 1; picked.append({**f, "pool": "test3", "sample": "random"}); got += 1
        if got < alloc[k]:
            short[k] = alloc[k] - got
    with open(OUT / "test3-SEALED.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(frame[0].keys()) + ["pool", "sample"]); w.writeheader()
        w.writerows(sorted(picked, key=lambda r: r["stretch_id"]))
    man = {"seed": SEED, "drawn": len(picked), "candidates": len(cands), "candidate_block_groups": len({g for f in cands for g in bg[f["stretch_id"]]}),
           "block_groups_drawn": len(bgu), "max_per_block_group": max(bgu.values()),
           "shares_dev_block_group": sum(bool(bg[r["stretch_id"]] & dev_bg) for r in picked), "shortfall": short, "shortfall_total": sum(short.values()),
           "intensity": dict(Counter(r["intensity"] for r in picked)), "hash": sha(OUT / "test3-SEALED.csv"), "script_sha256": sha(__file__)}
    (OUT / "test3-manifest.json").write_text(json.dumps(man, indent=1) + "\n")
    print(json.dumps({k: man[k] for k in ("drawn", "candidates", "candidate_block_groups", "block_groups_drawn", "max_per_block_group", "shares_dev_block_group", "shortfall_total", "intensity")}))


if __name__ == "__main__":
    main()
