"""Phase 12 inputs (CAFE_AUTOFIT_VALIDATION_PLAN.md, group ablation of the shortlist model): one copy of
shortlist_train_ADB2.csv per input group with that group's columns removed, and an unchanged replicate. Asserts rows,
labels, folds and kept columns are identical to the source. No new data is read. No model calls."""
import csv, hashlib, json, shutil
from pathlib import Path
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; SL = D / "shortlist-v1"; OUT = D / "ablation-v1"
SRC = SL / "shortlist_train_ADB2.csv"
GROUPS = {"foot_traffic": ["weekdayTrafficContext", "weekendTrafficContext"],
          "density_access": ["householdDensityContext", "jobsDensityContext", "destinationsDensityContext", "transitWalkMinutesContext"],
          "retail": ["retailProperties400m"],
          "income": ["incomeMedianD5", "incomeShare100kD5"],
          "restaurants_bakeries": ["restaurants400m", "bakeries400m", "restaurantsOnStretch", "bakeriesOnStretch"]}
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    inp = json.loads((SL / "shortlist-inputs.json").read_text())
    assert sha(SRC) == inp["hashes"]["shortlist_train_ADB2.csv"]
    rows = list(csv.reader(open(SRC))); head, body = rows[0], rows[1:]
    feats = head[:-2]
    assert head[-2:] == ["independent_cafe", "fold"] and len(body) == 2756
    dropped = [c for g in GROUPS.values() for c in g]
    assert len(set(dropped)) == len(dropped) and set(dropped) | {"length_m"} == set(feats)
    files = {}
    for g, cols in GROUPS.items():
        keep = [i for i, c in enumerate(head) if c not in cols]
        p = OUT / f"ablate_{g}.csv"
        with open(p, "w", newline="") as fh:
            w = csv.writer(fh)
            for r in rows:
                w.writerow([r[i] for i in keep])
        chk = list(csv.reader(open(p)))
        assert chk[0] == [head[i] for i in keep] and all(a == [r[i] for i in keep] for a, r in zip(chk[1:], body))
        files[g] = {"file": p.name, "dropped": cols, "kept": [head[i] for i in keep][:-2]}
    shutil.copyfile(SRC, OUT / "replicate_ADB2.csv")
    assert sha(OUT / "replicate_ADB2.csv") == sha(SRC)
    rep = {"source": "shortlist-v1/shortlist_train_ADB2.csv", "source_sha256": sha(SRC), "n": len(body),
           "positives": sum(r[-2] == "1" for r in body), "control_always_kept": ["length_m"], "groups": files,
           "replicate": "replicate_ADB2.csv",
           "hashes": {p.name: sha(p) for p in sorted(OUT.glob("*.csv"))}, "script_sha256": sha(__file__)}
    (OUT / "ablation-inputs.json").write_text(json.dumps(rep, indent=1) + "\n")
    print(json.dumps({k: rep[k] for k in ("n", "positives", "hashes")}, indent=1))


if __name__ == "__main__":
    main()
