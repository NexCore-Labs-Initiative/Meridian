# Phase 11.4 · On-device sign scanning

The reader checks the full image for printed ground-floor codes before falling back to the five-glyph LAB reader. It compares local contrast, groups aligned glyphs and scores their shapes against locally rendered templates. It reads the Western numerals on bilingual plaques, including leading zeros and an optional A or B at either end. It does not transcribe room names or Arabic numerals.

A printed code alone never sets an origin. The existing feedback area shows the code and indicates that the doorway is unverified. Multiple codes prompt the user to frame one sign. Only existing LAB entries offer zone confirmation. The camera still requires two consecutive matches and offers manual capture after five seconds.

## Local comparison

Five private photos contained six printed codes. One photo showed two doors. A second test replayed each photo as a stationary 1280 × 720 camera stream in Edge at 10 frames per second. For the camera baseline the same harness called the previous preview-only reader. A complete match requires all expected codes and no extras.

| Test | Previous | 11.4 |
| --- | ---: | ---: |
| Uploaded originals, complete matches | 0/5 | 5/5 |
| Printed codes on originals | 0/6 | 6/6 |
| Automatic capture before manual fallback | 0/5 | 4/5 |
| Unexpected location offers on these photos | 0 | 0 |

At 720p the two-door image timed out without a match. Move closer to a single plate. These photos informed tuning. They do not establish general accuracy or performance on physical phones, where fonts, motion and glare vary.

No photos or extracted glyphs ship with the app. Frames stay in browser memory. Run `node Science/ocr.test.cjs` with Playwright and Edge for synthetic positive and negative examples, the six existing LAB signs, automatic capture, stream shutdown and isolation from navigation.
