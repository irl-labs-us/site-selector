# Framework plugin migration

## Outcome and non-goals

- Strategy reference: approved Brooklyn strategy v1.0; maintenance of the existing prototype repository.
- Objective: replace inherited framework source material with the external plugin/skills installation.
- Authorization: Angela requested “remove all of the unnecessary agentic-org-framework code and readme” and clarified “Check the framework repo for its setup instructions and use that to replace the copied framework files.”
- Non-goals: product behavior, design, deployment, strategy, policy upgrade or reduced review requirements.

## Human authority

- Accountable human and acceptance owner: Angela Orthmeyer; merge and release authority remain hers.
- Codex owns this bounded maintenance mission and integration lane. Its result is for Angela and future contributors. Existing design, data and application work are unaffected; ownership and scope conflicts escalate to Angela as Strategy Lead.
- Risk: high because agent instructions and many inherited files change. Independent exact-head review and existing hosted checks apply. Evidence, quality, safety and low correction burden precede efficiency; added complexity needs justification. Problems and required review remain visible.

## Budget and stop limits

- Phase: implementation and verification of the user-requested cleanup.
- No dollar allocation or spent-to-date was supplied; none is inferred or recorded as approved. No new service, paid tool, autonomous work or next phase is funded by this change.
- Blocker limit: two materially distinct attempts; unresolved blockers go to Angela.

## Product lifecycle

- Stage: Build maintenance; Codex is phase lead; Angela receives the PR.
- Exit: external skills installation, removal of unused inherited source, retained project safeguards and product files, recorded checks and limitations.

## Decisions and sources

| Decision | Source | Status | Evidence |
| --- | --- | --- | --- |
| Replace copied source with plugin/skills | Angela | accepted | User messages quoted above |
| Keep recorded revision `ba5993f6ec8935d1d929ffb8c05836c019659b0a` | Agent recommendation | implemented for review | `.agentic-org.generated.json`; avoids an unrelated policy upgrade |
| Install Codex skills in `~/.agents/skills`; enable existing Claude plugin for this project | Framework | implemented | README “Install the skills in any agent”; external `scripts/install_skills.py`; `.claude/settings.json` |
| Delete source templates, examples, setup and implementation report; replace broken README/Claude pointers | Framework | implemented for review | MIGRATIONS “Product repositories no longer carry a copy of the framework” |
| Retain configuration, governance and feedback scripts, checks, tests and project evidence | Framework and existing project controls | retained | Migration requires scripts used by CI to remain; configuration test fixture moved under `scripts/tests/fixtures/` |
| Preserve accepted Magic Patterns design guidance and all prototype behavior | Angela | retained | `AGENTS.md`; no product files changed |

## Evidence and acceptance

The recorded baseline’s external scaffold dry run was already idempotent on current staging: managed files were unchanged or preserved. The large bundle and root specification were removed by a previous migration; this mission removes the remaining unowned template-source material.

The baseline external doctor already reports the retained covenant workflow as inconsistent with single-human mode. This is an existing installation limitation documented in `docs/coordination/FRAMEWORK_UPGRADE_2026-12-10.md`; no check or configuration is changed to silence it. The unset evidence gate, missing budget and unconfigured governance summary also remain visible. Production authorization and human acceptance are not inferred.

Verification: the Product checks Python suite passes, **164 tests** (Python 3.13, temporary environment with the workflow’s dependencies). `git diff --check` passes. All 14 managed-file hashes match; all 11 installed Codex skills match the recorded external source. Claude Code reports `agentic-org@irl-labs` v0.3.0 installed, enabled and enabled for this project. A repeated external scaffold dry run reports only unchanged or preserved files. Product code, configuration, governance scripts, CI workflows and Git hooks are byte-for-byte unchanged from staging.

## Handoff or stop condition

Completion requires test evidence, an independent review of the exact candidate and Angela’s merge decision. Reverting this commit restores the copied material; the external skills installation does not modify product data. No preview or simulated product behavior is introduced.
