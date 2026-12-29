# Phase 10.2 · Location confidence and reliability

**9,922 / 10,000 passed (99.22%), up 5.55 percentage points.** Core simulation only. The browser app and all benchmark criteria are unchanged. [Baseline](lab-results-10.1.json) · [Current results and failures](lab-results.json)

| Profile (2,000 each) | 10.1 passes | 10.2 passes | 10.2 rate |
|---|---:|---:|---:|
| Clean | 2,000 | 2,000 | 100% |
| Moderate noise | 1,980 | 2,000 | 100% |
| Heavy noise | 1,428 | 1,924 | 96.20% |
| Signal loss | 1,979 | 1,999 | 99.95% |
| Wrong turn | 1,980 | 1,999 | 99.95% |

| First failure | Before | After |
|---|---:|---:|
| Unnecessary reroute | 151 | 0 |
| Arrival timeout | 470 | 77 |
| Wrong segment | 12 | 1 |
| Total | 633 | 78 |

Reproduce with `node core/lab.mjs --write`. Same graph, seeds, truth checks, 3 m arrival threshold and 12 s hold as c49888d. Two runs produced identical logs. Pairing by profile and seed gives 568 recoveries, 65 persistent failures and 13 new failures. Of 77 timeouts, 76 were heavy noise and one was the short E2 to Q2 outage (11182). The N3 deviation still missed a segment at seed 11523.

## Decisions and trade-offs

- A triangular time window weights recent fixes and propagates a noise estimate assuming independent errors. This is a heuristic, not a calibrated confidence interval. Aggregate filter RMSE moved from 2.685 to 2.689 m across unequal frame counts. The gain is in navigation decisions.
- A tie now carries candidate edges. With prior approach evidence, the terminal edge can support arrival through three consecutive fresh readings within the existing radius. A gap clears previous confirmations. Overlap with the planned path suppresses uncertain departures. Rerouting can wait up to five seconds on the same uncertain segment near a junction.
- On the separate disrupted matching benchmark, correct segment selection rose from 89.10% to 90.36% (14,465/16,008). Available coverage fell from 67.16% to 65.45% (16,008/24,460). Both pass the existing >90% and >65% gates, narrowly. The matcher abstains more often. All four benchmarks and 38 unit tests passed.
- Additional sensitivity check with the same generator and seed base 30001 instead of 10001 yielded 9,913/10,000 (99.13%). There were 85 timeouts, one early arrival in heavy noise and one wrong segment. This uses the same routes and noise model. Real indoor signal bias, cue timing and physical doorway accuracy still need field checks.

---

# Phase 10.1 · Virtual Testing Lab

Ground-floor graph at 095d5c8. Synthetic coordinates only. No changes to the app or live tracking.

**9,367 of 10,000 journeys passed (93.67%).** This is an equally weighted stress suite, not the probability that a student will arrive. Heavy noise accounted for 572 of 633 failures.

| Profile | Runs | Passed | Pass rate | False reroute | Arrival timeout | Wrong segment on reroute | Filter RMSE (m) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Clean | 2000 | 2000 | 100% | 0 | 0 | 0 | 0 |
| ±4 m | 2000 | 1980 | 99% | 14 | 6 | 0 | 2.231 |
| ±8 m | 2000 | 1428 | 71.40% | 123 | 449 | 0 | 3.867 |
| Signal loss | 2000 | 1979 | 98.95% | 14 | 7 | 0 | 3.363 |
| Wrong turn | 2000 | 1980 | 99% | 0 | 8 | 12 | 2.207 |
| Total | 10000 | 9367 | 93.67% | 151 | 470 | 12 | 2.685 |

## How to read the results

- Run `node core/lab.mjs --write` from the repo root with the [Core prerequisites](README.md). Two runs produced identical [summaries and failure rows](lab-results-10.1.json). Replay a case by profile and seed (index = seed − 10001). A seed is reused across profiles for paired comparisons.
- The first four profiles cycle through 22 entrance-to-zone routes (11 entrances × Q1/Q2). The fifth cycles through [six deliberate deviations](detours.mjs). These are repeated trials on a provisional map. Neither lab doors nor real indoor positioning accuracy were verified.
- One fix per second, walking at 1, 1.25 or 1.5 m/s after five seconds stationary. Noise is uniform per axis. Signal loss uses ±4 m with fixes withheld at seconds 6–17, then an 80 m jump and a reading delayed 15 seconds. Wrong turns use ±4 m. This simulates missing position fixes, not network connectivity.
- Each run stops on its first failure or arrival. Success requires arrival within 3 m of simulated truth by the end of a 12-second destination hold. A timeout means no arrival confirmation, even if the simulated walker reached the target. A false reroute is any route change on a planned walk.
- Wrong turns require exactly one reroute on the true segment and arrival at the original destination. Walking resumes from truth along the suggested waypoints. The exact-segment rule counts an adjacent segment at a junction as a mismatch. No early arrivals, missed reroutes or repeat reroutes were observed before stopping. Turn wording and individual cue correctness were not scored.
- Filter RMSE compares live estimates against truth at 957,919 sample times out of 981,751 frames, excluding missing readings and non-live estimates. The lab reports failures as data. Its hard checks cover run count, preserved destination on initial reroute and clean completion.

## Follow-up

1. Investigate arrival confirmation under ±8 m noise (449 timeouts). Compare final distance and ambiguous matches near the destination before changing thresholds.
2. Replay W2 departures (87 of 151 unnecessary reroutes) and the N3 → e → csDoor → t2 deviation (all 12 segment mismatches). Check junction ambiguity before treating these as distinct wrong corridors.
3. Separate from the 10,000 runs, `node core/matching-benchmark.mjs` **fails** its disrupted profile on this graph. 14,637 of 16,428 matched fixes chose the expected segment (89.10%, required >90%). Available-fix coverage was 67.16% (required >65%). The gate is unchanged. All 34 unit tests and the position, navigation and rerouting benchmarks passed after updating outdated detour paths for the current graph.
