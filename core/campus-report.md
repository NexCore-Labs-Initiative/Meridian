# Phase 10.7 · Multi-building routing

Core now accepts independent building maps, registers each in a common metric plane and routes through explicit door connections. The website and its data are unchanged. [Campus engine](campus.mjs) · [Virtual site manifest](virtual-campus.json) · [Test results](campus-results.json)

## Virtual site

Three fictional, single-level buildings [A](virtual-A.json), [B](virtual-B.json) and [C](virtual-C.json) share entrance codes and room numbers. Two links join each neighbouring pair. The north connections are designated step-free in these fixtures. A trip from A to C passes through B.

- All 324 ordered place pairs were reachable, including 18 same-place checks. The 216 cross-building pairs used the expected number of connections. All 324 also had a step-free plan in this model.
- Closing each link separately left valid alternatives for all 30 ordered room trips, giving 120 checks. A separate mid-trip test rerouted after the first closure and reported an unreachable destination after the second cut off the building.
- Six rooms give 30 distinct nontrivial ordered room trips. Each was walked with 10 seeds at three noise levels, using simulated motion, fusion, matching and guidance. Arrival required a confirmed event within 3 m of simulated truth, with a 12-second destination hold.

| Noise per axis | Within buildings | Across buildings | Early | Timeout | Off-route trips |
|---|---:|---:|---:|---:|---:|
| Clean | 60/60 | 240/240 | 0 | 0 | 0 |
| ±4 m | 60/60 | 240/240 | 0 | 0 | 0 |
| ±8 m | 60/60 | 240/240 | 0 | 0 | 0 |

The 900 walks follow planned routes on simple geometry. They do not include the outage or planted detour scenarios used in the Science replay. No real campus connection or accessibility claim is implied.

## Science compatibility replay

The original pilot is registered as SCI on its own. The same graph now passes through the campus assembler with scoped node, edge and landmark IDs. Only the SCI prefix is removed when comparing failure labels. No fictitious paths are attached to Science.

| Scenario | Phase 10.6 | Phase 10.7 |
|---|---:|---:|
| Clean | 2,000 | 2,000 |
| Moderate noise | 2,000 | 2,000 |
| Heavy noise | 1,988 | 1,988 |
| Signal outage | 1,999 | 1,999 |
| Wrong turn | 1,999 | 1,999 |
| Total | 9,986 | 9,986 |

The [primary run](quality-results.json) reproduced 13 arrival timeouts and one wrong segment. The [second seed range](quality-holdout.json) reproduced 9,976 successes and 24 timeouts. Both checks compare the entire saved summary, gap metrics and failure rows without overwriting the original files.

## Adding a building

Use a unique building ID and a validated map with points, edges, places and calibration. Coordinates are local sketch units, with y down. The origin gives the calibration pivot's east and north offsets in campus metres. The calibration coefficients a and b determine scale and rotation. Store the map separately, then add its filename and links in the site manifest. Each link joins two door codes from distinct buildings. Colons are reserved for scoping IDs. The loader is for trusted local fixtures.

```js
import {virtualCampus} from './virtual-campus.mjs'
const site = virtualCampus()
const trip = site.route('A:101', 'C:101', {closed: new Set([':AB'])})
console.log(trip?.metres, trip?.transfers)
```

The assembler checks each building and the combined geometry. A disconnected initial site fails validation. Runtime closures can return null. Step-free routing uses only explicitly marked links. A building can supply its own landmark function. Direct links represent straight paths on one level. Curved outdoor paths, vertical transitions, automatic building detection and large-scale performance are outside this test.

## Reproduction

Run from the repository root using the [Core prerequisites](README.md). The virtual site is independent of the browser. The Science replays use the local pilot page. All 87 unit tests passed.

```sh
node --test core/*.test.mjs
node core/campus-benchmark.mjs --write
node core/lab.mjs --campus
node core/lab.mjs --campus --holdout
```
