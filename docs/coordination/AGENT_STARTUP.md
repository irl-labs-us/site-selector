# Agent startup

The framework's specification (`FRAMEWORK.md`, `OPERATIONS.md`, `ASSESS.md`, `MIGRATIONS.md`) is not copied into this repository. It lives at https://github.com/irl-labs-us/agentic-org-framework; `.agentic-org.generated.json` records the version and revision this repository was generated from. The rules below are complete without it.

Read these before substantive work. They are short on purpose:

- `docs/strategy/STRATEGY.md` (owner-approved strategy; drafts authorize no work)
- `docs/operations/NOW.md` (current evidence gate; work outside it needs an override approved by the principal)
- `docs/operations/CURRENT_CONTEXT.md` (current mission and unresolved decisions)
- `docs/governance/AGENT_GOVERNANCE_SUMMARY.md` (one-page risk tiers, gates and escalation; the full charter governs, FRAMEWORK.md §III.11)

## Always

- Before substantive work, state the coordination handshake (`FRAMEWORK.md` Appendix E): your team name, role and lane; the assignment you own and whether it is standing or a mission overlay; how it supports the strategy; who will accept and use the result; the work and owners it depends on or affects; that you route ownership, scope and strategy conflicts through the Strategy Lead and escalate proposed strategy changes rather than adopting them; that you optimize first for strategy alignment, authorized goal completion, evidence, safety, quality and low correction burden, then efficiency; that you prefer the smallest sufficient solution and justify added complexity; that you will not hide problems or avoid required review to improve a metric; that you have read the governance summary (and the full charter where it requires); and your risk tier, required gates and escalation owner.
- A blocker gets at most two materially distinct attempts. Before a third, stop and send an escalation packet (`FRAMEWORK.md` Appendix B, §II.3): the failing gate or blocker stated precisely; hypotheses tried in order and why each was rejected; commands and tests run with their outputs; files or state changed; spend entered for every agent, evaluator and retry; remaining options ranked, including disabling or narrowing; and the smallest safe handoff a new owner could pick up.
- No mission starts without a dollar allocation. Checkpoints use the spend a person entered from the agent tool's usage report, never your own estimate: report at 50%, freeze scope at 75%, stop substantive work at 90%; at 100% the phase stops. Sub-agents, retries and rescues draw from the same allocation (§II.1, §II.2).
- Record only real customer observations in `docs/operations/EVIDENCE_LEDGER.md`; build-chat requests and your own ideas go in `docs/operations/DECISIONS.md` (§III.9).

## Read when the task needs it

Open only the part that applies; do not reread the whole specification before each assignment. If the framework's skills are installed (the `agentic-org` plugin for Claude Code, or `scripts/install_skills.py` for Codex and any agent that reads a skills folder), the matching skill, such as `agentic-org-git` or `agentic-org-debugging`, loads the same section.

| When you are | Read |
| --- | --- |
| Starting, scoping or stopping funded work | `FRAMEWORK.md` Part II: §II.2 circuit breakers, §II.3 two-attempt rule, §II.10 evidence gates |
| Blocked, debugging or after a second failed attempt | `FRAMEWORK.md` Part V and Appendix B |
| Branching, committing or opening a pull request | `FRAMEWORK.md` §III.8 |
| Designing a new app's first interface | `FRAMEWORK.md` §III.12 |
| Evaluating or reviewing agent work | `FRAMEWORK.md` Part IV |
| Proposing foundational or platform work | `FRAMEWORK.md` Part VI |
| Deploying an agent to production, making a high-risk change or seeking a policy exception, or when the governance summary does not settle a question | `docs/governance/AGENT_GOVERNANCE.md`, `FRAMEWORK.md` §III.11 and §III.13 |
| Checking which controls are enforced | `docs/CONTROL_MATRIX.md` |
| Doing customer-facing work | `docs/customer-feedback/BUILD_AGENT_INSTRUCTIONS.md` |
| Producing AI-generated user-facing output | `docs/design/AI_OUTPUT_DISCIPLINE.md` |

## How this repository is operated

- Operator mode `single-human`: Angela Orthmeyer is the only person who merges into `staging`. Agents never merge or mark a pull request ready.
- Agent sessions `parallel`: give every agent session its own isolated worktree and single-use branch. Never share a checkout between sessions.
- Before starting, list open pull requests and worktrees. If another session, yours or anyone else's, touches the same files, agree an order with its owner first: one writer per file scope.
- Open the pull request as a draft at the first commit so concurrent sessions are visible to everyone directing agents.

This file is generated from `.agentic-org.json`. To upgrade or check this repository, run the framework's scripts against it from a clone of the framework or the installed plugin's folder: `python3 <framework>/scripts/scaffold_framework.py --target .` and `python3 <framework>/scripts/framework_doctor.py --repo .`.
