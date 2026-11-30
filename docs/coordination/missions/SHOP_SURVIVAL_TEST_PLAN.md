# Shop survival tests — execution plan for Angela’s review

**Status: Phase 1 source audit completed; independent review and Gate A acceptance pending. Later phases remain gated.**

This plan uses the lightweight mission format under Strategy v1.0. Angela requested a plan, team assignments and open questions before implementation. Planning agents have reviewed work packages only: no new datasets, model fitting, fieldwork, outreach or product changes were performed. Angela subsequently approved the sequence and 30-location Phase 1 cap in this Build chat. That approval activates only the bounded public-source feasibility phase below.

## Outcome and non-goals

**Objective:** determine whether public, temporally eligible evidence can improve prediction of a Brooklyn independent coffee business continuing at its original premises through 36 months after opening.

**Accepted decisions — Angela, current Build-chat replies:**

- Primary endpoint: **36-month location survival**; profitability remains a different outcome.
- Public sources first, with optional owner validation later.
- Lean pilot, free sources, no spending, then a review gate.
- Relocation before month 36 ends survival at the original location; report it separately from permanent business closure.
- Include independent coffee counters and coffee-led bakery cafés, with distinct format labels, alongside standalone cafés.

**Priority rationale:** the previous administrative-persistence study did not improve on its baseline and revealed operating-status errors. Better labels and temporally valid features are prerequisites to a useful prediction model; more weights cannot repair those failures.

**Non-goals:** change the current composite, claim profitability prediction, launch a probability score, collect owner financial information, contact owners, buy data or expand beyond Brooklyn. No new design tool, UI or hosting destination is proposed. Existing scoring changes and PRs remain separate.

## Team and assignments

Assignments below are made for planning; their execution activates only after Angela approves the relevant phase. Each implementation writer will use its own worktree and single-use branch, with one writer per file scope.

| Role | Assigned agent / owner | Responsibility and handoff |
|---|---|---|
| Study lead and coordinator | Main agent (`/root`) | Maintain protocol, scope, decision log and evidence register; integrate findings; present gates to Angela. Own final synthesis, not independent approval. |
| Outcomes and data-quality lead | `/root/success_outcome_plan` | Opening frame, unit/business identity, dated outcome evidence, unknown cases, adjudication rules and coverage/bias report. Hand off the candidate/outcome schema and feasibility findings. |
| Validation and modeling lead | `/root/success_validation_plan` | Feature-time rules, sample/precision assessment, fixed comparisons and holdouts, baseline models, metrics and ablations. No fitting in the initial pilot. |
| Demand and business-context lead | `/root/success_field_plan` | Historical demand, competitor formats, operator/shop format and source-availability audit. Outline conditional field/owner protocols without executing them. |
| Independent assurance | Fresh read-only reviewer at each gate; assigned when an authoring slot is free | Audit labels without model scores; critique frozen protocol; later reproduce held-out results and check leakage. Must not review its own authored analysis. |
| Accountable human and acceptance owner | Angela Orthmeyer | Approve plan/phases, evidence quality, outcome interpretation, any later participation or spending, and all product/merge decisions. |

Three specialist agents plus the coordinator fit the available four execution slots. Independent review runs after a slot is released; it is not assigned to an author of the artifact being reviewed.

## Phase 1 — bounded public-source feasibility pilot

**Approved Phase 1 authorization:** source discovery, a maximum of 30 candidate-location audits, feature-availability assessment, protocol draft and independent review. No model training or product changes.

1. **Freeze definitions and dates.** Define coffee-led eligibility, business/unit identity, opening-date intervals, permanent versus temporary closure and ownership/name continuity. Freeze an evidence date; only opening cohorts with a complete 36-month follow-up window are eligible. The proposed prediction moment is opening, not today.
2. **Construct a candidate opening frame.** Seek dated public opening sources, including shops that subsequently disappeared. Inspection permits can locate candidates but cannot establish opening dates or trading status alone. Document frame coverage before sampling; do not start from today’s café list or a handpicked set of famous successes/failures.
3. **Audit up to 30 candidates.** Sample by opening period and neighborhood, without using known outcomes to select cases. Record formats. Aim to test whether more than one opening period is supportable, including a later period that could eventually supply an untouched test cohort. The audit is a source/workload test, not a powered survival study.
4. **Adjudicate outcomes conservatively.** Keep operating through month 36, permanently closed before month 36, relocated, identity/replacement ambiguity and unresolved as separate categories. Preserve source links, dates, minimal supporting excerpts, unit identity, contradictions and opening/closure bounds. A current listing or absent inspection is insufficient. If a date interval crosses the 36-month boundary, retain the ambiguity rather than force a label.
5. **Audit prediction-time features.** For each signal, record its reference date, publication/availability date, geography and missingness. Current traffic, rent, competition and later reviews cannot be used as opening-time predictors of historical survival. A historical reconstruction using later-published data is a separately labeled research exercise, not evidence of deployable forecasting accuracy.
6. **Independent review and Gate A.** Blind the outcome reviewer to model scores and predictor values. Report label disagreement, survivor/closure/relocation/unknown counts, verification effort, selection bias and feature availability by period, neighborhood and format.

