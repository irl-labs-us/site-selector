# Site Selector Happy-Path Registry

## Why a registry

A product can have multiple valid happy paths. A customer should not be forced
through one sequence when strategy and product policy permit another. The
registry makes the intended outcome, allowed branches, handoffs, recovery, and
evidence explicit so a local optimization cannot silently break an end-to-end
journey.

## Registry contract

Each entry is a Markdown record with YAML-compatible fields (see
`happy-path.md` for the blank template). Automation may parse the fenced
block; prose below it explains product intent. Stable IDs are never reused. A
revision changes `version`; a meaningfully different journey gets a new ID.

```yaml
path_id: HP-000
version: 1
status: proposed # proposed | confirmed | deprecated
confirmation: inferred_needs_ceo_confirmation # confirmed | inferred_needs_ceo_confirmation
confirmed_decisions: []
actor: "customer description, not a real identity"
entry_conditions:
  - "observable prerequisite"
customer_outcome: "plain-language result the customer is trying to achieve"
required_steps:
  - step_id: S1
    outcome: "customer-observable progress"
optional_steps:
  - step_id: O1
    outcome: "optional enrichment"
branches:
  - branch_id: B1
    condition: "customer choice or valid state"
    rejoins_at: S2
completion_evidence:
  - "observable result at the exact tested candidate"
recovery_paths:
  - trigger: "failure/interruption"
    expected_recovery: "preserved state and clear next action"
feedback_ids: [FB-000]
synthetic_coverage: [SYN-000]
owner: Journey QA
open_questions: []
```

Required versus optional steps express product policy, not screen order alone.
Completion evidence must demonstrate the customer outcome; HTTP 200, a saved
row, or a passing isolated component test is insufficient when the journey
remains confusing or blocked.

## Building the initial registry

Draft entries as hypotheses derived from strategy, beta plans, existing
staging checklists, and recent feedback — every entry starts
`status: proposed` / `confirmation: inferred_needs_ceo_confirmation` until
`Angela Orthmeyer` (or the recorded product decision owner) confirms its product intent
and sequencing. Record confirmed sub-decisions inside each entry without
implying the entire inferred path is approved. Keep a running "Confirmation
queue" section at the bottom of your registry file listing what's confirmed
and what's still open, so later agents don't have to re-derive it.

## Brooklyn coffee-shop pilot

Use `sh scripts/review_site_selector_feedback.sh` for weekly feedback reviews. The permanent participant namespace is `site-selector`. Long Shadow keeps the financial worksheet. Record only the decision, the reason, and the next step. Before writing a feedback record, summarize the decision in ordinary words and omit exact sales figures, transaction-level POS data, and privately quoted lease terms, including in notes and attachments. For example, “The owner decided to ask about rent before touring” preserves the finding. The review tool checks field names. The recorder must check free text before saving it.

```yaml
path_id: HP-001
version: 2
status: confirmed
confirmation: confirmed
confirmed_decisions: ["Both starting points are valid", "Owners can revise assumptions", "Owners choose their next action"]
actor: Independent Brooklyn coffee shop owner considering expansion
entry_conditions: ["Owner agrees to participate and describes their intended next step"]
customer_outcome: Decide whether a storefront or block warrants further attention and explain why
required_steps:
  - step_id: S1
    outcome: Owner identifies a storefront or area and the business needs that matter.
  - step_id: S2
    outcome: Owner sees the evidence, assumptions, tradeoffs, and unknowns affecting fit.
  - step_id: S3
    outcome: Owner explains their decision and chooses what to do next.
optional_steps:
  - step_id: O1
    outcome: Owner changes an assumption and compares the result.
branches:
  - branch_id: B1
    condition: Start at a storefront and evaluate the surrounding block.
    rejoins_at: S2
  - branch_id: B2
    condition: Start with a block and explore openings or save the area.
    rejoins_at: S2
completion_evidence: ["A decision explained from each starting point", "One observed change from the owner's intended next action"]
recovery_paths:
  - trigger: Data needed for a recommendation is missing.
    expected_recovery: Owner sees the gap and can choose a targeted check or save the lead.
feedback_ids: []
synthetic_coverage: []
owner: Angela Orthmeyer
open_questions: ["Which decision changed, if any?"]
```

At the session, tell the owners when their note will be deleted. Keep it out of Git history. At the Friday decision review, record only the pilot-level finding and delete the note and any copies. If the review is delayed, delete within 30 days of the session. Delete sooner if the owners ask.

## Confirmation queue

Angela confirmed the session sequence on November 28, 2026. Ask the owners what they would do first, walk through the former Mexicue storefront and then the Windsor Terrace area, and ask whether either exercise changed their next step and why. Owner testing is pending.

Angela approved the [facilitator guide](../pilot/Facilitator%20guide.docx) and [owner handout](../pilot/Owner%20handout.docx). Keep page two out of view until the owners have named the blocks and storefronts they already know. After the two exercises, reveal the discovery leads and ask which were new and whether any changed their next step.


## Dynamic listing search and assisted research

```yaml
path_id: HP-002
version: 1
status: confirmed
confirmation: confirmed
confirmed_decisions: ["Angela approved SS-BK-09 scope/team/allocation in chat", "Researcher-assisted discovery", "Top 10–20 area seed", "Existing accepted explorer design", "Rent, floor area, evidence status and undisclosed-rent filters"]
actor: Brooklyn coffee shop owner searching for expansion space
entry_conditions: ["Owner opens the existing explorer"]
customer_outcome: Find matching recorded units in a chosen area, understand evidence gaps, and save a lead or prepare additional research
required_steps:
  - step_id: S1
    outcome: Owner selects a location radius or searches the visible map area.
  - step_id: S2
    outcome: Listing filters update matching list, count and pins without losing map position.
  - step_id: S3
    outcome: Owner sees source/evidence/freshness and partial coverage, then chooses a next action.
optional_steps:
  - step_id: O1
    outcome: Owner saves a specific lead using the existing private save flow.
  - step_id: O2
    outcome: Owner downloads a minimal research request for handoff.
  - step_id: O3
    outcome: An authenticated personal-profile owner sends and tracks a request if private receiving is enabled.
branches:
  - branch_id: B1
    condition: No matching units or incomplete coverage.
    rejoins_at: S3
completion_evidence: ["Synthetic query and phone-size journey checks", "Physical iPhone 17 Pro Chrome/Firefox and Angela acceptance pending"]
recovery_paths:
  - trigger: Receiving unavailable, session changed, or delivery uncertain.
    expected_recovery: Known listings remain usable; owner can download for handoff, check request history or retry with pending-request deduplication.
  - trigger: Missing rent/area, stale offer or failed source.
    expected_recovery: Unknown values and incomplete coverage are explicit; stale offers require an explicit recheck filter and a targeted follow-up.
feedback_ids: []
synthetic_coverage: ["listing_search.cjs", "listing_research.mjs", "dynamic_listings_journey.cjs"]
owner: Angela Orthmeyer
open_questions: ["Permissioned real inventory admission", "Queue hosting/retention/operator enablement", "Physical-phone rehearsal"]
```

This is a requested new capability rather than a captured customer failure. HP-001's existing storefront, block, saved-lead, financial and field-count paths remain regression requirements. Research request completion does not satisfy real-world listing availability or pilot outcome acceptance.
