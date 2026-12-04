# Next Block owner experience

Angela approved the [Windsor Terrace phone walkthrough](https://www.magicpatterns.com/os/nyDPXwFsovopHs1AidvJMc?file=7wkyYRcXjg1Gm4ifac9ZTF) and authorized implementation on November 30, 2026. The walkthrough uses simulated inventory. The Brooklyn strategy v1.0 and both owner entry paths remain the pilot baseline.

| Decision | Source and status |
| --- | --- |
| Next Block storefront mark, Newsreader headings and Source Sans 3 interface | Angela, accepted in walkthrough review |
| Commit map bounds using Search this area, preview filter counts, preserve selection across map and list | Angela, accepted |
| Blocks with a storefront lead as the walkthrough filter | Angela, accepted in revised walkthrough |
| Offer current shop, projections, and editable example scenarios | Angela, accepted |
| Keep real pilot figures in the tab session. Optional reusable current-shop profile figures belong to a separately enabled environment. | Angela, accepted |
| Owner journey integration, exploration, storefront assessment, calculator/profile implementation, and independent review | Angela approved team assignments. Implementation details delegated to the team. |

## Verification and handoff

The integration lead verifies both phone entry points, map and list behavior, saved places, and session-only finances with fictional inputs. The calculator team exercises the optional profile flow with a mock personal account. Leave NEXT_BLOCK_PROFILE_FIGURES unset for pilot deployments. Only a separately configured environment outside the pilot may set NEXT_BLOCK_PROFILE_FIGURES=enabled to allow authenticated owners to explicitly save, open, or delete their current-shop inputs. No deployment configuration change is part of this branch.

Angela retains merge and pilot acceptance. A successful owner session requires a decision explained from each starting point and a change in the owner’s intended next action. Browser rehearsals cover technical behavior. An owner session and physical-device rehearsal remain open.
