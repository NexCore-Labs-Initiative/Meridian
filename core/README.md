# Meridian Core · Simulation and position processing

تستخدم الخريطة الآن محركات التخطيط والمعالم والتتبّع محليًا. نتائج المحاكاة لا تقيس دقة الهاتف داخل الكلية.

The [browser adapter](live.mjs) connects the pilot to Core. See the [integration notes](../docs/phase11/integration.md) for build and rollout details. The benchmark opens a fresh local Edge session, reads the existing route graph and provisional scale, and generates synthetic fixes in memory. It does not start device sensors or write field data.

## Reproduce

From the repository root with Node.js (tested on v26), run:

```sh
node --test core/position.test.mjs
node core/benchmark.mjs
```

Only the second command needs Playwright and Microsoft Edge. See the [pilot test setup](../Science/README.md#development-checks).

## How to use the modules

- [simulate.mjs](simulate.mjs) walks an ordered polyline in metres. Each frame has a timestamp, independent ground truth and either a noisy sample or a missing reading. Set seed, speed, intervalMs, noise, pauseMs, arrivalMs and optional faults indexed by sample number. Faults support dx, dy, delayMs, accuracy and drop.
- [position.mjs](position.mjs) converts browser fixes to local east/north metres using localPlane(origin).fromFix(fix). The fromSketch function accepts raw sketch points and the survey estimate with x, y, a and b. Use the same reference origin for both streams. Never substitute screen pixels for raw sketch coordinates.
- Create one tracker per session. Pass update(sample, now) for fixes and tick(now) for gaps, using a nondecreasing clock in the same millisecond timebase as the fix timestamps. Check accepted, reason and state before using point. Reset at session end. The tracker takes no route or ground truth as input.

Provisional defaults reject reported accuracy above 20 m, old, future or duplicate fixes, and jumps beyond 3 m/s times elapsed seconds plus the two reported accuracy radii. An exponential filter adapts to sample spacing and reported accuracy. Fixes reporting 1 m or better bypass smoothing after validation. After 20 seconds without a good reading, the last estimate becomes stale. A fresh valid fix restarts the estimate without extrapolating or matching to a corridor.

## Synthetic baseline

Ten entrances × two lab zones × ten seeds × four scenarios. Samples are one second apart. Walking speed is 1.25 m/s following a 10-second pause. Standing trials last 60 seconds. Noise is uniform within ±4 m per axis, with reported accuracy set to 4 m. The clean control has zero noise and reports 1 m accuracy.

| Scenario | Runs | Paired samples | Raw RMSE (m) | Processed RMSE (m) |
| --- | ---: | ---: | ---: | ---: |
| Standing | 200 | 12,200 | 3.31 | 1.94 |
| Clean walk | 200 | 21,620 | 0.00 | 0.00 |
| Noisy walk | 200 | 21,620 | 3.31 | 2.26 |
| Disrupted walk | 200 | 22,620 | 8.18 | 2.23 |

Disrupted trials inject an 80 m jump, a weak reading, a delayed fix and a 25-second blackout. A 30-second end pause allows recovery even on short routes. RMSE is the square root of mean squared horizontal error on paired timestamps, including held live estimates when a sample was rejected. Blackouts have no raw reading to compare. The benchmark reports missing and stale frames separately, which can overlap.

These trials share geometry and reuse seeds. They measure filter behavior under the stated assumptions, not independent field accuracy. Persistent bias, false high precision and sustained drift can still mislead the filter. Before live integration, use independent checkpoints and timed real walks to check alignment, lag at turns, recovery and rejection rates. Keep private survey records out of Git.

## Corridor matching

محرك مطابقة الممرات تجريبي ومنفصل عن الخريطة المنشورة. التغطية تعني نسبة اللحظات التي أصدر فيها المحرك مطابقة. صحة المقطع تُحسب فقط عند وجود مطابقة.

Run `node --test core/*.test.mjs` and `node core/matching-benchmark.mjs` from the project root. Both benchmarks use the same [local graph reader](pilot.mjs) and require Edge and Playwright. Unit tests require Node only.

[Matching](matching.mjs) takes an undirected graph in local metres. Supply a points object keyed by node ID with x and y properties and an edges array with name, a, b and open fields. Rebuild the snapshot when closures or calibration change. Endpoint distance precomputation is cubic in node count and intended for the small pilot graph.

```js
const create = corridorNetwork({points, edges}, new Set(closedEdgeNames))
const matcher = create()
const tracker = createTracker()
for (const {sample, now} of frames) {
  const state = sample ? tracker.update(sample, now) : tracker.tick(now)
  const result = matcher.update(state, sample?.accuracy)
  // Use result.point only when result.reason === 'matched'.
}
```

Each fix is projected onto open segments within 1.5 times reported accuracy, bounded to 1.5–6 m. Readings worse than 10 m are withheld. A previous match constrains walking distance along the network using elapsed time, 3 m/s and both accuracy radii. Detours increase the candidate score. Near ties yield no match, including some exact junctions. Continuity expires after 8 seconds without a match. Missing fixes never generate positions. The engine receives neither the intended destination nor the reference route.

### Synthetic results

20 routes × 10 seeds × 3 scenarios. Same noise and blackout settings as the position benchmark above. Coverage includes missing frames. Correctness is exact segment agreement among matched frames. Both RMSE columns use only matched frames. At the destination, the last traversed segment is the reference.

| Scenario | Matched / all frames | Coverage | Correct segment among matches | Filtered RMSE | Matched RMSE |
| --- | ---: | ---: | ---: | ---: | ---: |
| Clean | 20,640 / 21,620 | 95.5% | 100% | 0 m | 0 m |
| Noisy | 18,668 / 21,620 | 86.3% | 96.0% | 2.256 m | 1.799 m |
| Disrupted | 15,837 / 27,620 | 57.3% | 90.3% | 2.291 m | 1.837 m |

Disrupted walks include 5,000 missing frames and 6,183 ambiguous frames. Simulated walkers follow the same sketch used for projection. Field performance, persistent offsets and the ability to distinguish close parallel corridors after a long outage remain unverified. Do not use this output for automatic navigation yet.

## Navigation intelligence

[Navigation](navigation.mjs) tracks progress for simulated and live routes. Build one instance per simple route using the same open edges as the matcher and ordered node IDs. Rebuild it after changing the planned route or graph. Coordinates are east/north metres and timestamps are milliseconds.

```js
const nav = createNavigation(network, route.nodes)
for (const {sample, now} of frames) {
  const estimate = sample ? tracker.update(sample, now) : tracker.tick(now)
  const match = matcher.update(estimate, sample?.accuracy)
  const result = nav.update(match, now, estimate)
  // Inspect state, events, progress, remaining and next. Progress is in metres.
}
```

Turns over 60 degrees and straight junctions are reported after moving 1.5 m beyond the node. Two readings more than 4 m behind progress confirm a backtrack. Three consecutive off-path matches away from the junction confirm departure. A subsequent on-path match reports rejoining. After an 8 s gap the engine reacquires without replaying missed turns. Arrival needs three successive observations within a provisional 3 m zone (reduced on short routes). A tied or adjoining segment can support proximity only after a recent approach. Arrival means proximity to the model endpoint, not confirmation of a door. No automatic route recalculation is performed.

Run `node core/navigation-benchmark.mjs` with the same setup as the matching benchmark. The 20 pilot routes × 10 seeds each include a 12 s pause at the destination. Clean and noisy walks both registered 200/200 arrivals without reported departures or arrivals beyond 3 m of synthetic truth. The noisy runs emitted 198 turn events versus 200 clean. Counts do not prove each event was correct. A separate 50 seeds on one deliberate detour from N2 via c to d and back registered 50 departures, rejoins and arrivals. These cases informed the thresholds. Test other junctions, timing and real measurements before enabling live guidance.

## Smart rerouting

[The rerouter](rerouting.mjs) wraps navigation in a per-trip session. Use the same undirected local-metre graph for tracking and routing. Initial nodes must form a simple open route. Step-free mode requires explicitly certified links throughout.

```js
const session = createRerouter(network, plannedNodes)
for (const {now, sample} of frames) {
  const estimate = sample ? tracker.update(sample, now) : tracker.tick(now)
  const match = matcher.update(estimate, sample?.accuracy)
  const result = session.update(match, now, estimate)
  // result.change contains from, waypoints, metres and reason only on replacement.
}
```

A confirmed departure triggers a reverse shortest-path tree rooted at the original destination. Compare both exits including partial-edge distance. Exclude suffixes that double back across the current segment. Follow change.waypoints from the matched position. The internal navigation path includes the full leading segment to preserve the original edge fraction. An eight-second cooldown limits repeated changes.

Call session.setClosed(edgeNames) with the complete set of current closures and rebuild the matcher with the same closures. A blocked plan needs a fresh match on an open segment. Treat awaiting-fix and unreachable as suspended guidance. A change in closures invalidates the cached tree. Recreate the session for a different destination.

Run node --test core/*.test.mjs and node core/rerouting-benchmark.mjs from the repository root. Six detour paths, twenty seeds and two noise profiles produced 240 simulated detours. Each reached the original zone after one replacement. None of 800 on-route controls triggered a replacement. These simulations follow the computed alternative from the simulated walker position and use the same schematic as routing. They do not validate actual entrances, accessibility, outages on real phones or field accuracy.

## Phase 10.1 · [Virtual Testing Lab](lab-report.md)

Run `node core/lab.mjs` from the repository root using the same Edge and Playwright setup. Add `--write` to regenerate the synthetic failure log.

## Phase 10.3 · [Landmark Intelligence](landmark-report.md)

Run `node core/landmark-benchmark.mjs` for bilingual cue checks and `node core/lab.mjs --check-landmarks` for a read-only comparison against the Phase 10.2 results.

## Phase 10.4 · [Synthetic sensor fusion](fusion-report.md)

Use `node core/lab.mjs --fusion` for the optional replay. Motion is simulated locally. No device access is requested.

## Phase 10.5 · [Route Quality Intelligence](quality-report.md)

Use `node core/lab.mjs --quality` for fusion with optional route ranking and `node core/quality-benchmark.mjs` to audit the full pilot catalogue.

## Phase 10.6 · [Map Validation Engine](validation-report.md)

Run `node core/validate-pilot.mjs` for the ground-floor audit and `node core/validation-benchmark.mjs` for isolated link and place removal tests. Use `node core/lab.mjs --quality --verify` to check the saved replay.

## Phase 10.7 · [Multi-building routing](campus-report.md)

Run `node core/campus-benchmark.mjs` for the fictional campus and `node core/lab.mjs --campus` for the 10,000-trip Science compatibility check.

## Phase 11.3C · [GPS bias analysis](../docs/phase11/bias.md)

Run `node scripts/bias.mjs current.json older.json` locally to compare entrance offsets across surveys. Keep private exports outside the checkout. These experiments leave live tracking unchanged.
