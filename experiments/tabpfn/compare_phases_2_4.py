"""Reproduce the Phase 2 (set C), Phase 3, 3b and 4 comparisons from the saved per-case out-of-fold
probabilities, on two evaluation sets:
  development: every non-café-based case, including the 15 original hand-picked cases;
  drawn:       only the cases drawn at random from the frame (origin expansion or round2).
Paired case bootstrap: numpy default_rng(0), 5000 resamples, resampling cases within the evaluation set.
Prior correction (King and Zeng 2001): corrected odds = odds(p) * [pi_e/(1-pi_e)] / [pi_t/(1-pi_t)] per test
fold, where pi_t is the positive share of all training rows and pi_e that of the evaluation set's training rows.
Reads uncommitted outputs under dataset/cafe-presence/ and writes comparisons-v2.json there. No model calls.
"""
import csv, json, sys
from pathlib import Path
import numpy as np
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score

HERE = Path(__file__).resolve().parent
D = HERE / "dataset/cafe-presence"
B_N, SEED = 5000, 0


def metrics(y, p):
    return {"n": int(len(y)), "positives": int(y.sum()), "brier": float(brier_score_loss(y, p)),
            "log_loss": float(log_loss(y, np.column_stack([1 - p, p]), labels=[0, 1])),
            "roc_auc": float(roc_auc_score(y, p)), "mean_p_pos": float(p[y == 1].mean()), "mean_p_neg": float(p[y == 0].mean())}


def paired(y, f, a, b, boots):
    e = (a - y) ** 2 - (b - y) ** 2
    bs = [e[i].mean() for i in boots]
    folds = sorted(set(f.tolist()))
    return {"brier_diff": float(e.mean()), "lo": float(np.percentile(bs, 2.5)), "hi": float(np.percentile(bs, 97.5)),
            "folds_first_better": int(sum(e[f == k].mean() < 0 for k in folds)), "folds_scored": len(folds)}


def evaluate(name, y, f, P, pairs, mask):
    rng = np.random.default_rng(SEED)
    idx = np.where(mask)[0]
    boots = [rng.choice(len(idx), len(idx)) for _ in range(B_N)]
    yy, ff = y[idx], f[idx]
    out = {"models": {k: metrics(yy, v[idx]) for k, v in P.items()},
           "comparisons": {f"{a} minus {b}": paired(yy, ff, P[a][idx], P[b][idx], boots) for a, b in pairs}}
    return out


def prior_correct(p, y, f, train_eval_mask):
    q = np.full(len(p), np.nan)
    for k in sorted(set(f.tolist())):
        tr = f != k
        pe, pt = y[tr & train_eval_mask].mean(), y[tr].mean()
        o = p[f == k] / (1 - p[f == k]) * (pe / (1 - pe)) / (pt / (1 - pt))
        q[f == k] = o / (1 + o)
    return q


