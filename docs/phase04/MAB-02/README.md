# مبنى فناء النخيل · MAB 02

> نموذج خيالي مستقل · [Palm Court guide](../../Palm-Court.md) · [النسخة الحالية · Current pilot](../../../README.md)

[المخطط التفاعلي](../../../palm.html) · [الأرضي](ground.png) · [الأول](first.png) · [التصميم السابق](../README.md)

## واجهة الخريطة · Phase 06

تفتح الخريطة على الأرضي دون وجهة أو بداية. ابحث عن القاعة أو المسها ثم اختر البداية من القائمة أو امسح لوحة قريبة. يمكنك المسح أولاً والتجول في الخريطة قبل اختيار الوجهة. لا توجد مناطق وصول جغرافية موثقة لهذا المبنى الافتراضي، لذلك يبقى زر موقع الجهاز معطلاً.

اسحب مقبض البطاقة على الهاتف للتصغير أو التوسيع، أو اضغط «التفاصيل». من «الطبقات» يمكنك إخفاء تدرّج المسافات وخط المسار. يغلق زر × الرحلة ويحتفظ بآخر موضع للاستكشاف.

Open the map with no preset trip. Choose a room and a start in either order. Scan first to explore from a confirmed door. Use Layers for distances and route visibility. Swipe the phone sheet or tap Details for directions and accessibility options.

افتح ملف palm.html من جذر المستودع محلياً. اختر A-204 من المواقف وجرّب الدرج ثم المصعد. كرّر التجربة بعد إخفاء الخط. هل تتذكّر أي الرواقين يوصلك إلى المصعد؟

## أساس الرسم

- مقترح خيالي يستلهم الأقواس والأفنية وألوان الحجر من [وصف الجامعة](https://anwaar.squ.edu.om/About-Anwar/Sultan-Qaboos-University). لم تُستخدم مخططات أو إحداثيات فعلية.
- طابقان بارتفاع مقترح 4 م لكل منهما. أبعاد الغلاف 80 × 50 م والفناء 42 × 18 م. عرض الرواق الاسمي 6 م. الرسم الأمامي تصوري وغير مقياسي.
- يبدأ القياس من الركن الشمالي الغربي باتجاه الشرق والجنوب. كل 10 وحدات رسم تساوي متراً. موضع النقطة بالمتر يساوي ((x−80)/10, (y−70)/10).
- المواقف (40، 54.7) والبوابة الجنوبية (40، 50) والمدخل الغربي (0، 25). الدرج (16، 10) والمصعد (64، 10).
- في كل طابق تقع القاعات 01–03 شمالاً و04 شرقاً و05–06 جنوباً والمختبر غرباً. يتوقف المسار عند الباب. الفناء ليس ممراً علوياً.
- يختار المحرك أقصر طريق متاح عبر الدرج أو المصعد. فعّل «دون درجات» لاستبعاد الدرج، ثم حاكِ تعطّل المصعد لاختبار انقطاع الطريق. المسافة المعروضة أفقية فقط. المخطط تجريبي.
- قبل النمذجة راجع وضوح المعالم، والفروق المطلوبة بين الطابقين، وتوزيع الأبواب، ومسافات المشي. لا يشمل هذا المقترح محرك إعادة التوجيه أو نموذجاً مجسماً.

## Phase 05 · تجربة المشي

ابحث عن A-204 من المواقف، ثم اضغط «ابدأ الرحلة». عند رواق البوابة اختر طريقاً آخر نحو A-106. لاحظ كيف تتغيّر المسافة والإرشادات من موقعك دون العودة للمواقف. بدّل اللغة أثناء المشي أو جرّب تعطّل المصعد. عند الوصول تظهر رسالة برمز الباب. يتحرك المؤشر بين نقاط الشبكة الافتراضية فقط.

[مثال على إعادة التوجيه](reroute.png) · [الهاتف](mobile.png)

Use **Start walk** and **Next step** to advance one graph edge. At a junction use **Take another turn** to leave the route. Directions are relative to the previous segment, with compass headings after floor transitions. Choosing a new room continues from your current virtual position. A new start resets the trip. Language, accessibility settings and closures preserve position.

ETA is rounded up to seconds using horizontal metres divided by 1.2 m/s plus 18 seconds per stair transfer or 25 seconds per lift transfer. These are illustrative assumptions including a nominal lift wait. Routing still minimizes distance, not time. No GPS or live lift status is used.

From the repository root run `node tests/routing.cjs` and `node tests/navigation.cjs`. With Playwright and Microsoft Edge installed run `node tests/walk.cjs` for the desktop and mobile viewport checks.

## Map controls · التحكم بالخريطة

اسحب بالماوس أو بإصبع واحد لتحريك الخريطة. استخدم العجلة عند موضع المؤشر أو باعد بين إصبعين للتكبير وقرّبهما للتصغير. زر الاحتواء يعيد الخريطة إلى الوسط.

Drag with a mouse or one finger. Scroll over the map or pinch to zoom around the pointer or midpoint. Use Fit to recenter. Run `node tests/gestures.cjs` from the repository root with Playwright and Edge.

### Starting position · نقطة البداية

المبنى خيالي، لذا لا يطلب موقع الهاتف. بعد بدء الجولة، ابحث عن قاعة أخرى للمتابعة من آخر نقطة وصلت إليها.

The fictional map has no GPS anchors. For a mapped site, populate `building.arrivalZones` with verified outdoor zones containing `node` (a start ID), `latitude`, `longitude` (decimal degrees), `radius` (metres, at most 50) and `verified: true`. Use HTTPS. The browser can supply a one-time fix automatically if permission was already granted, or on request via Use my location. Only a single matching zone containing the accuracy circle with accuracy at most 20 m qualifies. The app does not store coordinates, track movement or infer indoor floors. A failed match leaves the selected demo/manual origin unchanged. Test with `node tests/location.cjs` from the repository root.

### تحديد الموقع من لوحة قاعة · Room sign OCR

قبل اختيار الوجهة أو بعدها، اضغط أيقونة المسح في الأعلى. افتح [لوحة تجريبية](../../../signs.html) على شاشة ثانية. وسّط الرمز كاملاً في الإطار الفاتح وثبّت الهاتف حتى تتطابق قراءتان تلقائيتان. بعد خمس ثوانٍ دون تطابق يظهر «اقرأ الرمز» مع استمرار المسح. تحقّق من الباب والطابق قبل التأكيد. يمكنك أيضاً اختيار صورة أو تجربة لوحة جاهزة. لا تُرسل الصور إلى خادم. هذه قراءة لموضع اللوحة عند المسح فقط وليست تتبعاً مستمراً.

Tap **Scan sign** before or after choosing a destination. Two consecutive matches pause scanning for confirmation. After five seconds without a match, **Read sign** becomes available while automatic scanning continues. For live capture use a supported browser on HTTPS or localhost with camera permission. Display [one fictional sign](../../../signs.html) on a second device. Fill the frame with the light area and keep the full code visible. A photo or the built-in sample also works. Confirm the door and floor to route from that door. Cancel to preserve the trip.

The local reader matches isolated glyphs on the 14 MAB signs. It is designed for upright, dark monospaced letters on light paper. Glare, clutter, different fonts and perspective can cause missed or incorrect matches. The building graph supplies the floor. No GPS or remote OCR service is used. Run `node tests/signs.cjs` from the repository root for synthetic image and camera tests.
