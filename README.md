# Meridian — Virtual SQU

NexCore Labs is testing first-person navigation in a fictional courtyard. This independent prototype uses no surveyed SQU campus data.

![Palm Court](view.jpg)

Open Meridian.html in a desktop browser with WebGL enabled. All assets are local.

Walk with WASD or the arrow keys and drag to look around. Head slightly right of the central pillar to reach the teal ring at the north arch. Restart returns you to Palm Court.

Three.js r160 is bundled under the [MIT license](THREE-LICENSE.txt).

## Phase 03 · متطلبات البرمجيات

[العربية](docs/SRS.ar.md) · [English](docs/SRS.en.md)

## Phase 04 · التصميم المعتمد

[مبنى فناء النخيل · Palm Court](docs/phase04/MAB-02/README.md)

Open [MAB 02](docs/phase04/MAB-02/index.html) locally with its accompanying files. The fictional plan supports Arabic and English. The earlier MAB 01 is retained for comparison.

![Palm Court](docs/phase04/MAB-02/ground.png)

## Phase 05 · محرك المسارات

[Building graph](docs/phase04/MAB-02/building.js) · [Routing engine](docs/phase04/MAB-02/routing.js) · [Tests](tests/routing.cjs)

Dijkstra computes the shortest available paths from a selected node. Edge costs are in decimetres. Both vertical links use a provisional 4 m cost. The distance displayed excludes vertical travel and waiting. Step-free mode accepts only explicitly verified links in the fictional dataset. Run `node tests/routing.cjs` from the repository root.

جرّب المسار من المواقف إلى A-204. عند إغلاق المصعد يتغيّر المسار إلى الدرج. إذا اشترطت طريقاً دون درجات تظهر رسالة تعذّر الوصول. يمكنك الآن المشي خطوة بخطوة واختيار منعطف مختلف لإعادة حساب المسار من موقعك الافتراضي. [دليل التجربة والاختبارات](docs/phase04/MAB-02/README.md)
