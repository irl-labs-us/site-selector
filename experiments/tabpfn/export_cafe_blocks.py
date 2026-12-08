"""SS-BK-17 data export: one static file for the prototype's Blocks tab, ranked by the café model.

For each of the 9,463 commercial block faces in the Phase 10 frame (districts 301-318):
- identity: stretch_id, street and cross streets, community district, centreline (WGS84, 5 decimals);
- ranking: score, rank among the 9,463, band (1 = top 10%, 2 = next 10%, 0 = the rest). Score rule accepted by
  Angela on December 8, 2026: the 2,756 training stretches take their Phase 10 out-of-fold score (TabPFN session
  089e28); the other 6,707 keep the refit's score (shortlist.csv). Ranks are recomputed on the combined scores;
- café status: verified label (café / no café) or the catalogue flag (listed / unclear / none), with the catalogue
  cafés behind it (name, source, assignment kind, class, stale, latest DOHMH inspection);
- the 14 model inputs and each input's percentile among the 9,463;
- slider support: the Phase 13 L-log regression fitted on all 2,756 stretches, as per-group contributions to its
  linear score, so the browser can nudge the model's logit by sum_g (w_g - 1) * c_g (1x everywhere = the model).
No model API calls; nothing is downloaded. Usage: export_cafe_blocks.py <output .js path>."""
import csv, glob, hashlib, json, math, os, sys
from datetime import date
from pathlib import Path
import numpy as np

csv.field_size_limit(sys.maxsize)
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import benchmark_logistic as bl  # noqa: E402  (Phase 13 L-log pipeline and column order)
import flag_shortlist_catalogue as fsc  # noqa: E402  (catalogue flag rules, newest first)

D = HERE / "dataset/cafe-presence"; SL = D / "shortlist-v1"
AUTOFIT_HOME = os.path.expanduser(os.environ.get("AUTOFIT_HOME", "~/.autofit"))
OOF_SESSION = "089e28"
GROUPS = {"restaurants_bakeries": ["restaurants400m", "bakeries400m", "restaurantsOnStretch", "bakeriesOnStretch"],
          "income": ["incomeMedianD5", "incomeShare100kD5"],
          "foot_traffic": ["weekdayTrafficContext", "weekendTrafficContext"],
          "density_access": ["householdDensityContext", "jobsDensityContext", "destinationsDensityContext", "transitWalkMinutesContext"],
          "retail": ["retailProperties400m"]}
FIXED = ["length_m"]
STATUS = {"cafe": "cafe", "no cafe": "no_cafe"}
FLAG = {"catalogue_cafe": "listed", "catalogue_uncertain": "unclear", "no_catalogue_cafe": "none"}
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def num(v):
    return None if v in ("", None) else float(v)


def pct_rank(x):
    """Average-rank percentile (0-100) among non-missing values; missing stays None."""
    ok = ~np.isnan(x); v = x[ok]; order = np.argsort(v, kind="stable"); r = np.empty(len(v)); r[order] = np.arange(len(v))
    s = v[order]; i = 0
    while i < len(s):
        j = i
        while j + 1 < len(s) and s[j + 1] == s[i]:
            j += 1
        r[order[i:j + 1]] = (i + j) / 2; i = j + 1
    out = [None] * len(x); idx = np.flatnonzero(ok)
    for k, p in zip(idx, 100 * r / max(1, len(v) - 1)):
        out[k] = int(round(p))
    return out


