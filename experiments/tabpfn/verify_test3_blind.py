"""Blind pass/fail verification of the sealed test3 labels (CAFE_AUTOFIT_VALIDATION_PLAN.md, "Test3"): re-derives every
label independently from candidates.json and the name rules, without printing any label, count or candidate.
Writes labelling-v1/test3-SEALED/verification.json and prints only pass/fail per check."""
import csv, hashlib, json, os, re
from pathlib import Path
HERE = Path(__file__).resolve().parent
EXP = HERE / "dataset/cafe-presence/sample-expansion-v1"; L = EXP / "labelling-v1"; T = L / "test3-SEALED"


def sk(s):
    s = (s or "").upper()
    for a, b in ((r"\bAVENUE\b", "AVE"), (r"\bSTREET\b", "ST"), (r"\bPLACE\b", "PL"), (r"\bROAD\b", "RD"), (r"\bPARKWAY\b", "PKWY"),
                 (r"\bHIGHWAY\b", "HWY"), (r"\bBOULEVARD\b", "BLVD"), (r"\bEAST\b", "E"), (r"\bWEST\b", "W"), (r"\bNORTH\b", "N"),
                 (r"\bSOUTH\b", "S"), (r"(\d+)(ST|ND|RD|TH)\b", r"\1")):
        s = re.sub(a, b, s)
    return re.sub(r"[^A-Z0-9]", "", s)


nk = lambda n: re.sub(r"[^a-z0-9]", "", (n or "").lower().replace("coffee", "").replace("cafe", "").replace("the", ""))


def main():
    c = json.loads((T / "candidates.json").read_text())
    lab = {r["stretch_id"]: r["proposed_label"] for r in csv.DictReader(open(T / "proposed-labels.csv"))}
    draw = [r["stretch_id"] for r in csv.DictReader(open(EXP / "test3/test3-SEALED.csv"))]
    dec = json.loads((L / "name-decisions.json").read_text())["decisions"] + json.loads((T / "name-decisions-additions.json").read_text())["decisions"]
    rules = [(re.compile(x["pattern"], re.I), x["class"]) for x in dec]
    cls = lambda n: next((k for rx, k in rules if rx.search(n or "")), "independent")
    bad = 0
    for s in c["stretches"]:
        a, b = s["assigned"], s["ambiguous"]
        off = {nk(x["name"]) for x in b if x["source"] == "dohmh" and x.get("street") and sk(x["street"]) != sk(s["street_name"])}
        b = [x for x in b if nk(x["name"]) not in off]
        exp = ("positive" if any(cls(x["name"]) == "independent" and not x["stale"] for x in a)
               else "unknown" if any(cls(x["name"]) != "not_cafe" and x["distance_m"] <= 35 for x in a + b) else "negative")
        bad += lab[s["stretch_id"]] != exp
    chk = {"candidates_cover_draw": sorted(s["stretch_id"] for s in c["stretches"]) == sorted(draw),
           "one_label_per_stretch": sorted(lab) == sorted(draw), "labels_rederived_independently": bad == 0,
           "no_overrides_or_web_check_yet": not any(os.path.exists(T / f) for f in ("stretch-overrides.json", "web-check.json"))}
    chk["passed"] = all(chk.values())
    chk["hashes"] = {f: hashlib.sha256((T / f).read_bytes()).hexdigest() for f in ("candidates.json", "proposed-labels.csv", "review-queue.csv", "name-decisions-additions.json")}
    (T / "verification.json").write_text(json.dumps(chk, indent=1) + "\n")
    print({k: v for k, v in chk.items() if k != "hashes"})


if __name__ == "__main__":
    main()
