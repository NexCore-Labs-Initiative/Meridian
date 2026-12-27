# Meridian · College of Science pilot

نسخة تجريبية غير رسمية لمراجعة مخطط كلية العلوم. لا تعتمد عليها للتوجيه الفعلي أو الطوارئ. تظهر خريطة الأرضي فقط. تمثّل كتل المختبرات مجموعات تقريبية، ولا تمثّل حدود الغرف أو ترتيب أبوابها. لا توجد مواقع أبواب أو مسارات وصول موثّقة.

نزّل فرع **main** كاملًا. افتح **index.html** محليًا، أو شغّل الأمر التالي من جذر النسخة على جهازك وافتح [الخريطة المحلية](http://localhost:8000/). [النسخة المنشورة](https://nexcore-labs-initiative.github.io/Meridian/)

    python -m http.server 8000 --bind 127.0.0.1

- ابحث عن Lab 17 أو اختر مختبرًا من القائمة. التوزيع مؤقت بين Q1 وQ2.
- اضغط «موقعي» لبدء المتابعة الاختيارية أثناء عرض الصفحة. اختر المدخل المقترح إن كان صحيحًا. يبقى المسار ثابتًا من البداية المؤكدة ويتحرك المؤشر مع قراءات الجهاز. اسحب الخريطة للاستكشاف، واضغط «توسيط» للعودة أو «إيقاف» لإنهاء المتابعة.
- عند مسح لوحة، تحقّق من المنطقة قبل اعتمادها كبداية. القارئ مهيأ للنماذج التجريبية LAB 17 و19 و23 و24 و26 و27. لم يُختبر على لوحات الكلية الفعلية.
- الصور والقراءات تعالج محليًا. لا يرسل التطبيق الإحداثيات إلى خادم ولا يحتفظ بسجل للموقع. على الهاتف استخدم سياقًا آمنًا يدعم الأذونات. رابط localhost على الكمبيوتر ليس رابطًا للهاتف.

## واجهة الخريطة

ابحث عن رقم المختبر في الشريط العائم أو اختره من المخطط. اضغط أيقونة الكاميرا لمسح لوحة. من «الطبقات» يمكنك إظهار أسماء المعالم وخط المسار، وفتح بطاقة اختيار البداية والوجهة. اسحب البطاقة على الهاتف لعرض التفاصيل. يغيّر زر اللغة اتجاه الأدوات مع بقاء اتجاه المخطط ثابتًا.

## Phase 07 · Live location

Tracking is opt-in. A blue dot represents the latest device estimate and a muted marker with a dashed ring represents the last known position. The accuracy halo is illustrative on the schematic. No fix for 20 seconds, an unusable reading or loss of visibility marks the fix stale. The watch pauses in the background and restarts on return. Stop or close the trip to clear it. No journey history is persisted. The direction cone uses absolute compass data when available or the direction of travel from a moving device. A confirmed scan identifies the starting zone separately. A GPS reading does not determine an indoor floor, snap to a corridor or advance instructions.

## Calibration and limits

The north-up sketch uses an estimated centre and scale from the reference view. No entrance has been surveyed. A fix outside the sketch or worse than 35 m is rejected. A provisional suggestion needs accuracy within 20 m, a door within 40 m and a gap to the second door exceeding twice the reported accuracy plus 10 m. These heuristics cannot compensate for unverified map alignment. Distances are straight-line estimates to corridor points. Routes start at the confirmed point, not at the GPS dot. No continuous tracking or Google Maps key is used.

Run **node Science/test.cjs** from the repository root with Playwright and Edge installed. Tests use synthetic positions and generated signs. Verify reference points and real signage on site before relying on any results. The annotated reference photo remains local and is excluded from this repository.

## Phase 08.5 · Offline map

افتح نسخة GitHub Pages على الإنترنت، ثم افتح الطبقات وانتظر «الخريطة جاهزة بدون إنترنت». افتح الرابط نفسه من المتصفح نفسه عند انقطاع الشبكة. قد يؤدي حذف بيانات الموقع أو إخلاء مساحة التخزين إلى الحاجة لزيارة جديدة. يظل تحديد الموقع تابعًا للجهاز والأذونات، ولا تشمل النسخة المحفوظة نموذج فناء النخيل.

Open the published site online and wait for “Map ready offline” under Layers. Reopen it in the same browser. The worker stores only static Science files, excluding location data, search history and camera frames. Browser storage eviction or clearing site data requires another online visit. Device location availability varies. Palm Court is outside the offline package.

GitHub Pages renders the build revision into sw.js. A plain static server skips this build step. Run `node Science/offline.test.cjs` from the repository root with Playwright and Edge to simulate the Pages build locally. Set SCIENCE_URL to the published root URL to test production. A complete new cache replaces the previous version on activation. Reopen the map to use an updated build.

## Phase 09.1 · Field calibration

Open [?survey=1](https://nexcore-labs-initiative.github.io/Meridian/?survey=1) on the same phone and browser for each reading. The pilot codes run west to east along Knowledge Street (N1–N3) and the south plaza (S1–S3). Stand immediately outside the centre of each identifiable doorway. Record any offset or uncertainty. Skip ambiguous entrances.

The tool retains distinct fixes reported at ≤15 m accuracy during a 30-second attempt. At least three are needed to save. Accuracy estimates do not guarantee actual precision. Component medians at N1, N3, S1 and S3 fit a planar similarity transform from the raw sketch (x right, y down) into local east/north metres. N2 and S2 remain independent checkpoints. Review residuals and repeat visits before adopting any estimate. The live projection is unchanged.

Export JSON privately. Do not commit field records. Use **node Science/calibrate.test.cjs** with Playwright and Edge to check synthetic rotation, scale and an 8 m checkpoint offset.

## Install Meridian

Open the published root URL in a regular browser window. Under Layers use Install Meridian or How to install. On iPhone use Safari → Share → Add to Home Screen. Launch the installed app online once and wait for Map ready offline. Browser and installed app storage may differ. Export field measurements before switching contexts.

A new service worker waits for the old clients to close. Save pending measurements, close the app and its browser tabs and reopen it. Updates do not force a page reload. The offline test uses a temporary Edge profile, browser installability checks, a simulated prompt, and two local worker revisions.