def main():
    res = {"bootstrap": {"rng": "numpy.default_rng(0)", "resamples": B_N, "unit": "case within evaluation set"}}
    # Phase 2: 110 cases, sets A/B/C
    c2 = json.loads((D / "phase2-expanded-v1/comparison.json").read_text())
    pc2 = c2["per_case"]
    prep2 = json.loads((D / "phase2-expanded-v1/phase2-prep.json").read_text())["per_case"]
    lc = json.loads((D / "phase2-expanded-v1/logistic-setC.json").read_text())["per_case"]
    y2, f2 = np.array(pc2["label"]), np.array(pc2["fold"])
    drawn2 = np.array([o != "existing" for o in pc2["origin"]])
    P2 = {"TabPFN A": np.array(pc2["tabpfn_setA"]), "TabPFN B": np.array(pc2["tabpfn_setB"]), "TabPFN C": np.array(pc2["tabpfn_setC"]),
          "logistic A": np.array(prep2["logistic_setA"]), "logistic B": np.array(prep2["logistic_setB"]), "logistic C": np.array(lc),
          "prevalence": np.array(prep2["prevalence"])}
    pairs2 = [("TabPFN B", "TabPFN A"), ("TabPFN C", "TabPFN A"), ("TabPFN C", "TabPFN B"), ("TabPFN A", "prevalence"), ("TabPFN A", "logistic A")]
    res["phase2"] = {}
    for s, m in (("development_110", np.ones(len(y2), bool)), ("drawn_95", drawn2)):
        prev = np.zeros(len(y2))  # training share of this evaluation set's rows, as in Phases 3/4
        for k in sorted(set(f2.tolist())):
            prev[f2 == k] = y2[m & (f2 != k)].mean()
        res["phase2"][s] = evaluate(s, y2, f2, dict(P2, prevalence=prev), pairs2, m)
    # Phase 3 / 3b
    prep3 = json.loads((D / "phase3-round2-v1/phase3-prep.json").read_text())
    c3 = json.loads((D / "phase3-round2-v1/comparison.json").read_text())
    rm = {r["stretch_id"]: r for r in csv.DictReader(open(D / "phase3-round2-v1/row-map.csv"))}
    ids = c3["stretch_id"]
    y3, f3 = np.array(c3["label"]), np.array(c3["fold"])
    dev = np.array([rm[s]["sample"] == "random" for s in ids])
    drawn = dev & np.array([rm[s]["origin"] != "existing" for s in ids])
    P3 = {k: np.array([np.nan if v is None else v for v in c3["per_case"][k]]) for k in
          ("TabPFN A_without", "TabPFN A_with", "TabPFN C_without", "TabPFN C_with", "logistic_setA_without_cafe",
           "logistic_setA_with_cafe", "logistic_setC_without_cafe", "logistic_setC_with_cafe")}
    # prevalence baseline recomputed per evaluation set (training share of that set's rows)
    for s, m in (("development_240", dev), ("drawn_225", drawn)):
        prev = np.zeros(len(y3))
        for k in range(1, 11):
            prev[f3 == k] = y3[m & (f3 != k)].mean()
        P = dict(P3, prevalence=prev)
        for w in ("TabPFN A_with", "TabPFN C_with", "logistic_setA_with_cafe", "logistic_setC_with_cafe"):
            P[w + " corrected"] = prior_correct(P3[w], y3, f3, m)
        pairs3 = [("TabPFN A_with", "TabPFN A_without"), ("TabPFN C_with", "TabPFN C_without"), ("TabPFN C_without", "TabPFN A_without"),
                  ("TabPFN C_with", "TabPFN A_with"), ("TabPFN A_without", "prevalence"), ("TabPFN A_without", "logistic_setA_without_cafe"),
                  ("TabPFN A_with corrected", "TabPFN A_without"), ("TabPFN C_with corrected", "TabPFN C_without"),
                  ("logistic_setA_with_cafe corrected", "logistic_setA_without_cafe"), ("logistic_setC_with_cafe corrected", "logistic_setC_without_cafe")]
        res.setdefault("phase3", {})[s] = evaluate(s, y3, f3, P, pairs3, m)
        res["phase3"][s]["training_share_cafe_included"] = float(y3.mean())
        res["phase3"][s]["training_share_eval_set"] = float(y3[m].mean())
    # Phase 4
    c4 = json.loads((D / "phase4-income-v1/comparison.json").read_text())["per_case"]
    pos3 = {s: i for i, s in enumerate(ids)}
    y4, f4 = np.array(c4["label"]), np.array(c4["fold"])
    drawn4 = np.array([rm[s]["origin"] != "existing" for s in c4["stretch_id"]])
    for s, m in (("development_240", np.ones(len(y4), bool)), ("drawn_225", drawn4)):
        prev = np.zeros(len(y4))
        for k in range(1, 11):
            prev[f4 == k] = y4[m & (f4 != k)].mean()
        P4 = {k: np.array(c4[k]) for k in ("TabPFN AI", "TabPFN A_without", "logistic AI", "logistic A_without")}
        P4["prevalence"] = prev
        c4b = D / "income-d5-v1/comparison.json"  # Phase 4b: income per D5 (pooled B19001 bins)
        if c4b.exists():
            pb = json.loads(c4b.read_text())["per_case"]
            assert pb["stretch_id"] == c4["stretch_id"]
            P4["TabPFN AD"], P4["logistic AD"] = np.array(pb["TabPFN AD"]), np.array(pb["logistic AD"])
        pairs4 = [("TabPFN AI", "TabPFN A_without"), ("logistic AI", "logistic A_without"), ("TabPFN AI", "prevalence"), ("TabPFN AI", "logistic AI")]
        if "TabPFN AD" in P4:
            pairs4 += [("TabPFN AD", "TabPFN A_without"), ("TabPFN AD", "prevalence"), ("TabPFN AD", "TabPFN AI"), ("logistic AD", "logistic A_without"), ("TabPFN AD", "logistic AD")]
        res.setdefault("phase4", {})[s] = evaluate(s, y4, f4, P4, pairs4, m)
    (D / "comparisons-v2.json").write_text(json.dumps(res, indent=1) + "\n")
    for ph in ("phase2", "phase3", "phase4"):
        for s, r in res[ph].items():
            print(f"== {ph} {s}")
            for k, v in r["models"].items():
                print(f"  {k:38} n={v['n']} pos={v['positives']} Brier {v['brier']:.4f} AUC {v['roc_auc']:.3f}")
            for k, v in r["comparisons"].items():
                print(f"  {k:58} {v['brier_diff']:+.4f} [{v['lo']:+.4f}, {v['hi']:+.4f}] folds {v['folds_first_better']}/{v['folds_scored']}")


if __name__ == "__main__":
    main()
