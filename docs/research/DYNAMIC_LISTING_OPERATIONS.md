# Dynamic listing pilot: inventory and assisted research

SS-BK-09 implements the approved private-prototype search and request workflow. It does not launch a listing service or establish coverage. Angela owns evidence acceptance and pilot operations assignment.

## Inventory admission and update

`prototype/curated-storefronts.js` remains an empty real shared inventory. Do not copy the four feasibility references into it without permission. A curator must inspect the actual source grant, unit match and pivotal facts before adding a record. The metadata gate cannot authenticate permission or prove availability.

Maintain one canonical record per offered unit, with a stable `id`, `address`, distinguishing `unit`, Brooklyn `areaId`, `[longitude,latitude]` pin, `precision` (`address` or `entrance`), HTTPS `sourceUrl`, `observedOn`, `checkedOn`, `status: active`, and a nonsecret `permission` reference with `status: granted` and `scope: shared-pilot`. Use optional `monthly` base rent and `sf` only when established by the source; missing values remain null. Preserve original quoted units, extras, use restrictions, division options and relevant source references in `terms`/`cafeUse`; a curator checks conversions before supplying monthly base rent. In particular, annual per-square-foot quotes require the relevant quoted area; do not substitute parcel floor area.

Use `evidenceType: advertised`, `sign`, `firsthand` or `confirmed`. Confirmed availability additionally requires `confirmedOn` and actual direct authorized confirmation, accepted by the curator. It must not be inferred from an online page. Keep permission documents, contact details and private correspondence off-client and out of Git.

Group sources manually into one canonical unit record. Conflicting/ambiguous identity is held for review; duplicate IDs fail closed. Separate suites stay separate. A divisible offer has one record with its alternative configurations explained in terms; do not count mutually exclusive divisions as simultaneously separate opportunities. Remove withdrawn and revoked records from distributed assets, not just runtime results. Publish reviewed changes through the normal draft PR and independent-review workflow.

Advertisements expire 14 New York calendar days after the page check. Signs/firsthand reports age from observation; confirmed availability ages from confirmation. A page recheck cannot renew the latter three. Default results suppress stale offers; the explicit Needs recheck filter can show cleared stale records with that label. Browser date changes refresh open displays. Recheck before rehearsal.

## Geography, filters and coverage

One geography is active at a time: named-location radius (or union of named-location radii), viewport bounds, or the Brooklyn search envelope. Search this area replaces radius/neighborhood constraints with visible bounds. Filters preserve the viewport; selecting a new location resets it. Listing pins, list and tab count use the same unit query. Composite weights affect ordering, not factual availability. Block requirements and explicit block selection can narrow the unit results separately; approximation is labeled.

The 20 coverage records reproduce only group IDs, representative street stretches, November 29 search date, and main/secondary pass from STOREFRONT_FEASIBILITY.md. Every record is partial and representative-street-only. Matching group IDs do not prove that the displayed portion of a viewport, every frontage, or every source was searched. Do not treat coverage-record counts as inventory counts. New areas need a dated search log; research completion alone does not change the seed or admit an offer.

Personal captures remain private leads with unconfirmed availability. Existing catalog records are labeled prototype research examples. They are not promoted into shared live offers. Missing rent is labeled Rent unknown; it does not establish affordability. Rent/area unknown-value inclusion is explicit.

## Request lifecycle and receiving

The browser can prepare and download a minimal JSON request: geography, rent/area/evidence criteria, unknown-value choices and preparation date. No worksheet, lead, notes, photos or contact details are sent. A download is a handoff file, not delivery to a researcher. Local preparation is tab-only and says not sent or saved.

The private preview exposes `/api/listing-research` only behind its existing session, origin and scope checks. Sending/tracking requires a personal profile; shared-password guests cannot see or create a shared owner's request history. The server derives ownership from the session and accepts no client status or ownership. Requests are written before success is reported. Identical queued/researching requests deduplicate; overlapping areas with different criteria remain distinct. Browser timeout or interruption can leave delivery uncertain; check history before retrying. Late responses cannot overwrite a newly opened dialog.

The file-backed queue is a single-instance pilot facility. It is disabled unless `LISTING_RESEARCH_DIR` is configured to a private writable directory outside `prototype/` (including resolved symlinks). There is no fallback that pretends to receive a request. Missing storage returns unavailable and keeps download available. Deployment/configuration, a persistent host volume, backups and an operations owner are separate enablement decisions, not performed by this implementation. An ephemeral container directory does not meet the durable receiving gate.

