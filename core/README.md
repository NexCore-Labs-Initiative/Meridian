# Meridian Core · Simulation and position processing

محرك تجريبي مستقل لا يغيّر واجهة مريديان أو التتبّع المباشر. النتائج من بيانات افتراضية فقط. لا تعتمد عليها لتقدير دقة الهاتف داخل الكلية.

The app does not import these modules. The benchmark opens a fresh local Edge session, reads the existing route graph and provisional scale, and generates synthetic fixes in memory. It does not start device sensors or write field data.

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
