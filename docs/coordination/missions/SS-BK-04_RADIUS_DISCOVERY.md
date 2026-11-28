# SS-BK-04 · Choose a Brooklyn location and compare blocks

Angela authorized implementation and private rehearsal of a user-defined search radius and the first ranking model under Brooklyn strategy v1.0. The decision is whether differences between two locations and two sets of priorities make sense before final map design. The private preview uses on-device street search and scoring, with external map tiles. This iteration uses no paid map integration.

## Assignments and handoff

The geospatial lead delivered the Kings County address/intersection index, street geometry and neighborhood anchors. The places engineer delivered the versioned Overture Places subset, reproducible query, and source notices. The economist delivered the ranking model and reviewed its integration. The frontend/integration lead owns the phone workflow, deployment and verification. Angela owns the review, final design direction and staging merge.

## Acceptance

Choose two Brooklyn locations manually, change radius, and explain each leading block using the enabled signals, local median, and measured sample size. Check a simulated GPS fix, moving the center, custom radius, all signals off, and opposite café preferences. Each Overture record must have a numeric confidence strictly above 0.70. A saved block keeps its existing catalog identifier. Manual and detected location, rank preferences and financial inputs stay on the device.

This phase covers the private preview and model review. A physical GPS rehearsal, rent estimates, Airbnb coverage, full map design and human pilot acceptance remain separate. No new hour or token allocation was supplied. Pause after two distinct failures on a blocker or on a privacy or decision-changing discrepancy. The review handoff is the private preview and draft PR.

## Reference-based search revision

Angela supplied Airbnb screenshots to specify the sequence. Show Brooklyn recommendations on entry; open a location picker with Nearby, manual search and suggested areas; request browser permission when Nearby is selected; then present area recommendations with a large interactive map and filters. Radius and independent priorities use sliders in a modal with an explicit apply action. Draft filter changes can be cancelled. Suggested areas derive from the existing measured street model.

The preview now uses vendored Leaflet 1.9.4 and OpenStreetMap tiles. Tile requests reveal the visible map area to OpenStreetMap. Exact search input, scoring and financial worksheets stay in the browser. Mapbox remains an option for later provider selection. The current private preview requires no map token.

## Census geography and pedestrian intersection

Angela requested the source Census block/block-group polygons as a heat map, plus a spatial intersection of pedestrian network data. This pass adds household density, median income, weekday AM and weekend AM layers on the actual block-group polygons. It retains the current ranking inputs. Technical acceptance covers source joins, line segments crossing polygon borders, missing period coverage, layer/off controls, opacity and GEOID popups on desktop and phone-width browsers. Angela owns interpretation and final acceptance.
