# 11.3A · Geographic alignment and GPS reliability

ثبّتنا مقياس الرسم وشبكة المسارات. تتغيّر طريقة تحويل إحداثيات الهاتف إلى المخطط فقط عند تشغيل الموقع. ينتظر المحرك قراءتين متوافقتين في البداية وبعد انقطاع الإشارة. تظل البداية اليدوية متاحة، ولم تُضف صلاحيات جديدة.

## Reference and limitations

The four outer facade points (N1, N3, S1, S3) were identified in a north-up Google Earth view dated July 19, 2025. Fit a rotation and translation between the centred sketch and local east/north metres by taking atan2 of summed cross products and summed dot products. Keep 20/66 m per sketch pixel and express the fitted origin at the original sketch point (537, 307). Rotation is about −0.408°. The inverse rotation applies to device fixes. The graph, schematic, path costs and drawing dimensions stay fixed.

| Image comparison | Previous offset | New offset |
| --- | ---: | ---: |
| N2 | 7.60 m | 1.08 m |
| S2 | 9.29 m | 2.17 m |

These two checks were omitted from fitting. They measure agreement with the same image. Roof edges may obscure door thresholds. Neither image alignment nor a small reported accuracy guarantees a correct indoor fix. Validate with independent walks and surveyed points before relying on door-level guidance.

## Acquisition and privacy

The in-memory acquisition filter requires two consistent fixes 0.5 to under 8 seconds apart at startup and after a gap of at least 8 seconds. The allowed separation is 3 m/s times elapsed time plus combined reported accuracy capped at 10 m. The first fix never seeds smoothing. A replacement candidate can recover from a bad first reading. Duplicate timestamps cannot confirm acquisition.

Core rejects fixes at least 8 seconds old and reported accuracy worse than 20 m. Matching and automatic guidance require both estimated uncertainty and reported accuracy within 5 m. Entrance suggestions require a filtered position within 20 m and a clear margin over the next door. A single fix may leave tracking pending. Users can still choose both endpoints manually.

No survey exports, raw device readings or new external services are included. Stopping location clears the candidate. The existing survey tool remains separate. If the optional bundle is unavailable the old north-up projection remains a fallback for manual guidance.

## Verification

Run `node scripts/build-live.cjs --check` and `node scripts/qa.cjs` with the dependencies in [integration.md](integration.md). The four new tests cover rigid alignment, distance preservation, signal recovery and invalid readings. Browser checks exercise the marker, privacy, guidance and offline cache. The two frozen simulations test graph and engine regressions independently of browser GPS acquisition.
