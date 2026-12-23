<p align="center">
  <img src="brand/Meridian-Logo-Kit/Meridian-Lockup-Ink.png" width="320" alt="Meridian">
</p>

[الهوية البصرية · Brand assets](brand/) · [تحميل حزمة الشعار · Download logo kit](brand/Meridian-Logo-Kit.zip?raw=true)

# Meridian — Virtual SQU

**NexCore Labs · Phase 05 · Prototype under review**

Practise the route to a classroom door before your first visit. Choose a starting point, follow landmarks across two floors, and see how the route changes when you take a wrong turn.

تدرّب على الوصول إلى باب القاعة قبل زيارتك الأولى. اختر نقطة البداية واتبع المعالم بين الطابقين، وجرّب منعطفاً مختلفاً لترى كيف يتغيّر الطريق من موقعك الجديد.

[الدليل العربي](#العربية) · [English guide](#english) · [المتطلبات](docs/SRS.ar.md) · [Requirements](docs/SRS.en.md)

> **Fictional building.** This independent study uses no surveyed Sultan Qaboos University data. Do not use it for real-world directions or emergencies.
>
> **المبنى خيالي.** هذا نموذج مستقل لا يستخدم بيانات مسح فعلية لجامعة السلطان قابوس. لا تعتمد عليه للتوجيه داخل الجامعة أو في الطوارئ.

![Palm Court ground floor with the route from parking to A-104](docs/phase04/MAB-02/ground.png)

[الطابق الأول · First floor](docs/phase04/MAB-02/first.png) · [تغيير المسار · Rerouting](docs/phase04/MAB-02/reroute.png) · [الهاتف · Mobile](docs/phase04/MAB-02/mobile.png)

## العربية

### تشغيل الخريطة

نزّل المستودع كاملاً وفك الضغط أو استنسخه باستخدام Git. افتح [ملف الخريطة](docs/phase04/MAB-02/index.html) محلياً من المسار التالي، ثم اختر **العربية** في الشريط العلوي.

```text
docs/phase04/MAB-02/index.html
```

احتفظ بالملفات المجاورة ومجلد الخطوط في أماكنها. تعمل الخريطة دون خادم أو اتصال بالإنترنت بعد التنزيل، ودون تسجيل دخول أو إذن موقع. يعرض GitHub الشيفرة عند فتح رابط HTML مباشرة.

### رحلة من المواقف إلى A-204

1. ابحث عن **A204** أو **A-204** واختر المواقف. على الهاتف افتح **التفاصيل** لتغيير نقطة الانطلاق أو خيارات الوصول.
2. اضغط **ابدأ الرحلة** ثم **الخطوة التالية** مرتين للوصول إلى رواق البوابة مقابل النافورة.
3. جرّب **اختر اتجاهاً آخر** واتجه نحو A-106. لاحظ كيف يعيد المحرك التوجيه من مكانك ويحدّث المسافة والوقت.
4. اتبع الإرشادات إلى الطابق الأول حتى تظهر رسالة الوصول إلى باب A-204. يمكنك إخفاء الخط للتدرّب على تذكّر المعالم.
5. أعد الرحلة وفعّل **محاكاة تعطّل المصعد**. يتحوّل الطريق إلى الدرج. إذا فعّلت **دون درجات** أيضاً، تظهر رسالة تعذّر الوصول. ألغِ المحاكاة لاستعادة المسار.

### قراءة الخريطة والتحكم بها

- تظهر المسافة الأفقية إلى كل باب بالمتر. اللون الفاتح للأقرب والداكن للأبعد. تعني الشرطة الطويلة (—) أن المسافة أو الوقت غير متاح.
- اسحب بالماوس أو بإصبع واحد. استخدم العجلة حول المؤشر أو قرّب وباعد بين إصبعين. يعيد زر الاحتواء الخريطة إلى الوسط.
- تستطيع تبديل اللغة وفحص الطابق الآخر دون فقد موقعك. اختيار قاعة جديدة أثناء الجولة أو بعد الوصول يوجّهك من موقعك الافتراضي الحالي. غيّر نقطة البداية لإعادة الرحلة.
- يتنقل المؤشر بين نقاط محددة في النموذج. الوقت تقديري وحالة المصعد محاكاة. لا يتتبع التطبيق حركة المستخدم الفعلية.

## English

### Run locally

Clone the repository or extract the full ZIP. Open [docs/phase04/MAB-02/index.html](docs/phase04/MAB-02/index.html) from disk with its sibling scripts and fonts intact. GitHub displays HTML source. The local map needs no build, server, sign-in, GPS permission or network connection after download.

### Try a wrong turn

1. Search for **A204** or **A-204**. Choose **Parking**. On a phone, open **Details** for start and access settings.
2. Select **Start walk**, then **Next step** twice. At the gate arcade, the fountain is ahead.
3. Choose **Take another turn** toward A-106. The next instruction, time and distance update from your new position.
4. Follow the revised route to the first floor and check the door code on arrival. Use **Hide line** to practise recalling landmarks.
5. Restart and enable **Simulate lift closure**. The route uses the stairs. Enable **Step-free route** as well to see the unavailable state. Reopen the lift to restore the route.

### Map controls

| Task | Mouse | Touch |
| --- | --- | --- |
| Select a room | Click | Tap |
| Pan | Drag | Drag with one finger |
| Zoom 1×–5× | Scroll over the point of interest | Pinch around the midpoint |
| Recenter | Click Fit | Tap Fit |

The + and − controls remain available. Zoom persists while stepping. Language and floor switches preserve your virtual position. Choose another destination during or after a walk to continue from your current virtual position. Changing the start resets the walk. The map uses lighter teal for shorter horizontal distances and darker teal for longer ones. An em dash means unavailable.

## Routing model · حساب المسار

Palm Court has two floors, 12 classroom doors, two lab doors and three starting points. The courtyard separates the palm and mosaic arcades. Routes end at a door, without entering a classroom or lab.

| Parking → A-204 | Transfer | Horizontal distance | Estimated time |
| --- | --- | ---: | ---: |
| Normal operation | East lift | 86.7 m | 1:38 |
| Lift closed | West stairs | 134.7 m | 2:11 |
| Lift closed, step-free required | Unavailable | — | — |

Dijkstra selects the shortest available path by distance. The graph uses decimetres and assigns each floor transfer a provisional 4 m cost. Step-free mode excludes stairs and any link without explicit step-free status. The displayed distance counts horizontal travel only.

Estimated seconds are rounded up after dividing horizontal metres by 1.2 m/s and adding 18 seconds per stair transfer or 25 seconds per lift transfer. These assumptions include a nominal lift wait. They do not determine route selection.

يختار المحرك أقصر طريق متاح بحسب المسافة. تُحسب لكل انتقال بين الطابقين كلفة افتراضية تعادل 4 أمتار، بينما تعرض الواجهة المسافة الأفقية فقط. يفترض الوقت سرعة 1.2 متر في الثانية ويضيف 18 ثانية للدرج أو 25 للمصعد مع انتظار تقديري. لا تُستخدم هذه المدد لاختيار الطريق.

## Project guide · مراحل التطوير

| Phase | What to explore |
| --- | --- |
| 01 · First-person demo | [Original courtyard](Meridian.html) · [Preview](view.jpg). Open locally in a WebGL browser. Walk with WASD or arrows and drag to look. Aim for the ring just right of the central pillar. |
| 02 · Feasibility | Desktop testing informed the choice of Three.js for 3D. The 2D map runs independently of the 3D library. |
| 03 · Requirements | [العربية](docs/SRS.ar.md) · [English](docs/SRS.en.md). These describe the intended product, including future features. |
| 04 · Architecture | [MAB 01](docs/phase04/README.md) · [MAB 02](docs/phase04/MAB-02/README.md) · [Earlier elevation study](docs/phase04/MAB-02/architecture.html). MAB 02 is the current design. |
| 05 · Navigation | [Building data](docs/phase04/MAB-02/building.js) · [Routing](docs/phase04/MAB-02/routing.js) · [Walk state](docs/phase04/MAB-02/navigation.js) · [Directions](docs/phase04/MAB-02/guidance.js) · [Map](docs/phase04/MAB-02/plan.js) · [Gestures](docs/phase04/MAB-02/controls.js) |

**Review checkpoint.** Development is paused for feedback. The original 3D courtyard is a separate experiment. Continuous walking through MAB 02, synchronized 2D/3D switching and real campus navigation remain outside this build.

**نقطة التوقف.** التطوير متوقف مؤقتاً للتجربة وجمع الملاحظات. تجربة الساحة ثلاثية الأبعاد مستقلة عن خريطة المبنى. المشي الحر داخل المبنى الجديد والتبديل المتزامن بين العرضين واستخدام بيانات الحرم الحقيقي ما زالت خارج النسخة الحالية.

## Verification · الاختبارات

Run from the repository root with Node.js. The first two suites use only Node built-ins.

```sh
node tests/routing.cjs
node tests/navigation.cjs
```

The [routing suite](tests/routing.cjs) checks shortest paths against an independent calculation. The [navigation suite](tests/navigation.cjs) checks step progression, timing, detours and arrival. Each covers 168 combinations of 14 doors, three origins, two access settings and two lift states.

The browser suites require Microsoft Edge and Playwright resolvable by Node. If needed, install Playwright locally with `npm install --no-save --package-lock=false playwright` before running them.

```sh
node tests/walk.cjs
node tests/gestures.cjs
```

[Walk tests](tests/walk.cjs) cover English desktop and Arabic mobile layouts. [Gesture tests](tests/gestures.cjs) exercise mouse dragging, wheel zoom, pinch, one-finger movement and tap selection. Mobile checks use browser emulation. Physical phone testing is pending.

## Bundled software and fonts

[Three.js r160 · MIT](THREE-LICENSE.txt) · [Figtree · OFL](docs/phase04/MAB-02/fonts/figtree-LICENSE.txt) · [Newsreader · OFL](docs/phase04/MAB-02/fonts/newsreader-LICENSE.txt) · [IBM Plex Mono · OFL](docs/phase04/MAB-02/fonts/ibmplexmono-LICENSE.txt)
