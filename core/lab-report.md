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

- Run `node core/lab.mjs --write` from the repo root with the [Core prerequisites](README.md). Two runs produced identical [summaries and failure rows](lab-results.json). Replay a case by profile and seed (index = seed − 10001). A seed is reused across profiles for paired comparisons.
- The first four profiles cycle through 22 entrance-to-zone routes (11 entrances × Q1/Q2). The fifth cycles through [six deliberate deviations](detours.mjs). These are repeated trials on a provisional map. Neither lab doors nor real indoor positioning accuracy were verified.
- One fix per second, walking at 1, 1.25 or 1.5 m/s after five seconds stationary. Noise is uniform per axis. Signal loss uses ±4 m with fixes withheld at seconds 6–17, then an 80 m jump and a reading delayed 15 seconds. Wrong turns use ±4 m. This simulates missing position fixes, not network connectivity.
- Each run stops on its first failure or arrival. Success requires arrival within 3 m of simulated truth by the end of a 12-second destination hold. A timeout means no arrival confirmation, even if the simulated walker reached the target. A false reroute is any route change on a planned walk.
- Wrong turns require exactly one reroute on the true segment and arrival at the original destination. Walking resumes from truth along the suggested waypoints. The exact-segment rule counts an adjacent segment at a junction as a mismatch. No early arrivals, missed reroutes or repeat reroutes were observed before stopping. Turn wording and individual cue correctness were not scored.
- Filter RMSE compares live estimates against truth at 957,919 sample times out of 981,751 frames, excluding missing readings and non-live estimates. The lab reports failures as data. Its hard checks cover run count, preserved destination on initial reroute and clean completion.

## Follow-up

1. Investigate arrival confirmation under ±8 m noise (449 timeouts). Compare final distance and ambiguous matches near the destination before changing thresholds.
2. Replay W2 departures (87 of 151 unnecessary reroutes) and the N3 → e → csDoor → t2 deviation (all 12 segment mismatches). Check junction ambiguity before treating these as distinct wrong corridors.
3. Separate from the 10,000 runs, `node core/matching-benchmark.mjs` **fails** its disrupted profile on this graph. 14,637 of 16,428 matched fixes chose the expected segment (89.10%, required >90%). Available-fix coverage was 67.16% (required >65%). The gate is unchanged. All 34 unit tests and the position, navigation and rerouting benchmarks passed after updating outdated detour paths for the current graph.
