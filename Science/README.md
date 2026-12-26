# Meridian · College of Science pilot

نسخة تجريبية غير رسمية لمراجعة مخطط كلية العلوم. لا تعتمد عليها للتوجيه الفعلي أو الطوارئ. تظهر خريطة الأرضي فقط. تمثّل كتل المختبرات مجموعات تقريبية، ولا تمثّل حدود الغرف أو ترتيب أبوابها. لا توجد مواقع أبواب أو مسارات وصول موثّقة.

نزّل فرع **main** كاملًا. افتح **index.html** محليًا، أو شغّل الأمر التالي من جذر النسخة على جهازك وافتح [الخريطة المحلية](http://localhost:8000/). [النسخة المنشورة](https://nexcore-labs-initiative.github.io/Meridian/)

    python -m http.server 8000 --bind 127.0.0.1

- ابحث عن Lab 17 أو اختر مختبرًا من القائمة. التوزيع مؤقت بين Q1 وQ2.
- يطلب «موقعي» قراءة واحدة من الجهاز. النقطة الزرقاء تقريبية. الدائرة تقدير لدقة الجهاز فقط. أكّد المدخل المقترح أو اختره يدويًا. لا يُستنتج الطابق من القراءة.
- عند مسح لوحة، تحقّق من المنطقة قبل اعتمادها كبداية. القارئ مهيأ للنماذج التجريبية LAB 17 و19 و23 و24 و26 و27. لم يُختبر على لوحات الكلية الفعلية.
- الصور والقراءات تعالج محليًا. لا يرسل التطبيق الإحداثيات إلى خادم ولا يحتفظ بسجل للموقع. على الهاتف استخدم سياقًا آمنًا يدعم الأذونات. رابط localhost على الكمبيوتر ليس رابطًا للهاتف.

## واجهة الخريطة

ابحث عن رقم المختبر في الشريط العائم أو اختره من المخطط. اضغط أيقونة الكاميرا لمسح لوحة. من «الطبقات» يمكنك إظهار أسماء المعالم وخط المسار، وفتح بطاقة اختيار البداية والوجهة. اسحب البطاقة على الهاتف لعرض التفاصيل. يغيّر زر اللغة اتجاه الأدوات مع بقاء اتجاه المخطط ثابتًا.

## Calibration and limits

The north-up sketch uses an estimated centre and scale from the reference view. No entrance has been surveyed. A fix outside the sketch or worse than 35 m is rejected. A provisional suggestion needs accuracy within 20 m, a door within 40 m and a gap to the second door exceeding twice the reported accuracy plus 10 m. These heuristics cannot compensate for unverified map alignment. Distances are straight-line estimates to corridor points. Routes start at the confirmed point, not at the GPS dot. No continuous tracking or Google Maps key is used.

Run **node Science/test.cjs** from the repository root with Playwright and Edge installed. Tests use synthetic positions and generated signs. Verify reference points and real signage on site before relying on any results. The annotated reference photo remains local and is excluded from this repository.
