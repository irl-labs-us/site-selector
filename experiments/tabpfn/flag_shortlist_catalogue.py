"""Phase 10b (CAFE_AUTOFIT_VALIDATION_PLAN.md, "Phase 10b pre-registration: catalogue flags on the shortlist"). Flags the
frame stretches without a verified café status (unlabelled or labelled unknown) on which the two café catalogues place a
café, using the frozen labelling rules: candidates from `label_sample_expansion.py frame` (step 2) and the step 2b logic of
classify_sample_expansion.py with every pool's recorded name decisions, newest first. A name no rule matches is
`unreviewed`, not independent. Flags only: no label, score, rank or training row changes. No model calls, no downloads.
Writes catalogue-candidates.json, catalogue-flags.csv, shortlist-open-candidates.csv and catalogue-flags-summary.json
into shortlist-v1/."""
import csv, hashlib, json, re, sys
from collections import Counter
from pathlib import Path

csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"; L = D / "sample-expansion-v1/labelling-v1"; O = D / "shortlist-v1"
ASSIGN_M = 35.0
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
NEWEST_FIRST = ["decisions-2026-12-08", "test3-SEALED", "test2-SEALED", "round5-reserve-SEALED", "round4", "round3", "round2-reserve-SEALED", "round2", "reserve-SEALED"]
SCOPE = ("unlabelled", "unknown")
FLAGS = ("catalogue_cafe", "catalogue_uncertain", "no_catalogue_cafe")
sys.path.insert(0, str(HERE))
from classify_sample_expansion import key, street_key  # noqa: E402  (same corner-rule keys as labelling)


def rules(order):
    dev = json.loads((L / "name-decisions.json").read_text())["decisions"]
    add = {p: json.loads((L / p / "name-decisions-additions.json").read_text())["decisions"] for p in NEWEST_FIRST}
    seq = [d for p in NEWEST_FIRST for d in add[p]] + dev if order == "newest_first" else dev + [d for p in reversed(NEWEST_FIRST) for d in add[p]]
    return [(re.compile(d["pattern"], re.I), d) for d in seq]


def decide(name, rs):
    for rx, d in rs:
        if rx.search(name or ""):
            return d["class"], d["basis"]
    return "unreviewed", "no rule matched; name not read by a labeller"


def flag(s, rs):
    street = s["street_name"]
    allc = [dict(c, kind=k) for k in ("assigned", "ambiguous") for c in s[k]]
    off = {key(c["name"]) for c in allc if c["source"] == "dohmh" and c["kind"] == "ambiguous"
           and c.get("street") and street_key(c["street"]) != street_key(street)}
    allc = [c for c in allc if not (c["kind"] == "ambiguous" and key(c["name"]) in off)]
    for c in allc:
        c["class"], c["basis"] = decide(c["name"], rs)
    hit = [c for c in allc if c["kind"] == "assigned" and c["class"] in ("independent", "unreviewed") and not c["stale"]]
    cafes = [c for c in allc if c["class"] != "not_cafe"]
    near = [c for c in cafes if c["distance_m"] <= ASSIGN_M]
    if hit:
        f, reviewed = "catalogue_cafe", any(c["class"] == "independent" for c in hit)
        reason = "assigned catalogue cafe: " + "; ".join(sorted({f"{c['name']} ({c['class']})" for c in hit}))
    elif near:
        f, reviewed = "catalogue_uncertain", False
        why = lambda c: ("chain" if c["class"] == "chain" else "needs review" if c["class"] == "review" else "stale" if c["stale"]
                         else "corner/competing/end zone" if c["kind"] == "ambiguous" else c["class"])
        reason = "; ".join(sorted({f"{c['name']} ({c['source']}, {c['distance_m']} m, {why(c)})" for c in near}))
    else:
        far = [c for c in cafes if c["distance_m"] > ASSIGN_M]
        f, reviewed = "no_catalogue_cafe", False
        reason = ("cafe 35-60 m away: " + "; ".join(sorted({c["name"] for c in far}))) if far else "no cafe candidate within 60 m"
    return f, reviewed, reason, allc


