"""Independent checks of labelling-v1 (re-derives labels from candidates + decisions without the classifier)."""
import csv, json, re
from pathlib import Path
HERE = Path(__file__).resolve().parent; O = HERE / "dataset/cafe-presence/sample-expansion-v1"; L = O / "labelling-v1"
cand = json.loads((L / "candidates.json").read_text())
rules = [(re.compile(d["pattern"], re.I), d["class"]) for d in json.loads((L / "name-decisions.json").read_text())["decisions"]]
cls = lambda n: next((c for rx, c in rules if rx.search(n or "")), "independent")
labels = {r["stretch_id"]: r for r in csv.DictReader(open(L / "proposed-labels.csv"))}
dev = [r["stretch_id"] for r in csv.DictReader(open(O / "sample-development.csv"))]
res = {r["stretch_id"] for r in csv.DictReader(open(O / "sample-reserve-SEALED.csv"))}
checks = {"covers_exactly_dev_110": sorted(labels) == sorted(dev) and len(dev) == 110,
          "no_reserve_labelled": not (set(labels) & res)}
bad = []
for s in cand["stretches"]:
    a, b = s["assigned"], s["ambiguous"]
    sk = lambda x: re.sub(r"[^A-Z0-9]", "", re.sub(r"(\d+)(ST|ND|RD|TH)\b", r"\1", re.sub(r"\bHIGHWAY\b", "HWY", re.sub(r"\bSTREET\b", "ST", re.sub(r"\bAVENUE\b", "AVE", (x or "").upper())))))
    nk = lambda n: re.sub(r"[^a-z0-9]", "", (n or "").lower().replace("coffee", "").replace("cafe", "").replace("the", ""))
    off = {nk(c["name"]) for c in b if c["source"] == "dohmh" and c.get("street") and sk(c["street"]) != sk(s["street_name"])}
    b = [c for c in b if nk(c["name"]) not in off]
    pos = any(cls(c["name"]) == "independent" and not c["stale"] for c in a)
    near = any(cls(c["name"]) != "not_cafe" and c["distance_m"] <= 35 for c in a + b)
    exp = "positive" if pos else "unknown" if near else "negative"
    if labels[s["stretch_id"]]["proposed_label"] != exp: bad.append(s["stretch_id"])
    for c in a:
        assert c["distance_m"] <= 35
checks["labels_rederived_match"] = not bad
checks["chain_never_positive_alone"] = all(not (labels[s["stretch_id"]]["proposed_label"] == "positive" and all(cls(c["name"]) != "independent" for c in s["assigned"])) for s in cand["stretches"])
src = "".join((HERE / f).read_text() for f in ("label_sample_expansion.py", "classify_sample_expansion.py"))
checks["labellers_never_open_features_mit_or_frame"] = not any(x in src for x in ("mit-pedestrian", "joined-inputs", "frame.csv"))
checks["development_run_pool_recorded"] = cand.get("pool") == "development"
out = {"checks": checks, "mismatches": bad, "passed": all(checks.values())}
(L / "verification.json").write_text(json.dumps(out, indent=1) + "\n"); print(json.dumps(out, indent=1))
