# Site Selector

Site Selector is a prototype for independent coffee shop owners looking for their next Brooklyn location. It helps an owner decide which blocks to walk, which storefronts are worth a tour, and what to ask before taking time away from the shop.

The search can start in either place:

- **Start with a storefront.** Save a lead from a “For Lease” sign and compare the space with the shop’s needs. Given the asking rent, expected costs, and earnings per order, how many morning orders would it take to make the space work?
- **Start with a neighborhood.** Explore blocks within a five-minute walk of the Adirondack in Windsor Terrace. Choose a block to visit and a time to observe it, such as the weekday morning rush at a potential storefront’s door.

The prototype uses the same business profile for both searches. Owners can change their assumptions and see which details still need a broker’s answer or a visit. The Brooklyn pilot is awaiting owner testing.

## Contributors

See the [framework guide](FRAMEWORK.md).

## Run the local Google prototype

Start the local entry point with the existing restricted browser key supplied by Railway:

```sh
railway run --project cb68d7c8-f7e3-4ab9-a486-582112e3ab32 --environment production --service site-selector --no-local node preview/local.mjs
```

Open `http://127.0.0.1:8977/`. The server binds only to this computer and injects the same Google Maps, Places and Street View scripts as the authenticated hosted preview. A plain `python3 -m http.server` does not load the Google configuration. Without `GOOGLE_MAPS_BROWSER_KEY`, or with `GOOGLE_MAPS_ENABLED=false`, the existing local map fallback remains available. Generic server keys are never used in the browser.

`PORT` changes the local port; the browser key must allow that origin. `PROTOTYPE_ROOT` can select another checkout's `prototype` directory while retaining this checkout's two Google integration scripts, for reviewing the integration alongside ongoing UI work. Keep provider restrictions in place; never commit a key or pass it in a URL.
