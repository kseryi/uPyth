# Developer guide

## 1. Stack

- Plain JavaScript (ES2017+), no build step: opens directly from a local server.
- Blockly 12 (`js/blockly.min.js`), CodeMirror, Skulpt (Python in the browser), esptool-js (ESP flashing), jsPDF 2.5.2 (PDF).
- Everything is vendored — works offline.

## 2. Layout

```
index.htm            page, toolbox
style.css            styles
src/core/            core: generator.js, blocks-turtle.js (blocks and BLOCK_TABLE), workspace.js, ui.js
js/                  extensions.js (module registry), lessons.js, lesson-panel.js, lesson-package.js,
                     lesson-pdf.js, theory-*.js, svg-export.js, zip-lite.js, languages.js, version.js
js/extensions/       pico*.js, esp32.js, esp8266.js, esp01.js, esp-profiles.js, tkinter.js, wifi-blocks.js …
js/locales/          uk.js, en.js, whatsnew.js
lessons/             catalog.js and lesson packages by category
libraries/           MicroPython library code (bundled into pico_libraries.js)
examples/            corpus (programs for checks), lessons-src (lesson sources)
tools/               build and check scripts
tests/               104 test files
```

## 3. How Python → blocks parsing works

`pythonToBlocklyXml` → `parseExpr`. Blocks recognized by pattern are described in the `BLOCK_TABLE`
(type, message, args, code template, `match` regex, groups, `samples`).
Anything unrecognized becomes a "raw" placeholder block. The roundtrip check guarantees blocks → code → blocks gives the same result.

## 4. Adding a block

Three mandatory parts: definition, generator, toolbox. Details (Ukrainian): [`HOW_TO_ADD_BLOCKS.md`](../../HOW_TO_ADD_BLOCKS.md).
For the ESP8266 family, blocks are generated from the profile (`esp-profiles.js`).

## 5. Adding a board

1. Profile: `id`, `tag`, `name`, `img`, `flashOffset`, `flashMB`, pins, `flashMode`, `eraseAll`, `flashSize`, `allowedLibraries`.
2. UI strings in `js/locales/uk.js` and `en.js` (keys `esp32_*`, `blk_esp_*`).
3. Board image in `assets/boards/`.
4. Library catalog — `js/extensions/pico-catalog.js` (the `boards` field).
5. Category in `lessons/catalog.js`.

## 6. Tests and linter

```bash
npm install
npm test         # node --test tests/*.test.js — 699 tests at this release, all passing
npm run lint     # eslint, 0 errors
```

Tests run in Node (isolated `vm`), without a browser: they check logic and code text.
On-screen appearance and board behavior are checked manually or with Playwright scripts (`tools/check-lessons-browser.js`).

## 7. Version and "What's new"

- Version: `package.json` and `js/version.js` must match (test `version.test.js`).
- User-facing change list: `js/locales/whatsnew.js` (uk / en).
- Development log: `CHANGELOG.md`.

## 8. Known technical debt

- Blockly 13 deprecated calls (`getAllVariables`, `getVariableById`) log console warnings — migrate after release.
- Blocks are separate per board (no shared recolored set).
- Reverse parsing of some ESP-01 / ESP8266 block forms.

## 9. Licenses

The project is MIT. Third-party: Blockly (Apache 2.0), MicroPython (MIT), Skulpt (MIT), jsPDF (MIT),
Liberation Sans/Mono (SIL OFL 1.1); driver libraries per the table in `libraries/README.md`.
Texts: `NOTICE.md`, `THIRD_PARTY_LICENSES.md`.
