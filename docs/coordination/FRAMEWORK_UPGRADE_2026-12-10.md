# Framework upgrade — December 10, 2026

Source: `irl-labs-us/agentic-org-framework` published `main`, commit
`176d4f4341a10d21ead5da78b356afedf6cf497a`.

This upgrade refreshes the managed source bundle, canonical specification,
assessment and operations guidance, mission templates, operating-record validation,
and advisory review/recovery code. Existing strategy, governance decisions,
operating records, cadence, product feedback and customized agent instructions
remain owner-controlled. Example approvals are synthetic fixtures only.

The source repository's unrelated local edits were excluded. The exact source
revision and specification digest are recorded in `.agentic-org.generated.json`.
A dry run of the installed scaffold reports no creates, updates, removals or
conflicts. No scheduling or production permissions are granted by this upgrade.

## Verification

The framework, conformance, operating-record, advisory-review and operating
maturity regressions are run locally. Product application code is unchanged.

## Existing installation limitation

Both the old and new doctor reject the existing combination of `single-human`
operator mode and `.github/workflows/git-governance.yml`. The workflow and its
review controls are deliberately retained; resolving this policy mismatch needs
an owner decision separate from the mechanical upgrade. Generated-file drift and
previously customized framework files were reconciled without removing controls.

The installed framework test uses the existing bundle-first source lookup because
this adopter retains `.agentic-org.example.json`. Upstream's new lookup otherwise
mistakes this installation for the template source and imports absent root scripts.
That test is recorded as preserved; the bundled upstream test remains unchanged.

## Test environment and portability limit

Validation uses Python 3.11.15. On local Python 3.13.0, upstream's self-referencing
archive-symlink regression raises an unhandled `OSError` instead of the expected
`ValueError`; review state is retained. The imported implementation is unchanged.
The installed maturity test uses the adopter's configuration for scaffold checks
because the source-only `template_quality` helper is not shipped to adopters.
