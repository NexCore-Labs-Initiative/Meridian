# مبنى مريديان الأكاديمي · MAB 01

> تصميم خيالي سابق · Archived design. [النسخة الحالية · Current pilot](../../README.md)

[المخطط التفاعلي](MAB.html) · [الأرضي](ground.png) · [الأول](first.png) · [المتطلبات](../SRS.ar.md)

هذا تصور خيالي للمراجعة قبل النمذجة. افتح ملف HTML محلياً في المتصفح. اختر القاعة ونقطة البداية، ثم اعرض الطابق الأول عند انتقال المسار بين الطابقين. النقطة البنفسجية تمثل نقطة الانتقال. لا توجد بيانات جامعية فعلية.

## مرجع الأبعاد المقترحة

تبدأ الإحداثيات من الركن الشمالي الغربي. يتجه x شرقاً وy جنوباً. جميع الأبعاد بالمتر. ارتفاع الطابق المقترح 4 م. مساحة كل طابق 60 × 30 م. يمتد الممر الأفقي بين y=13 و17 والرأسي بين x=28 و32. لا تمثّل الأبعاد مخططاً إنشائياً أو اعتماداً لإمكانية الوصول.

| الموضع | x | y |
|---|---|---|
| المواقف | 30 | 43 |
| المدخل الجنوبي | 30 | 30 |
| المدخل الغربي | 0 | 15 |
| مركز النافورة | 39 | 35 |
| التقاطع | 30 | 15 |
| الدرج | 26 | 13 |
| المصعد | 34 | 13 |
| أبواب القاعات 01 إلى 04 بالترتيب | 6، 18، 42، 54 | 13 |
| بابا القاعتين 05 و06 | 7، 21 | 17 |
| باب المختبر | 46 | 17 |

الأرضي A-101 إلى A-106 وLAB-101. الأول A-201 إلى A-206 وLAB-201. تنتهي المسارات عند الأبواب. في المرحلة التالية يلزم تحديد مناطق الوصول والعتبات وتجربة تعطل المصعد.

## Reference walks

This offline design study uses fixed corridor geometry. It does not yet implement the Phase 05 routing engine. Coordinates above are metres east and south from the NW corner. Proposed floor elevations are 0 and 4 m.

| From car park to A-204 | Ground | First | Horizontal total |
|---|---:|---:|---:|
| Stairs | 34 m | 32 m | 66 m |
| Lift | 34 m | 24 m | 58 m |

The default stairs route illustrates a choice, not a shortest-path result. Vertical travel and lift wait are excluded. Use A-201 as a second fixture where the stairs are closer. Before modelling, review door spacing, sightlines, signage and how users distinguish the two floors.