def main():
    cand = json.loads((L / "frame-flags/candidates.json").read_text())
    ref = json.loads((L / "test3-SEALED/candidates.json").read_text())["sources"]
    assert cand["pool"] == "frame" and cand["sources"] == ref, "catalogue files must be those used in labelling"
    sl = list(csv.DictReader(open(O / "shortlist.csv")))
    view = list(csv.DictReader(open(O / "shortlist-no-known-cafe.csv")))
    st = {r["stretch_id"]: r for r in sl}
    per = {s["stretch_id"]: s for s in cand["stretches"]}
    assert set(per) == set(st) and len(st) == 9463
    new, old = rules("newest_first"), rules("development_first")
    out, cls_new, cls_old, flag_diff = {}, {}, {}, 0
    for sid, s in per.items():
        f, rv, why, allc = flag(s, new)
        out[sid] = (f, rv, why, allc)
        f2 = flag(s, old)
        if st[sid]["label_status"] in SCOPE:
            flag_diff += f2[0] != f
            for c, c2 in zip(allc, f2[3]):
                cls_new[(c["source"], c["id"])], cls_old[(c["source"], c["id"])] = c["class"], c2["class"]
    scope = [r for r in sl if r["label_status"] in SCOPE]
    with open(O / "catalogue-flags.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["stretch_id", "rank", "label_status", "in_training", "flag", "reviewed_name", "candidates", "reason"])
        for r in scope:
            f, rv, why, allc = out[r["stretch_id"]]
            w.writerow([r["stretch_id"], r["rank"], r["label_status"], r["in_training"], f, int(rv),
                        "; ".join(f"{c['name']} ({c['source']}, {c['kind']}, {c['class']})" for c in allc), why])
    keep = ["source", "id", "name", "kind", "distance_m", "stale", "class", "basis"]
    (O / "catalogue-candidates.json").write_text(json.dumps({"stretches": [
        {"stretch_id": r["stretch_id"], "candidates": [{k: c[k] for k in keep} for c in out[r["stretch_id"]][3]]} for r in scope]}, indent=1) + "\n")
    drop = lambda r: r["label_status"] in SCOPE and out[r["stretch_id"]][0] != "no_catalogue_cafe"
    opened = [r for r in view if not drop(r)]
    with open(O / "shortlist-open-candidates.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(view[0].keys())); w.writeheader(); w.writerows(opened)
    vflag = lambda r: out[r["stretch_id"]][0] if r["label_status"] in SCOPE else r["label_status"]
    cnt = lambda rows: dict(Counter(vflag(r) for r in rows))
    mapping = {r["stretch_id"]: r["label_status"] for r in csv.DictReader(open(D / "proposed-experiment.csv"))}
    xt = lambda rows, a, b: dict(sorted(Counter(f"{a(r)} | {b(r)}" for r in rows).items()))
    lab = [r for r in sl if r["label_status"] in ("cafe", "no cafe", "unknown")]
    summary = {
        "scope": {"n": len(scope), "by_label_status": dict(Counter(r["label_status"] for r in scope)),
                  "flags": cnt(scope), "flags_by_label_status": xt(scope, lambda r: r["label_status"], vflag),
                  "catalogue_cafe_reviewed_name": sum(out[r["stretch_id"]][1] for r in scope),
                  "top10": cnt([r for r in scope if r["top10"] == "1"]), "top20": cnt([r for r in scope if r["top20"] == "1"])},
        "no_known_cafe_view": {"n": len(view), "top50": cnt(view[:50]), "top100": cnt(view[:100]), "top946": cnt(view[:946])},
        "open_candidates": {"n": len(opened), "in_training": sum(r["in_training"] == "1" for r in opened),
                            "top946_in_training": sum(r["in_training"] == "1" for r in opened[:946]),
                            "top946_label_status": dict(Counter(r["label_status"] for r in opened[:946])),
                            "in_full_top10": sum(r["top10"] == "1" for r in opened), "in_full_top20": sum(r["top20"] == "1" for r in opened)},
        "rule_order_check": {"candidates_in_scope": len(cls_new),
                             "candidates_class_differs_development_first": sum(cls_new[k] != cls_old[k] for k in cls_new),
                             "scope_stretches_flag_differs_development_first": flag_diff},
        "candidate_classes_in_scope": dict(Counter(cls_new.values())),
        "crosstab_older_mapping_scope": xt(scope, lambda r: mapping.get(r["stretch_id"], "not in mapping"), vflag),
        "crosstab_labelled_frame": xt(lab, lambda r: r["label_status"], lambda r: out[r["stretch_id"]][0]),
        "inputs": {"candidates.json": sha(L / "frame-flags/candidates.json"), "shortlist.csv": sha(O / "shortlist.csv"),
                   "shortlist-no-known-cafe.csv": sha(O / "shortlist-no-known-cafe.csv"), "proposed-experiment.csv": sha(D / "proposed-experiment.csv"),
                   "name-decisions.json": sha(L / "name-decisions.json"),
                   **{f"{p}/name-decisions-additions.json": sha(L / p / "name-decisions-additions.json") for p in NEWEST_FIRST}},
        "catalogue_sources": cand["sources"], "candidates_script_sha256": cand["script_sha256"],
        "outputs": {p: sha(O / p) for p in ("catalogue-flags.csv", "catalogue-candidates.json", "shortlist-open-candidates.csv")},
        "script_sha256": sha(__file__)}
    (O / "catalogue-flags-summary.json").write_text(json.dumps(summary, indent=1) + "\n")
    print(json.dumps({k: v for k, v in summary.items() if k not in ("inputs", "outputs", "catalogue_sources")}, indent=1))


if __name__ == "__main__":
    main()
