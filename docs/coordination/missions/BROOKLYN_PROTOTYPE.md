# Brooklyn prototype mission

**Mission SS-BK-01 · Working plan for Angela Orthmeyer · November 28, 2026**

Give Long Shadow two ways to make the same decision: **Which block or storefront deserves my next hour?** The prototype succeeds technically when both journeys work on a phone. The pilot succeeds only when the owners explain a decision from each starting point and at least one result changes their intended next action.

## Outcome and priority

Angela authorized this prototype and team assignment under [Brooklyn strategy v1.0](../../strategy/STRATEGY.md) and [happy path HP-001](../../customer-feedback/HAPPY_PATHS.md). The current evidence comes from Angela’s account of the owners’ search and public data. Ask Long Shadow what they already knew and what they planned to do before showing discovery leads.

The existing tools estimate traffic, compare rent and record field counts. The immediate decision is whether owners can use that evidence starting from a place they discover themselves or from an area they have never considered. Use the existing [Magic Patterns project](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc/6MJjxcXVsJZmK3ueUU469Z) for design. Native apps, paid datasets, production deployment and broker delivery belong to later decisions.

## Accepted requirement · design-to-implementation handoff

- **Decision source and status:** Angela Orthmeyer · accepted · November 29, 2026. Supporting chat instructions: “once the design is finalized, incorporate the google map, street view, etc to the final product” and “Add that to the current mission so it doesn’t get lost when we move from design to implementation.”
- **Required final-product behavior:** After Angela finalizes the design, incorporate working Google Maps for exploring blocks and locations and Street View for inspecting storefront surroundings. Carry the related Google location tools already accepted in [SS-BK-08](SS-BK-08_RAILWAY_GOOGLE_MAPS.md) into the implementation handoff; additional features implied by “etc” remain unspecified.
- **Handoff owner and evidence:** The integration lead carries this requirement into implementation and records live-provider verification for map exploration and imagery tied to the selected storefront, including unavailable-imagery recovery. Reuse the SS-BK-08 implementation and evidence where applicable; preview integration alone does not establish final-product acceptance. Angela retains design and final-product acceptance.
- **Sequencing and preview clarity:** This records the final-product requirement after design finalization. Identify any simulated map, search or imagery behavior in design previews. Existing budget and release gates continue to apply.

## Plan and assigned team

| Order | Owner | Work and handoff |
|---|---|---|
| 1 | Angela Orthmeyer, principal, strategy lead and merge steward | Own the owner experience. Review destination, wording, visuals, data limitations and pilot readiness. Retain sole merge authority. |
| 2 | Codex integration lead, parent session | Own the home screen, shared block and storefront journeys, Magic Patterns design and final integration. Keep discovery, comparison and capture reachable in context. Provide a working link and smoke-test evidence. |
| 2, in parallel | Discovery evidence agent, `model` session | Own source data, geographic joins and ranking logic. Hand off a callable model and provenance, including years, units, missingness, geography and the effect of changing priorities. |
| 2, in parallel | Storefront capture agent, `leads` session | Own lead capture, photo reading, location and editable review. Hand off the implementation and evidence for typed, photographed and permission-denied cases. Coordinate any insertion into the shared page with the integration lead. |
| 2, in parallel | Mission coordinator, `packet` session | Own this plan, acceptance matrix and current-context handoff. Deliver the parcel assessment module, source checks, error fixtures and integration contract to the integration lead. |
| 3 | Integration lead, then Angela | Exercise both journeys on the integrated version. Angela reviews the evidence and decides whether to invite Long Shadow. |
| 4 | Long Shadow, if they accept the invitation | Choose their priorities, correct captured fields, evaluate tradeoffs and decide whom to contact, which block to walk or which lead to watch. Angela records the permitted pilot finding. |

The team is temporary. Angela holds the manual pilot's technical and data accountability. Independent production assurance remains unassigned. A design preview, automated test or agent review cannot provide Angela’s acceptance.

## Acceptance rehearsal

Use invented sign text, contact details and finances for technical checks. Keep public modeled values attributed to their source. Record the build, device or browser, observed result and unresolved limitation for each applicable check.

