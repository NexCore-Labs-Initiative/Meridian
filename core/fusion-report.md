# Phase 10.4 · Synthetic sensor fusion

**9,986 / 10,000 passed, up from 9,922.** This measures the optional Core replay on a provisional graph. It does not measure real phone accuracy. The website, device permissions and default navigation mode are unchanged.

## Paired replay

Same Phase 10.3 graph, landmark guide, five profiles, 2,000 seeds per profile (10001–12000), speed schedule, truth checks, 3 m arrival limit and 12 s destination hold. The second leg of a detour still follows the chosen reroute from the simulated walker's actual location. Reroute timing can differ between runs.

| Profile | Before | With fusion | Change in passes |
|---|---:|---:|---:|
| Clean | 2,000 | 2,000 | 0 |
| ±4 m | 2,000 | 2,000 | 0 |
| ±8 m | 1,924 | 1,988 | +64 |
| Signal loss | 1,999 | 1,999 | 0 |
| Detour | 1,999 | 1,999 | 0 |
| Total | 99.22% | 99.86% | +64 |

[Control](lab-results.json) and [fusion](fusion-results.json) use the same first-failure categories. Timeouts fell from 77 to 13. The wrong-segment count remained one. No early arrivals or unnecessary reroutes were observed. Pairing by seed and profile gives 65 recoveries, 13 persistent failures and one new timeout (heavy, 11910, W1 to Q2). Failures fell 82.1%.

| Position RMSE | Control | Fusion |
|---|---:|---:|
| Live frames with a position sample | 2.689 m | 1.937 m |
| 24,000 missing frames | 9.473 m | 3.209 m |

The first row includes held live estimates on rejected samples. Counts differ (977,490 vs 974,612) because journeys stop on arrival or first failure. The second row covers all 12 missing seconds on 2,000 outage walks. The control holds its last fix. Fusion produced 22,532 diagnostic predictions and fell back to held fixes on the other frames. The improvement in gap estimates did not increase the number of successful outage trips.

A second seed range (30001–32000) gave [9,913 control passes](control-holdout.json) and [9,976 fusion passes](fusion-holdout.json). 67 cases recovered and four regressed. These seeds use the same floor plan and noise model and have been used for earlier sensitivity checks.

## Model and limitations

- The simulator derives one-second stride-distance and heading observations from successive truth positions. A separate seeded stream adds up to ±8° persistent heading error, ±15° per-frame error, ±8% stride bias, ±12% frame scale noise, ±5 cm jitter and 1% drop probability. The filter sees only position samples, timestamps and synthetic movement. It has no access to truth, route or destination.
- The tracker integrates displacement in local east/north metres. It corrects predictions using accepted position fixes and blends the result with the existing tracker. Uncertainty is a heuristic. Precise fixes bypass fusion. Invalid motion breaks the integration chain. Prediction stops after 15 seconds without an accepted anchor. No prediction is accepted as a new fix for matching, rerouting or arrival.
- After a long outage the tracker allows eight seconds for relocalization and awaits renewed movement before blending. A moving, uncertain arrival requires five confirmations instead of three. This can delay an arrival signal. The external scoring rules are unchanged.
- Phone orientation changes, magnetic interference, real step detection and correlated indoor position errors still require field testing. No browser sensor APIs are used.

## Reproduce

From the repository root with the [Core prerequisites](README.md), run the commands below. The baseline comparison checks all saved summary and failure rows. The fusion report was identical across two runs.

```sh
node --test core/*.test.mjs
node core/lab.mjs --check-landmarks
node core/lab.mjs --fusion --write
node core/lab.mjs --check-landmarks --holdout --write
node core/lab.mjs --fusion --holdout --write
```

All 50 unit tests and five benchmarks (position, matching, navigation, rerouting and landmarks) passed.
