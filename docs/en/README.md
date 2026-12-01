# uPyth Documentation (English)

As of 1 December 2026 · version 0.2.0 · Українська версія: [../uk/README.md](../uk/README.md)

uPyth is a browser-based learning environment where Python and blocks (Blockly) always match each other.
It runs locally, with no accounts and no data sent anywhere. Boards connect over USB (Web Serial).

## Who should read what

| I am… | Read |
|-------|------|
| a student or beginner | [User guide](01-user-guide.md) |
| flashing or connecting a board | [Boards and flashing](02-boards-and-flashing.md) |
| a teacher working with lessons | [Teacher guide](03-teacher-guide.md) |
| a lesson author adding or translating | [Lesson authoring](04-lesson-authoring.md) |
| a developer adding blocks and boards | [Developer guide](05-developer-guide.md) |
| curious what is in the release | [Release 0.2.0 and limitations](06-release-and-limits.md) |

## The product in brief

- **Blocks ↔ code.** Changing blocks updates Python; editing code (after Enter) updates blocks.
  Anything blocks do not understand stays a grey placeholder — no code is lost.
- **Boards:** Raspberry Pi Pico / Pico W, ESP32, ESP8266 (NodeMCU, D1 mini), ESP-01. One board is active at a time.
- **Modules:** Turtle (drawing), Tkinter-like windows, hardware libraries (displays, sensors, servos, NeoPixel, Wi-Fi, etc.).
- **Lessons:** 179 lessons in the catalog: 30 published, 149 drafts under manual review.
  Theory in Ukrainian and English, images, PDF export.
- **Interface languages:** Ukrainian, English.
- **Browser:** Chrome or Edge (Web Serial required) over `https://` or `localhost`.

## Quick start

1. Unpack the project and run any local server in its folder:
   `python3 -m http.server 8000` (or `npx serve .`).
2. Open `http://localhost:8000/index.htm` in Chrome or Edge.
3. Choose the language, then a board (or Turtle for drawing without a board).
4. Open "Lessons" and pick the first lesson.

Opening from disk (`file://`) may block loading lessons and files — use a server.

## Other project files

`README.md` (root), `CHANGELOG.md` (change history; Ukrainian version: `CHANGELOG.uk.md`), `CONTRIBUTING.md`, `HOW_TO_ADD_BLOCKS.md`,
`NOTICE.md` and `THIRD_PARTY_LICENSES.md` (licenses), `COVERAGE.md`, `docs/BLOCK_AUDIT.md`, `docs/PRODUCT.md`.
Note: some of these root files are written in Ukrainian only.
