<p align="center">
  <img src="brand/Meridian-Logo-Kit/Meridian-Lockup-Ink.png" width="280" alt="Meridian">
</p>

# Meridian · College of Science

**[Open the map · افتح الخريطة](https://nexcore-labs-initiative.github.io/Meridian/)**  ·  [Try Lab 17 · جرّب مختبر ١٧](https://nexcore-labs-initiative.github.io/Meridian/?place=lab17)  ·  [العربية](#العربية)

Meridian is a bilingual indoor map by **NexCore Labs**. Students and visitors can rehearse a route across the College of Science ground floor at Sultan Qaboos University before arriving. **Choose both endpoints yourself, without an account, location permission or camera access.**

> **Independent pilot.** The floor plan is approximate. Lab routes end at a proposed zone. Door locations, distances and accessible paths still need field verification. Do not rely on this map for emergencies.

[![Meridian showing the second of three steps from entrance N2 to the proposed Lab 17 zone](docs/preview/science.png)](https://nexcore-labs-initiative.github.io/Meridian/?place=lab17)

## Try a route

1. Open [Lab 17](https://nexcore-labs-initiative.github.io/Meridian/?place=lab17) and choose **N2** on the Knowledge Street side of the map.
2. Tap **Next** to highlight the turn at the second junction. Use **Previous** to review it. Steps advance manually.
3. Tap the **star** to save the destination or **Share** to send a link. The link contains the destination ID only. Your friend chooses their own start.

Search in Arabic or English for a lab, entrance, staircase, lift or landmark. Try **Long dinosaur** or **ساحة علوم الحاسب**. Use the globe to switch languages.

## العربية

مريديان خريطة تفاعلية من **NexCore Labs** تساعد الطالب والزائر على التدرّب على الطريق في الطابق الأرضي لكلية العلوم بجامعة السلطان قابوس. **تقدر تختار البداية والوجهة يدويًا دون حساب أو إذن للموقع أو الكاميرا.**

افتح [مختبر ١٧](https://nexcore-labs-initiative.github.io/Meridian/?place=lab17)، واضغط رمز الكرة الأرضية للتبديل إلى العربية. اختر المدخل **N2** من جهة شارع المعرفة، ثم اضغط **التالي** لمراجعة الانعطاف عند التقاطع الثاني. النجمة تحفظ الوجهة، وزر المشاركة يرسل رابطها دون نقطة انطلاقك.

المخطط تجريبي مستقل وغير معتمد. ينتهي المسار عند منطقة المختبر التقريبية. مواقع الأبواب والمسافات ومسارات الوصول ما زالت قيد التحقق الميداني. لا تعتمد عليه في الطوارئ.

[معاينة الهاتف بالعربية](docs/preview/phone-ar.png) · [دليل الاستخدام والخصوصية](Science/README.md) · [إرسال ملاحظة](https://github.com/NexCore-Labs-Initiative/Meridian/issues)

## Choose how to start

| Method | Permission | What it does |
| --- | --- | --- |
| Pick a point | None | Choose a starting point and destination on the map or in the route card. |
| Scan a lab sign | Camera for live scanning | Reads a supported code on the device. Confirm the proposed lab zone before routing. |
| Locate | Location | Shows a device estimate and may suggest a nearby entrance. You confirm the start. |

A blue marker shows a recent estimate. A grey marker shows the last known position. The pilot cannot infer the indoor floor or automatically reroute from the marker. [Data storage and calibration limits](Science/README.md)

## Install and use offline

Open **Layers → Install Meridian** or **How to install**. On iPhone, use Safari → Share → Add to Home Screen. Open the installed app online and wait for **Map ready offline** in Layers before disconnecting.

للتثبيت افتح **الطبقات** واختر **تثبيت Meridian** أو **طريقة التثبيت**. بعد التثبيت افتح التطبيق بالإنترنت وانتظر ظهور **الخريطة جاهزة بدون إنترنت** في الطبقات.

## Project status and resources

**Phase 09.1 · Field calibration.** The [survey tool](https://nexcore-labs-initiative.github.io/Meridian/?survey=1) collects optional entrance readings for review. It does not change the public map. [Field guide and tests](Science/README.md)

| Looking for | Start here |
| --- | --- |
| Run locally | Clone the repository and open [index.html](index.html) for the map. Use the published HTTPS site for installation and offline testing. |
| Implementation | [Ground plan](Science/ground.js) · [Route data and guidance](Science/science.js) · [Shortest paths](assets/routing.js) · [Positioning](Science/position.js) |
| Original requirements | [English](docs/SRS.en.md) · [العربية](docs/SRS.ar.md) |
| Earlier experiments | [Palm Court guide](docs/Palm-Court.md) · [3D courtyard preview](docs/phase01/view.jpg) |
| Visual identity | [Logo kit, editable SVG files and icons](brand/README.md) |

## Feedback

[Open a GitHub issue](https://github.com/NexCore-Labs-Initiative/Meridian/issues) with your browser, the steps you tried, the expected result and what happened. For a route error, include the public map codes. **Keep GPS coordinates, survey exports and personal information out of public issues.**

للتبليغ عن مشكلة، اذكر المتصفح وخطوات التجربة والنتيجة المتوقعة وما حدث. استخدم رموز الخريطة فقط، وتجنّب نشر إحداثياتك أو ملف المعايرة.

## Bundled software and fonts

[Three.js r160 · MIT](docs/phase01/THREE-LICENSE.txt) · [Figtree · OFL](assets/fonts/figtree-LICENSE.txt) · [Newsreader · OFL](assets/fonts/newsreader-LICENSE.txt) · [IBM Plex Mono · OFL](assets/fonts/ibmplexmono-LICENSE.txt)
