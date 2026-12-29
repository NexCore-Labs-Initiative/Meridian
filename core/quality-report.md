# Phase 10.5 · Route Quality Intelligence

The experimental planner reduced planned turns by **6.36%** while maintaining **9,986 successful journeys out of 10,000**. Only one of the 22 standard entrance-to-zone pairs changed. The sample repeats that pair 364 times. Results measure the model on the pilot graph, not human preferences or field accuracy.

## Decision rule

Use `createRerouter(network, nodes, {quality:true, landmark:scienceLandmark})` with metric east/north points. The supplied endpoints define the trip. Read `initialPlan.nodes` for the selected plan. The default remains distance-only. There are no website or sensor changes.

The planner excludes closed edges and, in step-free mode, any edge without explicit clearance. It considers simple paths within **10% of shortest distance and at most 10 extra metres**. A reverse shortest-path tree bounds the search. Each candidate scores walking metres + 6 per turn + 3 per decision without a known landmark. Lower wins, then shorter distance. These are provisional preferences. Penalties never inflate reported distance or walking time.

Turns follow Core's threshold of over 60 degrees. A decision is a turn or a junction with more than two available links. A reference counts only when the bilingual guide has a cue for that approach. This is planned availability, not guaranteed delivery or visibility. The same ranking applies to both exits of a matched edge after a deviation, counting only the fraction still to walk. Closures invalidate the planner. Enumerating simple alternatives is suitable for this small graph and can become expensive in dense networks.

## Matched replay

| Metric | Phase 10.4 | Phase 10.5 |
|---|---:|---:|
| Successful journeys | 9,986 | 9,986 |
| Arrival timeouts | 13 | 13 |
| Wrong segment | 1 | 1 |
| Initial planned turns | 11,448 | 10,720 |
| Total planned decisions | 26,567 | 26,567 |
| Decisions with a reference | 5,456 | 5,092 |
| Mean planned distance | 109.094 m | 109.154 m |

The same five profiles, seed range, motion generator, detour fixtures and scoring gates were used. The changed route alters the geometry and duration of those walks. Initial plan metrics exclude subsequent deviations. Both the [control](fusion-results.json) and [quality run](quality-results.json) passed 2,000 clean, 2,000 moderate, 1,988 heavy, 1,999 outage and 1,999 wrong-turn walks. Failure rows matched exactly. The second seed range also matched at [9,976 before](fusion-holdout.json) and [9,976 after](quality-holdout.json).

**N3 to Q1** now continues past the east lift before turning west. The previous plan crossed the Computer Science courtyard. It trades one marked decision for two fewer turns, moving from 73.45 m to 75.09 m and from three turns to one. These are sketch estimates. Compare both alternatives with students before adopting the weights.

## Wider coverage

The [route audit](quality-routes.json) compares all 11 entrances against 19 non-entrance pins. Of 209 pairs, 12 changed, 8 had fewer turns and none had more. Across the catalogue, turns fell from 267 to 251, marked decisions rose from 148 to 151, and walking distance increased from 24,555.26 m to 24,591.54 m. The catalogue and the repeated lab trips weight destinations differently.

## Reproduce

Use the [Core setup](README.md) from the repo root. The 56 tests include distance caps, landmark selection, closure handling and partial-edge rerouting. All six benchmark scripts passed.

```sh
node --test core/*.test.mjs
node core/quality-benchmark.mjs --write
node core/lab.mjs --fusion
node core/lab.mjs --quality --write
node core/lab.mjs --quality --holdout --write
```
