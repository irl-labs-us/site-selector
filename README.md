# Site Selector

Site Selector is a prototype for independent coffee shop owners looking for their next Brooklyn location. It helps an owner decide which blocks to walk, which storefronts are worth a tour, and what to ask before taking time away from the shop.

The search can start in either place:

- **Start with a storefront.** Save a lead from a “For Lease” sign and compare the space with the shop’s needs. Given the asking rent, expected costs, and earnings per order, how many morning orders would it take to make the space work?
- **Start with a neighborhood.** Explore blocks within a five-minute walk of the Adirondack in Windsor Terrace. Choose a block to visit and a time to observe it, such as the weekday morning rush at a potential storefront’s door.

The prototype uses the same business profile for both searches. Owners can change their assumptions and see which details still need a broker’s answer or a visit. The Brooklyn pilot is awaiting owner testing.

## Contributors

Start with [AGENTS.md](AGENTS.md) and the [startup index](docs/coordination/AGENT_STARTUP.md).
Site Selector uses the framework’s on-demand skills; its specification, installer,
examples and reusable templates live in the
[Agentic Organization Framework repository](https://github.com/irl-labs-us/agentic-org-framework).

For Claude Code, this project enables `agentic-org@irl-labs`. Install it once:

```text
/plugin marketplace add irl-labs-us/agentic-org-framework
/plugin install agentic-org@irl-labs
```

For Codex, clone the framework outside this project and run its documented skills
installer. Use the revision recorded in `.agentic-org.generated.json` to reproduce
this project’s baseline:

```sh
git clone https://github.com/irl-labs-us/agentic-org-framework ~/agentic-org-framework
cd ~/agentic-org-framework
git checkout ba5993f6ec8935d1d929ffb8c05836c019659b0a
python3 scripts/install_skills.py
```

Restart the agent session after installation. Use one installation route per agent.
To maintain this project’s generated controls, run `scripts/scaffold_framework.py`
and `scripts/framework_doctor.py` from that external framework clone with
`--target <site-selector checkout>` and `--repo <site-selector checkout>`, respectively.
Local configuration, project records and the scripts used by CI remain here.
Framework upgrades are separate, reviewed changes.

Run the Python checks with `python3 -m pytest` after installing `pytest`, `numpy`,
`scipy`, `shapely` and `scikit-learn`, as in the Product checks workflow.

## Run the local Google prototype

Start the local entry point with the existing restricted browser key supplied by Railway:

```sh
railway run --project cb68d7c8-f7e3-4ab9-a486-582112e3ab32 --environment production --service site-selector --no-local node preview/local.mjs
```

Open `http://127.0.0.1:8977/`. The server binds only to this computer and injects the same Google Maps, Places and Street View scripts as the authenticated hosted preview. A plain `python3 -m http.server` does not load the Google configuration. Without `GOOGLE_MAPS_BROWSER_KEY`, or with `GOOGLE_MAPS_ENABLED=false`, the existing local map fallback remains available. Generic server keys are never used in the browser.

`PORT` changes the local port; the browser key must allow that origin. `PROTOTYPE_ROOT` can select another checkout's `prototype` directory while retaining this checkout's two Google integration scripts, for reviewing the integration alongside ongoing UI work. Keep provider restrictions in place; never commit a key or pass it in a URL.
