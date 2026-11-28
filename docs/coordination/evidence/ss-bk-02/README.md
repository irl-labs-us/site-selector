# SS-BK-02 verification and design changes

November 28, 2026 · Local build `7b6d8f0` · Headless Chrome 158.0.8127.37. The 390 × 844 and 1440 × 900 runs used a fresh local browser workspace, fictional lead data and bundled OCR. Photo selection used a generated lease sign. Camera hardware, mobile Safari, Android, live owner acceptance and final copy review remain open.

## Rent rehearsal

| Check | Observed result | 390 × 844 | 1440 × 900 |
|---|---|---|---|
| Typed lead | Space A showed $2,400 monthly before save. | [Phone width](390-typed.png) | [Desktop](1440-typed.png) |
| Sign-photo lead | After local OCR, entering $3,600 as annual showed $300/month and the unit warning. The corrected lead and photo survived reload. | [Phone width](390-photo.png) | [Desktop](1440-photo.png) |
| Existing saved lead | Reopened a saved lead with only monthly rent. Edit showed Monthly total and $2,400. | [Phone width](390-legacy.png) | [Desktop](1440-legacy.png) |
| Comparison scenario | The annual scenario for B showed $300/month and the unknown-area warning. | [Phone width](390-scenario.png) | [Desktop](1440-scenario.png) |
| Per-area quote without area | The form requested indoor area and stayed open on save. Entering 800 sq ft enabled calculation. | [Phone width](390-missing-area.png) | [Desktop](1440-missing-area.png) |
| Corrected comparison | Monthly totals of $2,400 and $3,600 differed by $1,200. At 25 open days and $4 contribution, 24 and 36 orders per day differed by 12. | [Phone width](390-corrected.png) | [Desktop](1440-corrected.png) |

## Frame changes for Angela

Use the local build for data and behavior and Magic Patterns for visual treatment and copy. The left screenshot in each pair shows the current design. The right screenshot shows the corresponding local state. Some pairs show different scroll positions or interaction states so the requested change is visible.

### Owner Workspace

Keep the two entry choices and the street map. Use the local north marker as the reference and replace the unsupported glyph beside N. Make both entry choices and the return paths to saved leads and blocks reachable.

[Magic Patterns screenshot](https://cdn.magicpatterns.com/previews/os-live/nyDPXwFsovopHs1AidvJMc/xufvhLqsh6VghR5NZT7vPm/75bdb46e-f6e0-438f-b096-95617297d080.png) · [Local screenshot](390-home.png)

### Find a Block

Give the page title heading prominence below the back link. Begin with the existing-area question and reveal action. Replace the single priority menu with the Morning weekday/weekend selector and two sliders, Nearby households ↔ Morning foot traffic and Weight for estimated purchasing power. Show the selected percentages. Recalculate the three cards with local data and put the leading ranking reason above the metrics. Label each action “Inspect block and openings”. Its detail state needs “Save this block”, nearby leads and capture on this block.

[Magic Patterns screenshot](https://cdn.magicpatterns.com/previews/os-live/nyDPXwFsovopHs1AidvJMc/jyvG1RZPeXHCFiTBnCb7Ua/32de53fa-88a1-4f46-b40f-b12e57f3e3c2.png) · [Local screenshot](390-find.png)

### Capture a Lead

After a photo, show the sign preview and editable OCR suggestions for sign text, phone, address and indoor area. Label OCR fields “Read from sign · please verify”. For an unreadable field, leave it editable and show “Could not read · enter manually”. Use “Owner-confirmed address” only after the owner checks the address. Show a device location as a pin awaiting address confirmation. Keep “Availability unconfirmed” visible after photo upload, GPS capture and address confirmation. Reserve “Availability confirmed by landlord” for a separate record of landlord confirmation. Use the local manual states for denied location and unreadable text. Include area, asking rent, unit, arithmetic and the warning before Save lead. Saving should open the assessment.

[Magic Patterns screenshot](https://cdn.magicpatterns.com/previews/os-live/nyDPXwFsovopHs1AidvJMc/b1NhDPKke4kzg7rBR1whRY/7971d207-a0c8-42ca-a77f-7866d864f650.png) · [Local screenshot](390-capture.png)

### Assess Storefront

Promote the page title below the back link. Keep the advertised leasing contact in one place, separate from title records. Include “Does this space work financially?” with the normalized monthly base amount. Link to the lead rent editor or comparison scenario for raw value, unit, preview and warning. Add “Compare with another storefront”, “See saved entrance counts” and the editable “Your next step” field. Keep the local unknown-rent state and the explicit confirmation step before fetching public records.

[Magic Patterns screenshot](https://cdn.magicpatterns.com/previews/os-live/nyDPXwFsovopHs1AidvJMc/sHbbh4BNUW9VzfvJ9KqbgC/c8d30f39-4395-4311-9705-42171fdd19a4.png) · [Local screenshot](390-assess.png)

## Governance evidence

The retained suite ran under Python 3.12 with third-party pytest plugin autoload disabled. All 108 tests passed. Framework doctor reported “PASS: framework installation is consistent”. Its remote-controls check was unconfigured. Local verification leaves human approval and evidence quality with Angela.

| Retired test module | Reason |
|---|---|
| test_scaffold_framework.py | Exercises the template distributor using root workflows absent from a lightweight installation. The retained framework integration tests use the vendored source. |
| test_git_governance.py | Tests the governed-profile CLI. Lightweight uses the local PR readiness check. |
| test_manifest_sync.py | Tests manifest automation, disabled in this configuration. |
| test_release_pr.py | Tests the automated release PR creator, absent from this profile. |

Removed the corresponding root governed-profile and manifest tools, the governed-profile worktree helper, and the template quality runner. The scaffold source remains available in its vendored directory.

Every top-level JavaScript file in `prototype/` passed `node --check`. Both browser runs completed the six checks in the table.

### PR review recheck

Framework doctor on the original PR head (`e3f43a6`) reported generated-file drift in the framework integration test. The original doctor pass was from an earlier working state. After aligning the installed test and bundled source and regenerating the scaffold manifest, doctor reported “PASS: framework installation is consistent”. All 108 retained tests and the JavaScript syntax checks passed.

Chrome 158.0.8127.37 at 390 × 844 and 1440 × 900 exercised Manage other blocks on your radar → Add a block. The dialog saved the block name and cross streets and had no storefront type selector or rent field. Both widths also passed the rent rehearsals above, including the $3,600 annual entry, $300 monthly preview and warning.
