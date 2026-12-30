# Phase 10.6 · Ground-floor map validation

The [pilot audit](validation-results.json) found **zero blocking map errors and four warnings**. All 209 combinations of 11 entrances and 19 mapped destinations were reachable on a single connected graph of 43 nodes and 45 open links. Six provisional lab numbers refer to two zones. This audit does not establish individual door locations.

## Field checks still needed

- No surveyed solid-wall segments are available. The wall check was skipped. The validator accepts wall segments in sketch coordinates with gaps for openings. A synthetic wall and a doorway were tested separately.
- The northwest branch ends at an unlabelled point, `nw`.
- The southwest branch ends at another unlabelled point, `sw`.
- Step-free status is unknown on 44 links. The western step is explicitly marked unsuitable. Ordinary reachability does not imply an accessible route.

## Fault injection and closures

On isolated copies the validator caught all **45 single-link deletions** and **30 missing place pins**. Twenty deletions preserved entrance-to-destination reachability and were caught by checking the reviewed links. No closures or edits were applied to the website.

In a separate [single-closure audit](validation-closures.json), closing 25 of the 45 links individually made at least one pair unreachable. This includes entrance stubs and destination branches. The largest modelled impacts were:

| Temporarily closed link | Lost entrance–destination pairs out of 209 |
|---|---:|
| s4 to glass workshop | 64 |
| Glass workshop to east courtyard | 55 |
| East courtyard to Q2 | 46 |

Prioritize checking whether another walkable ground-floor connection joins the two eastern passages near the stairs or benches. These are hypothetical tests of the current sketch. No physical closure or absence of an alternative has been verified.

## Replay against Phase 10.5

| Profile | Before | After |
|---|---:|---:|
| Clean | 2,000 | 2,000 |
| Moderate noise | 2,000 | 2,000 |
| Heavy noise | 1,988 | 1,988 |
| Position outage | 1,999 | 1,999 |
| Wrong turn | 1,999 | 1,999 |
| Total | 9,986 | 9,986 |

The [primary run](quality-results.json) matched the saved summary, gap metrics and every failure row. The 13 arrival timeouts include 12 under heavy noise and one E2 to Q2 outage (seed 11182). The remaining error was a wrong-segment reroute on the N3 deviation toward csDoor (seed 11523). These simulation failures are distinct from map validation errors. The [second seed range](quality-holdout.json) also matched at 9,976 successes in 10,000 trials.

## How it works

The development loader now reads and validates the raw graph before building benchmark routes. The validator checks identifiers, coordinates, lengths, links, projected crossings, pins, lab groups and connectivity. The pilot profile adds expected anchors and corridor chains. Deliberate topology changes require reviewing that profile. A single-level sketch is assumed. The website does not load this code.

From the root with the [Core prerequisites](README.md):

```sh
node --test core/*.test.mjs
node core/validate-pilot.mjs --write
node core/validation-benchmark.mjs --write
node core/lab.mjs --quality --verify
node core/lab.mjs --quality --holdout --verify
```

The audit returns a nonzero exit status on errors. Warnings remain visible for field review. Verification reads the existing simulation baselines without rewriting them.