Before enabling receiving, Angela must designate the operator, confirm a durable private directory, set actual handling expectations, and establish daily pruning plus deletion/backup handling. No response-time promise is currently made. Request history shows the last 30 days; expiry alone hides rather than physically deletes files. The operator must prune at least daily and on owner deletion requests. Do not enable receiving without that retention operation. The queue stores only the requested geography and listing criteria, not private business worksheets.

## Operator commands on the private host

Set `LISTING_RESEARCH_DIR` in the host environment, then use:

```sh
node scripts/manage_listing_research.mjs list
node scripts/manage_listing_research.mjs status REQUEST_ID researching
node scripts/manage_listing_research.mjs status REQUEST_ID partial /private/path/evidence.json
node scripts/manage_listing_research.mjs prune
```

Allowed operator statuses: researching, completed, partial, source-unavailable, cancelled, failed. Only a real operator action changes them. Completed/partial/source-unavailable require an evidence JSON object with `checkedOn` (YYYY-MM-DD), `streets`, `sources`, and `outcome` (nonempty strings, maximum 1,000 characters each). Record actual scope, dated sources, partial failures, units found and admission shortfall; omit personal details and private terms. Cancelled/failed records can include the same public-safe evidence object. For requested deletion, the host operator removes the owner's records and applicable backups under the pilot retention process; there is no browser-admin or cross-owner endpoint.

Each store mutation uses a shared directory lock and atomic file replacement so server and CLI writes cannot overwrite each other. A busy queue fails explicitly after a bounded wait. If the host dies while holding `.lock`, stop receiving, establish that no writer is running, remove the abandoned lock, then reopen. Do not delete an active lock. File names are owner hashes and should not be exposed publicly.

Completed research does not publish listings, update coverage automatically, or establish that no spaces exist. Add only independently reviewed, permissioned unit records and dated coverage in a subsequent reviewed inventory update. The operator's queue output is private operational data and must not be committed.

## Verification and remaining acceptance

Run `node scripts/tests/listing_search.cjs`, `node scripts/tests/listing_research.mjs`, existing curated/model checks, and the new `scripts/tests/dynamic_listings_journey.cjs` against a local static preview. Browser API cases use synthetic intercepted responses; filesystem/API contract checks exercise the actual store. No real shared offers are bundled. Browser screenshots and synthetic tests do not demonstrate a staffed live service, durable hosted storage, source permission, physical iPhone behavior or owner acceptance.


## Deployment handoff after staging reconciliation · November 29, 2026

The current Dockerfile and both build allowlists copy only prototype/ and preview/. They exclude scripts/manage_listing_research.mjs, so the documented operator command is not available inside the deployed image. Before enabling receiving, approve a packaging change that includes that reviewed CLI (without bundling tests or private evidence), or establish another secure operator path with access to the same persistent store. This is a deployment prerequisite, not a configuration already performed here.

Read-only Railway inspection of the existing phone-preview/phone-preview and site-selector/production service/environment pairs found PREVIEW_OWNER_EMAIL and the browser Maps key configured, with no LISTING_RESEARCH_DIR. The optional GOOGLE_MAPS_ENABLED variable is unset; this does not mean Maps is disabled. Both existing public domains returned healthz 200 and unauthenticated explorer.js 401. These checks cover the currently deployed previews, not this PR. Persistent-volume attachment and write permissions have not been established by these checks.

A private preview of the search UI can keep receiving disabled and retain clearly labeled research examples plus request downloads. For a pilot with active receiving, first approve the deployment destination and reviewed release, provide durable private storage writable by the app user, resolve operator packaging/access, designate the researcher and daily purge/deletion process, and exercise personal-profile isolation, deduplication, request status, failed delivery and persistence across restart on the actual host. Do not enable the single-instance file queue across independent replica filesystems.

For useful shared live inventory, separately admit permissioned unit examples and assign dated rechecks; a successful deploy cannot supply missing rights or establish availability. Before owner use, rehearse the viewport/filter/detail/request journey on the intended iPhone 17 Pro in Chrome and Firefox, accept wording/visuals, and test Google Maps/Places/Street View on the exact hosted origin. The SS-BK-08 record contains an earlier hosted-origin REQUEST_DENIED finding; local success cannot close that host-specific gate. A public production launch still needs the governance charter's separate assurance and release decision.
