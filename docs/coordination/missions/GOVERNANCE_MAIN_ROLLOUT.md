# Governance-only rollout to main

## Outcome and non-goals

Strategy reference: existing Site Selector Brooklyn pilot v1.0 and its approved human merge authority. Restore consistent Independent review status publication for feature PRs such as #34 without releasing product code. Required outcome: narrow reviewable draft candidate, tests, exact-head independent review and explicit bootstrap limitations. No product files, data, deployment, branch protection weakening or automatic merge.

## Human authority and decisions

Angela Orthmeyer authorizes preparing this separate governance rollout (current Codex chat, “ok” after the proposal to finish the workflow rollout). She retains sole merge/release and trusted-base-transition authority. The already-reviewed PR32 changes reached staging at 207386cdb05f7c54aacc58ec022293a403aae06d; this candidate copies its runtime components byte-for-byte plus the unchanged approved project config necessary for main's mandatory config lookup. Omitting unrelated staging product code is the agent's implementation choice.

## Budget and stop limits

Bounded preparation, tests and independent review only; no numeric allocation supplied. At most two materially distinct attempts per blocker. Stop on unsupported authority or unresolved trusted-base transition. No new governance policy is invented and no known bootstrap failure is hidden.

## Product lifecycle and assignments

Maintenance / Build. Parent agent is sole writer in codex/governance-main-rollout, isolated from the shop PR. Fresh independent reviewer inspects exact base/head and security boundaries. Angela owns the final trusted-base decision and merge. Current shop PR34 stays independently approved at d0e42d1bb6dd1b3e288c5ff8fd54c203f6602cef.

## Evidence and acceptance

Base main: 71cb366d8876345adc9effc3cd206672cceeb90b. Approved runtime source: staging207386c. Copy only .agentic-org.json, workflow, checker, doctor, publisher and review-pending regression tests. Verify pending review is not approval, current-head rejection fails, stale review stays pending, malformed metadata fails, status write failure cannot make an unreviewed PR green, and candidate code is never executed by pull_request_target. Use the main-base trusted policy for hosted review; do not run candidate policy as a trust substitute.

## Risk and gates

High risk: GitHub Actions permissions and governance boundaries. Independent fresh review plus Angela's human acceptance required. Main currently lacks .agentic-org.json, so its existing workflow's mandatory trusted-base config check cannot validate this first bootstrap candidate. Existing routing also accepts only staging-to-main releases; this narrow bootstrap branch is intentionally not a product release and does not claim a policy pass. These are owner-controlled trusted-base-transition issues, not changes to suppress. Do not fabricate status checks or silently merge unrelated staging product work.

## Handoff or stop condition

Hand off the exact diff, local test evidence, independent review and any expected hosted bootstrap blockers. Completion of preparation does not authorize merge or bypass. After Angela merges the accepted transition, fresh workflow runs should publish Independent review for feature PRs; verify PR34 at its then-current head/base before treating its rollout gate as resolved.

## Local validation and publication record

All 71 tests passed with Python3.12: scripts/tests/test_review_pending.py, test_git_governance.py and test_framework_config.py. The six promoted files match staging207386c byte-for-byte; no novel policy, route exception or automatic bypass was added. Whitespace checks pass. Test coverage includes exact-head approval, pending/stale review, real defects, malformed SHA/risk fields, failed status publication and publisher status requirements.

The narrow main-target bootstrap PR is review preparation authorized by Angela, not a claim that the normal staging-to-main release rule passes. Main's current trusted config is absent and its checker retains that release-only route. Both expected limitations must remain visible; main's candidate files cannot validate their own trusted-base transition. The independently reviewed candidate is handed to Angela for a separately recorded bootstrap decision. Do not treat a failed prepare step as an unreviewed-head problem or repeatedly rerun it. Do not bypass protections or merge automatically.

After the owner-controlled rollout, verify current feature heads publish Independent review and inspect whether branch protections require both contexts. This PR does not modify branch protections. PR34 stays a draft until its own current-head checks and human acceptance are satisfied.
