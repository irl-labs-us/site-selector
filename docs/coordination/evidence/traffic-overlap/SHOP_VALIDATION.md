# Current-shop confirmation validation

Technical browser checks use synthetic figures and a loopback-only server with provider credentials absent. External requests are blocked. Screenshots contain synthetic test inputs, not a business owner's financial data.

- Focused shop flow passes at 390px and 1280px, plus a synthetic personal-profile session: visible search outside details, named-street suggestion, no mutation before confirmation, Enter/save guards, alternate choice, dialog Cancel/Escape rollback, no-match/clear/cancel recovery, candidate preservation, session reload, profile PUT, nonempty saved-profile restore, delayed PUT/GET protection.
- `node scripts/tests/radius_discovery.cjs` and `node scripts/tests/composite_metric.cjs` pass. No numerical model or data changes.
- `node scripts/tests/local_preview.cjs` passes: startup failure handling, key separation/disable, assets and request/path boundaries.
- Initial explorer suite: 86/87; its phone pin fixture hit a recommendation button rather than background. Diagnostic runs reproduced the ignored button click in both candidate and unchanged staging. Corrected the fixture to choose available map background. Focused corrected case passes on phone, iPad and laptop. Full final-suite evidence is recorded alongside this file when complete.
- Local code review found no blocking product state issue. Independent rendered review found no visual blocker; clarified Brooklyn/current selection and Change stretch, and separated traffic supporting detail from monthly sales. Actual-device/copy acceptance remains Angela's decision.

Commands use `PLAYWRIGHT_MODULE=/private/tmp/ss-home-firstpaint/node_modules/playwright`, `EXPLORER_URL=http://127.0.0.1:18978`; preview server is launched in an empty environment with PORT only. Run focused `node scripts/tests/shop_location.cjs`, full `node scripts/tests/explorer_journey.cjs`. Test dependencies are not added to the app.

No staging merge or deployment was performed. Existing area estimates remain approximate; precision rebuild is deferred under the accepted pilot-first decision.

Final full explorer result: **87/87 passed** across phone, iPad and laptop. See explorer-results.json. Focused shop tests also pass after the final wording/context changes and cover synthetic nonempty profile GET and delayed GET protection. JavaScript syntax and git diff whitespace checks pass.
