# Site Selector Lightweight Mission · SS-BK-02 review follow-ups

**Prepared November 28, 2026 for Angela Orthmeyer, from a review of `codex/owner-journeys` at `a5c863f` and the Magic Patterns project.** Angela approved implementation and local verification on November 28. She authorized the baseline commit including the pilot documents and rehearsal review, option A for the tests, local behavior and data with Magic Patterns visuals and copy, a written frame change list, and both proposed rent bands. See the [verification and change list](../evidence/ss-bk-02/README.md).

Read `AGENTS.md` and `docs/coordination/AGENT_STARTUP.md` before starting. The context lives in [SS-BK-01](BROOKLYN_PROTOTYPE.md), [strategy v1.0](../../strategy/STRATEGY.md) and the [rehearsal review](../../pilot/Rehearsal%20review.md).

## Outcome and non-goals

- **Strategy reference and version:** Brooklyn strategy v1.0, happy path HP-001 v2.
- **Objective and assumption to test:** The prototype is ready for Angela's acceptance review and a phone rehearsal. The assumption is that the remaining gaps are a broken test baseline, a rent-entry error that can reverse a comparison, and design artifacts that no longer match the product.
- **Required outcome:**
  1. A committed governance baseline with a passing test suite.
  2. A rent-unit guard in the prototype, so an owner can't silently enter a monthly ask as an annual one, or the reverse.
  3. One canonical Magic Patterns link set in the docs.
  4. Magic Patterns frames, or an exact change list for them, that match the shipped journeys.
- **Priority rationale:** The rent error was shown in rehearsal to reverse which site looks cheaper, which could change a site decision. That makes it the only product-risk item. The test baseline must be green before any PR can be reviewed. Design alignment and link cleanup are cheaper and can follow. Revisit this order if Angela decides Magic Patterns is the source of truth.
- **Non-goals:**
  - New data sources, paid integrations or a production deploy.
  - Changing ranking logic or weights.
  - Editing the approved `.docx` pilot materials.
  - Contacting brokers or Long Shadow.
  - Any work in the other `codex/*` worktrees.

## Gate 0 · Decisions Angela makes before work starts

The agent asks these questions and waits for the answers. It doesn't guess.

1. **Uncommitted adoption files.** The main checkout holds uncommitted output from `scripts/scaffold_framework.py` with the `lightweight` profile:
   - modified: `AGENTS.md` and `.github/pull_request_template.md`
   - deleted: `.github/workflows/git-governance.yml` and `template-quality.yml`
   - new: `.agentic-org*.json`, `.agentic-org-scaffold/`, `docs/CONTROL_MATRIX.md`, `docs/governance/`, `docs/strategy/`, `docs/customer-feedback/`, `docs/pilot/`, `docs/design/`, `docs/operations/*.json`, `scripts/review_site_selector_feedback.sh`

   These files aren't in any commit, so a new worktree won't see them. Should they be committed as-is on `codex/owner-journeys`, by Angela or by the agent? Should `docs/pilot/*.docx` and `Rehearsal review.md` be committed, or kept out of Git?
2. **Template-source tests.** About 10 tests in `scripts/tests/test_scaffold_framework.py` fail because they read `.github/workflows/git-governance.yml` from the repo root (`SOURCE = parents[2]`). They assume the repo is still the framework template. The lightweight adoption removed that file on purpose. Choose one:
   - **(a) Recommended:** remove or skip the template-source test modules, plus the template-only scripts the lightweight profile doesn't install. Keep `test_agentic_org_framework.py` and the tests for scripts this repo uses.
   - **(b)** Restore both workflows from `.agentic-org-scaffold/.github/workflows/`. That contradicts the lightweight profile.
   - **(c)** Rerun the scaffold with a different profile.
3. **Design source of truth.** Recommended: the local prototype is the source of truth for behavior and data, and Magic Patterns holds visuals and copy. Should the agent edit Magic Patterns directly through Angela's logged-in browser, or only produce a change list for Angela to apply?
4. **Rent plausibility bands.** These are pilot assumptions Angela must approve. Proposed values:
   - warn when the implied rate falls outside $20–$250 per sq ft per year
   - when area is unknown, warn when the monthly total falls outside $1,000–$25,000

## Work plan

Work in one new worktree and a single-use branch, `claude/ss-bk-02-followups`. Base it on `codex/owner-journeys` after the Gate 0 item 1 commit. Open a **draft** PR against `staging` at the first commit. Never merge it and never mark it ready. One writer per file: confirm no other session is editing `prototype/index.html` or `prototype/lead-capture.js` before starting. Lead-capture commit `b067c02` is already reflected at HEAD. The worktrees for `brooklyn-prototype-mission` and `discovery-evidence-model` have only stale untracked copies. Leave them alone and list them in the handoff.

### A · Governance baseline (after Gate 0 items 1–2)

1. Apply the chosen option for the template-source tests.
2. Run `python3 -m pytest scripts/tests -q -p no:cacheprovider` and `python3 scripts/framework_doctor.py`. Record their output.
3. **Done when:** the suite passes with zero failures, and the PR body lists any removed tests with a reason for each.

### B · Rent-unit guard (prototype)

The rent inputs are:
- `prototype/lead-capture.js:93`, the `lead-ask` field "Monthly base rent ($)"
- `prototype/index.html:305`, the `data-pair-rent` field "Monthly rent scenario ($)"

Normalization happens in `base()` at `prototype/index.html:455`.

