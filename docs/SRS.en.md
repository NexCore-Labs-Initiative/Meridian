# Meridian — Virtual SQU | Software Requirements Specification

> This Phase 03 draft describes the original product vision, including future 3D features. See the [current pilot](../README.md) for what works today.

[العربية](SRS.ar.md) · NexCore LABS · Phase 03 · v0.1 · Draft for review

## 1. Purpose and boundary

Similar corridors, multiple entrances and unfamiliar floor layouts can leave new students and visitors asking repeatedly for directions. Meridian helps them rehearse a route at home and recognize the turns on arrival. Returning students, parents and new staff can use the same tools.

**Primary journey.** A student enters A-204, selects the car park and chooses a view. They follow the arches, change floors and walk to the labelled door themselves. The code and route are illustrative. The student can rehearse in 2D alone. Neither GPS nor a login is required.

The Palm Court demo at commit 0cc1ca0 established first-person movement. Phase 02 evaluated Three.js. This document specifies the next prototype. It makes no claim of SQU endorsement, campus accuracy or suitability for live or emergency directions.

## 2. Level 2 scope

Model the public approach and exterior, paths, entrances, exits, corridors, signs, recognizable landmarks, stairs, lifts, floors and destination doors. Future approved areas may include bus stops and public services. Stop at the door. Exclude classroom and lab interiors, equipment, private offices, restricted areas, sensitive infrastructure and personal records.

**Proposed test building.** Meridian Academic Building (MAB) is fictional. Plan a car park, courtyard, fountain, two entrances, ground and first floors, 12 classroom doors, two lab doors, intersecting look-alike corridors, bilingual signs, stairs and a lift with a continuous step-free approach. Confirm codes, dimensions and floor assignments in Phase 04. Use original synthetic assets only.

## 3. Required behaviour and acceptance tests

Each row defines a required outcome for the proposed prototype. Run route tests on the same building version in both views unless specified.

| ID | Requirement | How to verify |
|---|---|---|
| FR-01 | Search by room code from home. | Enter a known code with extra spaces and lowercase letters. Show the correct building, floor and door. For an unknown code, retain the input and offer correction. Disambiguate duplicates before routing. |
| FR-02 | Select a starting point and compute a walkable route. | Try the car park and each entrance. Compare with the shortest valid distance on a hand-checked test map. A disconnected door yields a clear message and no invented segment. |
| FR-03 | Provide complete 2D navigation. | Without loading 3D, pan, zoom, select a floor and follow the highlighted route step by step. Show start, current position, destination, distance, estimated walking time and floor changes. |
| FR-04 | Allow manual first-person rehearsal. | Walk, stop and look around using keyboard and pointer or touch controls. Show a floor guide and minimap. No automatic walking, wall crossing or entry through destination doors. |
| FR-05 | Guide by landmarks across floors. | Check that a turn names a visible landmark and direction. Take the stairs and then repeat by lift. Instructions, floor indicator and position must agree after each transition. |
| FR-06 | Offer a step-free route. | Select this option where stairs are shorter. Use the lift and exclude stairs and unverified links. Disable the lift in test data and report unavailability if no valid alternative exists. |
| FR-07 | Switch between views during a journey. | Switch 2D → 3D → 2D mid-corridor. Preserve position on the same segment, floor, destination, route progress and step-free preference. |
| FR-08 | Recover from wrong turns. | Enter a different corridor. Recompute from the current virtual position, retain the destination and accessibility choice, and update cues without teleporting. |
| FR-09 | End at the correct door. | Pass the adjacent door and the same coordinates on another floor without triggering arrival. At the target approach confirm the code and offer repeat or a new route. |
| FR-10 | Support free exploration in both views. | Start without a destination, inspect public facility information, then start navigation from the current position. Cancelling guidance returns to exploration in place. |
| FR-11 | Support Arabic and English throughout. | Switch language mid-route. Verify RTL and LTR layout, signs, instructions, search, errors and arrival. Keep codes readable and preserve journey state. |

## 4. Quality and performance

- **NFR-01** Open in a desktop or phone browser without installation, sign-in or location permission. Block WebGL and decline location access. Verify that search, 2D routing and exploration still work. If 3D fails mid-route, offer 2D at the last valid position.
- **NFR-02** Inspect a cold-cache network trace. A 2D-only journey must request no Three.js runtime, 3D models or 3D textures. Load nearby areas on demand. Reduce detail before interrupting navigation.
- **NFR-03** Complete search and route selection by keyboard and touch. Provide visible focus, text instructions alongside visual cues and route markers distinguishable without colour alone. Test both languages on a narrow phone screen.
- **NFR-04** Keep route state in the session. Inspect browser storage and network traffic for unnecessary identifiers or uploaded journeys. Do not collect personal records, timetables or real-time positions for this prototype.

**Proposed targets, pending testing.** Measure cumulative transferred bytes on separate cold starts, using decimal MB. Aim for under 1 MB to open the site, under 3 MB through the first usable 2D route and under 15 MB through the first walkable 3D area. Record device, browser, GPU, resolution, network and scene revision.

Repeat the same walk at least three times per device after warm-up. Report mean FPS and 95th-percentile frame time. Aim for 30 FPS on entry-level hardware and 60 FPS on midrange or faster devices. Phase 02 measured about 47 FPS on Intel UHD and 60 FPS on RTX A2000 at 2880 × 1800 in Palm Court on Astro Vanguard. This is a baseline only. Test MAB on a real budget phone before claiming support.

## 5. Architecture and open decisions

Use one versioned building dataset for search, routing and both renderers. Link stable building, floor, room and door IDs to coordinates, localized labels, landmarks and public access status. Graph nodes represent starts, intersections, landings and door approaches. Edges record length, direction, floor connection, availability and step-free suitability. Reject broken references and unexpected unreachable doors before release.

Filter inaccessible edges before computing the route. Share position, floor, remaining path, destination and preferences between views. Keep building geometry separate from routing logic so an approved building can replace MAB without rewriting navigation. Use Three.js for 3D. Candidate tools include TypeScript, Vite, Blender and GLB. Evaluate instancing, compressed textures, caching and levels of detail against measured costs.

Decide in Phases 04–05 how to render 2D, choose the routing algorithm, estimate walking time, detect deviations and set door arrival zones. Confirm the device matrix before testing. Timetable import and live positioning are outside this release.

## 6. Validation and university proposal

1. **04–07** Design MAB, validate the route network, then build 2D and 3D. Use one cross-floor route and one step-free alternative as common fixtures. Keep the same reference route and codes across both languages.
2. **08** Record pass, fail or blocked for each ID with device, language, view, expected outcome, observation and evidence. Resolve failed required cases before declaring readiness. Ask volunteers to find a door independently and repeat without guidance. Compare equivalent routes in alternating view order. Record unaided completion, time, wrong turns, recall, view preference and phone usability anonymously. Agree success thresholds before testing. Virtual recall alone cannot establish real-world transfer.
3. **09–10** Present the fictional demo, executive summary, problem, technical design, feasibility, results, privacy and security boundaries, roadmap and collaboration request. Ask SQU to select one pilot building and provide authorized plans and usage conditions. Defer real-site capture, modelling, field validation and publication until the relevant permissions and scope are confirmed. Verify routes and accessibility with the university before any public guidance.

Update both files together. Keep requirement IDs stable and document changes to scope or targets in the same revision.