| Scenario | Expected result |
|---|---|
| **Find a block** | Start without an address. Change the relative importance of the morning rush and nearby regulars. Inspect why a corridor ranks, which evidence moved it, and what the owner should check. From that result inspect relevant leads or save the area to revisit when an opening becomes known. |
| **Assess the evidence** | See MIT weekday/weekend peak hour, vintage and geography. Distinguish block-group household economics from exact-block jobs or sidewalk flows. Surface unavailable signals and material uncertainty. Demonstrate the ranking on a case where priorities produce a different ordering or explain why no ordering changed. |
| **Capture by text** | Type an address or describe a place seen in the field. Review the location or confirm an address. Preserve confidence in the lead separately from whether a landlord has confirmed availability. If the place cannot yet be located, label what is needed before a block comparison. |
| **Capture a lease sign** | Take or select a photo, permit a location fix and inspect the resulting lead. Read a legible fictional phone number and other supported sign text into editable fields. Correct a deliberately incorrect suggestion, then save. Denied location, unreadable text or a missing camera must leave a usable manual route. A saved GPS fix or sign photo alone cannot establish the leased unit, asking rent or current availability. |
| **Decide before touring** | Enter from a saved lead and inspect the surrounding block. Compare two locations using each rent and the same period, toggle modeled traffic and matching field observations, and change the assumed stop-in percentage. Missing rent or counts identify the next check. |
| **Assess the property** | Confirm a Brooklyn address or BBL before sending it to NYC Open Data. Inspect the matched PLUTO address, parcel owner, recorded deeds and parties, recent 311 requests, DOB filings and issued permits, and possible food-service operators. Separate the advertised/sign contact from title and distinguish source errors from empty searches. |
| **Return and recover** | Reopen the workspace and retrieve the saved lead and confirmed corrections. Try cancelling an unfinished capture. Confirm the save does not contact a broker, activate tracking, or send photos or financial details to a feedback or design system. |
| **Witness owner value** | Run the retrospective storefront case and a prospective block or fresh lead. Ask for the decision, reason and next action in the owners’ words. Angela decides whether the threshold for a second Brooklyn shop has been met. |

## Budget, controls and handoff

The current execution phase covers prototype design, implementation and local verification. Proposed working limits for this pass are four concurrent agent sessions including the lead, one working session, and zero incremental paid services. Angela has not specified a token or elapsed-hour ceiling. No new paid integration or additional funding is assumed. Use the strategy’s 50% progress review, 75% scope freeze, 90% stop except one previously authorized bounded verification, and 100% end. After two materially different failed attempts on one blocker, preserve the result, remaining options and smallest useful handoff for Angela.

Treat recommendations and photo/location handling as medium risk for this pilot. Follow the [manual pilot governance](../../governance/AGENT_GOVERNANCE.md) and [control matrix](../../CONTROL_MATRIX.md). Long Shadow keeps its financial worksheet and controls outreach. The participant’s private lead is distinct from research feedback. Feedback contains only decision, reason and next step. Delete session notes after the Friday decision review or within 30 days, whichever comes first, and sooner on request. Use fictional or public material in Magic Patterns. Pause affected work for an unauthorized message, private financial details in a record, or an error that could change a site decision. Angela handles ordinary uncertainty at the Friday 10 a.m. New York review.

The integration lead hands Angela the [prototype](../../../prototype/index.html), design link, source coverage and dated test results. Verify any untested phone permissions, camera behavior and sign-reading service on the intended device. Log deployment, paid-data rights and an independent assurance review separately before a production decision. Staging changes require fresh-target readiness checks and Angela’s merge decision. Owner-session findings and human acceptance remain pending until witnessed.

### Property evidence verification

On November 28, 2026 the module matched “5205 Fifth Avenue” to PLUTO 26v3, primary address 5205 5 AVENUE, Brooklyn BBL 3008080007. All eight NYC Open Data endpoints responded. The parcel owner field and a December 2017 recorded deed identified the same LLC. Some 311 records described conditions in the entire building. DOB and restaurant queries returned no matches in their selected five-year periods. These results leave unit condition and tenancy open.

