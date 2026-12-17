# uPyth

[![CI](https://github.com/kseryi/uPyth/actions/workflows/ci.yml/badge.svg)](https://github.com/kseryi/uPyth/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A learning environment for Python through blocks (Blockly), with support for
Turtle graphics, Tkinter-like GUI, and the Raspberry Pi Pico / Pico W,
ESP32, ESP8266, ESP-01 and BBC micro:bit boards (MicroPython). The code and the workspace can be edited both ways —
changing the blocks updates the Python text, and vice versa.

## Documentation (version 0.2.1, 17 December 2026)

- English: [docs/en/README.md](docs/en/README.md)
- Українською: [docs/uk/README.md](docs/uk/README.md)

User guide, boards and flashing, teacher guide, lesson authoring, developer guide, release notes and limitations.

## Stack

- [Blockly](https://github.com/google/blockly) — the block editor (vendored, `js/blockly.min.js`)
- [Skulpt](https://skulpt.org/) — running Python in the browser (vendored, `js/vendor/skulpt/`)
- Plain JavaScript (ES2017+), no frameworks and no build step — opens directly in the browser

Both libraries (Blockly, Skulpt) are **vendored, not CDN**: the environment
works fully offline, with no internet, right after the project files
are downloaded. This is essential for the target audience (school computers with
unstable or no internet).

## Quick start

No build is needed. Any local HTTP server will do
(`file://` does not work because of CORS restrictions on loading modules):

```bash
python3 -m http.server 8000
# or
npx serve .
```

Open `http://localhost:8000/index.htm`.

## Project structure

```
index.htm              Main page, toolbox (the list of blocks)
style.css               Interface styles
src/core/                Environment logic (the former app.js, split by responsibility)
  generator.js            Python generator core (PY, valueToCode, statementToCode)
  blocks-turtle.js         Definitions of "core" blocks + the Turtle module
  workspace.js              Workspace↔code sync, running, saving/loading
  ui.js                      Panels, menus, buttons, the code editor
js/
  extensions.js            Registry of user-enabled modules (Tkinter, Pico, ESP)
  extensions/                The modules themselves (tkinter.js, pico.js, esp32.js, esp-profiles.js, pico_libraries.js)
  languages.js              Interface language registry + switching logic
  locales/                   Translation dictionaries (uk.js, en.js)
  lessons.js                Lesson/example catalog
  lesson-panel.js           Lesson theory panel (on the right) and its model
  theory-editor.js          Theory editor (Markdown, images, Python code)
  theory-markdown.js        Safe theory renderer (a Markdown subset)
libraries/                Real code of MicroPython libraries for Pico (see libraries/README.md)
lessons/                  catalog (catalog.js + lessons/<category>/catalog.js) and .zip lesson packages with uk/en theory (see lessons/README.md)
assets/icons/             Icons
assets/boards/            Board images
docs/uk, docs/en          Documentation (Ukrainian and English)
```

## Tests

Unit tests (the Python generator `PY[...]`, the Python → blocks parser, lesson
theory, integer division) — no npm dependencies in the tests themselves, built on the
`node:test` runner (Node ≥ 18). GitHub CI runs `npm test` and `npm run lint`:

```bash
npm test
```

The tests load `generator.js`/`blocks-turtle.js` in an isolated
`vm` context with a minimal `Blockly`/`t()` stub — no real
browser is needed. Details of the approach are in
[`tests/helpers/load-generator.js`](tests/helpers/load-generator.js).

## Linter

```bash
npm install   # once, pulls eslint + globals
npm run lint       # check
npm run lint:fix   # auto-fix what can be fixed automatically
```

The config is [`eslint.config.js`](eslint.config.js) (flat config, ESLint ≥ 9).
The project is a set of classic `<script src="...">` files without modules/a bundler,
so `no-undef` is deliberately disabled for `src/core/**` and `js/*.js` —
the reason is explained in a comment at the top of the config file. Cross-file
regressions are caught by the tests (`npm test`); the linter catches dead code, duplicates and
style within a single file.

## Known limitations

- **Connecting to boards (Raspberry Pi Pico, ESP32, ESP8266, ESP-01, micro:bit) works only in
  Chrome/Edge** — the connection goes through the Web Serial API, which
  Firefox and Safari do not have. The rest of the environment (blocks, Turtle, Tkinter)
  does not depend on the browser. Details and the planned solution
  (a local Python agent as a bridge for any browser) are in
  [`NOTICE.md`](NOTICE.md) (Ukrainian).

## Documentation files

- [`docs/en/`](docs/en/README.md) — the full documentation set in English
- [`HOW_TO_ADD_BLOCKS.md`](HOW_TO_ADD_BLOCKS.md) — step by step, how to add a new block (Ukrainian)
- [`CHANGELOG.md`](CHANGELOG.md) — change history (Ukrainian version: [`CHANGELOG.uk.md`](CHANGELOG.uk.md))
- [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md) — all third-party components and licenses; texts in [`LICENSES/`](LICENSES/README.md) (Ukrainian)
- [`NOTICE.md`](NOTICE.md) — pointers to licenses and the Pico browser limitation (Ukrainian)
- [`libraries/README.md`](libraries/README.md) — sources of the Pico libraries
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — how to contribute (Ukrainian)
- [`SECURITY.md`](SECURITY.md) — how to report a vulnerability (Ukrainian)
- [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) — contributor code of conduct (Ukrainian)
- [`AUTHORS.md`](AUTHORS.md) — author and acknowledgements

## License

uPyth is distributed under **two licenses**, depending on the kind of material:

| Material | License | Text |
|---|---|---|
| Software: the environment, blocks, interpreter, UI, project's own Pico libraries | **MIT** | [`LICENSE`](LICENSE) |
| Educational content: lesson texts, tasks, screenshots and figures | **CC BY-NC-SA 4.0** (attribution, non-commercial, share-alike) | [`LICENSE-CONTENT.md`](LICENSE-CONTENT.md) |
| Third-party code, fonts and libraries | their own licenses (MIT, Apache 2.0, SIL OFL 1.1, …) | [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md), [`NOTICE.md`](NOTICE.md) |

You may adapt the lessons for your own classes if you credit the author and do not use them commercially.
The program code inside lessons can be reused freely under MIT.