**Deliverables:** 30-case audit ledger or documented source failure; source/feature availability matrix; label protocol and decision log; proposed modeling sample and uncertainty/precision assessment; a test-now/conditional/unsupported decision for each test; a scoped and costed next-phase recommendation.

**Gate A — Angela review:** accept or reject the evidence quality and decide whether to scale the cohort and authorize modeling. There is no automatic pass from a coverage percentage or a mechanically valid record. If opening dates, vanished businesses or historical features cannot be verified fairly, recommend a prospective study or a narrower claim rather than manufacture survival labels.

## The five tests and dependencies

| Test | Proposed execution after Gate A | What the lean pilot must establish | Defer/stop condition |
|---|---|---|---|
| **1. Verified 36-month location survival** | Expand the defined opening cohort; code confirmed original-location exits with relocation retained separately. Evaluate verified survival, not permit persistence. | Credible opening frame, same-unit identity, bounded opening dates and evidence at/through the horizon for both continuing and exited shops. | Unknowns or selected coverage prevent a defensible population claim; report unresolved cases and bias. |
| **2. Demand matched to hours/frontage** | Add historically available operating-hour and entrance/catchment-relevant demand features to a simple baseline. Distinguish observed counts from modeled proxies. | Dates and spatial scope support prediction at opening; later-published NYCWalks inputs cannot silently become a historical opening-time forecast. | If only current observations exist, draft a separate prospective measurement pilot. New counts require future 36-month outcomes and cannot validate past survival now. |
| **3. Demand relative to costs** | Separately proposed owner-held feasibility study; public historical asking rent, if available, is a proxy and not proof of actual occupancy cost or margin. | Inventory necessary evidence and draft a consent/retention protocol; synthetic examples may illustrate the method. | No real owner financial inputs or derived feasibility categories enter the dataset under the existing pilot boundary. Owner participation and any revised data protocol need separate approval. |
| **4. Competition curve and format** | Compare a simple count with one prespecified low-complexity curved relationship and format-matched counts. Use a fixed catchment; inspect limited radius sensitivity without choosing the best test result. | Dated competitor inventory and consistent distinctions among independent cafés, chains, bakery cafés and other substitutes. | Historical coverage is too selective or absent; do not substitute current competitor counts. |
| **5. Operator and shop format** | Add public prior operating experience, multi-location status, hours, seating/takeaway and food format. Attempt within-operator comparisons only if enough operators/locations exist. | Dated business facts available at opening, usable format coding and enough independent groups. Avoid personal characteristics. | Too few operators/locations or unreliable historical facts; report unsupported comparisons, not a causal operator effect. |

Tests 2, 4 and 5 are incremental signal tests against the verified outcome in test 1. Test 3 remains a conditional, separate study under the current financial-data rules. None is promised to improve prediction.

## Phase 2 — expanded cohort and frozen validation protocol

Requires a separate Gate A decision, using actual feasibility findings to set workload and model complexity.

- Expand the cohort from the defined frame, preserving selection probabilities if sampling. Account for correlated shops/brands and unresolved outcomes; disclose verification bias and uncertainty bounds. Do not treat unverified status as random censoring or automatically delete it.
- Select the minimum useful improvement and needed precision before fitting, based on intended decisions and attainable confirmed events. The 30-case pilot is not a claim of adequate modeling sample size.
- Freeze primary outcome, features, transformations, model candidates, exclusions, comparison metrics and holdouts before accessing test results. Limit model complexity to the data available; avoid broad weight/algorithm searches.
- Reserve later openings as the primary untouched test. Use brand and neighborhood exclusions within earlier cohorts for development; separately assess generalization to unseen brands/operators and neighborhoods where counts permit. If purging leaves too little evidence, report inconclusive performance instead of weakening the split silently.
- Keep COVID-era conditions/opening periods explicit. Do not pool materially different periods without checking whether the result depends on them.

**Gate B:** Angela accepts the expanded cohort, attainable precision and frozen protocol before modeling. An independent reviewer audits temporal eligibility and splits. No user-facing model change is authorized by this gate.

