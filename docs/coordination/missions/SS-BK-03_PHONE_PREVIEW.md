# SS-BK-03 · Private phone preview

Brooklyn strategy v1.0. Angela requested an HTTPS phone preview and cross-device saved block selections for the pilot rehearsal. The existing Railway project hosts a separate phone-preview environment. One private Supabase Auth identity represents the rehearsal owner on both devices.

## Assignment and acceptance

Codex owns implementation and technical verification. Angela owns acceptance on the intended devices, the pilot invitation, and any staging merge. The preview covers the discovery journey's “Save this block” action. A saved selection contains only a recognized catalog block ID associated with the authenticated owner. Financial worksheets, custom leads, photos and backup contents stay on the device. Restoring a local backup on the preview imports only recognized watched block IDs into the remote shortlist.

Use two independent browser sessions to save a catalog block on one, read and remove it on the other, and verify that a fictional worksheet entry stays on its originating browser. Test real camera and location behavior separately during Angela’s rehearsal.

## Scope and handoff

This phase covers implementation, private preview deployment and verification. No new numeric budget was agreed for this added scope. Pause on a privacy or decision-changing discrepancy and hand the evidence to Angela. The next owner is Angela for the phone rehearsal and decision on inviting Long Shadow. See the draft PR for the verified build and browser evidence. Keep the preview password outside Git.

## Home screen rent worksheet

Angela requested a permanent place for the rent calculator and selected the existing phone preview in the November 29 chat. Codex chose the space below the two home-screen journeys so owners can use the worksheet before choosing a storefront. Show it after the home layout initializes and retain its existing browser-local values. Verify the initial state, home placement, calculation and reload at phone width. Angela retains on-device acceptance.

## Optional private calculator save

Angela requested a home-screen button and optional database storage on November 29. She specified that only the individual who saved a worksheet should reopen it. This supersedes the earlier home-placement and device-only decisions for the five calculator inputs. Codex selected a collapsible calculator and a random private recovery code alongside the existing shared preview login. The code stays in tab memory until the user copies it. The database checks both the login and proof of the code for reads and writes. New inputs stay in memory until Save figures. Existing local drafts remain available on their original browser. Angela retains acceptance and merge authority. Verify calculation, explicit save, separate-browser recovery, isolation between worksheets, updates and clean reloads.
