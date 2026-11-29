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

## Two-location affordable rent estimate

Angela requested starting-location economics, traffic-based sales at a second location, and an affordable rent per square foot. She selected the MIT modeled foot traffic already used on the map in the November 29 chat. Use the same Census block group, day type, 8–9 a.m. period and 2018–19 vintage for both areas. The preview operator selected monthly transactions scaled by the traffic ratio as the sales assumption. Prices and monthly costs carry forward unless edited. After desired monthly profit, convert the remaining rent budget to an annual quote using the candidate’s rentable square footage. Explain zero budgets and shortfalls, and leave projections unavailable when comparison data are missing. Save selected stretches and entered figures only through the existing private-code action. Keep previous saves and the morning-order worksheet usable in the assessment journeys. Technical acceptance covers phone input, map-value agreement, arithmetic, private save/recovery and legacy records. Angela retains device and model acceptance.

## Reuse starting figures across map locations

Angela requested saving starting figures once, comparing them with map locations, and an optional shortlist in the candidate section. The preview operator selected up to three distinct ranked map recommendations under the current area and filters, excluding the starting stretch and candidates without measured model coverage. Save and recovery use the existing private-code worksheet. A map or manual selection carries through opening saved figures. Trying a different location updates the estimate in memory until the user explicitly saves. Verify a baseline-only save, map-to-calculator navigation, recommendation changes, code recovery, recalculation and legacy worksheet access. Angela retains device acceptance.

## Starting-location picker repair

Angela reported that the Brooklyn street stretch dropdown under the starting location was unusable. Codex found an empty initial list and inconsistent matching between long street names and catalog abbreviations. Populate the starting picker on first opening the calculator, keep the full list available after restoring figures or clearing a search, and reuse Brooklyn street normalization for typed searches. Verify at phone width with no search, a spelled-out avenue, address input, and saved figures. Angela retains on-device acceptance.

## Individual profiles and session-only figures

Angela replaced private recovery codes with profile sign-in on November 29. She chose fresh personal profiles with the earlier shared-login worksheet kept private, authorized the existing shared preview account to admit anyone who has the preview password, and approved integration after the first-paint update. Codex uses Supabase email/password authentication, an email confirmation for new profiles, and a one-time preview-password enrollment. Returning members sign in with their personal credentials. A guest can still use the calculator locally. Explicit saves go to one owner-scoped database record; personal login retrieves the saved record. Worksheet drafts use tab-scoped storage and a per-login namespace and are excluded from persistent workspace and lead writes. Guest figures transfer to a personal session only through the sign-in-to-save action. The older table retains its own access policies. In the Site Selector deployment the designated preview account has a row in preview_enrollers; other deployments must designate their own existing preview account. Email delivery uses the project's configured Supabase Auth mailer.

Technical verification includes a phone-width browser rehearsal of edits, reload, explicit save, a fresh login and separate accounts, and a rollback-only live database rehearsal of enrollment, upsert and cross-account isolation. Angela retains human acceptance and merge authority.

## Password-only prototype entrance

Angela reported that the prototype still requested an email after choosing to defer confirmation email setup. The main preview entrance now shows the shared password form directly. Personal profile sign-in and registration remain on the explicit account page. A failed preview password returns to the shared entrance. Verify both pages, the retry path and the existing sign-in/session flow. Angela retains acceptance.
