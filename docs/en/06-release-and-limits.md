# Release 0.2.0 and limitations

Release date: 1 December 2026.

## What's new

- **My lessons:** your own lesson packs (GitHub, a .zip link, a folder) in the “Lessons” window; kept in browser memory; tiles with a box icon; `?pack=` link for students.
- **My projects:** several projects are saved automatically in the browser (IndexedDB), the “🗂 My projects” window, rename, delete, “Clear all”, “saved to a file” marks, a limit on projects without a file.

- 25 published Turtle lessons with theory, pictures and a blocks ↔ code check.
- A catalog of 179 lessons (149 drafts under review); drafts visible via `?drafts=1`.
- Lessons window: one row of tiles per category, "⋯" button to expand; board images on tiles; "Pico W required" label.
- "Python basics" reorganized: new lessons 3.1, 7.1, 8 (`for _ in range(n)`), 10 (`range` and lists); `range` blocks.
- Lesson export to PDF; lessons saved and opened as ZIP packages.
- Boards: Raspberry Pi Pico / Pico W, ESP32, ESP8266 / NodeMCU, ESP-01.
- Pico: write `.uf2` to the RPI-RP2 drive from the editor.
- ESP8266 / ESP-01: reliable flashing (dout, erase, explicit flash size), port closed after writing, BOOT/FLASH hints.
- Fixes: narrow window (code panel), board libraries switch on the first time, HTML button with Wi-Fi.

## Known limitations

- **Browser:** Chrome and Edge only (Web Serial), `https://` or `localhost`; `file://` may not work.
- **Boards:** ESP8266 verified on a real board; ESP32 and ESP-01 not yet; Pico 2 / 2 W untested.
- **My lessons:** browser memory is separate on every computer; GitHub limits API requests (60 per hour per network); private repositories are not supported; a local folder opens only with the 📁 button (not a typed path).
- **My projects** live only in one browser (clearing site data, a private window or another computer means no projects); a file is the only backup.
- **Blocks** are separate per board.
- **Python parsing** is limited to teaching constructs; the rest becomes grey placeholders.
- **Lessons:** 149 drafts are still under manual review; English translation proceeds as lessons are reviewed.
- Tests do not replace browser and hardware checks.
- Blockly deprecation warnings in the console do not affect operation.

## Pre-publication checklist

- [ ] `npm test` and `npm run lint` clean.
- [ ] Version 0.2.0 in `package.json` and `js/version.js`.
- [ ] Check in Chrome and Edge: board, libraries, lessons, PDF, save/open.
- [ ] Flashing on real boards: Pico, ESP32, ESP8266, ESP-01.
- [ ] Published lessons verified; catalog statuses current.

## After the release

- Migrate to Blockly 13.
- Offline desktop app (Electron) and/or PWA.
- In-app problem report, unsupported-browser notice, global error handler.
- End-to-end tests.
- Classroom pilot: 6–8 lessons, recording time, errors and student reaction.
