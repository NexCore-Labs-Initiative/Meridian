# Phase 11.2 · Core integration

## نطاق التشغيل

تستخدم الخريطة محركات مريديان محليًا لاختيار الطريق وعرض المعالم حتى دون إذن الموقع. عند تشغيل الموقع وبدء الملاحة، تحدّث القراءات الموثوقة الخطوات والمسافة المتبقية. يظل تحديد الطابق وأبواب المختبرات خارج نطاق هذه النسخة. نتائج الاختبارات التالية تخص بيانات افتراضية.

## Runtime

- [live.mjs](../../core/live.mjs) converts the ground-floor sketch to local metres. Quality planning compares distance, turns and unmarked decisions. The extra distance allowed is the smaller of 10 m and 10% of the shortest distance. Times use physical length, excluding score penalties.
- Directional landmarks use the incoming segment and bilingual descriptions. The selected start and destination remain under user control.
- Location stays opt-in. The fusion tracker uses its position filter only. The app supplies no synthetic displacement, requests no extra motion permissions and does not extrapolate through outages. The compass continues to orient the marker.
- The browser accepts device accuracy up to 20 m for position filtering. Matching needs reported accuracy within 5 m and an offset within 3 m. The marker uses the matched fraction on the corresponding schematic edge. Automatic guidance requires active navigation and fixes younger than 8 seconds. These provisional thresholds cannot eliminate positioning bias.
- Repeated off-route observations can trigger a new path starting partway along the matched segment. The destination stays unchanged. Arrival needs repeated evidence. Next or Previous takes manual control. A temporary detour is discarded on stop, revocation or backgrounding. The last known marker can remain muted while paused.
- The adapter has no network or storage interface. It holds tracking state in memory. No changes to saved places, sharing or explicit survey export. If Core fails to load, the original shortest path and manual steps remain available.

## Local results

| Check | Result |
| --- | --- |
| Browser route plans | 209/209 connected and within the distance limit. 12 differed from the shortest path |
| Browser journey with simulated locations | Passed bilingual landmarks, marker projection, step advancement, arrival, weak signals, detour, manual override, revocation, storage and fallback checks |
| Regression tests | 87 Core checks, 168 routing cases and 168 navigation cases passed |
| Offline | 34 cached files including the engine. Failed update recovery and offline navigation passed |
| Frozen simulations | 9,986/10,000 and 9,976/10,000. All 37 timeouts and one wrong edge matched the baseline |

The simulation compares the original engines with frozen results. The separate [browser test](../../Science/live.test.cjs) exercises the integration through the app with simulated sensor callbacks. Neither measures actual indoor accuracy. Verify the two parallel corridors, both directions through the west lift, and detours on physical phones before broader deployment.

## Build and recovery

Use Node 24 or newer with Edge. Run from the repository root.

```sh
npm install --no-save --no-package-lock --ignore-scripts playwright@1.62.1 esbuild@0.25.12
node scripts/build-live.cjs
node scripts/build-live.cjs --check
node scripts/qa.cjs
```

Commit the generated Science/live.js with its sources. CI checks the build. Pages serves the bundle directly and the service worker caches it for offline use. For rollback follow [the recovery procedure](qa.md#recovery) and revert the integration changes together.