def main():
    out_path = Path(sys.argv[1]).resolve()
    rec = json.loads((SL / "shortlist-inputs.json").read_text())["hashes"]
    for f in ("shortlist_train_ADB2.csv", "shortlist-train-map.csv", "shortlist_frame_ADB2.csv", "shortlist-frame-map.csv"):
        assert sha(SL / f) == rec[f], f
    sl = list(csv.DictReader(open(SL / "shortlist.csv")))
    by = {r["stretch_id"]: r for r in sl}
    assert len(by) == 9463
    # scores: out-of-fold for training stretches, refit otherwise
    tm = list(csv.DictReader(open(SL / "shortlist-train-map.csv")))
    d = glob.glob(f"{AUTOFIT_HOME}/sessions/{OOF_SESSION}/work/experiments_*/001_baseline"); assert len(d) == 1, d
    idx = np.load(d[0] + "/oof_indices.npy"); pr = np.load(d[0] + "/oof_probas.npy")[0]
    oof = np.full(len(tm), np.nan); oof[idx] = pr[:, 1]; assert not np.isnan(oof).any()
    oof_by = {m["stretch_id"]: float(p) for m, p in zip(tm, oof)}
    assert set(oof_by) == {s for s, r in by.items() if r["in_training"] == "1"}
    ids = sorted(by)
    score = np.array([oof_by.get(s, float(by[s]["score"])) for s in ids])
    order = np.argsort(-score, kind="stable"); rank = np.empty(len(ids), int); rank[order] = np.arange(1, len(ids) + 1)
    k10, k20 = round(0.1 * len(ids)), round(0.2 * len(ids))
    band = np.where(rank <= k10, 1, np.where(rank <= k20, 2, 0))
    old_rank = np.array([int(by[s]["rank"]) for s in ids])
    # regression for the sliders: L-log fitted on all 2,756 training stretches (Phase 13 pipeline)
    cols, X, (y, _) = bl.read(SL / "shortlist_train_ADB2.csv")
    fit = bl.models(cols)["Logistic L-log"]().fit(X, y)
    fm = [r["stretch_id"] for r in csv.DictReader(open(SL / "shortlist-frame-map.csv"))]
    fcols, XF, _ = bl.read(SL / "shortlist_frame_ADB2.csv", labelled=False)
    assert fcols == cols and len(fm) == len(XF)
    Z = fit[:-1].transform(XF); beta = fit[-1].coef_[0]; b0 = float(fit[-1].intercept_[0])
    contrib = Z * beta
    assert np.allclose(contrib.sum(1) + b0, fit.decision_function(XF))
    grp = {g: [cols.index(c) for c in cs] for g, cs in GROUPS.items()}
    assert sorted([i for v in grp.values() for i in v] + [cols.index(c) for c in FIXED]) == list(range(len(cols)))
    gc = {s: [round(float(contrib[k, grp[g]].sum()), 4) for g in GROUPS] for k, s in enumerate(fm)}
    xf = {s: XF[k] for k, s in enumerate(fm)}
    # frame inputs must equal shortlist.csv's
    for s in ids[:: 97]:
        assert all((math.isnan(a) and by[s][c] == "") or abs(a - float(by[s][c])) < 1e-6 for a, c in zip(xf[s], cols)), s
    pcts = {c: pct_rank(np.array([xf[s][j] for s in ids])) for j, c in enumerate(cols)}
    # café status and catalogue cafés
    cand = json.loads((D / "sample-expansion-v1/labelling-v1/frame-flags/candidates.json").read_text())
    rs = fsc.rules("newest_first")
    cand_by = {c["stretch_id"]: c for c in cand["stretches"]}
    flags_csv = {r["stretch_id"]: r["flag"] for r in csv.DictReader(open(SL / "catalogue-flags.csv"))}
    geo = {f["properties"]["stretch_id"]: f["geometry"]["coordinates"] for f in json.loads((D / "street-stretches.geojson").read_text())["features"]}
    rows, cnt = [], {}
    for k, s in enumerate(ids):
        r = by[s]
        f, _, _, allc = fsc.flag(cand_by[s], rs)
        if r["label_status"] in STATUS:
            st = STATUS[r["label_status"]]
            # a café label settles its assigned candidates: the frame rules may still class those names "unreviewed"
            # (never read frame-wide) or "review" (type unclear from the name alone), but the labelling resolved them
            cafes = [c for c in allc if c["kind"] == "assigned" and c["class"] in ("independent", "unreviewed", "review")] if st == "cafe" else []
        else:
            assert flags_csv[s] == f, s
            st = FLAG[f]
            cafes = [c for c in allc if c["class"] != "not_cafe" and (st != "none")]
        cnt[st] = cnt.get(st, 0) + 1
        rows.append([s, r["street_name"], json.loads(r["from_cross_streets"] or "[]"), json.loads(r["to_cross_streets"] or "[]"),
                     int(r["cd"]), int(rank[k]), int(band[k]), round(float(score[k]), 5), st,
                     [[c["name"], c["source"], c["kind"], c["class"], int(bool(c["stale"])),
                       (c.get("detail") or {}).get("latest_inspection")] for c in cafes],
                     [[round(a, 5), round(b, 5)] for a, b in geo[s]],
                     [None if math.isnan(v) else round(float(v), 2) for v in xf[s]],
                     [pcts[c][k] for c in cols], gc[s]])
    meta = {"generated": date.today().isoformat(), "mission": "SS-BK-17", "n": len(rows), "k10": k10, "k20": k20,
            "score_rule": "out-of-fold (session 089e28) for the 2,756 training stretches; refit for the other 6,707",
            "model": "TabPFN ADB2 (CAFE_AUTOFIT_VALIDATION_PLAN.md Phases 10-13)",
            "wording": "Looks like a café street: resemblance to blocks with an independent café, not a forecast of how a new café would do",
            "inputs": cols, "groups": list(GROUPS), "group_inputs": GROUPS, "fixed_inputs": FIXED,
            "slider_rule": "adjusted logit = logit(score) + sum over groups of (weight - 1) * groupContribution; weight 1 = the model",
            "regression": {"intercept": round(b0, 6), "coef_per_sd": {c: round(float(b), 6) for c, b in zip(cols, beta)},
                           "log1p": bl.LOG, "fit": "Phase 13 Logistic L-log on all 2,756 training stretches"},
            "status_counts": cnt,
            "row_fields": ["stretch_id", "street", "from", "to", "cd", "rank", "band", "score", "status", "cafes", "line",
                           "inputs", "percentiles", "group_contributions"],
            "cafe_fields": ["name", "source", "kind", "class", "stale", "latest_inspection"],
            "sources": "Overture places and NYC DOHMH inspections; see prototype/licenses/"}
    out_path.write_text("// Café model ranking for Blocks (SS-BK-17). Generated by experiments/tabpfn/export_cafe_blocks.py; do not edit.\n"
                        "const cafeBlocks=" + json.dumps({"meta": meta, "rows": rows}, ensure_ascii=False, separators=(",", ":")) + ";\n")
    changed = int((rank != old_rank).sum())
    top10_old = {s for s in ids if by[s]["top10"] == "1"}; top10_new = {s for k, s in enumerate(ids) if band[k] == 1}
    report = {"output": str(out_path.name), "output_sha256": sha(out_path), "bytes": out_path.stat().st_size, "n": len(rows),
              "status_counts": cnt, "training_with_oof_score": len(oof_by),
              "rank_changed_vs_shortlist": changed, "top10_membership_changed": len(top10_old ^ top10_new) // 2,
              "top10_training_old": sum(by[s]["in_training"] == "1" for s in top10_old),
              "top10_training_new": sum(by[s]["in_training"] == "1" for s in top10_new),
              "top10_cafe_labelled_old": sum(by[s]["label_status"] == "cafe" for s in top10_old),
              "top10_cafe_labelled_new": sum(by[s]["label_status"] == "cafe" for s in top10_new),
              "income_missing": int(sum(math.isnan(xf[s][cols.index("incomeMedianD5")]) for s in ids)),
              "script_sha256": sha(__file__), "inputs": {**rec, "shortlist.csv": sha(SL / "shortlist.csv"),
                                                         "catalogue-flags.csv": sha(SL / "catalogue-flags.csv")}}
    (SL / "cafe-blocks-export.json").write_text(json.dumps(report, indent=1) + "\n")
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()
