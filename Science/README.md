# College of Science · دليل الاستخدام

[← Meridian](../README.md) · [Open the map](https://nexcore-labs-initiative.github.io/Meridian/) · [معاينة الهاتف](../docs/preview/phone-ar.png)

![Example route from N2 to Lab 17](../docs/preview/science.png)

## خطّط للمسار دون أذونات

افتح [مختبر ١٧](https://nexcore-labs-initiative.github.io/Meridian/?place=lab17) واختر N2 من الخريطة. استخدم «التالي» و«السابق» للتنقل اليدوي بين الخطوات. افتح «التفاصيل» لتعديل البداية أو الوجهة. زر المشاركة يرسل رمز الوجهة فقط.

تحفظ النجمة الوجهة ضمن المفضلة. يعرض البحث آخر ست نتائج اخترتها، ويمكن مسح السجل دون حذف المفضلة. لا تتطلب هذه الخطوات إذن الموقع أو الكاميرا.

نسخة تجريبية غير رسمية لمراجعة مخطط كلية العلوم. لا تعتمد عليها للتوجيه الفعلي أو الطوارئ. تظهر خريطة الأرضي فقط. تمثّل كتل المختبرات مجموعات تقريبية، ولا تمثّل حدود الغرف أو ترتيب أبوابها. لا توجد مواقع أبواب أو مسارات وصول موثّقة.

نزّل فرع **main** كاملًا. افتح **index.html** محليًا، أو شغّل الأمر التالي من جذر النسخة على جهازك وافتح الخريطة المحلية على `http://localhost:8000/`. [النسخة المنشورة](https://nexcore-labs-initiative.github.io/Meridian/)

    python -m http.server 8000 --bind 127.0.0.1

- ابحث عن Lab 17 أو اختر مختبرًا من القائمة. التوزيع مؤقت بين Q1 وQ2.
- اضغط «موقعي» لبدء المتابعة الاختيارية أثناء عرض الصفحة. اختر المدخل المقترح إن كان صحيحًا. يبقى المسار ثابتًا من البداية المؤكدة ويتحرك المؤشر مع قراءات الجهاز. اسحب الخريطة للاستكشاف، واضغط «توسيط» للعودة أو «إيقاف» لإنهاء المتابعة.
- عند مسح لوحة، تحقّق من المنطقة قبل اعتمادها كبداية. القارئ مهيأ للنماذج التجريبية LAB 17 و19 و23 و24 و26 و27. لم يُختبر على لوحات الكلية الفعلية.
- تُعالج صور المسح محليًا. لا يرفع التطبيق إحداثيات التتبّع إلى خادم ولا يحفظ سجلًا للرحلة. أداة المعايرة المنفصلة تحفظ القراءات التي تختار حفظها، مع توقيتها وملاحظاتك، في المتصفح. على الهاتف استخدم سياقًا آمنًا يدعم الأذونات. رابط localhost على الكمبيوتر ليس رابطًا للهاتف.

## واجهة الخريطة

ابحث عن رقم المختبر في الشريط العائم أو اختره من المخطط. اضغط أيقونة الكاميرا لمسح لوحة. من «الطبقات» يمكنك إظهار أسماء المعالم وخط المسار، وفتح بطاقة اختيار البداية والوجهة. اسحب البطاقة على الهاتف لعرض التفاصيل. يغيّر زر اللغة اتجاه الأدوات مع بقاء اتجاه المخطط ثابتًا.

## Plan a route without permissions

Search for a destination, choose a starting point and use **Next** or **Previous**. On mobile open **Details** to edit the route. The highlighted segment follows the selected instruction. The initial route stays fixed as the device moves.

| Pilot zone | Provisional lab codes |
| --- | --- |
| Q1 · West | 17, 19, 23 |
| Q2 · East | 24, 26, 27 |

The route estimate converts the traced path length using a provisional scale and assumes a walking speed of 1.25 m/s. The western connection has a step. No step-free route is certified.

## Privacy Center · مركز الخصوصية

من «الطبقات» افتح «مركز الخصوصية». لا يطلب فتح المركز إذنًا للموقع أو الكاميرا. إيقاف التتبّع يزيل المؤشر ويُبقي المسار، ويمكن سحب الإذن من إعدادات المتصفح. إيقاف حفظ عمليات البحث الجديدة لا يحذف السجل السابق. مسح القياسات يشمل الملاحظات ولا يحذف الملفات المصدّرة.

Open **Layers → Privacy Center** to inspect location and camera permissions where the browser exposes them. **Check browser** means the permission state is unavailable. Manage grants in browser or device settings. Stop tracking without clearing the route. Pause future search history independently of existing selections. Each clear action requires confirmation and applies to this browser’s storage. Offline map files are separate.

## Privacy and storage

| Feature | Data and controls |
| --- | --- |
| Manual routing | No sign-in, device position or camera required. |
| Search and favorites | The browser stores favorite IDs, the search history preference and, when enabled, up to six recent selections. Use **Clear history** in search or toggle the star on a destination. |
| Sign scanning | [The reader](reader.js) processes frames on the device. Printed door codes are read-only. Only existing LAB codes offer provisional zone confirmation. [Tests and limits](../docs/phase11/scanning.md). |
| Location | Stop tracking to clear the marker. The map does not store a movement log. |
| Sharing | A link includes the destination ID in the URL. Anyone with the link can see it. |
| Survey | Saving a reading stores coordinates, timestamps and accuracy locally. Notes save as you type. Export privately and use the survey's erase button to remove local records. Exported files remain separate. |

## Live location

Tracking is opt-in. A blue dot represents the latest device estimate and a muted marker with a dashed ring represents the last known position. The accuracy halo is illustrative on the schematic. No fix for 20 seconds, an unusable reading or loss of visibility marks the fix stale. The watch pauses in the background and restarts on return. Stop or close the trip to clear it. No journey history is persisted. The direction cone uses absolute compass data when available or the direction of travel from a moving device. A confirmed scan identifies the starting zone separately. The pilot cannot determine your floor.

During navigation, a recent fix with reported accuracy of 5 m or better can advance guidance. A clear corridor match within 3 m places the marker on the drawing. Repeated evidence of a deviation can redraw the remaining route from the matched point. Next or Previous takes manual control for this trip. Stopping location restores the selected endpoints and removes any temporary detour.

مع تشغيل الموقع وبدء الملاحة، تساعد القراءات الموثوقة في تحديث الخطوات وإعادة حساب المسار عند تكرار الانحراف. استخدم «السابق» أو «التالي» للتحكم يدويًا. إيقاف الموقع يحذف نقطة التحويل المؤقتة ويعيد المسار بين النقطتين المختارتين.

## Calibration and limits

The [11.3A registration](../docs/phase11/alignment.md) uses an estimated rotation and offset from aerial facade points. Door thresholds remain unverified. Core waits for two consistent observations at startup and after a gap of 8 seconds. A single device fix may leave the marker pending. A fix outside the sketch or worse than 20 m with Core enabled is rejected. A provisional suggestion needs accuracy within 20 m, a door within 20 m and a gap to the second door exceeding twice the reported accuracy plus 10 m. These heuristics cannot compensate for unverified map alignment. Nearby distances are straight-line estimates to corridor points. The initial route starts at the confirmed point. Tracking runs only while the page is visible. No Google Maps key is required.

Run **node Science/test.cjs** from the repository root with Playwright and Edge installed. Tests use synthetic positions and generated signs. Verify reference points and real signage on site before relying on any results. The annotated reference photo remains local and is excluded from this repository.

## Phase 08.5 · Offline map

افتح نسخة GitHub Pages على الإنترنت، ثم افتح الطبقات وانتظر «الخريطة جاهزة بدون إنترنت». افتح الرابط نفسه من المتصفح نفسه عند انقطاع الشبكة. قد يؤدي حذف بيانات الموقع أو إخلاء مساحة التخزين إلى الحاجة لزيارة جديدة. يظل تحديد الموقع تابعًا للجهاز والأذونات، ولا تشمل النسخة المحفوظة نموذج فناء النخيل.

Open the published site online and wait for “Map ready offline” under Layers. Reopen it in the same browser. The worker stores only static Science files, excluding location data, search history and camera frames. Browser storage eviction or clearing site data requires another online visit. Device location availability varies.

GitHub Pages renders the build revision into sw.js. A plain static server skips this build step. Run `node Science/offline.test.cjs` from the repository root with Playwright and Edge to simulate the Pages build locally. Set SCIENCE_URL to the published root URL to test production. A complete new cache replaces the previous version on activation. Reopen the map to use an updated build.

## Phase 09.1 · Field calibration

**الأولوية الحالية** هي التحقق من أن الطريق المرسوم يطابق الممرات الفعلية. أوقفنا إضافة أدوات جديدة للواجهة حتى نراجع تجربة المشي على أرض الواقع.

**Field checklist** — New interface features are on hold while the pilot is validated.

1. **Alignment.** Measure the four outer entrances and check the two middle entrances independently. Record differences in metres and repeat uncertain readings before changing the live projection.
2. **Route accuracy.** Walk a proposed route in both directions. Check the order of turns, visible landmarks and any steps or blocked links. Compare measured distance and walking time with the estimates.
3. **Destination accuracy.** Check the lab signs and corridor access points. Keep zone labels until individual doors are confirmed.
4. **Permission-free navigation.** Repeat the walk with location and camera access disabled. Check whether someone unfamiliar with the building can follow each instruction from the selected entrance.


افتح [أداة المعايرة](https://nexcore-labs-initiative.github.io/Meridian/?survey=1) من الهاتف. اختر رمز المدخل من الرسم، وقف خارجه عند المنتصف، ثم اضغط «ابدأ القياس» وابقَ ثابتًا لمدة ٣٠ ثانية. اضغط «حفظ القراءة» وكرّر العملية عند كل مدخل تعرفه. لا تخمّن رمز المدخل. صدّر ملف JSON بشكل خاص ولا تنشره في المستودع أو البلاغات.

Open [?survey=1](https://nexcore-labs-initiative.github.io/Meridian/?survey=1) on the same phone and browser for each reading. The pilot codes run west to east along Knowledge Street (N1–N3) and the south plaza (S1–S3). Stand immediately outside the centre of each identifiable doorway. Record any offset or uncertainty. Skip ambiguous entrances.

The tool retains distinct fixes reported at ≤15 m accuracy during a 30-second attempt. At least three are needed to save. Accuracy estimates do not guarantee actual precision. Component medians at N1, N3, S1 and S3 fit a planar similarity transform from the raw sketch (x right, y down) into local east/north metres. N2 and S2 remain independent checkpoints. Review residuals and repeat visits before adopting any estimate. The live projection is unchanged.

Export JSON privately. Do not commit field records. Use **node Science/calibrate.test.cjs** with Playwright and Edge to check synthetic rotation, scale and an 8 m checkpoint offset.

## Meridian Core

[Simulation and position filtering](../core/README.md) run separately from the app. Synthetic results are for engineering comparison only. The live marker still uses the pilot positioning code.

## Development checks

From the repository root, use Node.js with Microsoft Edge and Playwright. If Playwright is missing, run `npm install --no-save --package-lock=false playwright`. Each browser suite launches its own test session.

```sh
node Science/test.cjs
node Science/privacy.test.cjs
node Science/offline.test.cjs
node Science/calibrate.test.cjs
```

Set `SCIENCE_URL` to the published root to test GitHub Pages. Local map previews work from [index.html](../index.html). The [offline suite](offline.test.cjs) serves a simulated Pages build. Tests simulate sensor readings and sign samples. They do not establish indoor positioning accuracy.

## Install Meridian

Open the published root URL in a regular browser window. Under Layers use Install Meridian or How to install. On iPhone use Safari → Share → Add to Home Screen. Launch the installed app online once and wait for Map ready offline. Browser and installed app storage may differ. Export field measurements before switching contexts.

A new service worker waits for the old clients to close. Save pending measurements, close the app and its browser tabs and reopen it. Updates do not force a page reload. The offline test uses a temporary Edge profile, browser installability checks, a simulated prompt, and two local worker revisions.

## Project status and resources

**Phase 09.1 · Field calibration.** The [survey tool](https://nexcore-labs-initiative.github.io/Meridian/?survey=1) collects optional entrance readings for review. It does not change the public map. [Field guide and tests](../Science/README.md)

| Looking for | Start here |
| --- | --- |
| Run locally | Clone the repository and open [index.html](../index.html) for the map. Use the published HTTPS site for installation and offline testing. |
| Implementation | [Ground plan](../Science/ground.js) · [Route data and guidance](../Science/science.js) · [Shortest paths](../assets/routing.js) · [Positioning](../Science/position.js) |
| Original requirements | [English](../docs/SRS.en.md) · [العربية](../docs/SRS.ar.md) |
| Earlier experiments | [Archived floor plans](../docs/phase04/MAB-02/README.md) · [3D courtyard preview](../docs/phase01/view.jpg) |
| Visual identity | [Logo kit, editable SVG files and icons](../brand/README.md) |

## Feedback

[Open a GitHub issue](https://github.com/NexCore-Labs-Initiative/Meridian/issues) with your browser, the steps you tried, the expected result and what happened. For a route error, include the public map codes. **Keep GPS coordinates, survey exports and personal information out of public issues.**

للتبليغ عن مشكلة، اذكر المتصفح وخطوات التجربة والنتيجة المتوقعة وما حدث. استخدم رموز الخريطة فقط، وتجنّب نشر إحداثياتك أو ملف المعايرة.

## Bundled software and fonts

[Three.js r160 · MIT](../docs/phase01/THREE-LICENSE.txt) · [Figtree · OFL](../assets/fonts/figtree-LICENSE.txt) · [Newsreader · OFL](../assets/fonts/newsreader-LICENSE.txt) · [IBM Plex Mono · OFL](../assets/fonts/ibmplexmono-LICENSE.txt)
