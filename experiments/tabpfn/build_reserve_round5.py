"""Reserve round 5 draw (CAFE_SAMPLE_EXPANSION_V1.md step 7): 500 random RESERVE-corridor stretches under the frozen
step 1 rules (seed 20261208), corridor cap counting every earlier pick. No MIT features are built and no café data is read."""
import csv, hashlib, json, random, sys
from collections import Counter, defaultdict
from pathlib import Path
csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
EXP = HERE / "dataset/cafe-presence/sample-expansion-v1"; OUT = EXP / "round5-reserve"
SEED, N, CAP = 20261208, 500, 3
sys.path.insert(0, str(HERE))
from build_sample_expansion import existing_cases
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    frame = list(csv.DictReader(open(EXP / "frame.csv")))
    reserve = set(json.loads((EXP / "reserve-corridors-SEALED.json").read_text()))
    prior = []
    for f in ("sample-development.csv", "sample-reserve-SEALED.csv", "round2/round2-development-all.csv", "round2/round2-reserve-SEALED.csv", "round3/round3-development.csv", "round4/round4-development.csv"):
        prior += list(csv.DictReader(open(EXP / f)))
    taken = {r["stretch_id"] for r in prior} | set(existing_cases())
    used = Counter(r["corridor"] for r in prior)
    cands = [f for f in frame if f["corridor"] in reserve and f["stretch_id"] not in taken]
    by = defaultdict(list)
    for f in cands:
        by[f["stratum"]].append(f)
    quota = {k: N * len(v) / len(cands) for k, v in by.items()}
    alloc = {k: int(q) for k, q in quota.items()}
    for k in sorted(quota, key=lambda k: (-(quota[k] - alloc[k]), k))[: N - sum(alloc.values())]:
        alloc[k] += 1
    rng = random.Random(f"{SEED}-reserve")
    picked, short = [], {}
    for k in sorted(by):
        items = sorted(by[k], key=lambda f: f["stretch_id"]); rng.shuffle(items); got = 0
        for f in items:
            if got == alloc[k]:
                break
            if used[f["corridor"]] >= CAP:
                continue
            used[f["corridor"]] += 1; picked.append({**f, "pool": "reserve", "sample": "random"}); got += 1
        if got < alloc[k]:
            short[k] = alloc[k] - got
    with open(OUT / "round5-reserve-SEALED.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(frame[0].keys()) + ["pool", "sample"]); w.writeheader()
        w.writerows(sorted(picked, key=lambda r: r["stretch_id"]))
    man = {"seed": SEED, "drawn": len(picked), "candidates": len(cands), "shortfall": short, "shortfall_total": sum(short.values()),
           "intensity": dict(Counter(r["intensity"] for r in picked)), "hash": sha(OUT / "round5-reserve-SEALED.csv"), "script_sha256": sha(__file__)}
    (OUT / "round5-reserve-manifest.json").write_text(json.dumps(man, indent=1) + "\n")
    print(json.dumps({k: man[k] for k in ("drawn", "candidates", "shortfall_total", "intensity")}))


if __name__ == "__main__":
    main()
