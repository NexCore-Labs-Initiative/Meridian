# Phase 11.3B · Advanced GPS filtering

The browser now checks successive accepted fixes for implausible jumps before feeding the fusion tracker. The pedestrian allowance is 3 m/s plus at most 4 m of combined uncertainty per interval. A rejected jump does not enter either history. The [acquisition rules](alignment.md) still apply at startup and after signal loss.

A short history of consistent directional progress enables a faster response. Weak fixes need at least five seconds of evidence, stronger ones three. After walking, the filter avoids pulling the marker back towards older positions while the previous window expires. Otherwise it smooths fluctuations with a three-second time constant and limits extra lag to 1.5 m relative to the smoothing target. Fixes rated at 1 m or better retain the existing direct response. Guidance still requires uncertainty within 5 m. The filter never reduces reported uncertainty to qualify a fix.

## Stationary field replay

The same 179 readings from six entrance sessions were replayed in order through the live adapter at their recorded times, with a fresh session per entrance. Both versions emitted 171 positions. Distances use the unchanged plan scale before corridor snapping. Each session starts with zero travel. Only aggregates are published.

| Metric | 11.3A (3077759) | 11.3B |
| --- | ---: | ---: |
| Total apparent travel at rest | 27.87 m | 23.36 m |
| Largest consecutive movement | 1.62 m | 0.76 m |
| 95th percentile of 165 movements | 0.55 m | 0.46 m |
| Mean distance to mapped entrance, equal weight per session | 13.62 m | 13.64 m |

Apparent travel fell in all six sessions. Distance to the mapped entrance worsened in five, most at S3 (8.68 to 9.26 m). Two session means still exceed 20 m. The sessions informed tuning and provide no independent proof of absolute accuracy. Persistent GPS bias and doorway registration need separate field checks.

## Walking simulation

Straight track at 1.25 m/s, one fix per second for 60 samples, no injected noise. Mean along-track lag over seconds 11–59 was 0.93 to 0.39 m at 3 m reported accuracy, 1.80 to 0.39 m at 5 m and 3.98 to 1.32 m at 10 m. The last case is display only. Irregular fixes, turns or noisy walks may respond more slowly. Validate these on site before drawing conclusions about walking accuracy.

Run `node --test core/gps-filter.test.mjs` for synthetic regression checks and `node scripts/qa.cjs` for the full suite. The frozen campus simulations exercise the routing engines separately from this browser filter.

The filter keeps session state in memory and clears it on stop. It adds no storage, permissions, uploads or map changes. Manual routing remains available without location access.
