# Phase 10.3 · Landmark Intelligence

The opt-in Core guide adds Arabic and English landmark events. No browser code, live location settings, route costs or arrival rules changed. The catalogue uses ground-floor observations and the provisional sketch. No photos, coordinates from personal survey files or phone logs are included.

## What the walker hears in a future integration

From S1 toward N1 at the west lift

> واصل السير عند المصعد الغربي، الديناصور طويل الرقبة على يسارك والديناصور ذو الأشواك على يمينك

In reverse

> Continue straight past the west lift. Look for the spiny dinosaur on your left and the long-necked dinosaur on your right.

An approach table assigns sides relative to the planned walk. The hall uses Administration and Mathematics. Other anchors include the dinosaur exhibits, Computer Science courtyard, east courtyard with blue benches, lift directories, stairs behind the tree, Earth Science labs, glass workshop, physics labs, Computer Science and Statistics. Courtyard crossings and passing along the arcade have different instructions. The exhibits are never made walkable. Room and workshop references are approximate areas.

## Implementation

Pass `{landmark: scienceLandmark}` from `core/landmarks.mjs` to `createNavigation` or `createRerouter`. Read events with `type === 'landmark'` from the navigation snapshot. Each carries the planned node, action, references, estimated metres to the node, and ar/en strings. A new route rebuilds the guide. The default remains off.

Each qualifying approach emits once per route, on a fresh match within 10 estimated metres on the incoming segment. Signal gaps and ambiguous fixes produce no new hints. Approaches without a known reference use ordinary navigation. A short leg or a skipped match can mean no prompt. The directions assume the walker follows the planned heading. Actual visibility, timing and recognition require a walk-through.

## Comparative replay

Run `node core/landmark-benchmark.mjs` from the root. This exercises 22 entrance-to-zone routes and their reverses, ten seeds per direction, with three noise levels. Each frame is compared against normal navigation after removing only the landmark events.

| Noise per axis | Walks | Walks with hints | Hints | Arrival events |
|---|---:|---:|---:|---:|
| Clean | 440 | 400 | 1,300 | 440 |
| ±4 m | 440 | 400 | 1,269 | 440 |
| ±8 m | 440 | 400 | 1,152 | 428 |
| Total | 1,320 | 1,200 | 3,721 | 1,308 |

All 156,000 snapshots matched the control. All emitted hints passed checks for bilingual text, direction against graph geometry, on-route intermediate node, range and no repeat at the same node. These checks do not establish real-world accuracy. In 120 walks no hint fired. Twelve high-noise walks lacked an arrival event in both modes. Four additional clean runs check the west lift in both directions, Earth Science and the east lift.

Run `node core/lab.mjs --check-landmarks` to compare the original 10,000 journeys with the saved Phase 10.2 report. The entire summary and failure rows matched, with 9,922 passes, 77 timeouts and one wrong segment. This is a regression check on navigation, not a score for the wording of hints.

Run `node --test core/*.test.mjs` for 43 tests including five new landmark cases. A closure test replaces straight-ahead advice with a turn toward Mathematics.
