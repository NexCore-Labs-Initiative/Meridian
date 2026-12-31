# Phase 11.3C · GPS bias analysis

**Decision** — Keep [11.3B](filtering.md) live. A single translation worsened all six entrance estimates. Separate north and south offsets look promising when the side is already known, but failed to improve every entrance. No correction is applied to users.

## Field results

The 27 December export contained 60 readings at N1 and S1. The 30 December export contained 179 at six entrances. The live filter emitted 171 positions for the later day. Each comparison scores exactly the same accepted positions before and after experimental correction.

| Evaluation on 30 December | Before | After | Entrances improved |
| --- | ---: | ---: | ---: |
| Fit on the other five entrances | 13.64 m | 19.79 m | 0/6 |
| Fit on the other two entrances on the recorded side | 13.64 m | 6.57 m | 5/6 |
| Use the earlier reading series for the same entrance | 15.29 m | 4.07 m | 2/2 |
| Use the earlier series on the same side for unseen entrances | 12.81 m | 8.04 m | 3/4 |

| Door | Before | Other five | Same side | Earlier day¹ |
| --- | ---: | ---: | ---: | ---: |
| N1 | 24.18 | 25.74 | 9.47 | 2.21 |
| N2 | 21.61 | 22.05 | 5.62 | 6.62 |
| N3 | 14.19 | 14.74 | 9.02 | 9.84 |
| S1 | 6.41 | 14.75 | 7.15 | 5.92 |
| S2 | 6.19 | 19.09 | 2.14 | 7.23 |
| S3 | 9.26 | 22.40 | 6.03 | 8.47 |

¹ All distances in metres. N1 and S1 supply the older offsets for their respective sides. Repeated entrances and new entrances are scored separately above. N1 accounts for most of the improvement on repeated entrances.

## How to interpret the numbers

Replay each stationary record in a fresh live session, at its original timestamps, before corridor matching. Subtract the mapped entrance from each filtered point in plan metres. Estimate a session offset with the median on each axis. For multiple training entrances take the component-wise median of their offsets. Subtract this estimate from each held-out position. Average Euclidean distance within each test entrance, then weight entrances equally.

The northern entrances had positive vertical residuals and the southern ones negative. This describes the relationship to the drawing. It cannot separate phone error from standing position, obstructions or map registration. The side hypothesis came from inspecting these sessions. Earlier-day fits test transfer but the later data already informed filter development. Neither test independently validates indoor walking accuracy.

Before enabling corrections, collect new sessions at marked thresholds on multiple days and devices, plus walks between sides. Evaluate side selection without labels and report wrong entrance suggestions, worst regressions and time to recover near the centre.

## Local reproduction

Run `node scripts/bias.mjs current.json older.json` from the repository root with private survey exports outside the checkout. Omit the older file for single-day analysis. The script prints only per-entrance summaries and aggregate metrics. Right and up are signed median residuals in plan metres. No data is sent or written by the script. Run `node --test core/bias.test.mjs` for synthetic checks.
