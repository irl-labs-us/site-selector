"""Step 2b: apply the frozen labelling rules to candidates.json using the labeller's recorded
name decisions (name-decisions.json). Writes proposed-labels.csv and review-queue.csv.
Proposed labels only; acceptance is Angela's.
"""
import csv, hashlib, json, re
from pathlib import Path

HERE = Path(__file__).resolve().parent
import sys
OUT = HERE / "dataset/cafe-presence/sample-expansion-v1/labelling-v1" / (sys.argv[1] if len(sys.argv) > 1 else "")
ASSIGN_M = 35.0


def key(name):
    n = (name or "").lower()
    for w in ("coffee", "cafe", "the"):
        n = n.replace(w, "")
    return re.sub(r"[^a-z0-9]", "", n)


def street_key(s):
    s = (s or "").upper()
    for a, b in ((r"\bAVENUE\b", "AVE"), (r"\bSTREET\b", "ST"), (r"\bPLACE\b", "PL"), (r"\bROAD\b", "RD"),
                 (r"\bPARKWAY\b", "PKWY"), (r"\bHIGHWAY\b", "HWY"), (r"\bBOULEVARD\b", "BLVD"), (r"\bEAST\b", "E"),
                 (r"\bWEST\b", "W"), (r"\bNORTH\b", "N"), (r"\bSOUTH\b", "S"), (r"(\d+)(ST|ND|RD|TH)\b", r"\1")):
        s = re.sub(a, b, s)
    return re.sub(r"[^A-Z0-9]", "", s)


def main():
    cand = json.loads((OUT / "candidates.json").read_text())
    base = HERE / "dataset/cafe-presence/sample-expansion-v1/labelling-v1"
    dec = json.loads((base / "name-decisions.json").read_text())["decisions"]
    extra = OUT / "name-decisions-additions.json"  # reserve only: decisions for names not seen in development
    if extra.exists():
        dec = dec + json.loads(extra.read_text())["decisions"]
    rules = [(re.compile(d["pattern"], re.I), d) for d in dec]

    def decide(c):
        for rx, d in rules:
            if rx.search(c["name"] or ""):
                return d
        return {"class": "independent", "basis": "default: no chain/non-cafe/review rule matched; name reviewed by labeller"}

    labels, queue = [], []
    for s in cand["stretches"]:
        sid, street = s["stretch_id"], s["street_name"]
        allc = [dict(c, kind=k) for k in ("assigned", "ambiguous") for c in s[k]]
        # Corner rule (Angela, decision 3): an ambiguous DOHMH cafe whose address street is not this
        # stretch's street fronts the cross street; it and same-name listings are dropped.
        off = {key(c["name"]) for c in allc if c["source"] == "dohmh" and c["kind"] == "ambiguous"
               and c.get("street") and street_key(c["street"]) != street_key(street)}
        dropped = sorted({f"{c['name']} (address on cross street)" for c in allc if c["kind"] == "ambiguous" and key(c["name"]) in off})
        allc = [c for c in allc if not (c["kind"] == "ambiguous" and key(c["name"]) in off)]
        for c in allc:
            d = decide(c)
            c["class"], c["basis"] = d["class"], d["basis"]
        indep = [c for c in allc if c["kind"] == "assigned" and c["class"] == "independent" and not c["stale"]]
        cafes = [c for c in allc if c["class"] != "not_cafe"]
        near = [c for c in cafes if c["distance_m"] <= ASSIGN_M]
        if indep:
            label, srcs = "positive", sorted({c["source"] for c in indep})
            strength = "two_sources" if len(srcs) == 2 else "one_source"
            reason = "assigned independent cafe: " + "; ".join(sorted({c["name"] for c in indep}))
        elif near:
            label = "unknown"
            parts = []
            for c in near:
                why = ("chain" if c["class"] == "chain" else "needs review" if c["class"] == "review"
                       else "stale" if c["stale"] else "corner/competing/end zone" if c["kind"] == "ambiguous" else c["class"])
                parts.append(f"{c['name']} ({c['source']}, {c['distance_m']} m, {why})")
            strength, reason = "unresolved", "; ".join(sorted(set(parts)))
        else:
            label = "negative"
            far = [c for c in cafes if c["distance_m"] > ASSIGN_M]
            strength = "nearby_candidate" if far else "no_candidate_two_catalogs"
            reason = ("cafe 35-60 m away: " + "; ".join(sorted({c["name"] for c in far}))) if far else "no cafe candidate within 60 m in Overture or DOHMH"
        excl = sorted({f"{c['name']} ({c['basis']})" for c in allc if c["class"] == "not_cafe"})
        labels.append({"stretch_id": sid, "street_name": street, "proposed_label": label, "evidence_strength": strength,
                       "reason": reason, "excluded_non_cafe": "; ".join(excl), "dropped_corner": "; ".join(dropped),
                       "candidate_ids": ";".join(f"{c['source']}:{c['id']}" for c in allc)})
        # review queue: every non-negative, every negative with excluded/nearby candidates
        if label != "negative" or excl or strength == "nearby_candidate":
            hint = []
            for c in allc:
                if c["source"] == "dohmh" and c["kind"] == "ambiguous" and c.get("street") and street_key(c["street"]) != street_key(street) \
                        and c["distance_m"] <= ASSIGN_M:
                    hint.append(f"{c['name']} address is on {c['street'].title()}, not {street}")
                if c["class"] == "review":
                    hint.append(f"{c['name']}: {c['basis']}")
            queue.append({"stretch_id": sid, "street_name": street, "proposed_label": label, "evidence_strength": strength,
                          "reason": reason, "review_hints": "; ".join(sorted(set(hint)))})
    ovf = OUT / "stretch-overrides.json"  # round 2: Angela's decisions on web-check results
    if ovf.exists():
        ovs = json.loads(ovf.read_text())["overrides"]
        for r in labels:
            if r["stretch_id"] in ovs:
                r["proposed_label"], r["evidence_strength"] = ovs[r["stretch_id"]]["label"], "override"
                r["reason"] = ovs[r["stretch_id"]]["reason"] + " | was: " + r["reason"]
    for name, rows in (("proposed-labels.csv", labels), ("review-queue.csv", queue)):
        with open(OUT / name, "w", newline="") as fh:
            w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)
    summary = {"counts": {}, "strength": {}}
    for r in labels:
        summary["counts"][r["proposed_label"]] = summary["counts"].get(r["proposed_label"], 0) + 1
        k = f"{r['proposed_label']}:{r['evidence_strength']}"
        summary["strength"][k] = summary["strength"].get(k, 0) + 1
    summary["review_queue"] = len(queue)
    summary["hashes"] = {n: hashlib.sha256((OUT / n).read_bytes()).hexdigest() for n in
                         ("candidates.json", "proposed-labels.csv", "review-queue.csv")}
    summary["hashes"]["name-decisions.json"] = hashlib.sha256((base / "name-decisions.json").read_bytes()).hexdigest()
    summary["script_sha256"] = hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
    (OUT / "label-summary.json").write_text(json.dumps(summary, indent=1) + "\n")
    print(json.dumps(summary["counts"]), json.dumps(summary["strength"]), "queue", len(queue))


if __name__ == "__main__":
    main()
