# Phase 11.1 · Stability and quality assurance

## Local verification

Windows, Edge via Playwright 1.62.1. These are automated checks with simulated inputs and viewport sizes. Physical device coverage and indoor accuracy remain unverified.

| Check | Result |
| --- | --- |
| Core | 87 tests passed |
| Routing and navigation | 168 route cases and 168 navigation scenarios passed |
| Pilot map | 209 of 209 entrance–destination pairs reachable, 43 nodes, 45 open connections |
| Frozen simulation | 9,986 of 10,000 passed. 13 timeouts and one wrong edge |
| Independent holdout | 9,976 of 10,000 passed. 24 timeouts |
| Science | Search, keyboard selection, zoom, route preview, guidance, privacy and calibration passed |
| Touch regression | N2 reachable after selecting Lab 17 at 320×640, 375×812, 390×920 and 430×932 in English and Arabic |
| Palm Court | Sign scan, location, gestures and walk-through passed |
| PWA | 33 files cached. Rejected an incomplete update, activated a complete update after tab closure and preserved favorites. Offline deep link, reload, routing and reconnect passed |

Both journey sets match their saved results including each failure. A passing regression check means those known failures have not changed. The four pilot warnings cover missing wall verification, unnamed ends nw and sw, and unknown step-free access. Keep lab destinations provisional pending a field survey.

## Repeat the checks

Use Node 24 or newer with Microsoft Edge installed. From the repository root run

```sh
npm install --no-save --no-package-lock --ignore-scripts playwright@1.62.1
node scripts/qa.cjs core
node scripts/qa.cjs browser
```

Leave SCIENCE_URL unset for the local update tests. The Meridian QA workflow runs both jobs independently on pull requests to main, pushes to main and manual dispatch. Check both results before merging. Pages deploys independently. This workflow does not enforce branch protection.

## Recovery

1. Identify the last good release and failing commit. Revert just the failing change on a recovery branch with `git revert <sha>`. Preserve unrelated work and review conflicts.
2. Run both suites and review the recovery pull request. Merge after both checks pass.
3. Compare the deployed release.json revision with the new main commit. Verify the live route and privacy flow online.
4. Finish active trips, close all Meridian tabs and installed windows, then reopen online to activate the update. Check the saved map and favorites before retrying offline. Avoid clearing user storage.
