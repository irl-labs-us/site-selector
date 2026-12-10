# Mapbox preview

The map uses Mapbox GL JS with the Mapbox Light style. Official NYC neighborhood
polygons, ranked block lines and saved state remain app data. Mapbox's required
attribution includes its underlying data providers; do not remove it.

From this checkout, start the local server with your account's **public browser**
token (starts with `pk.`):

```sh
cd /Users/angelaorthmeyer/.codex/worktrees/cafe-setup-milestone-two/site-selector
MAPBOX_PUBLIC_TOKEN='pk.REPLACE_WITH_YOUR_PUBLIC_TOKEN' PORT=8983 node preview/local.mjs
```

Open http://127.0.0.1:8983/ and leave Terminal running. Stop with Ctrl+C before
restarting with a different token. An existing server keeps the environment it
started with; refreshing the browser does not change that environment.

Use Mapbox URL restrictions appropriate to your preview origins. Never use an
`sk.` secret token, a generic server token, or commit a token to the repository.
The server only exposes the explicitly named `MAPBOX_PUBLIC_TOKEN`. Production
configuration is a separate deployment step and has not been performed here.

If the token, SDK, network or WebGL is unavailable, the ranked list and local
block geometry remain usable with a map-unavailable message. The app does not
silently request a Google or OpenStreetMap basemap. No new npm package is needed;
the server loads the pinned official Mapbox CDN assets when a public token exists.

Reference: https://docs.mapbox.com/mapbox-gl-js/guides/get-started/use-with-cdn/
