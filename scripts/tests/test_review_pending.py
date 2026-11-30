"""A PR waiting for review is pending, not failed; real defects still fail."""
import os
from pathlib import Path
import subprocess
import sys
from textwrap import dedent

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
from framework_config import load_framework_config, policy_revision  # noqa: E402

CHECKER = ROOT / "scripts/check_git_governance.py"
CONFIG = ROOT / ".agentic-org.json"
WORKFLOW = ROOT / ".github/workflows/git-governance.yml"


def git(repo, *args):
    return subprocess.run(["git", "-C", str(repo), *args], check=True,
                          capture_output=True, text=True).stdout.strip()


@pytest.fixture
def repo(tmp_path):
    repo = tmp_path / "repo"
    repo.mkdir()
    git(repo, "init", "-q")
    git(repo, "config", "user.name", "Test")
    git(repo, "config", "user.email", "test@example.com")
    (repo / "README.md").write_text("base\n")
    git(repo, "add", ".")
    git(repo, "commit", "-qm", "base")
    base = git(repo, "rev-parse", "HEAD")
    git(repo, "checkout", "-qb", "feature")
    return repo, base


def commit(repo, path, text="change\n"):
    target = repo / path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text)
    git(repo, "add", ".")
    git(repo, "commit", "-qm", f"edit {path}")
    return git(repo, "rev-parse", "HEAD")


def body(path, *, risk="ordinary", reviewer="pending", decision="pending",
         reviewed="pending", outcome="Change one file."):
    policy = policy_revision(load_framework_config(repo=ROOT, path=CONFIG, required=True))
    return dedent(f"""\
        ## Outcome

        {outcome}

        ## Authorized scope

        - Scope reference: test
        - Approved path: `{path}`

        ## Evidence

        Tests pass.

        ## Coordination and scope

        Target staging.

        ## Changed-file manifest

        - `{path}`

        ## Risk and review evidence

        - Risk class: {risk}
        - Reviewer: {reviewer}
        - Reviewer independence: independent
        - Decision: {decision}
        - Reviewed head SHA: {reviewed}
        - Policy/config version: {policy}
        - Evidence references: checked
        - Decision expiry: none
        - Decision timestamp: 2026-11-29T00:00:00Z
        """)


def check(repo, base, head, text, tmp_path):
    body_file = tmp_path / "body.md"
    body_file.write_text(text)
    return subprocess.run(
        [sys.executable, str(CHECKER), "--repo", str(repo), "--config", str(CONFIG),
         "--base-ref", "staging", "--head-ref", "feature", "--base-sha", base,
         "--head-sha", head, "--body-file", str(body_file)],
        capture_output=True, text=True,
    )


def test_unreviewed_pr_is_pending(repo, tmp_path):
    repo, base = repo
    head = commit(repo, "docs/note.md")
    result = check(repo, base, head, body("docs/note.md"), tmp_path)
    assert result.returncode == 78, result.stderr
    assert "PENDING: no independent review is recorded yet" in result.stderr


@pytest.mark.parametrize("decision", ["approve", "needs-work", "block"])
def test_review_of_earlier_head_is_pending(repo, tmp_path, decision):
    repo, base = repo
    earlier = commit(repo, "docs/note.md", "one\n")
    head = commit(repo, "docs/note.md", "two\n")
    text = body("docs/note.md", reviewer="R", decision=decision, reviewed=earlier)
    result = check(repo, base, head, text, tmp_path)
    assert result.returncode == 78, result.stderr
    assert f"bound to {earlier}, not current head {head}" in result.stderr


def test_approval_of_current_head_passes(repo, tmp_path):
    repo, base = repo
    head = commit(repo, "docs/note.md")
    text = body("docs/note.md", reviewer="R", decision="approve", reviewed=head)
    result = check(repo, base, head, text, tmp_path)
    assert result.returncode == 0, result.stderr


@pytest.mark.parametrize("decision", ["needs-work", "block"])
def test_rejection_of_current_head_fails(repo, tmp_path, decision):
    repo, base = repo
    head = commit(repo, "docs/note.md")
    text = body("docs/note.md", reviewer="R", decision=decision, reviewed=head)
    result = check(repo, base, head, text, tmp_path)
    assert result.returncode == 1
    assert f"review decision is {decision}" in result.stderr


def test_structure_defects_fail_while_review_is_pending(repo, tmp_path):
    repo, base = repo
    head = commit(repo, "docs/note.md")
    result = check(repo, base, head, body("docs/note.md", outcome="TBD"), tmp_path)
    assert result.returncode == 1
    assert "Outcome" in result.stderr


def test_wrong_risk_class_fails_while_review_is_pending(repo, tmp_path):
    repo, base = repo
    head = commit(repo, "AGENTS.md")
    result = check(repo, base, head, body("AGENTS.md"), tmp_path)
    assert result.returncode == 1
    assert "requires Risk class: high" in result.stderr


@pytest.mark.parametrize("rc,state,fails", [
    (0, "success", False),
    (78, "pending", False),
    (1, "failure", True),
])
def test_workflow_publishes_review_status(tmp_path, rc, state, fails):
    step = WORKFLOW.read_text().split("      - name: Enforce covenant", 1)[1]
    shell = dedent(step.split("        run: |\n", 1)[1])
    mocks = f"""
        python() {{ return {rc}; }}
        gh() {{ printf '%s\\n' "$@" > gh-args; }}
    """
    env = dict(os.environ, HEAD_SHA="a" * 40, GITHUB_REPOSITORY="test/example",
               GITHUB_SERVER_URL="https://github.com", GITHUB_RUN_ID="9",
               GOVERNANCE_POLICY_DIR="x", CANDIDATE_REPO="x", BASE_REF="staging",
               HEAD_REF="feature", BASE_SHA="b" * 40, PRIOR_PR_COUNT="0",
               RUNNER_TEMP=str(tmp_path))
    result = subprocess.run(["bash", "-e", "-c", dedent(mocks) + shell],
                            cwd=tmp_path, env=env, timeout=15)
    assert (result.returncode != 0) is fails
    args = (tmp_path / "gh-args").read_text().splitlines()
    assert f"repos/test/example/statuses/{'a' * 40}" in args
    assert f"state={state}" in args
    assert "context=Independent review" in args