1. Next to each rent input, add a unit choice: **Monthly total**, **Annual total**, or **$ per sq ft per year**. The last option needs an indoor area. If the area is missing, say so and don't compute.
2. Before save, show the normalized monthly base rent with its arithmetic, in the style of the existing "$/sq ft/year × sq ft ÷ 12" text.
3. Store the raw value and unit on the lead, for example `askValue` and `askUnit`, along with the normalized `monthly`. Leads saved before this change are read as monthly totals and must keep working.
4. Add a non-blocking warning when the normalized value falls outside the Gate 0 bands. Example wording: "Check the units on the listing. This works out to $X per sq ft per year." Don't auto-correct the value.
5. Add one line before the comparison table: "Rents compared as monthly base rent before extras."
6. Use only fictional figures, taken from the rehearsal review:
   - Space A asks $2,400 per month and Space B asks $3,600 per month.
   - Entering B as an annual total must show $300 per month and trigger the warning.
   - Correcting it must restore B as $1,200 per month more. At 25 open days and $4 per order, that's 12 extra orders per day.
7. **Done when:** at a 390 px wide viewport and on desktop Chromium, each of the checks below shows the expected result, with a screenshot attached for each:
   - typed lead
   - sign-photo lead
   - existing saved lead
   - the compare-scenario field
   - missing area combined with the per-sq-ft unit

   Also run `node --check` on every `prototype/*.js` file and confirm it passes.

### C · Doc link reconciliation

`BROOKLYN_PROTOTYPE.md` links two different Magic Patterns files: `6MJjxcXVsJZmK3ueUU469Z` at line 11 and `si1nAejP7v5hTUtonvhYWe` at line 58. Use one project link plus these per-frame links, as observed on November 28:

| Frame | File ID |
|---|---|
| Site Selector canvas | `6MJjxcXVsJZmK3ueUU469Z` |
| Owner Workspace | `xufvhLqsh6VghR5NZT7vPm` |
| Find a Block | `jyvG1RZPeXHCFiTBnCb7Ua` |
| Capture a Lead | `b1NhDPKke4kzg7rBR1whRY` |
| Assess Storefront | `sHbbh4BNUW9VzfvJ9KqbgC` |

Open `si1nAejP7v5hTUtonvhYWe` and check what it is. If it's stale, remove it rather than guess.

**Done when:** each Magic Patterns link in `docs/` opens the frame its text names.

### D · Magic Patterns alignment (after Gate 0 item 3)

Make these changes, or write them as an exact list for Angela if she chose that option in Gate 0. Use only fictional or public data.

1. **Find a Block:**
   - Replace the "What matters most?" dropdown with the shipped controls: the weekday/weekend select, the households ↔ foot-traffic slider and the purchasing-power slider.
   - Change the card action to "Inspect block and openings".
   - Show the main ranking reason on each card.
   - Add a block detail state with "Save this block" and nearby leads.
2. **Assess Storefront:**
   - Remove the duplicate "Leasing contact" block that appears in both the header card and Property records.
   - Add "Does this space work financially?" with the rent-unit guard from B, "Compare with another storefront", "See saved entrance counts" and the "Your next step" field.
3. **Capture a Lead:**
   - Add the review step that follows a sign photo, with editable fields filled in by OCR and an indication of confidence.
   - Keep "lead confidence" separate from "availability confirmed by landlord".
   - Show the manual route when location is denied or OCR fails.
4. **All frames:**
   - Fix the page title hierarchy. "Find a block" and "Assess a storefront" currently render as small text under the back button.
   - Check the north marker on the home map, which rendered as "N" next to a box.

**Done when:** each frame has a screenshot matched against the local prototype screen, and every remaining difference is listed.

## Human authority

- **Accountable human:** Angela Orthmeyer, principal and merge steward.
- **Decisions retained:**
  - all Gate 0 items
  - rent warning bands and wording
  - final copy and visuals
  - whether removed tests stay removed
  - merge to `staging`
  - every item under "Out of scope" below

## Budget and stop limits

- **Funded execution phase:** implementation and local verification.
- **Maximum allocation:** one agent session and zero paid services. No token or hour ceiling was set; ask Angela before assuming one.
- **Maximum attempts on one blocker:** two materially different attempts. Then stop and hand off with the evidence.
- **Checkpoints:** report at 50% progress. Freeze scope at 75%. At 90%, do only an authorized verification step.

## Risk and gates

- **Risk tier:** medium. Rent display can change a site decision.
- **Pause and alert Angela if:**
  - a change could alter a recommendation or ranking
  - private financial details appear in any record or in Magic Patterns
  - any outbound message is about to be sent

## Out of scope: Angela's work, listed so it isn't lost

- Approving the three wording changes proposed in the rehearsal review.
- An on-device rehearsal covering camera, Safari, Android and location permission.
- Clearing commercial reuse of the MIT NYCWalks dataset.
- Inviting Long Shadow and recording the pilot finding.
- Removing the stale `codex/*` worktrees.

## Handoff

- **To:** Angela, through the draft PR body and an update to `docs/operations/CURRENT_CONTEXT.md`.
- **Include:**
  - the Gate 0 answers
  - test and doctor output
  - the B screenshots, with build, viewport and result for each check
  - before and after Magic Patterns screenshots, or the change list
  - unresolved limitations
- **Completion condition:** A–D are done or explicitly deferred by Angela, and the draft PR is open with that evidence.