## Phase 3 — controlled analysis and independent validation

Requires Gate B approval.

- Baselines: training-only survival prevalence, then a small opening-period/shop-format model.
- Add each supported signal family separately, then one limited combined model. Remove each family in turn; test income explicitly because its new 20% preference weight has not been survival-validated.
- The current composite is a preference score, not a probability. Compare it only when historically eligible inputs exist; any conversion to probabilities must be trained using training data alone. Otherwise report that an honest historical comparison is unavailable.
- Primary metric: held-out Brier score with a paired uncertainty estimate that respects available brand/neighborhood clustering. Supporting metrics: overall calibration, discrimination and practical shortlist performance; avoid precise subgroup claims with tiny samples.
- Advance only with a meaningful, reasonably precise benefit on the untouched later cohort and usable calibration, without one brand/neighborhood explaining the result. Wide intervals mean inconclusive; a precise null/worse result means reject the tested addition. Do not optimize repeatedly on the final test.
- Deliver held-out predictions, source/feature dates, baseline comparisons, coefficients, ablations, uncertainty and remaining exclusions. A fresh independent reviewer reproduces metrics and audits leakage.

**Gate C:** Angela reviews predictive evidence. Any later product integration, probability display or default-score change needs its own accepted scope and review. A negative/inconclusive result is a valid completed research outcome.

## Human authority, resources and stop limits

- **Current funded phase:** public-source Phase 1 feasibility, approved by Angela’s message: “Okay, I approve the sequence and the 30 location first phase cap.”
- **Approved initial execution bound:** one candidate-frame search, up to 30 location audits, one feature-source audit, one protocol draft and one independent review; free sources, no purchases or external communication. No hours/days were authorized; this is a scope cap, not a completion-time promise.
- **Per-blocker cap:** two materially distinct attempts. Stop the affected work package and preserve the failure evidence rather than change the claim.
- **Checkpoints:** report at roughly half the audit; freeze additions at roughly 75%; at 90% finish only the already authorized verification and handoff. No automatic expansion beyond 30 cases or into model fitting.
- **Privacy:** public business facts only; no owner worksheets, financial inputs, identifying pedestrian imagery or unnecessary contact data. Existing Long Shadow boundaries remain controlling.
- **Risk:** initial read-only public-source feasibility is low risk; later evidence/model recommendations remain subject to human acceptance. Repository publication follows exact-head independent-review and readiness checks; agents never merge or mark ready.

## Handoff and completion

Deliver the Phase 1 audit, availability matrix, protocol and recommendation in the existing repository research/evidence format. Angela decides whether the study is feasible and which supported tests to fund next. Source failure, insufficient historical data or biased outcomes can complete Phase 1 with a stop/defer recommendation.

**Approval recorded:** Angela approved the sequence and the 30-case Phase 1 cap. All five substantive choices asked so far are recorded above. No further information is required to review this plan; unexpected source/access or participation needs will be returned at the next gate. Approval of the initial plan does not authorize later phases automatically.


## Execution record — November 29, 2026 (New York)

- Source/status: Angela / accepted — sequence and 30-location Phase 1 cap approved in Build chat. No approval for cohort expansion, model fitting, outreach, spending, financial-data collection or product changes.
- Root is the sole repository writer, on `codex/shop-survival-feasibility`, based on fetched staging `9013f952294f5f515b9c49a0ddaf40c555957321`. Existing PR38 scoring changes are separate; no overlapping files will be edited. Specialist agents perform read-only research and return evidence to root, so they do not share writer state.
- Authorized phase evidence paths: this mission; `docs/research/SHOP_SURVIVAL_FEASIBILITY.md`; `docs/research/data/shop-survival/**`; `docs/coordination/evidence/shop-survival/**`; and `scripts/shop_survival/**` plus a focused `scripts/tests/test_shop_survival.py` if needed for consequential cohort/interval checks. No governance/configuration/runtime files.
- Frozen research cutoff: 2026-11-29 America/New_York. Opening-frame collection precedes outcome queries; the selected IDs and source register will be frozen before case auditing. Only publicly supported facts are retained.


### Phase 1 handoff record

The outcome lead enumerated27 outcome-blind candidates from13 historical opening-news pages (13reported2017–19;14reported2020–22), explicitly not an exhaustive or random opening cohort. Root froze `opening-frame.json` at2026-11-30T01:32:28.689320Z before outcome queries, SHA256 `654606fad4e4cc7e0fc2eb8a9ed41c51644c533825b8376337b35c504ad68e3d`. Agent recommendation / implementation choice: retain this bounded convenience frame for feasibility, keep provisional coffee-led/independence cases visible and leave3slots unused. It cannot estimate Brooklyn survival prevalence. No cases were replaced after outcomes.

