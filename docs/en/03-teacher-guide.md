# Teacher guide

## 1. What is in the catalog

194 lessons in total (as of 12 December 2026): 30 published (visible to everyone), 164 drafts (under review).

| Category | Lessons | Published |
|----------|--------:|----------:|
| Examples | 1 | 1 |
| Python basics | 31 | 3 |
| Turtle | 47 | 25 |
| Tkinter | 12 | 0 |
| Raspberry Pi Pico / Pico W | 27 | 1 |
| ESP32 | 29 | 0 |
| ESP8266 (NodeMCU) | 26 | 0 |
| ESP-01 | 6 | 0 |
| BBC micro:bit | 15 | 0 |

## 2. Showing drafts

A lesson's status is set in `lessons/<category>/catalog.js` by the `status` field: `published`, `draft` or `hidden`.

- `published` — visible to everyone.
- `draft` — visible only when the app is opened with `?drafts=1`, e.g. `http://localhost:8000/index.htm?drafts=1`.
- `hidden` — never shown.

To publish a verified lesson, change its `status` to `published`. To make a single lesson visible to students — same.

## 3. Recommended "Python basics" order

Lessons are ordered by difficulty (numbers are in the titles):

1. Hello, 2. Variables, 3. Input, 3.1 try/except, 4. if-else, 5. elif, 6. nested conditions,
7. while, 7.1 while with break, 8. `for _ in range(n)` loop, 9. lists, 10. `range` and lists,
11. `for` with `range`, 12. nested loops, 13. guess-the-number game, 14. multiplication table,
15. list methods, 16. list statistics, 17. strings, 18. counting letters, 19. functions,
20. triangle, 21. primes, 22. Fibonacci, 23. calculator, 24. errors, 25. recursion, 26. gradebook.

Idea: first repetition without a counter (`for _ in range(n)`), then lists and `range`, and only then `for i in range(...)`.

The published lessons "while-count" and "loop-count" partly overlap with the new ones; they were not changed without a request.

## 4. Board per lesson

Each lesson is tied to a board (`board` in the manifest). Opening the lesson enables that board.
Lessons that need Wi-Fi on Pico have `needs: 'pico-w'` — the tile shows "Pico W required".
Board category tiles show the matching board with a caption.

## 5. In class

- **Your own lesson set:** in “Lessons → + Add your own lesson pack” enter a GitHub repository, a .zip link or choose a 📁 folder; the pack is kept in the browser. The 🔗 button gives students a link (`?pack=…`) — they open it once and the lessons appear with a box 📦. More in the “Your own lesson pack” section of the lesson authoring guide.

- The app also saves projects automatically in the browser’s memory (button “🗂 My projects”). On shared computers the next student sees the previous student’s projects: at the end of the lesson ask students to save a file and use “My projects → Clear all”. A private window does not keep projects between sessions.

- Before class, open the lesson and run the code on your own board.
- Export theory to PDF with "Save PDF" for printing.
- Students can save their work as `.xml` and continue later.
- For ESP boards, flash them in advance (see [Boards and flashing](02-boards-and-flashing.md)) — 1–2 minutes per board.

## 6. Lesson review checklist

- [ ] Blocks reproduce the code without grey placeholders (unless intended).
- [ ] The code runs on the stated board.
- [ ] Theory in Ukrainian and English; images display.
- [ ] Lesson numbers in theory cross-references are correct.
- [ ] Status changed to `published`.

Automated browser check: `node tools/check-lessons-browser.js` (needs Playwright and a running server).
