"""Verification of the test2 labels after the web check (CAFE_SAMPLE_EXPANSION_V1.md, "Test2 web check"): re-derives every
label independently from candidates.json, the name rules (with the web-check rules) and stretch-overrides.json, and checks
that overrides only set doubtful results to unknown. Writes labelling-v1/test2-final-review-verification.json."""
import csv, hashlib, json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from verify_test2_blind import sk, nk
HERE = Path(__file__).resolve().parent
EXP = HERE / "dataset/cafe-presence/sample-expansion-v1"; L = EXP / "labelling-v1"; T = L / "test2-SEALED"


def main():
    c = json.loads((T / "candidates.json").read_text())
    lab = {r["stretch_id"]: r["proposed_label"] for r in csv.DictReader(open(T / "proposed-labels.csv"))}
    draw = [r["stretch_id"] for r in csv.DictReader(open(EXP / "test2/test2-SEALED.csv"))]
    dec = json.loads((L / "name-decisions.json").read_text())["decisions"] + json.loads((T / "name-decisions-additions.json").read_text())["decisions"]
    rules = [(re.compile(x["pattern"], re.I), x["class"]) for x in dec]
    cls = lambda n: next((k for rx, k in rules if rx.search(n or "")), "independent")
    ov = json.loads((T / "stretch-overrides.json").read_text())["overrides"]
    bad = 0
    for s in c["stretches"]:
        a, b = s["assigned"], s["ambiguous"]
        off = {nk(x["name"]) for x in b if x["source"] == "dohmh" and x.get("street") and sk(x["street"]) != sk(s["street_name"])}
        b = [x for x in b if nk(x["name"]) not in off]
        exp = ("positive" if any(cls(x["name"]) == "independent" and not x["stale"] for x in a)
               else "unknown" if any(cls(x["name"]) != "not_cafe" and x["distance_m"] <= 35 for x in a + b) else "negative")
        if s["stretch_id"] in ov:
            exp = ov[s["stretch_id"]]["label"]
        bad += lab[s["stretch_id"]] != exp
    counts = {k: sum(v == k for v in lab.values()) for k in ("positive", "negative", "unknown")}
    chk = {"candidates_cover_draw": sorted(s["stretch_id"] for s in c["stretches"]) == sorted(draw),
           "one_label_per_stretch": sorted(lab) == sorted(draw), "labels_rederived_independently": bad == 0,
           "overrides_only_doubtful": all(v["label"] == "unknown" and v["reason"].startswith("web check doubtful") for v in ov.values()),
           "web_check_record_present": (T / "web-check.json").exists()}
    chk["passed"] = all(chk.values())
    chk["counts"] = counts
    chk["hashes"] = {f: hashlib.sha256((T / f).read_bytes()).hexdigest() for f in
                     ("candidates.json", "proposed-labels.csv", "review-queue.csv", "name-decisions-additions.json", "stretch-overrides.json", "web-check.json")}
    chk["note"] = "test2 label review after the frozen test was recorded (CAFE_AUTOFIT_VALIDATION_PLAN.md, 'Test2 — frozen test'); labels examined from this point; no test2 input or prediction built"
    (L / "test2-final-review-verification.json").write_text(json.dumps(chk, indent=1) + "\n")
    print({k: v for k, v in chk.items() if k != "hashes"})


if __name__ == "__main__":
    main()