The field lead supplied the feature-source assessment and validation lead supplied date/label rules. Outcome and field agents then hit the host usage limit before returning case-audit results; root completed all27 bounded case checks. No modeling or live product files changed. Results:5source-supported proposed outcomes (2continuity,3original-business exits),22unknown;8bounded opening lower dates and19open-by-only cases;10scope-uncertain candidates. All27latest possible horizons are mature by the research cutoff. These are auditor proposals, with accepted_outcome explicitly null and independent/human review pending.

Half-phase update described conflicting exit/status evidence; candidate additions froze at the27-case list. Final verification checks only the already selected cases and their interval/source bookkeeping. Ten focused tests and frozen-frame/27-case structural validation pass. Structural success does not authenticate evidence quality. Gate A handoff: `docs/research/SHOP_SURVIVAL_FEASIBILITY.md`, frozen opening frame, full audit, feature-source matrix and structural-check evidence. Recommend no expansion or fitting yet; obtain independent adjudication, then Angela’s decision on a bounded outcome/frame repair. Human evidence acceptance remains distinct from technical checks.


## Authorized ten-case documentary repair pass

Angela / accepted: “Okay, go ahead” to the proposal to choose10 unresolved cases by gap type, try genuinely new archival/documentary sources and capture operator/format fields supported by those same sources, then review yield before expansion or fitting. This is a bounded repair within the existing27, not approval for the expanded-cohort/modeling phases. No outreach, paid data, owner financial inputs or runtime changes.

Root / delegated implementation choice: freeze IDs03,04,07,09,11,12,18,19,23,27, covering interruption, unit/address, business/format identity, opening-date and anniversary-metadata gaps before any new outcome queries. `scripts/shop_survival/repair-protocol.json` records selection, input hashes, four feature groups, temporal rules and maximum two new source paths per blocker. No unknown case replacement. Original frame/audit remain unchanged; repair evidence overlays selected IDs so prior claims are recoverable.

Research lead root is sole repository writer on `codex/shop-survival-evidence-repair` from fetched staging8bcd6704087a753a8ffc83e7f46d50d39fa32362 (mergedPR40); currentPR41 listing-inventory scope is separate. Read-only research agents may assist within selected IDs; no shared writers. Authorized evidence scope extends this mission with `docs/research/SHOP_SURVIVAL_REPAIR.md`, `docs/research/data/shop-survival/repair-*.json`, `docs/coordination/evidence/shop-survival/repair-*.json`, `scripts/shop_survival/repair-*.json`, `scripts/shop_survival/check_repair.py`, and focused `scripts/tests/test_shop_survival_repair.py` if needed for consequential invariants.

Bound:10 selected cases, one source pass with two new paths per blocker, one synthesis and independent exact-head review. Report at halfway, freeze additions by75%, finish only authorized verification at90%. Angela retains evidence-quality and next-phase decisions; independent review covers technical correctness. Stop affected source paths after two failures; report lack of recovery rather than relax the outcome definition. Deliver before/after outcome proposals, documentary feature recoverability, source timing and a recommendation on further investment.


### Ten-case repair handoff

Fixed selection completed without replacements or expansion. Read-only identity and format agents supplied documentary/archive evidence; root performed original-domain, public-catalogue and CMS/archive checks for the remaining3cases. New first-party relative histories support additional continuity proposals for18LandtoSea and27RhythmZero; other8retainunknown. The effective27-case overlay therefore has4continuity/3original-business exits/20unknown, withall accepted_outcome null. Neither the original frame nor original audit was edited. Case18opening usesOctober2021monthbounds rather than forcingOctober7or9; case12actualopening andcase27yearlowerbound are recorded withsource-linked patches.

New sources enrich/corroborate descriptions in8cases; this does not mean8novel facts or independentpredictors. No operator/format field’s pre-opening public availability was confirmed to the frozen standard. Dated planned references, later observed hours, retrospective histories and current descriptions remain distinct. Primary-document publication uncertainty and stale/parked operator pages are explicit. No model fitting or runtime changes.

Evidence: `docs/research/SHOP_SURVIVAL_REPAIR.md`, frozen repair protocol, full10-case overlay and `repair-checks.json`. Ten original tests plus7repair tests pass, as do both structural checks and immutableinputhashes. Early fresh independent read-only source inspection found no blocking issue; exact-head review/publication is still required after push. Remaining decision: Angela accepts or rejects proposed labels and decides whether to pursue optional outcome confirmation or another data source. Agent recommendation: no expanded public-only search or model tuning now.