Local fixtures exercised an unavailable network, an unmatched address and one failed source alongside four successful collections. Inspection of the source and click handler confirmed that rendering alone starts no remote lookup. Integration passes the matched parcel point to neighborhood assessment. A PLUTO parcel point can be displaced from the entrance. Check the entrance separately before comparing sidewalk traffic. [PLUTO](https://data.cityofnewyork.us/d/64uk-42ks) · [ACRIS document](https://data.cityofnewyork.us/resource/bnx9-e6tj.json?crfn=2017000461526)

## Design and verification handoff · November 28, 2026

[Working prototype](../../../prototype/index.html) · [Site Selector design frames](#magic-patterns-design-frames) · [Discovery data and methods](../../research/BROOKLYN_DISCOVERY.md)

Applied [framework §III.10](../../../FRAMEWORK.md) and [the pilot design guidance](../../design/AI_OUTPUT_DISCIPLINE.md). The reference is a Brooklyn street map centered on Seventh Avenue. The home screen uses two owner decisions. A separate critic reviewed rendered desktop screens and identified a buried ranking explanation, the ambiguous “nearby regulars” label and a map glyph error. The revision brings the main ranking reason onto each card, compacts the desktop controls, names the measured households and jobs, and redraws the north marker. Angela owns the final copy and visual edit.

| Verification | Observed outcome |
|---|---|
| Brooklyn discovery | Scored 9,700 candidate stretches. Under the pilot defaults, Court Street, Fulton Street and Bedford Avenue rank highest. Moving to traffic alone changes the list. Mobile-width checks covered saving a block, attaching a description-only lead and reopening its assessment. |
| Sign capture | Mobile-width Chrome extracted text, phone, address and area from a fictional photo with offline OCR. A simulated location fix populated the pin. Edited fields survived reload and workspace validation. Denied location and unavailable OCR allowed manual entry. Desktop and mobile-width Chromium were exercised; camera hardware, Safari and Android field testing remain pending. |
| Property assessment | A live lookup for the public 5205 Fifth Avenue example resolved PLUTO parcel 3008080007. The parcel, deed/legal/party records, 311, DOB filings, issued permits and restaurant inspection endpoints responded. The browser also tested nearby parcel suggestions from a pin. The owner confirms an address or BBL before pulling records. Parcel reference coordinates supply area context; a frontage pin supplies modeled entrance traffic. Some sources returned no matches in the displayed scope. |
| Comparison | The assessment selected its storefront for comparison. An owner could choose a second lead and switch to saved entrance counts in the shared comparison. No broker outreach was sent. |
| Decision-sensitive exception | 651 Fourth Avenue Space C is held out of the rent-led café recommendations. The published listing describes office/community-facility use and the broker lists a monthly $605 charge. Confirm use and charges before relying on the site economics. [Broker listing](https://tristatecr.com/properties/651-4th-avenue-brooklyn-ny-11232-JLWYtVoqOghwvGs2ZzHY) · [Space C listing detail](https://www.loopnet.com/Listing/651-4th-Ave-Brooklyn-NY/40853128/) |

The linked Magic Patterns prototype is the design walkthrough. The local prototype carries the full offline OCR, owner workspace and borough data. The Git work remains local. External publication, commercial reuse clearance for the modeled dataset, a physical phone rehearsal, Angela’s review and pilot findings are open.

### Magic Patterns design frames

The project canvas is named Page 1. It contains the Site Selector prototype and its four frames. The earlier walkthrough ID `si1nAejP7v5hTUtonvhYWe` opens the parent prototype. Use the named frames below for individual screen reviews.

- [Owner Workspace](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc/xufvhLqsh6VghR5NZT7vPm)
- [Find a Block](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc/jyvG1RZPeXHCFiTBnCb7Ua)
- [Capture a Lead](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc/b1NhDPKke4kzg7rBR1whRY)
- [Assess Storefront](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc/sHbbh4BNUW9VzfvJ9KqbgC)

### Scout Map implementation handoff

Angela selected the standalone [Scout Map](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc?file=r62G9v2sCubYHp2745PR1X) and requested implementation with Blocks and Locations tabs and the monthly rent calculator underneath. Her follow-up requested a cleaner calculator. The proposed implementation uses the existing Brooklyn data, map and worksheet, groups sales and costs, and gives the estimate its own panel. Angela retains implementation acceptance and pilot review.
