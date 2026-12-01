English · [Українська](CHANGELOG.uk.md)

# Fix — only imported libraries are uploaded to the board
- Upload used to copy every ticked library tile (tiles stay ticked from earlier lessons) plus the imported ones, so unneeded libraries landed on the board. Now only libraries the code actually imports (and their dependencies) are uploaded; ticked tiles without an `import` are skipped.

# Fix — lesson ZIP now keeps the web page (index.htm + style.css)
- "Save lesson ZIP" did not run the `projectSave` hook, so the HTML page from the page editor (Wi-Fi lessons) was lost; the plain project `.xml` kept it. Now the page and style are written into `lesson.xml` and restored when the lesson ZIP or a published lesson is opened.
- Tests: `tests/lesson-zip-page.test.js`.

# Fix — libraries follow the Python `import` (blocks and upload to the board)
- The import in the Python code is now the single reference. Module→library mapping is built from the catalog (file names: `stepper`, `bmp280`, `st7789py`, `umqtt.simple`, `servo`, …) plus aliases; `machine.I2C(...)` / `SoftI2C(...)` also enables I2C even without `from machine import I2C`.
- Upload to the board (`syncLibrariesToDevice`) copies every library imported in the code, even if its tile is not ticked and its block category is hidden (only those supported by the current board; dependencies included).
- After loading a lesson or project, libraries are also detected from the generated Python code and from `raw_python_line` blocks (previously only import blocks were scanned), so blocks/categories open reliably.
- Tests: `tests/import-autoenable.test.js` extended.

# Feature — separate `servo` library; classic PWM blocks (all boards)
- New bundled library `servo.py` (Pico/Pico W, ESP32, ESP8266): `servo.Servo(pin)` with `.angle(0..180)`, `.pulse_us(us)`, `.off()` for positional servos, and `servo.ContinuousServo(pin)` with `.speed(-100..100)`, `.stop()` for continuous-rotation servos (stop ≈ 1500 µs, full speed ≈ 1000 / 2000 µs; adjustable). It picks `duty_ns` / `duty_u16` / `duty` automatically, so it works on all MicroPython ports. The "servo" tile is now a bundled library with its own blocks ("Servo" category + `import servo`).
- New generic PWM blocks (`pwm_create`, `pwm_freq`, `pwm_duty_u16`, `pwm_duty`, `pwm_deinit`) in the Pico, ESP32, ESP8266 and ESP-01 palettes. Code like `led = machine.PWM(machine.Pin(15))`, `led.freq(1000)`, `led.duty_u16(i)` (e.g. lesson "Smooth fading") is recognised as these blocks, not as "Servo". Recognition applies only to variables assigned from `machine.PWM(...)`.
- The old servo blocks stay defined (old projects open) but are no longer in the palette and no longer hijack PWM code. `w.speed(..)` on a servo variable is no longer mistaken for the turtle `speed`.
- Tests: `tests/servo-pwm.test.js`.

# Change — larger images in lesson theory (MD)
- The image limit in the theory editor is raised from 300 KB to 2 MB (PNG/JPEG and sanitized SVG). Zip package limits raised so the resulting Markdown fits: 6 MB per file (was 2 MB), 16 MB per archive (was 8 MB). Messages and hints (uk/en) updated. Tests: `tests/image-limits.test.js`.

# Feature — dedicated `machine.Pin(pin, mode, pull)` block (Pico, ESP32, ESP8266, ESP-01)
- The pin-setup block (`pico_pin_setup`, `esp32_pin_setup`, `<esp>_pin_setup`) got a 4th field: pull — none / `PULL_UP` / `PULL_DOWN`. Code like `button = machine.Pin(14, machine.Pin.IN, machine.Pin.PULL_UP)` (also `pull=machine.Pin.PULL_UP`) is now recognised as this block instead of the generic "object.method(args)" call block, and is generated back unchanged. Old projects (without the field) open as "no pull" and generate the same code as before.
- Tests: `tests/pin-pull.test.js`.

# Feature — per-lesson tile icon (for the "Examples" category)
- A lesson entry in `lessons/catalog.js` can set `icon` (and `iconWide`); the lesson tile shows it instead of the category icon. Moving a lesson to "Examples" no longer turns its tile into a turtle: set the icon by hand (`board_rpi_pico.svg` for Pico, `sn_dht.svg`, …). `board_*.svg` icons are shown wide automatically.
- Tests: catalog test checks that `icon` files exist and that every "Examples" lesson has an icon. Docs updated (lesson authoring).

# Fix — library source badges no longer cover the checkbox
- In the "Modules" window the badges "built-in" / "from /libraries" were drawn over the tile checkbox. They are now in the top-left corner of the tile (`style.css`).

# Change — release version 0.2.0, "What's new" window removed
- Version is now `0.2.0` (no `-rc.1` suffix) in `package.json`, `package-lock.json` and `js/version.js`; the badge next to the title shows `v0.2.0`.
- The badge is now a plain label: it no longer opens the "What's new" window. The window, its `js/locales/whatsnew.js` list, the "What's new" link in the "?" help and the related i18n keys are removed — the help already covers it; history lives in `CHANGELOG`.
- Docs (`PRODUCT.md`, `RELEASE_0.2.0.md`, developer guide) updated; `tests/version.test.js` now also checks there is no pre-release suffix.

# Fix — turtle shapes Pac-Man, Penguin and Star
- Skulpt has no `turtle.register_shape(name, polygon)` (only a one-argument Screen method for gif files), so programs using these shapes failed with `AttributeError`. New `js/turtle-shapes.js` patches Skulpt's `turtle.js` at load time: `register_shape`/`addshape` now take a polygon and are available at module level. If Skulpt is updated and the text changes, the patch is skipped with a console warning and a test fails.
- The polygons were drawn with the wrong orientation (CPython shapes point along +Y; ours had the Pac-Man mouth to the side and the star upside down). Redrawn: Pac-Man's mouth, the star's tip and the penguin's beak now point where the turtle is heading; the penguin has a new silhouette.
- Tests: `tests/turtle-shapes.test.js`.

# Feature — a dedicated icon for every sensor / module tile
- 17 new icons in the project style (`assets/icons/sn_*.svg`, `servo.svg`): I2C, NeoPixel, SSD1306, ST7789, ILI9341, LCD1602, DHT, DS18B20, BH1750, BMP280, MPU6050, HC-SR04, servo, stepper, waveshareMD, PCA9685, SD card. Each library tile in the "Libraries" window now points to its own icon via `icon:` in `pico-catalog.js`; software-only libraries (asyncio, umqtt, urequests, aioble, lcd_api, webserver) keep the category icon.
- The SVGs avoid `feDropShadow` (it renders blank in older viewers, e.g. librsvg).
- Test: `tests/lib-icons.test.js`.

# Feature — new Tkinter icon
- `assets/icons/tkinter.svg` redrawn in the style of the turtle logo and board icons (window with a cursor pressing a button); used on the module tile and the lesson category.

# Feature — new project logo (turtle)
- The header shows the project turtle (`assets/icons/logo_turtle.svg`, a proportion-safe copy of `turtle_icon.svg`) instead of the 🐢 emoji; the same image is the browser tab icon.

# Fix — Turtle: the drawing was clipped after resizing the window
- Skulpt caches the turtle instance (together with the canvas size) on `#turtle-area`; `clearTurtle()` now resets that cache, so every run creates a canvas of the current size. Before, after a window/panel resize the figure was drawn on the "old" canvas and clipped.
- Test: `tests/turtle-resize.test.js`.

# Fix — ESP8266 / ESP-01: `time.sleep(...)` and `pin.value()` parsed into the wrong blocks
- `time.sleep(x)` became a generic "method call" block; now it is the board's own `<board>_sleep` block (with the expression inside). `button.value()` and `machine.ADC(0).read()` are now recognized as value blocks. Pico and ESP32 were already correct.
- Test: `tests/esp-sleep-parse.test.js` (8 tests).

# Feature — board icons on the "Modules" tiles
- New detailed SVG icons (without text) for Pico, ESP32, ESP8266 and ESP-01 (`assets/icons/board_*.svg`); lesson tiles keep their own board images.

# Docs — documentation set (uk + en) and English README/CHANGELOG
- `docs/uk/` and `docs/en/` (6 chapters each); `README.md` / `CHANGELOG.md` are English, `README.uk.md` / `CHANGELOG.uk.md` Ukrainian.

# Feature — Python code in PDF: separate block on a gray background
- The PDF parser recognizes ```python … ``` fences as a code block; lines keep their indentation and are not merged into a paragraph.
- Code block in PDF: gray background (#F3F4F6), Liberation Mono 10 pt monospaced font (Cyrillic support), long lines wrap, the background continues across pages.
- The Liberation Mono font (OFL 1.1) was added to the PDF font set.
- App: ``` blocks are already shown as a separate dark block (<pre>); no changes in the app.
- Tests: 632/632. Lint: 0 errors.
# Feature — PDF and ZIP file names based on the lesson title
- lessonFileBase(): title of the current lesson (current language, falling back to uk/en); without a lesson — lesson.
- PDF: <lesson title>.pdf; ZIP: <lesson title>.zip. Cyrillic is preserved; forbidden characters (\ / : * ? " < > |) and control characters are replaced with "-".
- LessonPdf.safeFileBase — shared name function (no regular expression with control characters).
- Tests: 630/630. Lint: 0 errors.
# Fix — PDF: an image that cannot be rasterized no longer hangs the export
- PNG and JPEG with data are embedded in the PDF without re-encoding.
- Rasterization (SVG and images from the network): a canvas error (CORS) now skips the image instead of hanging the export.
- Tests: 628/628. Lint: 0 errors.
# Feature — export lesson to PDF
- «Зберегти PDF» (Save PDF) button (a small rectangle with a down arrow) next to the edit control in the lesson panel; tooltip on hover.
- PDF: A4, 20 mm (2 cm) margins; 12 pt black text; level 1 headings — 16 pt bold, level 2 — 14 pt bold, dark blue #1F3A68.
- Lists (bulleted, numbered), paragraphs, images at full page width with preserved proportions (PNG/JPEG as is, SVG — 3× rasterization).
- jsPDF 2.5.2 library (MIT) and Liberation Sans fonts (OFL) with licenses in the project; THIRD_PARTY_LICENSES.md.
- Verified: the PDF is created, pages and Cyrillic font are correct (rendered to PNG), the image scales to the width.
- File: lesson.pdf.
- Tests: 626/626. Lint: 0 errors.
- Not yet verified: SVG rasterization and appearance in the browser (Node test environment).
# Patches 2 — ESP8266: LCD, Wi-Fi and library restoration
- Patch esp8266-board-fix: ESP8266 is treated as an enabled board for LCD (machine-import) and Wi-Fi (refreshWifiState, syncLibraryCategories).
- Patch lesson-load-fix_1: was already applied in the branch (reverse apply succeeds), not applied again.
- Added: restoring selected libraries after a reload now works for any selected MCU board (previously only Pico and ESP32).
- ESP-01 intentionally does not get LCD and Wi-Fi (rule: DHT only).
- Tests: 616/616. Lint: 0 errors.
# Patches — checking and applying three patches (branch from alpha-catalog / release candidate)
- Patch 1 (import-network-urequests): network and urequests in the import list.
- Patch 2 (lesson-load-fix): loading a project enables libraries based on import (ensureLibrariesForCode + syncLibraryCategories).
  Added: the same for loading a lesson (loadLessonXml), since the patch did not cover it.
- Patch 3 (function-call-fix): definition helper functions (getDefinedFunctionNames, getFunctionParameters, findParentFunction)
  are exported to window; registerFunctionBlockWatcher previously called them outside the closure (ReferenceError).
- Tests: 613/613. Lint: 0 errors.
- Manual browser check: see the list in the reply.
# Lessons — new lessons (sources → packages → catalog)
- examples/lessons-src: lesson sources (meta.json, lesson.py, theory uk/en).
- tools/build-catalog-lessons.js: builds packages into lessons/<category>/ and checks recognition.
- New lessons: variables-print, loop-count, while-count (python_basics), pico-blink (pico),
  snowflake-nested-loops (turtle); placed in category folders and added to the catalog.
- End-to-end tests: file in the category, package loading, theory in both languages, code reproduction, tiles from the catalog.
- Tests: 609/609. Lint: 0 errors.
- Known: lessons for ESP boards were not built in this tool (it works with the Pico extension); check them in the browser.
# Lessons — lessons as ZIP packages (manifest.json, lesson.xml, theory/*.md, assets/*)
- The lessons/catalog.js catalog points to .zip; js/lessons.js unpacks the package via LessonPackage.
- Images: assets/*.png|svg|jpg|gif are stored in the package; in the theory, ![description](assets/x.png) is substituted as a data URL.
- The turtle-square lesson was converted to a package (tools/xml-to-lesson-zip.js: XML → ZIP, theory in markdown).
- The old .xml format can still be read (for compatibility); use .zip for new lessons.
- Tests: 605/605. Lint: 0 errors.
# Branch lessons-catalog — lesson catalog in the lessons/ folder
- lessons/catalog.js: the single file where lessons are added: categories, titles and descriptions (uk/en), file path.
- Category folders: lessons/examples/ (the lesson was moved here), the rest as needed.
- js/lessons.js builds tiles from the catalog; if there is no catalog — the old list (fallback).
- The lessons panel and modal window take the title and path from the catalog; XML is loaded by path.
- lessons/README.md: how to add a lesson without code changes.
- Tests: 600/600. Lint: 0 errors.
# Fix — lesson title from editing is shown in the header
- The panel header for built-in lessons was taken from the catalog and overwrote the edited title.
  Now the title from editing (model.titles) is used first, with the catalog only as a fallback.
- Tests: 596/596. Lint: 0 errors.
# Fix — «Новий проєкт» (New project) clears everything: lesson and theory, libraries, modules
- newProject → resetAllProjectState: resets the current lesson and its theory (resetLessonPanel), deselects the selected
  libraries for all boards, disables all modules. Reloading the page preserves the state (autosave).
- Tests: 594/594. Lint: 0 errors.
# Fix — ZIP lesson is saved as lesson.zip
- Previously the file was named after the lesson (id). Now the name is standard: lesson.zip; the lesson title is in the archive manifest.
- Tests: 590/590. Lint: 0 errors.
# Fix — saving XML and ZIP lesson (TypeError: dom.createElementNS is not a function)
- addBoardToDom called createElementNS on the <xml> element; now it is called on the document (ownerDocument).
- The test calls the function on a real DOM.
- Tests: 589/589. Lint: 0 errors.
# Feature — the board is saved in the project and in the lesson; loading enables that board
- Project XML: a <board id="pico|esp32|esp8266|esp01"/> tag (addBoardToDom) is written on save.
- ZIP lesson: a board field in the manifest; on opening, the board is added to the XML.
- Loading XML and a lesson: first the board from the file is enabled (applyBoardFromXml), then modules and blocks are parsed.
  While enabling, re-parsing the code from the panel is disabled (UPY_SUPPRESS_REPARSE) so the file is not erased.
- Files without a board marker load as before.
- Tests: 588/588. Lint: 0 errors, 48 warnings (1 new — to be checked).
# Release prep — program corpus and 0.2.0 checklist
- examples/corpus: a folder for ~50 test programs + README (how to add them and what to record in the report).
- tools/check-corpus.js: approximate corpus check (without the app extensions; raw constructs are an upper bound).
- docs/RELEASE_0.2.0.md: release checklist.
- Known from the first corpus check: `Pin(n, Pin.OUT)` after `from machine import Pin` in the Pico/ESP-01 examples
  may be raw — check in the browser (final check with the extensions).
# Feature — re-parsing code when the MCU board changes
- Changing the board (Pico, ESP32, ESP8266, ESP-01) after startup rebuilds the workspace from the Python panel code for the new board:
  blocks that do not exist on the new board become gray placeholders, and the code is not lost.
- Forced parsing (applyCodeToBlocks(code, force)), window.reparseCode(). Not called during startup,
  so as not to overwrite the restored workspace.
- Open: a shared block set with the board color (currently each board has its own block types; recoloring is a separate step).
- Tests: 583/583. Lint: 0 errors.
# Fix — libraries section visible for ESP8266 and ESP-01
- The «Бібліотеки для мікроконтролера» (Libraries for the microcontroller) section was shown only for Pico and ESP32. Now the condition is any selected
  MCU board (UPY_CURRENT_MCU), so the section appears for ESP8266 and ESP-01.
- ESP-01 shows DHT; ESP8266 — libraries with blocks that support it (using hasBlocks).
- Tests: 580/580. Lint: 0 errors.
# Libraries — library set for ESP8266 and ESP-01
- ESP8266 (NodeMCU): I²C devices (i2c, ssd1306, lcd1602, bh1750, bmp280, mpu6050, pca9685), dht, hcsr04, servo,
  stepper, neopixel, Wi-Fi (webserver, urequests, umqtt_simple, umqtt_robust), lcd_api, asyncio.
  Excluded: st7789, ili9341 (SPI-TFT, little RAM), sdcard, aioble (ESP8266 has no BLE).
- ESP-01: dht only (the module is connected to a DHT sensor); the profile uses allowedLibraries.
- Tests: 579/579. Lint: 0 errors.
# Fix — code for ESP-01 is parsed into ESP-01 blocks, not Raspberry Pi Pico
- UPY_CURRENT_MCU(): the current MCU board (or null). Pico recognizers are disabled for any other selected board
  (previously only for ESP32), so they no longer intercept ESP-01 code.
- Pin recognizer for ESP8266 and ESP-01: led = Pin(n, Pin.OUT), led.value(x), led.toggle(). Works only for
  the selected board and only for pins of its profile (ESP-01: GPIO0, GPIO2).
- Tests: 579/579. Lint: 0 errors.
- Known: the form with `from machine import Pin` is parsed into Pin(…) without a prefix; the ESP-01 block generator writes
  machine.Pin(…). The code's appearance changes, but the logic and pins stay the same.
# i18n — checking translation of blocks and texts
- uk.js and en.js parity: 641 keys in both languages, no differences.
- Keys used by the code: all full keys exist in both languages (dynamic prefixes are checked separately).
- There are no Ukrainian UI texts written directly in the code outside translations (only comments).
- ESP block labels were moved to keys: blk_esp_pin_setup, blk_esp_sleep, blk_esp_adc (uk/en).
- Code templates (import X, .format(…), .value()) are intentionally not translated — this is Python syntax.
- Tests: 575/575. Lint: 0 errors.
# Feature — popup message about a library incompatible with the board
- If an import in the code points to a library that does not support the selected board, a popup message appears
  (disappears after 8 s): what exactly is not supported and which board. The message is in uk and en with substitutions.
- Tests: 572/572. Lint: 0 errors (48 warnings; as before, one appeared — to be checked).
# Feature — automatically enabling libraries based on import in pasted code
- import ssd1306 / dht / hcsr04 / servo / neopixel / machine_i2c_lcd / webserver and from machine import SoftI2C/I2C
  → the corresponding libraries are enabled automatically (with dependencies, for example i2c for ssd1306).
- Board: the selected MCU board; if none is selected — Raspberry Pi Pico (default). A library is enabled only if it
  supports this board (ESP-01: no I2C libraries).
- Order: libraries are enabled before XML parsing so that their recognizers fire.
- Tests: 568/568. Lint: 0 new errors (48 warnings: the new one is due to the new function, to be checked).
# Test — regression: Pin block in the PIN slot of the DHT block
- The test checks that py_pin is actually connected to the PIN slot (previously the test checked only the generator code,
  which has a fallback value, so the problem was not caught).
- Tests: 562/562. Lint: 0 errors.
- Open: in the live app the PIN slot is empty, in the sandbox it is not; diagnostics from the console are needed.
# Fix — ReferenceError: MCU_MODULES is not defined
- MCU_MODULES was declared inside a function, so ensureModulesForXmlText could not see it and synchronization failed.
  Now the declaration is at the top level of extensions.js.
- Tests: 561/561. Lint: 0 errors. Note: the tests check the code text, not execution in the browser;
  only the console (F12) catches this error.
# Fix — code-to-blocks synchronization via a queue
- applyCodeToBlocks runs through a queue: parallel calls (Enter, the Sync button, loading) no longer
  rebuild the workspace simultaneously. This could produce an empty workspace or duplicates.
- Tests: 560/560. Lint: 0 errors.
- If the code still does not parse: F12 → Console, copy the red text (`Code→Blocks sync` or `Sync queue error` errors).
# Fix — DHT block: PIN is a slot with a Pin block
- DHT block (dht_create): the PIN field was replaced with an input slot; the machine. Pin(n) block is inserted there (as in the picture).
- Recognizer: sensor = dht.DHT11(machine Pin(n)) → DHT block with a Pin block in the slot; the generator returns dht.DHT11(machine.Pin(4)).
- Palette: DHT block with a pre-inserted Pin(4).
- Tests: 559/559. Lint: 0 errors.
# Fix — parsing: no board switching and no duplicate blocks
- ensureModulesForXmlText does not enable a second MCU board if one is already selected (ESP-01 code no longer switches to Pico).
- Modules are enabled before the XML is built; if modules changed — a full rebuild with fresh XML (eliminated double parsing
  of DHT: a block regular expression and a standard block for one line).
- Open: ESP-01 commands should be identical to ESP32 with a two-pin limit (GPIO0, GPIO2) and a built-in LED;
  currently ESP-01 has only the basic block set from the factory.
- Tests: 556/556. Lint: 0 errors.
# Fix/Feature — single board selection; separate firmware panel; libraries for ESP8266 and ESP-01
- Pico, ESP32, ESP8266, ESP-01 are mutually exclusive (MCU_MODULES): one board at a time.
- activeBoard() knows all four boards; names in BOARD_NAMES; the libraries section matches the selected board.
- Libraries: ESP8266 gets the ESP32 set; ESP-01 — without I2C libraries (i2c, ssd1306, lcd1602, hcsr04).
  Wi-Fi (webserver) — on ESP8266 and ESP-01.
- Firmware panel per board profile: name (ESP8266 (NodeMCU) / ESP-01), default address 0x0,
  log marker [ESP-01] / [ESP8266]. ESP32 — unchanged (0x1000).
- Tests: 554/554. Lint: 0 errors.
# Fix/Feature — board panel for ESP8266 and ESP-01; "in development" badge
- The ESP8266 and ESP-01 tiles have a board panel: image, name and a Flash button (shared esptool-drawer with ESP32).
- A small yellow «в розробці» (uk) / «in development» (en) badge on the ESP8266 and ESP-01 tiles.
- Known: the firmware drawer still has the ESP32 heading for the whole family — the name will be handled separately.
- Tests: 550/550. Lint: 0 errors.
# Feature — ESP8266 and ESP-01 blocks; uniform modal window size
- ESP8266 and ESP-01 blocks from one factory (esp-profiles.js): pin variable, pin value, toggle,
  value read, pause; ADC A0 — ESP8266 only. Pins — only those allowed by the profile (ESP-01: GPIO0, GPIO2).
- Modal windows (modules, lessons) have a uniform .big-modal-box class: width min(1280px, 96vw), like HD.
- Tests: 547/547. Lint: 0 errors.
- Open: ESP8266/ESP-01 blocks only generate code for now (parsing back is a separate step).
# Fix — ESP8266 and ESP-01 tiles are independent
- Removed requires dependencies: ESP8266 no longer requires ESP32, ESP-01 no longer requires ESP8266. Now the tiles are visible immediately.
- ESP-01: the profile excludes I2C libraries (i2c, ssd1306, lcd1602, hcsr04): GPIO0 and GPIO2 are boot pins.
- Open: the modules window does not yet apply excludedLibraries (integration with the library grid is needed);
  Pico and ESP32 are still mutually exclusive (MCU_MODULES), while ESP8266 and ESP-01 are not in this list.
- Tests: 542/542. Lint: 0 errors.
# Assets — images of ESP8266 and ESP-01S boards
- assets/boards/esp8266.svg (NodeMCU / ESP8266) and assets/boards/esp01s.svg (ESP-01S).
- Wired up in the js/extensions/esp-profiles.js profiles (img field) for the board panel.
- Tests: 541/541. Lint: 0 errors.
# Feature — a single Pico tile: automatic Pico / Pico W detection
- js/extensions/pico-variant.js: variant by os.uname().machine (Pico W → Wi-Fi, Pico → no Wi-Fi, other → unknown).
- After connecting, the panel detects the variant and writes it to the log: [Pico] or [Pico W].
- Since the pins are the same, there is one tile. Pico 2 and Pico 2 W were not tested (no boards available).
- Open: disabling Wi-Fi blocks and the webserver library for a regular Pico (for now only variant detection).
- Tests: 539/539. Lint: 0 errors.
# Feature — Flash button for Raspberry Pi Pico (UF2 instructions)
- «Flash (UF2)» button on the Pico panel (id picoUf2Btn). It does not run esptool: it prints step-by-step instructions to the log
  (BOOTSEL, the RPI-RP2 drive, dragging the .uf2) and a link to the official MicroPython page.
- uk and en translations. Tests: 535/535. Lint: 0 errors.
- Not done yet: flashing UF2 from the browser (WebUSB) — a separate stage.
# Feature — separate ESP8266 (NodeMCU) and ESP-01 tiles (partial)
- js/extensions/esp-profiles.js: board profiles: firmware address 0x0, 4 MB (ESP8266) and 1 MB (ESP-01), allowed pins
  (ESP8266 without GPIO 6–11, ESP-01 only GPIO0 and GPIO2).
- Separate «ESP8266 (NodeMCU)» and «ESP-01» tiles in the module catalog with uk/en descriptions. ESP-01 requires ESP8266.
- Limitation (open): the tiles are not yet mutually exclusive with ESP32 (ESP8266 requires ESP32 for blocks and firmware),
  so ESP32 remains the active board. Full separation (own pin blocks, active board, firmware panel
  for each profile) is the next step.
- Tests: 532/532. Lint: 0 errors.
# Feature — NodeMCU (ESP8266, CH340): firmware and log
- After connecting, the chip is detected; for ESP8266 the firmware address is automatically 0x0 (full image).
- All firmware log messages indicate the chip: ESP8266 or ESP32 (previously hard-coded ESP32).
- The Flash window hint mentions ESP8266/NodeMCU with address 0x0 (uk, en).
- CH340: the USB-UART bridge on NodeMCU; in Chrome/Edge it appears as USB-SERIAL CH340 (on Windows and macOS a driver is sometimes needed).
- Tests: 527/527. Lint: 0 errors.
- Not done yet: a separate ESP8266 tile in the modules window and a NodeMCU pin profile; firmware verification on the board.
# Fix — board marker in the console log
- Board panel messages had a hard-coded [Pico] marker, even for ESP32. Now the marker is taken
  from the active board (ESP32 if enabled, otherwise Pico) — the same logic as activeBoard.
- Tests: 524/524. Lint: 0 errors.
# BRANCH upgrade — block audit; modules window to HD
- docs/BLOCK_AUDIT.md: 62 blocks with text/numeric fields, divided into groups A–D with priorities.
- The «Модулі» (Modules) window: width min(1280px, 96vw) instead of 720 px (HD 1280 px; on Full HD — wider, but no wider than HD).
- Tests: 522/522. Lint: 0 errors.
# BRANCH upgrade — I2C and SoftI2C library in from machine import
- New I2C library («Шина» (Bus) category): I2C/SoftI2C bus blocks, scan(), writeto(), readfrom().
- OLED (ssd1306) and LCD (lcd1602) require I2C: selecting a display automatically enables the bus.
- SoftI2C was added to the list of names of the «from machine import» mutator.
- Tests: 520/520. Lint: 0 errors.
- Open: full bus commands as separate blocks (readfrom_mem, writeto_mem, start/stop) and a mutator for
  writeto/readfrom arguments (currently — text fields).
# BRANCH upgrade — function name in the call block as a label
- The function name (print, SoftI2C …) is a non-editable label on the colored block, not an input field.
- Fixed: when the number of slots changed, the name was reset to print (it was read after the field was removed).
- Tests: 515/515. Lint: 0 errors.
# BRANCH upgrade — print with a mutator in the palette
- The old print block (Hello World, without a mutator) was removed from the Output palette; in its place is a call block for print
  with a mutator and one slot. The gear button adds slots: a multi-slot print.
- The mutator stores the number of slots (args attribute): an empty name is a positional slot.
- Parsing: every print(...) in the code produces a block with a mutator. The old print block remains defined for old files.
- Tests: 514/514. Lint: 0 errors.
# BRANCH upgrade — calls with a mutator: print with multiple arguments, named arguments (timeout=)
- py_call block (statement) and py_callv (value): function name, argument mutator, each argument
  can be given a name (empty — positional). Parsing: print with multiple arguments and any call with a named argument.
- print with a single argument remains the old block; I2C/Pin/format have their own rules (they come before the general call).
- The DHT11 example with try/except and print is entirely free of raw lines.
- Fixed: reordering of parser rules (extra/missing parentheses) — tests confirmed the recovery.
- Tests: 512/512. Lint: 0 errors.
# BRANCH upgrade — items 2–7 of the plan (experimental)
- Item 2: Pin(n) as a value block (py_pin), with a machine. prefix field / without.
- Item 3: "template".format(a, b, c) as a block (py_format), up to 3 arguments.
- Item 4: from module import names (py_from_import), in the Start section palette.
- Item 5: I2C / SoftI2C — the py_i2c block (done earlier).
- Item 6: Pin import style (machine. or without) — a prefix field in the Pin block.
- Item 7: both examples from the screenshots are parsed; only print("…", x, …) with multiple arguments remains raw.
- Tests: 505/505. Lint: 0 errors.
- Open: print with multiple arguments; general call with named arguments (mutator).
# BRANCH upgrade — named bus arguments (item 1 of the plan)
- py_i2c block: I2C(bus, scl=, sda=, freq=) and SoftI2C(scl=, sda=, freq=), with the machine. prefix or without.
  Parsing back for both examples (DHT11 + SSD1306 with I2C and with SoftI2C) without gray lines in this part.
- Only the exact form is parsed; other arguments (e.g. timeout=) remain a raw line.
- Tests: 498/498. Lint: 0 errors.
- Next: a general call block with named arguments (mutator), a Pin(n) block as a value (item 2).
# BRANCH upgrade — try / except (Logic section) — improvement step 1
- try/except block: parsing from code and generation. Exceptions from the list: OSError, ValueError, KeyError,
  ZeroDivisionError, Exception, or without a name (bare except). An unknown exception remains a raw line.
- Tests: 493/493 (roundtrip, DHT11 example, boundaries, palette). Lint: 0 errors.
- Next steps of the branch: I2C section (I2C bus, scan, read/write), keyword arguments in calls (scl=, sda=, freq=),
  print with multiple arguments, the .format() method on a string.
# v0.2.0-rc.1 — release candidate
- Single codebase: the NeoPixel, Variables, Lessons branches and subsequent changes are merged into one build.
- Main features: blocks with two-way linking to Python, element-by-element synchronization, loops, functions,
  Wi-Fi (client, static address, access point, web server), NeoPixel, Turtle and Tkinter (with PNG, SVG, SVG curves),
  lesson archive (ZIP), help, Ukrainian and English languages (625 keys, full parity).
- Tests: 488/488. Linter: 0 errors, 47 warnings.
- Not yet verified on screen: the browser checklist (Chrome, Edge), Pico and ESP32 on hardware, lessons 01–21.
- Final v0.2.0 — after passing the checklist and integrating the lessons.
# Fix — PNG in fullscreen mode: size of the visible window
- File size = the visible canvas window (small or fullscreen), in screen pixels × density (min. 2).
- The turtle drawing is drawn at the place and size where it is visible (previously the internal canvas size was used).
- The XY axes are overlaid in the same frame, so their scale matches the screen.
- Tkinter: the frame is the visible preview area.
- Tests: 488/488. Lint: 0 errors.
# Feature — PNG button in fullscreen mode
- A PNG button was added in the corner of the fullscreen window (turtle/Tkinter). It mirrors the main
  «Зберегти PNG» (Save PNG) button: text, visibility and click are taken from the original.
- Tests: 486/486. Lint: 0 errors.
# Feature — PNG button for Turtle and Tkinter
- The «Зберегти PNG» (Save PNG) button is visible only when the Turtle or Tkinter module is enabled (controlled together with XY).
- For Turtle: all turtle canvases + XY axes, as before.
- For Tkinter: the preview is DOM; it is drawn on a white canvas (backgrounds, frames, text, input fields) at 2× scale.
  Without SVG images, so that the canvas stays suitable for saving.
- Tests: 485/485. Lint: 0 errors.
- Warning: the Tkinter renderer draws backgrounds, frames and text, but not complex elements (icons, gradients, shadows).
# Fix — turtle PNG: drawing and axis lines
- All canvases in #turtle-area are collected in layer order (previously only the first was taken, and the lines were missing).
- Axis line styles (color, thickness) are transferred to attributes of the SVG copy; previously the axes image contained only numbers.
- Tests: 483/483. Lint: 0 errors.
# Fix — PNG of the turtle drawing with XY axes
- The axes are a separate SVG layer (#axesSvg) on top of the canvas, so they were previously missing from the PNG.
- If axes are enabled, the axes layer is converted to an image of the required size and overlaid on the drawing.
- Tests: 481/481. Lint: 0 errors.
# Feature — Save the turtle drawing as PNG
- A «Save PNG» button (uk: «Зберегти PNG») in the run-control row, next to XY.
- The Skulpt drawing is a canvas in #turtle-area; it is saved on a white background (transparent areas become white) as
  uPyth-turtle-YYYY-MM-DD.png.
- If there is no drawing, a message is shown and no file is created.
- Tests: 480/480. Lint: 0 errors.
# Fix — SVG: the variable field rectangle is black
- In SVG, a field rectangle without a fill attribute is drawn black. The export now copies the computed fill and stroke
  from the live workspace into the copy for every rectangle (rect).
- Tests: 475/475. Lint: 0 errors.
- If it is still black after this, the value of getComputedStyle(rect).fill from the console is needed.
# Fix — SVG: the selected block is duplicated (outline copy for highlighting)
- Blockly adds a copy of the outline (without an id) with the same data to the selected block. In SVG it covered the block.
- The export removes exact duplicate outlines within a block group; the original with the id stays.
- Cause confirmed by data from the files: the turtle import (selected) had two identical outlines; the workspace is not duplicated
  (26 blocks in the model = 26 groups in the DOM, no overlaid texts).
- Tests: 474/474. Lint: 0 errors.
# Fix — SVG: the selected block covers the script
- Before export the selection is cleared (Blockly moves the selected block to the top of the workspace), and after export the selection is restored.
- The selection and dragging state classes (blocklySelected, blocklyDragging, blocklyHighlighted) are removed from the workspace copy.
- Tests: 473/473. Lint: 0 errors.
- Hypothesis; to be confirmed with the SVG file after the fix.
# Fix — SVG "curves": vertical shift due to dominant-baseline
- Blockly text has dominant-baseline=central: y is the center, not the baseline. The baseline is now
  computed from the font metrics (the center of the em square; for middle, the height of x-letters). The metrics are in the font table.
- The vertical position is taken from the attribute, the horizontal one from the browser.
- Tests: 472/472. Lint: 0 errors.
- Open: the yellow block «Створити черепаху» (Create turtle) has no text — DOM data is needed (see the diagnostics in the chat).
# Fix — SVG "curves": vertical shift, missing text, font weight
- Letter positions are taken from the browser (getStartPositionOfChar): baseline, dy and kerning as on the workspace.
- Texts are matched to the original by label, not by order: missing texts (e.g., «Створити черепаху як») are restored.
- Bold text (font-weight ≥ 600) is converted using the bold outline table of Liberation Sans Bold.
- js/fonts/liberation-paths.js now contains both styles; the generator tools/build-font-paths.py is updated.
- Tests: 471/471. Lint: 0 errors.
# Feature — SVG with text as outlines (no fonts)
- New menu item: «Зберегти у SVG (криві, без шрифтів)» (Save as SVG (curves, no fonts)). Block text is converted to glyph outlines,
  so the file looks the same on any computer and in any editor.
- The regular «Зберегти у SVG» stays unchanged (text as text).
- js/fonts/liberation-paths.js: outlines of 299 characters of the Liberation Sans subset (generated by tools/build-font-paths.py).
- Tests: 469/469. Lint: 0 errors.
# Fix — block font did not change (stayed the system font)
- The fontStyle setting in the Blockly theme does not reach the internal styles of this library version.
- Added a direct CSS rule for block texts (.blocklyText, fields, labels): the font 'UPY Liberation Sans'
  with !important. The rule contains the word blockly, so the SVG export picks it up too.
- A test checks the rule in style.css. Tests: 466/466. Lint: 0 errors.
- Check manually: block text should be Liberation Sans; after that, re-export the SVG and check the file.
# Feature — Built-in Liberation Sans font for blocks and SVG
- js/fonts/liberation-sans.js: a Liberation Sans subset (WOFF, ~35 КБ) as a data URL. Covers Latin,
  Cyrillic and Ukrainian letters. Works from file:// without external files.
- The Blockly block theme uses the font 'UPY Liberation Sans' (with Arial/sans-serif fallbacks).
- The SVG export embeds the font, so block text is the same on any computer.
- License: SIL Open Font License 1.1: js/fonts/LICENSE-LiberationSans.txt.
- Tests: 465/465. Lint: 0 errors.
# Feature — Save the script as SVG (workspace and block context menu)
- js/svg-export.js: a «Зберегти у SVG» (Save as SVG) item in the workspace and block context menu. Saves the whole script
  (blocks without the grid and panels), cropped to the blocks area, with embedded Blockly styles.
- An empty workspace creates no file — a message is shown.
- uk and en translations. Tests: 460/460. Lint: 0 errors.
- Check manually: right-click on the workspace or a block → «Зберегти у SVG» → open the file in a browser.
# Removed the ZIP buttons from the lessons panel
- The «Зберегти урок (ZIP)» (Save lesson (ZIP)) and «Відкрити урок (ZIP)» (Open lesson (ZIP)) buttons are removed from the lesson theory panel.
- Their functions remain and are available from the project menu (☰).
- Tests: 455/455. Lint: 0 errors.
# Fix — ZIP items in the project menu
- Added «Зберегти урок (ZIP)» and «Відкрити урок (ZIP)» to the menu (☰), next to «Зберегти .xml» and «Завантажити .xml».
- Saving with no lesson open archives the blocks with empty theory (id — «lesson»).
- The archive functions are exported from the lessons panel; uk/en translations.
- Tests: 455/455. Lint: 0 errors.
# Test lesson — «Сніжинка з паралелограмів» (Snowflake from parallelograms) (nested loops, fill)
- examples/lessons/snowflake/: sources (lesson.py, meta.json, theory/uk.md, theory/en.md).
- tools/build-lesson-zip.js: builds the lesson archive from the sources (`node tools/build-lesson-zip.js <папка> [out.zip]`).
- dist/snowflake-nested-loops.zip — a ready archive for testing in the lessons panel.
- tests/sample-lesson.test.js: the archive is built and read, and the blocks reproduce the code with no gray lines.
- Tests: 452/452. Lint: 0 errors.
# BRANCH lessons — Single-lesson archive (ZIP): save and open (step 2)
- js/lesson-package.js: archive format — manifest.json, lesson.xml (blocks and titles), theory/<language>.md.
  Checks: id, languages, format version, presence of files, rejection of foreign archives.
- Lessons panel: «Зберегти урок (ZIP)» and «Відкрити урок (ZIP)» buttons. Opening unpacks the archive, inserts
  the theory into the XML and opens it through the regular project path (blocks, panel, theory).
- uk and en translations, zip-lite.js and lesson-package.js wired into index.htm.
- Tests: 450/450 (roundtrip with Cyrillic, rejection of invalid archives, panel integration). Lint: 0 errors
  in the new files.
- Not done yet: a course package (several lessons in one archive), instant checking of lessons from an archive on the board.
# BRANCH lessons — Custom ZIP for the single-lesson archive (step 1)
- js/zip-lite.js: reading and writing ZIP with no dependencies (STORE method, no compression). Checks: names without ..,
  absolute paths and backslashes; CRC32 checksum; limits on the number of files, file size and archive size.
- Error messages are in English (technical, for the developer). For students they will be shown via translations
  when integrated into the menu.
- Tests: 443/443 (roundtrip with Cyrillic, compatibility with Python zipfile, unsafe paths, corruption, limits).
- Next step for the branch: the lesson archive format (manifest.json, lesson.xml, theory/<language>.md) and the menu items
  «Зберегти урок (ZIP)» / «Відкрити урок (ZIP)».
# Fix — the HTML button did not appear at startup (Wi-Fi enabled, ESP32 restored from memory)
- Cause: the UPY_WIFI_ON flag was computed only in syncLibraryCategories; at startup ESP32 was registered earlier
  than pico.js loaded, and nobody recomputed the state afterwards.
- Option 2: the Wi-Fi state (refreshWifiState) is computed in updateWifiButtonVisibility on every button update.
- Option 1 (safety net): after the saved modules are restored at startup and after pico.js registers, the button is updated explicitly.
- Tests: 437/437. Lint: 0 errors.
- Check manually: after a restart with Wi-Fi enabled the HTML button is visible immediately; when the board is turned off, it disappears.
# UI — ESP32 flashing window
- The title «Прошивання ESP32» (ESP32 flashing) is enlarged.
- The «Закрити» (Close) button → a ✕ button in a rounded square (the label stays in the tooltip and for accessibility).
- The instructions are a numbered list: 1) choose the .bin file, 2) specify the address, 3) press «Прошити» (Flash);
  then the note «* Потрібні Chrome або Edge» (* Chrome or Edge required), then the explanation about disconnecting the board from the panel.
- The «Вибрати файл» (Choose file) button is styled like the base buttons (background, border, rounding, font).
- The width of the buttons and the panel is unchanged.
- Tests: 433/433. Lint: 0 errors.
# UI — board image button and help (?)
- The «Фото плати» (Board photo) button is renamed «Показати зображення» (en: «Show image»).
- The help (?) is rewritten: what this program is, main features, limitations (parsing Python into blocks does not guarantee 100% of code),
  recommendations of professional environments (Thonny, VS Code with MicroPico/Pymakr, PyCharm, Arduino IDE) and the goal — to spark interest.
- All texts in uk and en go through translation keys; a test checks that the keys exist.
- Tests: 428/428. Lint: 0 errors.
# Feature — Own Wi-Fi network (access point)
- webserver.create_network(ssid, password): the board creates a network that a phone or laptop connects to.
  The password is at least 8 characters, otherwise ValueError before any changes.
- webserver.ap_ip(ip): the access point address (192.168.4.1 by default), static.
- Blocks in the Wi-Fi category: «створити Wi-Fi мережу» (create Wi-Fi network) (name, password) and «адреса точки доступу» (access point address). Reverse parsing.
- The board library bundle has been rebuilt.
- Tests: 425/425 (roundtrip, palette, logic on mock modules). Lint: 0 errors.
# Feature — Static and dynamic IP address (Wi-Fi)
- webserver.static_ip(ip, mask, gateway, dns): a static address, applied on connect(). If the gateway is not set,
  the router address with the last octet 1 is used.
- webserver.dynamic_ip(): a dynamic address (DHCP) — the default behavior.
- Blocks in the Wi-Fi category: «статична IP-адреса» (static IP address) (four fields) and «динамічна IP-адреса (DHCP)» (dynamic IP address (DHCP)). Reverse parsing.
- The board library bundle has been rebuilt.
- Tests: 421/421 (roundtrip, palette, library logic on mock modules). Lint: 0 errors.
# Fix — import X: free text field and dependence on enabled tiles
- The generic import block had a free text field and appeared for any module. It is now a dropdown
  of modules (IMPORT_MODULES) with no free text; other imports stay raw strings.
- Specialized blocks (import webserver, import neopixel, import machine) take priority when the corresponding
  module is enabled; otherwise the generic block from the list is parsed.
- Tests: 416/416. Lint: 0 errors.
# Fix — range() was rewritten to the canonical form range(0, N, 1)
- Cause: the generator compared the value to the string '0' / '1', but valueToCode returns a number for a number.
  The short form never triggered.
- Now range keeps the form as written: range(N), range(A, B), range(A, B, C).
- Tests updated for the short form; added a regression test for the three forms.
- Tests: 415/415. Lint: 0 errors, 47 warnings.
# Fix — new blocks were not in the palette
- The blocks loop_each, py_ifexp, seq_index, py_import, py_method_call, py_call_value, py_return were parsed from code
  but were not added to the palette (index.htm). Now: py_import — Start; loop_each — Loops; py_ifexp — Logic;
  seq_index — Структури даних (Data structures); py_method_call, py_call_value, py_return — Functions.
- A test checks that each of these blocks is in the palette.
- Tests: 414/414.
# Fix + Feature — loops, conditional expression, t[i], restoring blocks-turtle.js
- Fixed: blocks-turtle.js contained duplicate top-level declarations (warnBlock, polygons, VECTOR_SHAPES,
  ALLOWED_SHAPES) — a syntax error on load. The duplicate was cut out; the declarations are unique.
- Loops: for x in t: (loop_each), range(len(t)) and range(N) — blocks.
- Conditional expression A if C else B → py_ifexp (parentheses in code always, as for arithmetic).
- t[i] with a variable in the index → the table block seq_index (0-based). Numeric indexes remain lists_getIndex.
- Coverage report on the example set: 100% (63 of 63 lines), no gray ones. The set is small — this is not coverage of all code.
- Tests: 413/413. Lint: 0 errors, 47 warnings.
# Feature — machine.Pin(...) as a value and the return statement
- obj.method(args) as a value (machine.Pin(2, machine.Pin.OUT)) → py_call_value; arguments as text.
- return <expression> → py_return with an input value socket.
- Coverage report: 95% of lines recognized (was 90%), 3 of 63 gray.
- Remaining: the conditional expression "a" if c else "b" (still a raw expression inside return), t[i] inside an expression.
- Tests: 410/410. Lint: 0 errors, 47 warnings.
# Feature — import X and obj.method(args) statements (step 5, continued)
- import X (machine, neopixel, time, webserver …) → the py_import block (exact import turtle/random/math stay as they were).
- obj.method(args) as a statement → the py_method_call block; arguments as text (exact roundtrip). Separate sockets for
  arguments — with a mutator later.
- Coverage report: 90% of lines recognized (was 63%), 6 of 63 gray.
- Remaining: machine.Pin(…) as a value, return with a conditional expression, t[i] inside an expression.
- Tests: 406/406. Lint: 0 errors, 47 warnings.
# Feature — Loops and coverage report (step 5)
- for x in t: → the loop_each block (loop over elements), parsing and generation, the body is a standard sequence.
- range(len(t)) and range(N) with one argument: now blocks (controls_for), not gray. The output is canonical: range(0, N, 1).
- for _ in range(N) stays a repeat block.
- Coverage report: tools/coverage-report.js + examples/*.py → COVERAGE.md. Loads the same extensions as the app.
  Currently: 63% of lines recognized, 23 gray. The most frequent gray ones: import X (4+3+1+1), object method calls,
  return with a conditional expression, machine.Pin(pin, mode), webserver.*, t[i] inside an expression.
- Tests: 402/402. Lint: 0 errors, 47 warnings.
# Refactor — Block table architecture (step 4)
- BLOCK_TABLE in blocks-turtle.js: one row describes a value block (inputs, code template, reverse parsing, examples).
  From the row the block definition, generator, recognizer and roundtrip tests are produced automatically.
- Migrated to the table: seq_contains (x in t), seq_count (t.count(x)), seq_convert (tuple/list). The slice t[a:b]
  stays separate: it has optional inputs.
- New tests tests/block-table.test.js go through all rows of the table.
- Documentation: HOW_TO_ADD_BLOCKS.md, the «Табличний спосіб» (Table approach) section.
- Tests: 397/397. Lint: 0 errors, 47 warnings.
# Fix — Blocks change after Enter: per-element synchronization of code with blocks
- Previously, after Enter the whole workspace was cleared and rebuilt: block ids, positions and selection were lost.
- Now: if the code of the blocks is already the same as in the editor, nothing changes.
- If part of the code changed, only the statements that intersect the change are rebuilt. The remaining blocks
  stay the same objects. A clean insertion at a statement boundary does not touch neighbors.
- On any error or ambiguity — fall back to a full rebuild, as before.
- Tests: 389/389 (line change, insertion, deletion, insertion at the end, no changes, a loop as a whole). Lint: 0 errors.
# MERGED BUILD — merging the NeoPixel and Variables branches into main
- Merged: NeoPixel (blocks with oval sockets, np.fill, recognition with priority), Variables
  (multiple assignment with a mutator and unpacking, tuples with a mutator, sequence commands, palette).
- The NeoPixel branch is fully contained in the Variables branch; the main build of the previous version is kept as a backup.
- Tests: 383/383. Lint: 0 errors, 47 warnings.
# BRANCH variables — Sequence commands: len, in, count, tuple/list, slices
- len(x) is parsed as the list length block lists_length (works for lists, tuples and strings).
- x in t → seq_contains (canonically with parentheses: (x in t)); t.count(x) → seq_count.
- tuple(x) / list(x) → seq_convert with a type switch; t[a:b] and t[:b] → seq_slice (empty bounds are omitted).
- The index t[i] and t + s, t * n, t.index(x) were already parsed into built-in blocks and did not change.
- Blocks are in the «Структури даних» (Data structures) category.
- Tests: 383/383. Lint: 0 errors.
# BRANCH variables — Tuple with a mutator, the «Структури даних» category
- The py_tuple tuple has a mutator, like the list: from 0 to 8 elements, 2 by default. Generates (), (a,), (a, b, …).
- Parsing: (), (a,), (a, b), (a, b, c,) — tuples; (a) — plain parentheses; more than 8 elements — a raw string.
- The separate «Кортежі» (Tuples) category is removed; py_tuple is in the array category, which is renamed «Структури даних» (Data structures) (uk/en).
- Commands for working with tuples (len, index, slice, in, +, *, count, index, tuple/list) — the next step.
- Tests: 377/377. Lint: 0 errors.
# BRANCH variables — Unpacking r, g, b = color as a mode of the var_assign_n block
- The var_assign_n block has a mode switch: «кілька значень» (several values) (a, b = x, y) and «розпакувати» (unpack) (a, b = expression).
- Parsing: a single part on the right → UNPACK mode; an expression with top-level commas is not unpacked.
- Generation of both modes; the mode is stored in the XML (mode and MODE).
- Tests: 376/376. Lint: 0 errors.
# BRANCH variables — Mutator for multiple assignment (2 to 6 variables)
- The var_assign_n block replaces var_assign3: the number of variables is set by a mutator (the gear on the block),
  3 by default. Variable names and connected values are preserved when the count changes.
- The count is stored in the XML (<mutation items=N>); parsing and generation work for 2–6 variables.
- Mutator labels are in the translations (blk_va_container, blk_va_item, uk/en).
- The mutator edit bubble is checked only on screen (unavailable in tests).
- Tests: 374/374. Lint: 0 errors.
# BRANCH variables — Palette: multiple-variables block, the «Кортежі» category
- The var_assign3 block is added to the «Змінні» (Variables) palette via the VARIABLE category handler (the built-in Blockly list
  is kept, the block is appended to the end).
- The py_tuple tuple is moved from the NeoPixel library into the core and placed in a separate «Кортежі» (Tuples) category (index.htm,
  cat_tuples translations uk/en). Available without selecting a module.
- The mutator (more than three names) — the next step: it needs a Blockly edit bubble, to be checked in a browser.
- Tests: 373/373. Lint: 0 errors.
# BRANCH variables — Multiple assignment a, b, c = x, y, z (three variables)
- The parser recognizes a, b, c = x, y, z (three names, three values) → the var_assign3 block with three variable fields
  and three oval sockets. Generator: a, b, c = x, y, z.
- Limits: a single x = 1 stays variables_set; r, g, b = color (one value) stays raw — unpacking is a separate step.
- The block is not yet in the «Змінні» (Variables) palette: the category is generated by Blockly (custom=VARIABLE), a decision is needed.
- The branch was created from the NeoPixel branch, so it contains tuples. The mutator (a longer number of names) — the next step.
- Tests: 369/369.
# BRANCH neopixel — Tuples (a, b, c): step 1 of parsing improvement
- The parser recognizes a tuple of three elements (a, b, c) → the py_tuple block. The rule comes before stripping outer parentheses.
- The py_tuple block with three values and the generator (a, b, c). Also recognized inside lists.
- Limits: (a), (1, 2), (a, b, c,) are not recognized and stay raw.
- The block is not yet in the palette (a decision about the category is needed).
- Tests: 366/366. Lint: 0 errors.
# BRANCH neopixel — np.fill block with three values (RGB)
- New block «заповнити» (fill) → np.fill((r, g, b)): choice of name from np…np9 and three oval sockets R, G, B.
- Reverse recognition for the exact form np.fill((r, g, b)); the form with four values (RGBW) stays raw.
- The block is added to the NeoPixel palette.
- Tests: 363/363. Lint: 0 errors.
# BRANCH neopixel — Removed the fill block from the palette and from loop recognition
- The «NeoPixel fill all colour» block is removed from the NeoPixel category palette: for filling, the loop made of
  «count with» blocks and the pixel block remains. The neopixel_fill definition and generator remain so that old files still open.
- Recognition of the loop for _i in range(len(np)) as the old fill block is removed, so there are not two ways.
  A loop in this form now stays a raw string (dedicated support — the next step).
- Tests: 362/362. Lint: 0 errors.
# BRANCH neopixel — Options 1 and 2: stable NeoPixel parsing
- The NeoPixel recognizer is now registered once when the file loads via UpyHooks.prepend — first in
  the list, regardless of library selection and of the order of other recognizers.
- A protective rule in the parser: a line starting with np/np1…np9 (with [ = or .) that is not recognized
  stays a raw string — it does not become «in list» or «встановити» (set).
- Tests: 359/359 (recognition without block definitions, priority, protection of raw strings). Lint: 0 errors.
# BRANCH neopixel — NeoPixel blocks with oval sockets (experimental)
- New blocks in the NeoPixel category: «створити NeoPixel: назва, пін, кількість» (create NeoPixel: name, pin, count), «піксель назва [індекс] = (r, g, b)» (pixel name [index] = (r, g, b)),
  «показати назва» (show name). All numeric sockets are oval: a number, a variable (e.g., a loop counter) or an expression can be inserted there.
- NeoPixel names are a fixed set np, np1 … np9 (chosen from a list). They do not go into the general variable list.
- Creation is marked blue (object), pixel and show — red.
- Reverse recognition only for the exact forms of the three blocks; other code stays raw.
- The old neopixel_* blocks stay defined so that old files open; removed from the palette, except fill.
- Canonical generator form for expressions: np[(i + 1)] (parentheses around arithmetic — as in other blocks).
- Tests: 356/356, lint: 0 errors. The main build (alpha-wifi) was not changed.
# Fix — ReferenceError: UpyHooks is not defined in machine-import.js on load
- hooks.js was included in index.htm after machine-import.js, and machine-import.js registers a handler through UpyHooks
  immediately on load. Now hooks.js is included right after Blockly, before the extensions.
  The duplicate include is removed.
- A test ensures the registry comes before any extension.
- Tests: 353/353. Lint: 0 errors.
# Fix — Changing the language replaced the ESP32 image with the Raspberry Pi Pico image
- Cause: the Pico and ESP32 panels are mounted in the same container (#picoArea). The language-change update from the Pico
  panel stayed registered and redrew the shared container with the Pico configuration — checking only for
  the .pico-panel class did not distinguish the panels. The early exit had the same flaw.
- Fix: the panel root is marked with data-board (the board id). The early exit and the language-change update
  work only for the panel of their own board.
- Tests: 352/352. Lint: 0 errors. To check: ESP32 — switch the language, the image should remain ESP32.
# Refactor — Optimization, step 8: the window.UPY_* arrays moved to the hook registry
- The lists of recognizers (lines and expressions), block handlers, run handlers and modal window sections
  are now in UpyHooks: on / prepend / list. The order is preserved (prepend instead of unshift), repeated registration
  does not create duplicates. UPY_PARSE_START is a list of handlers (emit instead of the prevStart chain).
- Removed the init lines window.UPY_X = window.UPY_X || [] and the old arrays from the sandbox.
- Data and state (UPY_EXTENSIONS_ENABLED, UPY_LOCALES, UPY_MODULES, UPY_WIFI_ON, UPY_PANEL_PROVIDERS and others) are
  unchanged: they are not hooks but shared state.
- Tests: 349/349 (including a check of the registry and of the absence of the old arrays outside comments).
  Lint: 0 errors, 47 warnings.
# Refactor — Optimization, step 7: workspace.js split into parts
- src/core/workspace.js (~23 КБ): languages, status, theme, initialization, autosave, code from blocks.
- src/core/py-parser.js (~67 КБ): Python highlighting and parsing Python into blocks.
- src/core/run-code.js: running and stopping Skulpt.
- src/core/project-io.js: lessons, saving and opening a project XML.
- src/core/panels.js: showing and hiding panels.
- Order preserved: classic browser scripts, a shared global scope. Included in index.htm in order.
- Tests read or run the core through shared helpers (workspace-source.js, sandbox.js, load-parser.js).
- Lint: 47 warnings (was 50), 0 errors. Tests: 346/346 after adding structural checks.
- Not changed: unification of block prefixes and XML migration (a separate step).
# Feature — Warning: a Wi-Fi block inside a route handler
- The «Wi-Fi підключити» (Wi-Fi connect) and «веб-сервер запустити» (web server start) blocks inside a route handler get a warning
  (an icon on the block with an explanation). Such blocks run when the program starts, not on a request.
- Tests: 343/343. Lint: 0 errors.
- Check in a browser: drag a Wi-Fi block inside a handler — a warning should appear; take it out — it disappears.
# Fix — EADDRINUSE when re-running the program on the board
- The webserver module stayed in memory with the socket left open by the previous run; the new start() tried to
  open the same port and failed (errno 112).
- start() now closes the old socket first (stop()), and retries several times if the port is busy.
  If the port still does not free up, a clear message is shown: press Reset on the board.
- Tests: 342/342. Lint: 0 errors.
# Refactor — Optimization, step 6: board panel moved out of pico.js
- renderPicoPanel moved to js/extensions/pico-board-panel.js (window.PicoPanelLib.render).
  Dependencies are passed explicitly: PICO_BOARD, picoSerial, syncLibrariesToDevice. All other names are local
  to the panel. pico.js keeps a renderPicoPanel wrapper, so call sites are unchanged.
- pico.js: ~61 KB → ~50 KB (together with the previous steps). The file is included in index.htm before extensions.js.
- Tests: 341/341 (sandbox registration now includes the panel). Lint: 0 errors, 50 warnings.
- To check in the browser: board panel — connection, file list, code upload, run, language change.
# Fix — Block workspace narrowed after run (black strip on top)
- The Blockly canvas was recalculated only on run and on window resize. When the size of the block area changed
  in other ways (splitters, panel toggling, the board panel appearing), the canvas kept its old size.
  A ResizeObserver now watches the size of the block area and recalculates the canvas on every change.
- Tests: 341/341. Lint: 0 errors. To check on screen: after run, the block area takes the full width.
# Fix — Pico module was not registering: ReferenceError makePinDropdown is not defined
- Cause: makePinDropdown, which is declared inside definePicoCoreBlocks, ended up in the shared PicoCtx context
  (optimization step). The publishing ran outside that function, so Pico registration failed.
  As a result the Pico libraries section did not work: categories did not appear and the checkbox could not be unchecked.
- Fix: the name was removed from publishing (now 22 names that really exist at the registration level).
- New test tests/pico-registration.test.js runs pico.js in a sandbox and catches such errors.
  Verified: the buggy version produces the same error, the fixed one does not.
- Tests: 340/340. Lint: 0 errors.
# Fix — Pico library (waveshareMD motors): would not turn on/off
- Cause: a library tile with a module (moduleId: pico_motor) determined its state as "selected" OR "module enabled".
  The two sources diverged, and after unchecking, the tile stayed marked. The module category did not appear,
  because it is shown by the module, not by the library.
- Fix: for a library with a module, the single source of state is the module (libIsOn). Turning on/off goes through
  enableModule/disableModule, and the tile is redrawn after they finish.
- Tests: 339/339. Lint: 0 errors. Browser check needed: motors on Pico — the checkbox turns on the module
  category, unchecking hides it; ESP32 unchanged.
# Refactor — Optimization, step 5: library blocks moved out of pico.js
- defineLibraryBlocks and toggleLibraryBlocks moved to js/extensions/pico-library-blocks.js
  (window.PicoLibBlocks). Dependencies (PY, valueToCode, escapeXml, ident, LIB_MODULES) are passed explicitly
  via libDeps(); pico.js keeps wrappers with the same names, so calls and registration are unchanged.
- The no-undef check is enabled for the new file; leaf/leafWithValue are globals from workspace.js.
- Removed an unused shim and changed let → const.
- Tests: 339/339 (including structural checks of the new split). Lint: 0 errors, 50 warnings.
- Not checked in the browser: showing library categories in the toolbox and Start blocks — needs checking on
  Pico and ESP32 before the next step (board panel).
# Refactor — Optimization, step 4: shared Pico context (PicoCtx), step 1 of 2
- pico.js publishes window.PicoCtx with 23 shared names (block sections, panels, protocol).
  Behavior did not change: nothing was moved, only an explicit shared object was declared.
- Linter: no-undef enabled for the new split files (pico-catalog.js, pico-serial.js); globals are listed explicitly.
- Tests: tests/pico-context.test.js checks the list and the declaration of the names. 335/335, lint 0 errors.
- Next step: move library blocks to a separate file that takes names from PicoCtx; browser check.
# Refactor — Optimization, step 3: splitting pico.js
- The library catalog moved to js/extensions/pico-catalog.js (window.PicoLibraryCatalog, data only).
- The PicoSerial protocol class and explainError moved to js/extensions/pico-serial.js (window.PicoSerialLib).
- pico.js shrank from ~78 KB to ~61 KB; the two new files are included in index.htm before extensions.js.
- Tests read the text of all parts via tests/helpers/pico-source.js; the checks are unchanged.
- Lint: 51 warnings, 0 errors. Tests: 332/332.
- Not done: moving blocks and the board panel out of pico.js — they share closure variables,
  so we move them as a separate step with an explicit registry of shared functions.
# Refactor — Optimization, step 2: hook registry and linter
- New registry src/core/hooks.js (window.UpyHooks): on/emit for lists (project save and open),
  set/call for a single implementation (files to the board, opening a page). Replaces window.UPY_PROJECT_SAVE_HOOKS,
  UPY_PROJECT_LOAD_HOOKS, UPY_EXTRA_UPLOADS, UPY_OPEN_PAGE. Same behavior.
- Linter: no-unused-vars with vars: 'local' for browser files — top-level declarations of scripts are no longer
  considered dead code. This matches the project architecture (see the comment in eslint.config.js).
- Lint: 51 warnings, 0 errors (was 75). Tests: 332/332.
# Refactor — Optimization, step 1: tests, translations, lint
- Shared test sandbox tests/helpers/sandbox.js: instead of four copies of setup(), one module with parameters
  (extensions, enabled, locale, registerAs, afterLoad). Test behavior did not change.
- Removed 13 inactive translation keys of the old LCD1602 and OLED blocks on Pico (uk and en);
  the test tests/locales-clean.test.js checks that they are gone.
- Removed dead imports in tests; let → const where the variable is not reassigned; == null → explicit check.
- Lint: 75 warnings, 0 errors. Most of them (no-unused-vars) are false: global functions called
  from other browser scripts. They cannot be removed; a list of globals is needed in the linter configuration.
- Tests: 328/328.
# Feature — Polling a sensor reading from the board
- The reading has a route (the "route" field) and a polling period (500/1000/2000/5000 ms).
- Once per period the page makes GET /route and shows the response in the field; on error it shows "--".
- The route and period are stored in HTML (data-poll, data-interval) and parsed back into the builder.
- Tests: 326/326; lint without errors.
# Feature — Switch passes on/off state to the board
- The "call on board" action for a switch: on every state change the page sends GET /route?v=on or v=off.
- Buttons and switches are handled separately: a button — click (value from the field), a switch — state change.
- The switch action is stored in HTML (data-route on the input) and parsed back into the builder.
- Tests: 325/325; lint without errors.
# Fix — XML save and autosave: createCDATASection on an HTML document
- The save hooks created CDATA in an HTML document, which is impossible. XML save and autosave failed.
  The page text and CSS are now added as a text node (XML escapes < and & itself); elements without a namespace.
- Tests: 325/325; lint without errors.
# Fix — Switches and other elements after code parsing: error Cannot read 'pos'
- Code parsing took the identifier only from the outer element. For a switch, checkbox, slider, radio,
  field, reading and LED, the id sits in a nested element, so the node got undefined, and a click
  on the element crashed. The id is now taken from the w-… wrapper or from the nested element.
- The builder does not crash if the element is missing from the tree.
- Tests: 324/324; lint without errors.
# Fix — CSS in the page, XML save, CSS tab
- The server on the board serves style.css (previously /style.css returned 404, and the page had no styles). Only
  css/htm/js files from the board root are served; code files and leaving the root are forbidden.
- The CSS tab shows the whole style.css. The base part is updated from HTML, manual edits after the marker are kept.
- XML save: the page and CSS are added to the root element (previously — to the document, and saving failed
  silently). Opening reads both <page> and <style>.
- Tests: 323/323; lint without errors.
- Not yet reproduced: the editor hanging and elements being blocked (the browser console text is needed).
# Fix — Element styles moved from HTML to style.css
- HTML no longer contains inline styles: the position and the color/size of an element are written in CSS (#w-id, #s-id).
  HTML keeps the id and data attributes (data-x, data-y, data-theme, data-font-size) for parsing back.
- style.css is built from the page tree (including element rules); the builder and the editor pass it along.
- Tests: 320/320; lint without errors.
# Feature — Responsive page, CSS as a separate file, HTML and CSS tabs
- Element positions are stored as percentages of the canvas (800×600 as the reference): the page scales to the screen.
  On narrow screens (up to 640 px) elements switch to normal flow and stand one under another.
- CSS moved to style.css: theme, styles of all elements, page backgrounds, mobile rules. The index.htm document
  links to it and contains only HTML + JavaScript.
- Editor: tabs «HTML + JS» and «CSS». Manual styles go in the CSS tab; the base part is generated.
- index.htm and style.css are uploaded to the board together with the program; in an XML project — <page> and <style name="style.css">.
- The preview shows the page with the same CSS as on the board.
- Tests: 320/320; lint without errors.
# Feature — XML project stores the HTML page together with the blocks
- When Wi-Fi is on, the saved project.xml (and autosave) contains a <page name="index.htm"> element
  with the HTML page in CDATA. The characters <, >, & do not break the file.
- Opening a file, restoring after a reload and opening a lesson return the page to the HTML editor.
- The page is stored in the project via the UPY_PROJECT_SAVE_HOOKS / UPY_PROJECT_LOAD_HOOKS hooks; blocks are unchanged.
- Tests: 320/320 (CDATA round trip, presence of hooks and open calls); lint without errors.
# Feature — Wi-Fi blocks: start the web server and handle requests
- The block «веб-сервер запустити, сторінка / порт» (start web server, page / port) → webserver.start(...). Recognized back from code.
- The block «обробити запити Wi-Fi» (handle Wi-Fi requests) → webserver.poll(). Placed inside «повторювати поки істина» (repeat while true).
- Both are in the Wi-Fi category. Test: code → blocks → code.
- Tests: 317/317; lint without errors.
- Not done yet: blocks for pin switching and for the handler's response (next steps).
# Fix — Libraries on the board are updated if the content changed
- Previously a library was skipped if a file with that name was already on the board, even with different content.
  The board stayed with the old webserver.py (without the new changes). Now the content is compared, and if it differs
  the file is written again (message «Оновлюю бібліотеку …» — "Updating library …").
- Tests: 316/316; lint without errors.
# Fix — Server does not crash when index.htm is missing or a request fails
- Cause of the unavailable page: if the board has no index.htm, the request handler crashed, and the server stopped.
  Now a missing page gives a 404 with an explanation; an error in one request does not stop the server.
- Start warns in the console if the page file is not found; every request is logged (request: /path).
- Tests: 315/315; lint without errors.
# Feature — «route handler» block (Python) with two-way parsing
- The «обробник маршруту» (route handler) block with route and argument fields and a body: generates
  @webserver.route("name") and def route_name(argument): with the body (an empty body — pass).
- Parsing: a decorator + def at the same indentation are recognized only when the names match; other code stays raw.
- Parsing is done in the core (workspace.js: parseRouteHandler / isRouteHandlerAt) modeled on def functions.
- Tests: 314/314 (round trip, pass for an empty body, raw code when names do not match); lint without errors.
- Not implemented yet: blocks for the button value (argument v as a block) and for the response; for now the handler's argument is a plain name.
# Feature — Double-clicking index.htm on the board opens the page in the HTML editor
- Double-clicking a .htm/.html file in the board's file list reads it from the board and opens it in the HTML editor
  in view mode with the option of manual editing.
- Tests: 311/311; lint without errors.
- Not implemented: Python blocks for route handlers and values (requires checking the parsing of functions with a body).
# Feature — The page from the editor is written to the board together with the program
- The index.htm page is kept in the HTML editor's memory for the duration of the session.
- When the Wi-Fi tile is selected and «Завантажити поточний код» (Upload current code) is pressed, index.htm from the editor
  is written to the board first, then the program (main.py). The page starts together with the program.
- Tests: 310/310; lint without errors.
# Fix — Simplifying the button JavaScript: the button only sends a value to the board
- The page script became short: a button with a route and a value makes GET /route?v=value.
  The local actions "toggle / hide / show" were removed: the logic is executed by Python on the board.
- Builder: the "send to board" action with route and value fields.
- webserver.py: the value from the request is passed to the route handler (def f(v)).
- The library bundle was rebuilt. Tests 309/309, lint without errors.
# Feature — Step 1: a button on the page calls a route on the board
- Page: the button action "call on board" with a route name (data-route). JavaScript makes GET /<route>.
  Code parsing returns the route back to the builder. The "route" field appears when the action is selected.
- webserver.py: route registry route(name), handle(path) for checks, non-blocking start() + poll(),
  serve() kept for simple examples. An error in a handler returns 500 and does not stop the server.
- The library bundle was rebuilt (tools/build_pico_libraries.py).
- Tests: 309/309 (including server routing on python3, if available); lint without errors.
- Not implemented (step 2): Python blocks "when request → execute" and their parsing; for now routes are written by hand in code.
# Feature — Builder colors and JavaScript button actions
- Element colors: 6 preset sets (indigo, green, orange, pink, light, gray).
  A set defines color variables used by the element styles, so buttons and readings change color.
- Page background: 6 preset sets (dark blue, black, white, graphite, dark green, beige).
  The builder canvas shows the same background and text color.
- Button actions (JavaScript): toggle, hide or show an element. The chosen element is specified in
  the «Ціль» (Target) field. The handler is written into the generated <script>, the action is stored in HTML as data-action/data-target.
- Code parsing recognizes colors, actions and background back into the builder.
- Tests: 305/305; lint without errors.
- Not implemented: binding to sensors and calling functions on the board from a button (next JavaScript step).
# Feature — Two-way synchronization of code and builder
- js/htmlkit/parse.js: parsing HTML back into a node tree (buttons, switches, sliders, checkboxes,
  radios, fields, text and headings, readings, LEDs, table, blocks, style, position, id).
- Code is editable in builder mode too. The canvas and preview update 300 ms after a pause.
- Entering the builder reads the code back into the canvas; confirmation is required only for code that cannot be parsed.
- If the code contains markup that the builder does not recognize, the canvas is locked with a warning: this way
  foreign code is not lost when regenerating from the canvas.
- Tests: 303/303, including tree → HTML → tree for all types; lint without errors.
- JavaScript command binding is the next stage (for now the generated <script> contains only a comment).
# Fix — Switching to the builder: loadSeq and preview via data: URL
- The loadSeq function was accidentally deleted together with Prism; restored (ReferenceError when switching to the builder).
- The preview was switched from a Blob URL to a data: URL: the browser blocks Blob URLs in an iframe for a page opened from file://.
# Fix — Code editor: a single text layer (CodeMirror 6, MIT)
- Two layers (highlighted text and a transparent textarea) were replaced with CodeMirror 6: one editor that
  highlights HTML, CSS and JavaScript itself. The cursor and characters do not shift either horizontally or vertically.
- The library is bundled into a single file js/vendor/codemirror/cm-bundle.js (esbuild, IIFE, window.CM),
  loaded when the editor opens. MIT license: LICENSE.codemirror.txt, NOTICE.txt.
- Prism.js was removed (replaced by CodeMirror).
- Builder mode: the code is read-only; a programmatic code change does not mark it as manually modified.
# Fix — Element visibility in the builder; cursor in the code editor
- The builder canvas gets theme variables and a dark background: elements (buttons, readings, text)
  are no longer white on white.
- Code editor: both text layers (highlight and input field) without line wrapping, so the cursor
  stays where the character was typed instead of shifting because of the scrollbar.
# Fix — Empty preview: the preview is passed as a Blob URL, not srcdoc
- The page preview stayed white (the document did not load), although the code was correct.
  The document is now passed via a Blob URL (iframe.src). Isolation is kept: sandbox="allow-scripts".
- Unchanged: the builder canvas background (this is a future option: background, gradient, color).
# Fix — Autorestore waits for modules; empty preview after the builder
- Autorestore started before the scripts of modules already marked as enabled had loaded
  (for example, ESP32). Blocks were not yet registered: "Invalid block definition for type: esp32_import_machine".
  Restore now waits for Promise.allSettled over UPY_SCRIPT_PROMISES.
- The preview after builder mode sometimes stayed empty: srcdoc is set after a tick,
  when the iframe is already visible.
# ALPHA — Builder embedded in the HTML editor (stage 1, integration)
- The builder is an editor mode, not a separate window. The 🧩 button toggles the mode: a palette appears on the right,
  a canvas in the middle instead of the preview, the code on the left is generated automatically and is read-only.
- Pressing 👁 again returns the preview; the code can be edited manually.
- Above the canvas: alignment, font size, text color (the element style ends up in the HTML).
- If the code was changed manually, switching to the builder asks for confirmation: the canvas will replace manual changes.
- The HTML button appears next to «Сховати блоки / код / вивід» (Hide blocks / code / output) (container .header-actions).
- Tests: 296/296; lint without errors.
- Not implemented: table (stage 2), synchronization of manual code with the canvas (stage 3), command binding (stage 4).
# ALPHA — Page builder, stage 1: palette, canvas, code
- Layout: code on the left, canvas in the middle, palette on the right (width ~210 px).
- Palette: 11 element types. Dragging from the palette to the canvas adds an element at the drop point.
- Canvas: selection by click, moving with the mouse (the position is written to the tree), Delete removes.
- Alignment of the selected element: left, center, right (buttons above the canvas).
- The HTML code is generated from the same tree as the canvas (js/htmlkit/model.js + builder.js).
- The «Конструктор» (Builder) button next to «HTML»; the old HTML editor is unchanged.
- Tests: model (add, move, align, delete), code generation, interface, translations.
- Not implemented (stages 2–4): table with cells and resizing; manual code editing with synchronization;
  command binding; code highlighting in the builder (the code is plain text for now).
# Fix — Autorestore: error cat.detect is not a function
- Autosave restore called detect for every entry of the module catalog. An entry without detect
  (for example, the old Wi-Fi module from a previous build) broke the restore. Such an entry is now skipped.
# ALPHA — Robustness of the HTML editor preview
- The preview update does not stop because of a highlighting error; errors are shown in the status line.
- The preview is force-reloaded on every update (srcdoc is reset before being set).
- The element panel and drag-and-drop in the editor are not added yet (only the element sets module exists).
# ALPHA — Web page builder element sets (first stage)
- js/htmlkit/elements.js: 10 element types with ready-made HTML and CSS (button, switch, slider,
  checkbox, radio, input field, text, sensor reading, LED, table, block).
- Theme: dark, accents, rounded cards, gradients, shadows. CSS is added only for the elements used.
- The buildDocument generator: a single-page document with embedded CSS and a JavaScript block for binding.
- Table: elements are placed in cells. The pos position sets absolute placement for dragging.
- Labels are escaped.
- Tests: тести/htmlkit.test.js (tag balance, escaping, unique ids, CSS by usage, table).
- Not implemented (next stages): element panel and drag-and-drop in the editor, manual code editing
  with synchronization, JavaScript command binding.
# ALPHA — Wi-Fi (web server) only in libraries, without a module
- The Wi-Fi module was removed from the module list. The «Wi-Fi (веб-сервер)» tile is in the library sections
  of Raspberry Pi Pico and ESP32 (network group).
- The checkbox on the tile turns on the «Wi-Fi» category (blocks) and the «HTML» button (window.UPY_WIFI_ON, pico.js).
- The file js/extensions/wifi.js was deleted; the blocks remain in wifi-blocks.js.
# ALPHA — Wi-Fi (web server) tile in the libraries of both boards
- The tile was moved from the «Інструменти» (Tools) group to the «Зв'язок, інтернет та мережа» (Communication, internet and network) group.
- Available for Raspberry Pi Pico and ESP32 (boards: pico, esp32), visible in both library sections.
- Tile name: «Wi-Fi (веб-сервер)» (uk) / «Wi-Fi (web server)» (en).
# ALPHA — HTML editor: highlighting, preview, 90% size
- The editor window takes 90% of the work area (90vw × 90vh).
- On the left is HTML with syntax highlighting (Prism.js, MIT; js/vendor/prism + LICENSE.prism.txt + NOTICE.txt).
  The highlight layer and the transparent textarea have the same geometry and synchronized scrolling. CSS and JavaScript
  are embedded in the same document and highlighted by the same rules.
- On the right is a live page preview in an isolated frame (sandbox="allow-scripts"), updated as you type.
- Tab inserts two spaces. Prism is loaded only when the editor opens (data-manual).
- Tests: window size, sandbox, presence of the Prism files and the MIT license.
- Not implemented: HTML structure blocks, dragging elements, alignment, tables.
# ALPHA — The Wi-Fi module with a checkbox controls the Wi-Fi category and the HTML button
- The «Wi-Fi (веб-сервер)» module was returned to the module list (checkbox). It turns on the «Wi-Fi» category
  and the «HTML» button regardless of the order of actions.
- The webserver library (ESP32) remains for the webserver.py file; it has no blocks, so that there are not two categories.
# ALPHA — fix for closing the HTML window
- Cause: the window had inline display:flex, which overrides the hidden attribute; the window did not hide.
  Visibility is now controlled via style.display (open: flex, close: none).
# ALPHA — Wi-Fi fix: webserver library for ESP32, large HTML editor

- The «Wi-Fi» module was removed from the module catalog; the webserver library blocks (js/extensions/wifi-blocks.js)
  are loaded together with the editor. It is now a tile in the ESP32 libraries (not Pico); the «Wi-Fi» category
  appears only when the tile is selected.
- The «HTML» button is visible only when the webserver library for ESP32 is selected (window.UPY_WIFI_ON).
- The index.htm editor window: almost full screen, a × button and a «Закрити» (Close) button, the Escape key,
  labeled buttons «Зберегти index.htm» (Save index.htm) and «Завантажити на плату» (Upload to board).
- Not implemented: the visual HTML builder (structure blocks, dragging, preview,
  three ways of editing) — a separate stage, requires design.
# ALPHA (separate copy) — Wi-Fi module: web server and index.htm HTML editor

- New extension «Wi-Fi (веб-сервер)» (Wi-Fi web server) for Raspberry Pi Pico W and ESP32 (both boards).
- Blocks: import webserver; Wi-Fi connect (SSID, password) → webserver.connect(...);
  web server (page, port) → webserver.serve(...). Two-way parsing.
- The webserver.py library (own code): Wi-Fi connection and an HTTP server that serves index.htm.
  Added to the library catalog and to the pico_libraries.js bundle (rebuilt with tools/build_pico_libraries.py).
- The «HTML» button appears only when the Wi-Fi module is enabled (updateWifiButtonVisibility).
  Editor window: the index.htm text, «Зберегти index.htm» (Save index.htm; download to the PC) and «Завантажити на плату» (Upload to board)
  (via picoUploadFile → picoSerial.writeFile).
- window.picoUploadFile is exported from the board panel.
- Alpha limitations: the HTML button does not redraw its label when the language changes; there are no HTML/CSS blocks;
  the page is arbitrary text; the server blocks program execution (infinite loop).
- The main project (uPyth-main) was not changed: this is a separate alpha-wifi copy.
# Cleanup — Removed old OLED blocks from pico.js

- Removed the old blocks oled_create, oled_fill, oled_text, oled_show (with VAR text fields), their generators
  and recognizers, as well as the old import block import_ssd1306 and its entry in the imports table.
- Removed the old definition LIB_MODULES['ssd1306']; the OLED category is now provided by the shared set (machine-import.js).
- Removed the unused functions unescapePyStrLib and STR_LIB.
- Recognition of the ssd1306 import and all OLED commands now goes only through the shared set; tests: 264/264.
- Inactive translations blk_oled_* and blkcat_ssd1306 remain in the locales; they can be removed in a separate step.
# Feature — OLED: full SSD1306 command set per the reference (ESP32 and Pico)

- Commands without arguments (show, poweroff, poweron) — a single "command" block with a dropdown.
- Pixel: write pixel(x, y, color) and read pixel(x, y) as a number.
- Contrast (level), invert (flag), scroll (dx, dy).
- Lines: hline, vline, line; rectangle outline rect; filled rectangle fill_rect; fill fill(color).
- The color in text and shapes is optional: without it there is none in the code, with it it appears as an argument.
- Two-way parsing driven by the command table: unknown methods, incomplete arguments, and a pixel with the wrong number
  of arguments stay as raw code.
- The text block still has a text cell with Hello, and X and Y are open cells.
- Tests: the full command set on both boards (code → blocks → code); raw cases.
- Not implemented: blit (needs a framebuf buffer), fonts other than the standard 8x8.
# Feature — OLED (SSD1306): shared blocks for ESP32 and Pico with two-way parsing

- Shared set: import ssd1306; SSD1306 display (width, height, I2C bus); fill (color);
  write text (text, x, y); show. The text and the X, Y coordinates are open cells for values and variables.
- The «OLED (SSD1306)» category is visible when the ssd1306 library is selected (like LCD). Types: ssd_*.
- Two-way parsing: the lines ssd1306.SSD1306_I2C(...) and name.fill/text/show(...) are recognized for variables
  assigned from SSD1306_I2C; unknown methods and a wrong number of arguments stay as raw code.
- Tests: round trip of a program with OLED on both boards; raw cases.
- Next step: remove the old oled_* blocks from pico.js (as was done for LCD1602).
# Feature — LCD: move to (move_to) and display commands (ESP32 and Pico)

- Block «[LCD] перейти до x [0] y [0]» (move to) — lcd.move_to(x, y). Fields X (0–15) and Y (0–3).
- Block «[LCD] команда [▾]» (command) — lcd.<command>() from a dropdown: backlight_on/off, display_on/off,
  show_cursor, hide_cursor, blink_cursor_on/off.
- Two-way parsing: the lines lcd.move_to(N, N) and lcd.<command>() are recognized only for variables assigned from
  I2cLcd(...); expressions in the arguments and unknown commands stay as raw code.
- Translations of the new blocks — keys blk_mlcd_move_to and blk_mlcd_cmd (the old blk_lcd_* belonged to the removed blocks).
- Tests: round trip on both boards, raw lines for expressions and unknown commands.
- Out of scope for this change: display shift, text direction, custom_char — later stages.
# Feature — print text on one line and the word Hello by default

- The block «[LCD] print text [текст]» is rendered on one line (inputsInline).
- The text cell contains the word Hello by default (a shadow block in the LCD category). It can be replaced
  with text or a variable; then it disappears, like a normal substitution.
- Removed literal \n from the LCD category XML.
- Test: inputsInline and the shadow text Hello.
# Fix — LCD field at the start of the clear and print text blocks

- Blocks «[LCD] clear» and «[LCD] print text [текст]»: the LCD variable cell comes first, followed by the label text.
- Translations: uk «очистити» / «вивести текст», en «clear» / «print text».
- Verified block-to-text parsing: lcd.clear() and lcd.putstr("Hello!") come back unchanged (test).
- Field order test: LCD is the first input, TEXT is the second.
# Fix — Old LCD1602 blocks removed; the LCD field is an oval input for a variable

- Removed the old LCD1602 blocks from pico.js (lcd_create, lcd_clear, lcd_move_to, lcd_putstr, import_lcd1602),
  their generators and recognizers. They had the same type names as the shared LCD blocks and got mixed up with them.
  The LCD1602 category no longer appears.
- Blocks «очистити LCD» (clear LCD) and «вивести текст на LCD» (print text to LCD): the LCD field is an oval input where the LCD variable is inserted
  (variables_get). The dropdown and its validation were removed.
- The parser inserts the variable into the oval input if it is assigned from I2cLcd(...); otherwise the line stays as raw code.
- Tests: round trip with variables_get; dropdown tests removed.
# Feature — The LCD category is visible only when the LCD library is selected

- One LCD library for both boards: the tile «LCD (machine_i2c_lcd)» (catalog lcd1602, boards: pico, esp32).
  Selecting it enables the shared LCD category (LIB_MODULES['lcd1602']) for the active board; deselecting disables it.
- The library has a dependency requires: ['lcd_api']. When installing to the board, the selected libraries are expanded
  with their dependencies (withDependencies), so lcd_api is installed together with machine_i2c_lcd.
- The temporary lcd_shared mechanism was removed.
- Tests: the library bundle (catalog parsing with the nameKey/requires fields), dependencies on install,
  stable waiting for Blockly events in the LCD field clearing test.
# Feature — One shared LCD category for ESP32 and Pico

- The LCD blocks (from machine_i2c_lcd import I2cLcd, I2cLcd(...), clear LCD, print text to LCD) are now ONE set of types:
  lcd_import, lcd_obj, lcd_clear, lcd_putstr. The «LCD» category is shared by both boards.
- LCD was removed from the ESP32 and Raspberry Pi Pico groups.
- Visibility: the LCD category appears when Pico or ESP32 is enabled and disappears when both are disabled
  (via syncLibraryCategories / LIB_MODULES['lcd_shared']).
- The lcd1602 library no longer enables its own category (hasBlocks: false). The old blocks lcd_create/lcd_clear/lcd_putstr
  remain in the code as inactive and may be removed later.
- Pin blocks and «from machine import» remain separate for each board (different pin defaults).
- Tests: LCD blocks are shared; the LCD import round trip was moved to machine-import.test.js.
# Fix — The LCD dropdown showed the variable's internal identifier

- lcdNamesIn took the value of the VAR field via getFieldValue. In Blockly, for variables this is an internal identifier
  (a random 20-character string), so it appeared in the LCD list and in the generated code instead of the variable name.
  Now the name is taken from the text field (getText).
- After updating, in a field that already holds an identifier, select the LCD variable from the list again.
# Fix — Translation key conflict lcd_clear / lcd_putstr

- The new LCD clear/putstr blocks used the keys blk_lcd_clear and blk_lcd_putstr, which already belonged to the Pico blocks
  (lcd_clear, lcd_putstr). The Pico translations were overwritten, and the Pico block failed with the error «Message does not reference all 1 arg(s)»,
  which broke the toolbox and made blocks disappear.
- The original Pico translations were restored. The new blocks have their own keys blk_mlcd_clear and blk_mlcd_putstr.
# Feature — LCD clear and LCD putstr blocks (ESP32 and Pico) with an automatic LCD field

- Blocks «очистити LCD» (clear LCD) and «вивести текст на LCD» (print text to LCD) are always in the category. The LCD field is a dropdown of variables
  assigned from I2cLcd(...) in this program. If the variable is not assigned correctly or the assignment is deleted, the field is empty.
- Program text: the lines name.clear() and name.putstr(...) are recognized as blocks only for variables assigned from
  I2cLcd(...). Other lines stay as raw code.
- For Pico the new blocks take priority over the old lcd_clear/lcd_putstr (the old blocks remain in the category).
- Tests: round trip on both boards, a raw line without assignment, the dropdown, clearing the field after the assignment is deleted.
# Feature — Oval I2cLcd(...) block for ESP32 and Pico with two-way parsing

- Block I2cLcd(bus, address, size): the bus input accepts a variable (i2c) or an I2C block; an address dropdown (0x27, 0x3F);
  a size dropdown (16×2, 16×4, 20×2, 20×4) → I2cLcd(i2c, 0x3F, 2, 16) / I2cLcd(i2c, 0x27, 4, 20).
- Recognized from code only when the line «from machine_i2c_lcd import I2cLcd» is present and the address and size are from the lists;
  other variants stay as raw code.
- The UPY_PARSE_START hook receives the program text (import check).
- The block is in the ESP32 and Pico categories.
- Tests: tests/machine-import.test.js (both boards, no import, invalid size).
# Fix — from machine import: slots to the right of the text, no parentheses

- The class dropdowns sit on one line to the right of the «from machine import» text, not below it.
- The parentheses were removed from the block.
- Test: block without parentheses, text and slot input in one message.
# Fix/Feature — horizontal from machine import slots and LCD import for ESP32

- The slots of the «from machine import (…)» block are laid out in one row (a single input, a comma between classes), not in a column.
  The selected classes are preserved when a new slot is added.
- ESP32: the block «from machine_i2c_lcd import I2cLcd» with a generator and recognition of the code line (two-way parsing).
  The block is in the ESP32 category. The tooltip is translated (uk, en).
- Tests: horizontal input in machine-import.test.js; LCD import round trip in esp32-roundtrip.test.js.
- Out of scope for this change: the other LCD lines (I2cLcd(...), lcd.clear(), lcd.putstr(...)) do not yet have blocks for ESP32.
# Feature — from machine import (…): slots with class dropdowns

- The «from machine import (…)» block with parentheses. The «+» button (mutator) adds a slot.
- Each slot is a class dropdown: Pin, Signal, Timer, RTC, WDT, ADC, DAC, PWM, UART, SPI, I2C.
- Generates `from machine import A, B, …` from the classes selected in the slots. Empty slots generate no code.
- Two-way parsing: the line `from machine import …` is parsed into a block with slots and back into code.
- The oval Pin(...) and I2C(...) work only when the corresponding class is imported in the program.
- Tests: tests/machine-import.test.js (round trip, slots, class list, import context).
# Fix — Restored the right-hand placement of the Lessons and Theory buttons

- After the «Підтримати» (Donate) button was hidden, the Lessons and Theory buttons shifted to the left: the margin-left: auto rule
  stayed on the hidden button. Restored #lessonsBtn { margin-left: auto; }. The rule for Donate is commented out
  together with the button.
# Feature — «з machine імпортувати» (from machine import; ESP32 and Pico) with a mutator and oval blocks

- New block «з machine імпортувати» with a plus (mutator): adds the names Pin, I2C, ADC, PWM, SPI, UART, Timer.
  Generates `from machine import Pin, I2C`. For both boards, in the board's own category.
- Oval blocks Pin(...) and I2C(...) in the same category. They are recognized from code only when the corresponding name
  is imported in the program (the context is reset on every parse, the UPY_PARSE_START hook in workspace.js).
- Shared module js/extensions/machine-import.js (included in index.htm). Default pins: ESP32 SCL 22 / SDA 21,
  Pico SCL 1 / SDA 0 (I2C0 by default).
- Translations uk and en.
- Tests: tests/machine-import.test.js — two-way parsing on real Blockly for ESP32, import context,
  preservation of names by the mutator, placement in categories.

## Limitations
- The two-way test was run for ESP32; the same code is used for Pico, but there is no separate test yet.
- The mutator UI (plus, dialog) was verified structurally; it needs to be checked manually in the browser.
- The «з machine імпортувати» block without names generates no code.
# Content — The turtle-square lesson theory converted from HTML to Markdown

- lessons/turtle-square.xml: the theory for uk and en is now in format="md" (Markdown).
- Headings, paragraphs, code (```python), inline code, and images (![description](data:image/svg+xml;base64,...)) were converted.
  The SVG images are preserved in full.
- Removed the HTML comment with the video placeholder (Markdown does not support it).
- The Markdown renderer shows ## and ### headings as h3 and h4 (by design, so they do not compete with the panel title).
- Verified: renderTheoryMarkdown produces correct HTML; the XML is valid; tests pass.
# Hide — The «Підтримати» (Donate) button temporarily commented out

- The donateBtn button in index.htm is wrapped in an HTML comment: it is not displayed.
- The donate.html page, translations, and style remain; to bring the button back, uncomment the block.
# Feature — «Підтримати» (Donate) button and a payment details page

- New 💵 «Підтримати» (Donate) button before «Lessons» in the same style. Leads to donate.html.
- The group of buttons on the right now starts with «Підтримати» (margin-left: auto was moved).
- donate.html: a PrivatBank card, Monobank, two sole-proprietor (FOP) accounts (IBAN and recipient), a PayPal block «Незабаром» (Coming soon).
  The payment details are NOT INSERTED YET: the page has XXXX placeholders — they must be replaced with real data.
- Translations uk and en (key parity).
- A guard test checks donate.html together with index.htm.
- Tests: tests/donate.test.js.
# Fix — Part of the interface did not switch language until reload

## Cause
Data in dynamic panels (the Pico panel, the ESP32 Flash window, the modules window) was fetched via t() once at creation.
data-i18n elements were updated when the language changed, but these panels were not. The Pico panel was not redrawn at all
(the redraw guard preserved the connection state but blocked the language update).

## Fix
- languages.js: the registry window.registerI18nRefresh(key, fn). setLanguage() calls all registered functions
  after applyTranslations(). An error in one function does not stop the others (it is written to the console in English).
- Pico panel: renderPicoPanel(container, cfg, force) is redrawn when the language changes; the status, button, and file
  list are synchronized with picoSerial (the connection state is not lost).
- ESP32 Flash window: the texts are updated in place (the selected file and address are preserved).
- Modules window: the title and content are rebuilt when the language changes, if the window is open.
- Tests: tests/i18n-refresh.test.js (registry, no duplicates, resilience to errors, presence of refreshes in components).

## Verify manually
- Connect Pico, switch the language: the status, buttons, and file list should change without a reload.
- Open the ESP32 Flash window, select a file, switch the language: the file and address should be preserved.
# Alpha — Multilingual support, stage 3: tf() and complete translation (the exceptions list is empty)

- Added tf(key, vars) to languages.js: translation with variable substitution ({name} → vars.name). Tests: tests/i18n-tf.test.js.
- Translated all 49 remaining strings: Pico templates with file, library, and firmware names; Tkinter messages
  with a function name; the lesson loading error (HTTP status and path); the module loading error; module
  names and descriptions in the list (via nameKey/descKey); the «Модулі» (Modules) heading; the Pico libraries heading with the board name;
  labels in index.htm (fallback texts of elements with data-i18n are translated on load).
- Guard test tests/i18n-guard.test.js: the exceptions list tests/i18n-allowlist.json is empty. Cyrillic outside
  localization now fails in CI.
- uk/en key parity: 468/468.

## Verify manually in the browser
- Switch the language to English: Pico output messages, headings in the module list, library names, Tkinter labels.
- The text of the «Введіть значення» (Enter a value) block in the toolbox follows the current language; blocks already entered keep their text.
# Alpha — Multilingual support, stage 2: translation of 51 of 100 strings

- Pico catalog: the names and descriptions of categories and libraries were translated via nameKey and descKey (26 fields).
- Library labels and Pico buttons (badges, Замінити (Replace), Імпорт .py (Import .py), Готово (Done), Перервано (Aborted), etc.) — via t().
- Tkinter: default values of block fields — via t().
- index.htm: titles of the menu, lessons, theory, and help buttons — via data-i18n-title.
- Block warnings (invalid name, invalid function name), generation and Skulpt errors — via t().
  The comment «# Помилка генерації» (generation error) in the generated Python is now in English.
- Theory editor: markup placeholders (text, code) — via t().
- Guard test: regular expressions are skipped, the exceptions list was reduced to 49 entries.

## Remainder (tests/i18n-allowlist.json, 49 entries)
- Pico templates with interpolation (output messages with file names and variables), HTML hints in templates.
- Names and descriptions of modules in extensions.js (the text selection in the module list needs to change).
- Tkinter: simulation templates with parameters and category XML.
- The «Про uPyth» (About uPyth) and «Уроки» (Lessons) help text in index.htm.
- lessons.js (the lesson loading error message with parameters).

# Alpha — Multilingual support: console in English, guard in CI, first stage of translations

## Changes
- Console messages (console.*) were switched to English (12 places).
- Pico errors (connection, timeout, busy), output prefixes ([Pico помилка], [ESP32 помилка], [Помилка])
  are now taken from the locales via t().
- index.htm: tooltips of the extensions button and panel dividers via data-i18n-title; the default text of the
  input block — via data-i18n-default (languages.js applies it the same way as data-i18n).
- New keys in uk.js and en.js (parity: 383/383).
- The guard test tests/i18n-guard.test.js is part of npm test, and thus of CI: it fails on new Ukrainian strings
  outside localization, on stale entries in the exceptions list, and on Cyrillic in console messages.

## Exceptions list (tests/i18n-allowlist.json)
- 100 entries not yet translated: descriptions and names of Pico library categories (pico.js), module names
  (extensions.js), Tkinter fields (tkinter.js), the theory editor, some service strings.
- The list is shrinking: after an entry is translated, it must be removed (I18N_UPDATE=1 npm test).

## Limitations
- The default text of the input block switches after translations are applied; check in the browser
  that Blockly sees the updated value after the language changes.
- The guard may produce false positives on some service strings (for example, in regexps and templates); they must be
  checked and, if needed, added to the exceptions list with a comment.

# Fix — Library categories after switching boards

- After Pico or ESP32 is disabled or enabled, library categories are synchronized immediately: only those
  selected for the active board and compatible with it remain. Previously, categories of the previously selected board remained until reload.
- Synchronization: window.syncLibraryCategories (pico.js), called from applyModuleUI and enableModule.
- Tests: tests/library-boards.test.js.

## Limitations
- The synchronization was verified by structural tests; the behavior in the browser needs to be checked manually
  (enable Pico, select a library, switch to ESP32 — the category should disappear).

# Alpha — Microcontroller libraries separately for Pico and ESP32

- The «Бібліотеки для мікроконтролера» (Microcontroller libraries) section is visible for Pico and for ESP32. The heading indicates which board it is for.
- The selection of libraries is stored separately for each board (uPy.<board>.selectedLibs). For Pico the key did not change.
- In the library catalog each entry has a boards field. Tiles are shown only for the active board.
  waveshareMD is available only for Pico.
- ESP32 loads the shared module pico.js immediately on registration so that the section appears in the modules window.
- Tests: tests/library-boards.test.js.

## Known limitations
- The libraries are marked as ESP32-compatible (boards: pico, esp32), but have not been verified on a physical ESP32 board.
- Library blocks (display categories, etc.) are still shared: after switching boards, the categories of previously selected
  libraries may remain in the list until the page is reloaded.
- Peripheral blocks for ESP32 (a separate set for each board) — the next stage.

# Alpha — ESP32 command group, one MCU at a time, no duplicated libraries

## ESP32 command group
- A new «ESP32» category with blocks: pin (create, set value, toggle, pin value),
  Wait, analog signal on GPIO, imports of machine and time at startup.
- Each block has a PY generator, and each generated line is recognized back into a block. Verified on
  real Blockly (tests/esp32-roundtrip.test.js).
- ESP32 recognizers are active only when the module is enabled; Pico recognizers are disabled while ESP32 is active,
  so that identical code lines (import machine, machine.Pin) do not conflict.
- Block translations and category names in uk and en.
- Auto-detection by esp32_* blocks enables the module when a project is loaded.

## One microcontroller at a time
- Enabling Pico disables ESP32 and vice versa. The modules that depend on them (motors) are disabled along with them.

## Duplicated libraries
- Cause: the extension script was loaded on every panel mount, and its libraries section
  was added again. Now the script is loaded once (a Promise cache), and the section is registered once.

## Known limitations
- ESP32 pin blocks use a text variable name (without choosing from already created pins, as in Pico).
- The MCU libraries window is shown only for Pico. There are no MicroPython libraries for ESP32 yet.
- The panel of one board is shown at a time (now always just one, since the MCUs are mutually exclusive).
- Not verified on physical boards.

# Alpha — Board panels: Raspberry Pi Pico and ESP32 with separate images

- The board images are separate files: assets/boards/rpi_pico.svg and assets/boards/esp32.svg. There is no longer embedded SVG
  in JavaScript.
- The ESP32 panel is the same as the Pico panel: files on the board, run, stop, refresh the list, view
  and upload files via the MicroPython REPL. It differs by the ESP32 image and the «Flash» button.
- The «Flash» button opens a slide-out panel: connection via esptool-js, selecting a .bin file, address
  (0x1000 by default), flashing.
- The Pico panel was extracted into a parameterized function (renderPicoPanel with cfg): image, id, and presence of the Flash
  button. Export: window.PicoBoardPanel.make(cfg).
- The hidden board photo is remembered separately for each board (upy_<id>_board_hidden).
- Translations of the new texts in uk and en.

## Known alpha limitations
- Only one board panel is shown at a time: if both Pico and ESP32 are enabled, the active one is shown first.
- The ESP32 panel uses the same labels as Pico in some texts (for example, libraries).
- Working with files on ESP32 requires MicroPython firmware with a REPL over USB serial. Only the logic was verified, not
  on a board.
- Before flashing, the board must be disconnected in the panel: the flasher needs a free port.
- There are no blocks for ESP32.

# Alpha — ESP32 module: connecting and flashing a .bin

- New "ESP32" module in the module list. Its panel is mounted in the same area as the Pico panel.
- Connect a board via Web Serial (Chrome or Edge) and flash a .bin file at an address, 0x1000 by default
  (classic ESP32). For ESP32-S3 and C3 the address must be changed to 0x0.
- Flashing is done by esptool-js 0.7.1 (Apache-2.0), bundled in js/vendor/esptool/esptool.js as an IIFE with the global
  EsptoolJS. License in js/vendor/esptool/LICENSE.
- File and address checks are moved to js/extensions/esp32-utils.js: .bin only, non-empty, up to 16 MB;
  the address is in hex (0x...) or decimal form.
- ESP32 panel and message translations added in uk and en.
- Visibility: modules with requires: 'esp32' are shown only when ESP32 is enabled, and disabling ESP32 disables them.
  The mechanism is ready; there is no such module yet.

## Known alpha limitations
- There are no blocks for ESP32, only the connection and flashing panel.
- Only one module panel can be active at a time (Pico or ESP32): the #picoArea area shows the first
  active provider.
- MicroPython libraries for ESP32 are not separate yet: the libraries window works only for Pico.
- Not tested on a physical board.

# Motor block translation

- Motor blocks (create driver, motor, stop, stop all) and their tooltips are taken from translations.
  Previously the text was hard-coded in Ukrainian and did not change when the language was switched.
- Motor blocks are redefined on language change (UPY_BLOCK_REDEFINERS), as in Tkinter.
- The category name «Мотори» (Motors) is translated (cat_motors).
- Tests: the uk and en translations have the same number of arguments; the roundtrip uses the real translations.

# Motors moved to microcontroller libraries

- The tile «Мотори (Waveshare Pico Motor Driver)» is now in the section «📚 Бібліотеки для мікроконтролера» (Microcontroller libraries)
  (category «Мотори та робототехніка»), not in the module list.
- Selecting the tile enables the motor blocks (the «Мотори» category and the import in «Старт»), deselecting it disables them.
- The name and description of libraries now support translation: the nameKey and descKey fields. Ukrainian and
  English translations were added for the motor.
- Auto-enabling from XML is preserved: the module stays in the module catalog as hidden (libraryId).

# Motors: Waveshare Pico Motor Driver module

- New module «Мотори (Waveshare Pico Motor Driver)». Its tile appears in the module list only
  when Raspberry Pi Pico is enabled. Disabling Pico also disables motors.
- The `import waveshareMD` import is added to the «Старт» group together with the module.
- Category «Мотори»: create driver (SDA/SCL), motor (A–D, speed -100..100), stop motor,
  stop all motors.
- The waveshareMD library (own code) is bundled into the library package; it depends on pca9685.
- Two-way parsing: motor code is parsed back into the same blocks. Verified on real Blockly
  (tests/pico-motor-roundtrip.test.js).

# Controls in fullscreen mode of the turtle window

- In fullscreen mode of the turtle window, the top right corner has the buttons Run, Stop, Reset and XY.
- The buttons only trigger the corresponding buttons of the run panel. Label, disabled state and active state are copied from them,
  so the logic stays in one place.
- The XY button is visible only with the Turtle module, as on the panel.
- Tests: tests/canvas-window.test.js (markup, visibility, delegation).

# Alpha — Code parsing via Skulpt AST (two-way parsing)

## Changes
- Python → blocks parsing now uses the tree provided by the bundled Skulpt (Sk.parse and Sk.astFromParse),
  not just regular expressions. Statement boundaries, indentation levels, else/elif and multiline strings are determined
  by the tree. The text of each statement is recognized by the same functions as before, so blocks for supported
  constructs did not change.
- Multiline strings with triple quotes are preserved verbatim: the "#" character inside a string is no longer
  stripped as a comment.
- Autosave encoding fixes (auto-corrections) are shown once per sync, not
  for every statement.

## Fallback path
- The old parser (tokenizeLines) remains for cases the AST path does not support yet: syntactically
  invalid code, try, def, class, with constructs, decorators, several statements on one line
  (for example, print(1); print(2)), and also when Skulpt is not loaded.

## Tests
- tests/parser-ast.test.js: comparison of the AST path with the old one on 13 typical programs (identical result),
  coverage check, invalid syntax, multiline string, semicolon.
- jsdom added (devDependency) so that Skulpt tests run in npm test without skips.

## Known limitations
- Nested functions and classes are still parsed by the old path, that is, with the previous limitations.
- Skulpt node positions do not include the end of a statement, so boundaries are determined by the next statement.

# v0.1.8 — Pico libraries: verified sources, BMP280 and LCD fixes

## Libraries
- Added bundled libraries with verified sources: sdcard, ili9341, st7789 (file st7789py.py),
  hcsr04, lcd1602 (file machine_i2c_lcd.py), lcd_api (dependency of lcd1602), bmp280, pca9685, stepper
  (dependency: pca9685).
- Sources and licenses of each file: libraries/README.md.
- The package js/extensions/pico_libraries.js is now generated by the script tools/build_pico_libraries.py
  from the libraries/ files, not by hand.

## Fixes
- BMP280: the catalog pointed to the file bme280.py. Now bmp280.py. Description fixed: BMP280 does not measure humidity.
- LCD1602: the catalog pointed to lcd1602.py, but the blocks import machine_i2c_lcd. Now machine_i2c_lcd.py,
  and the lcd_api dependency is added as a separate entry.
- ST7789: the entry used st7789.py, but the module in the source is called st7789py. Now st7789py.py.

## Not added
- bh1750: no verified driver file for BH1750 was found (the repository found describes BH1750FVI).
- mpu6050: the repositories found have no license, and code without a license cannot be bundled.

## Tests
- tests/pico-libraries.test.js: consistency of catalog, package and files; the generator reproduces the package
  byte for byte; BMP280 and LCD fixes.

# Fix — Layer order: theory panel above the coordinate axes

- The theory panel (lessons, «Теорія» (Theory)) now sits above the XY coordinate axes. Previously the axes overlapped
  the theory tab: `.axes-overlay` had z-index 1000, while `.lesson-panel` had only 900.
- Modal windows and notifications stay above the theory panel.
- Test: `tests/canvas-window.test.js` checks that the z-index of the theory panel is greater than the z-index of the axes.

# Unreleased — Run panel, turtle window, Pico and console

## ✨ Turtle window and tkinter
- The window (turtle canvas) is shown only when the Turtle or Tkinter module is connected.
  Without them the run panel contains only the console, which takes the full height.
- The window takes the full width of the right panel. Its size changes by dragging the right panel;
  the window has no separate resize handles.
- The turtle origin (0,0) is centered in the canvas, including in fullscreen mode.
- XY coordinate axes: the «XY» button sits next to «Скинути» (Reset) and is visible only with the Turtle module.
  The axes are redrawn on resize.

## 🐍 Pico panel
- The Pico panel has its own area (`#picoArea`) between the window and the console and does not use the turtle window.
- The «🖼 Фото плати» (Board photo) button hides and shows the board image. The choice is remembered.
- Double-clicking the name of a `.py` file in the board file list opens it in the editor and parses it
  into blocks. For other files a message appears. If the editor contains code, confirmation is requested first
  so that it is not lost.

## 📐 Console height splitter
- Between the top part of the panel (turtle window or Pico panel) and the output console there is one splitter.
  Dragging it changes the console height, and the top part accordingly.
- The console height is remembered. Minimum console height is 80 px, minimum top part height is 120 px.

## 🧩 Coordinate blocks
- The block «Перейти в точку» (Go to point) (`t.goto(x, y)`) is rendered on one line (`inputsInline`) and does not wrap.

## 🔧 Technical
- `js/extensions/pico.js`: the `readFile(name)` method in `PicoSerial` for reading a file from the board.
- `js/extensions.js`: `updateActivePanel` mounts the Pico panel in `#picoArea` and updates window visibility.
- `src/core/ui.js`: `refreshCanvasWindowVisibility` (window only for Turtle and Tkinter; class
  `no-canvas-window`; splitter visibility), `initConsoleSplitter`, `clampConsoleHeight`.
- `js/turtle-axes.js`: `clampWindowSize` (covered by tests; no longer used in the interface).
- Removed: turtle window resize handles (`cw-resize`) and the `applyCanvasWindowSize` logic.

## ✅ Tests
- `tests/canvas-window.test.js`: visibility of the window, Pico and splitter; markup; console height.
- `tests/pico-readfile.test.js`: reading a file from the board, double-click, `.py` check, translations.
- `tests/turtle-coords.test.js`: `inputsInline` for `t_goto`.

# Turtle coordinates (movement)

- New blocks in the «Рух» (Movement) section (color `#343BBA`): go to point (goto), change x (setx), change y (sety),
  return to center (home), X coordinate (xcor), Y coordinate (ycor), position (pos).
- Canonical name `pos()`: a student's `position()` becomes `pos()` after sync.
- The synonyms `setpos` and `setposition` are recognized as `goto` and rewritten to `goto`.
- Two-way parsing: each block generates code, and code is recognized back into a block (`tests/turtle-coords.test.js`,
  `tests/generator.test.js`). Verified in real Blockly: `x = t.position()` → `x = t.pos()`.
- Limitation: a synonym used as an expression (for example, `setposition(...) or 1`) stays as raw code.

# XY — turtle canvas center and coordinate axes

- The turtle canvas is centered in the container, so the origin (0,0) is always at the center of the window,
  including in fullscreen mode. Skulpt layers stay overlaid.
- New **XY** button on the run panel: a toggle for coordinate axes with tick marks.
  The axes lie over the canvas and are redrawn on resize and in fullscreen mode.
- The axes geometry is in `js/turtle-axes.js` (pure functions, tests in `tests/turtle-axes.test.js`).
- Limitation: in fullscreen mode the drawing is centered but not scaled. Coordinates
  stay as they were at launch.

# Program stop and no time limits

- New button **🛑 Зупинити** (Stop) between «Запустити» (Run) and «Скинути» (Reset). Active only while a program is running.
- The execution time limit is removed entirely (previously 15 s / 5 s). Long turtle programs no longer
  get a false error. An infinite loop is stopped by the button.
- Stopping uses two independent mechanisms: `Sk.execLimit = 0` and the Skulpt suspension handler.
  A stop is not shown as a program error.
- Fixed: `execLimit` is passed explicitly on every run, so that the value after a stop does not
  stop the next run.
- Tests: `tests/stop-button.test.js` (structural checks of the button and settings).

# Fix — Theory in autosave

- Autosave (`uPy.autosave.xml`) now contains the lesson title and theory, just like «Save .xml».
- After a browser crash or accidental close, the lesson and theory are restored together with the blocks.
  The panel does not open by itself, but the «📘 Теорія» (Theory) button immediately shows the restored lesson.
- Editing theory triggers autosave (debounced by 500 ms). Previously the theory text
  was saved only when blocks changed.
- A regular project without theory is restored as before, the panel does not change.
- Verified with the real `workspace.js` functions with Blockly in jsdom: `autosave-e2e.js`.

# Alpha — Image policy in theory: SVG preferred

- Diagrams are SVG. The file is sanitized before embedding: `<script>`, `<foreignObject>`,
  event handlers (`on*`), external references and `javascript:` are removed. The `<svg>` root is checked too.
- Photos are PNG or JPEG up to 300 KB. GIF and WebP are not accepted.
- The theory renderer accepts only `data:image/png`, `jpeg` and `svg+xml`, as well as `https://`.
- Tests: `tests/theory-markdown.test.js` (106 checks together with the rest), end-to-end `svg-policy` in jsdom.

# Alpha — Theory editor (Markdown) in the lesson panel

## ✨ New
- The ✏️ button in the theory panel opens an editor: headings, bold/italic, code, list,
  image (https link or file up to 300 KB as a data: URI), Python code block, video (YouTube/Vimeo).
- Preview before saving. Empty project: ✏️ creates a custom lesson with a title.
- «💾 Save .xml» saves the lesson (`<lesson>`, titles) and theory (`<theory format="md">`) together with the blocks.
- Theory saved as HTML (old lessons) can be edited after conversion to Markdown.

## 🔒 Security
- The Markdown renderer (`js/theory-markdown.js`) first escapes the text, allows a short set of tags,
  accepts only https for links and images (and data:image). Scripts, `onerror` and `javascript:` do not pass.
- Tests: `tests/theory-markdown.test.js` (18 checks).

## 🔧 Technical
- Theory text in XML is written as plain text (XML escapes the characters). CDATA is not used
  for saving: Blockly pretty-print corrupts the first line of Markdown.
- Fixed: `el()` in the panel now accepts text (previously button text was lost).

# Fix — input() prompt text in the system dialog

- `input("...")`: the prompt text is now shown in the input dialog (previously the dialog opened empty, and the text remained only in the output panel).
- Cause: Skulpt has `inputfunTakesPrompt=false` by default. The prompt is written to the output, and the input function is called without it.
- Fixed in `src/core/workspace.js` (`skulptInputFun`, code run) and `js/extensions/tkinter.js`.
- The prompt text and the entered value are also duplicated in the run panel (bottom right), as in a console: `Введіть значення: 42`.

# Alpha — Lessons in XML with embedded theory

## ✨ New
- All lessons are XML files in the `lessons/` folder. Theory (text, code, images, video)
  is embedded in the same file: `<theory lang="uk|en">` nodes in CDATA, images as data: URIs.
- Trial lesson: `lessons/turtle-square.xml` (turtle, square). It can be opened
  either from the «📖 Уроки» (Lessons) catalog or via «📂 Load .xml».
- The theory panel appears in both cases: when opening a catalog lesson and when
  any .xml file with a `<theory>` node is opened.
- The «📘 Теорія» (Theory) button opens the last catalog lesson (after «Новий проект» (New project) too).
- The ‹ › arrows are for catalog lessons. For a lesson from a file they are disabled.

## 🔧 Technical
- `js/lesson-panel.js`: parsing of `<lesson>`/`<title>`/`<theory>` from XML (DOMParser), language selection with uk fallback.
- `js/lessons.js`: the catalog reads `lessons/<id>.xml`; `openLessonById` passes the XML to the panel.
- `src/core/workspace.js`: `handleProjectFileUpload` calls `window.onProjectXmlLoaded` after a successful open.
- Verified: Blockly 12.3 ignores `<lesson>` and `<theory>` nodes when loading blocks.

# Unreleased — Integer division `a // b`

## ✨ New block `math_floordiv` (`src/core/blocks-turtle.js`, `index.htm`)
- The block "a // b" in the toolbox next to `%`. Generates `(A // B)`.
- Math category color (green `#10b981`); label «Ціле ділення» / "Integer division", then `[A] // [B]`.
- Tooltip in uk/en.

## 🐛 Expression parser (`src/core/workspace.js`)
- `a//b` and `a // b` are now recognized as an integer division block (previously they became
  `DIVIDE` with `raw_python_expr('/b')` or a raw string).
- Operators are parsed by Python precedence: `a//b + 1` → `(a//b) + 1`,
  `a * b // c` → `(a*b)//c`, `a + b % c` → `a + (b%c)`. Previously the first
  operator from the left was taken, so `%` and `//` "ate" neighboring additions.
- Unary minus (`a * -b`) and the exponent `1e-5` are not split as subtraction.

## ✅ Tests
- `tests/floordiv.test.js` — 14 tests for parsing, precedence and generation.

# Unreleased — Two-way parsing fixes for Python → blocks

## 🐛 Python → blocks parser (`src/core/workspace.js`)
- **An extra space lost code**: a new nesting level is created only
  after a header line (`...:`). Previously a single extra space at the start of
  the code made the blocks empty, and inside a loop body it cut off the rest of the program.
- **The rest of the program is not lost**: `pythonToBlocklyXml` walks the whole code
  to the end (previously `nextIdx` was ignored).
- **`\` for line continuation** now joins lines, as in Python.
- **`from x import *`** no longer merges with the next line.
- **A space between `range` and `(`** is removed automatically: `range (5)` → `range(5)`
  (with a message in the auto-fix toast). Spaces in string literals are not touched.
- **Compound assignment** is expanded automatically: `k+=1` → `k = k + 1`
  (recognized as a "change by" block), `k*=n+1` → `k = k * (n+1)`. For `==`,
  `<=`, `>=`, `!=` and `a[0] += 1` nothing changes.
- Added translations of the auto-fix messages `fixed_indentation` and
  `removed_space_before_paren` (uk/en) — previously `fixed_indentation` would have been shown as a raw key.
- **`for i in range(...)` loops**: the forms `range(n)`,
  `range(a, b)`, `range(a, b, c)` are recognized (previously only `range(FROM, TO + 1, BY)`,
  which our own generator writes). `for _ in range(N)` remains a
  "repeat N times" block.

## 🐛 `controls_for` loop generator (`src/core/blocks-turtle.js`)
- Outputs clean forms `range(n)` / `range(a, b)` / `range(a, b, c)` instead of
  `range(0, n - 1 + 1, 1)`. Numeric bounds are evaluated (`TO=4` → `5`), so
  code→blocks→code is stable.

## ✅ Tests
- New regression tests `tests/parser-blocks.test.js` and a block in
  `tests/generator.test.js`.

# v0.1.7 — Design matching the reference mockup, mouse panel resize

## 🎨 Command panel (toolbox) design matching the reference mockup
- The category panel on the left ("1) Blocks") was reworked from the default Blockly
  horizontal list into a vertical column of "icon above label"
  cards — CSS overrides of the official Blockly toolbox classes
  (`.blocklyToolboxCategoryContainer`,
  `.blocklyToolboxCategoryIcon`, `.blocklyToolboxCategoryLabel`,
  `.blocklyToolboxSelected`), without changing Blockly's own logic.
- The toolbox theme color (`MyTheme` in `workspace.js`) was changed from a bright
  blue background/yellow text to a dark background/light text matching
  the other panels; the active category is highlighted with the accent blue.
- The **"▶ Запустити"** (Run) button is a solid accent-blue "pill" instead of
  the same dark button with a border as the rest.
- The main header is simplified: the status pill was removed from display (the functionality
  remains in the code, just hidden via CSS), and the alignment of the
  right button group ("Lessons"/"?"/language) was fixed accordingly.
- The **panel toggle buttons** ("Hide blocks"/"Hide code"/"Hide
  output") are deliberately left neutral — only the text switches between
  "Hide"/"Show", without extra color fill (a decision
  after reviewing an intermediate variant with accent highlighting).

## ↔️ Mouse panel resize (new feature)
- Draggable splitters (`.panel-resizer`) were added between the "Blocks"/"Code"/"Execution" panels —
  hovering over the border and dragging with the mouse changes the width of the neighboring panel in real time.
- `.wrap` was switched from a fixed CSS grid to a flex layout:
  the "Blocks" panel is always flexible (takes the remaining space), while "Code" and
  "Execution" have a specific pixel width that can be dragged.
- The border between two fixed panels ("Code"↔"Execution") passes
  width directly from one to the other; the border between a flexible and a fixed panel
  moves only the fixed side.
- Minimum panel width is 220px, maximum is 75% of the window width.
- The chosen widths are stored in `localStorage` (`uPy.panelWidths`) and
  restored after the page reloads.
- On narrow screens (mobile layout, `@media max-width:1200px`)
  the splitters are hidden — the panels are stacked one below another there anyway.
- The **"🖥 Сховати вивід"** (Hide output) button is returned to the header (previously it was temporarily
  hidden during the redesign) — all three panels can again be hidden
  independently.



### Skulpt is now vendored, not from a CDN
- The Skulpt library (running Python in the browser) was previously pulled from
  `cdn.jsdelivr.net` — without internet the environment would not start at all,
  which contradicted the already vendored Blockly. Now `js/vendor/skulpt/`
  contains local `skulpt.min.js` + `skulpt-stdlib.js` (version 1.2.0 —
  the same one that was taken from the CDN) and the library's own `LICENSE`.
- `index.htm` is switched to the local files; the Skulpt load error message
  is updated (no longer mentions CDN/internet).
- `README.md`/`NOTICE.md` are updated: "Blockly + Skulpt —
  vendored, the environment works fully offline" is stated explicitly.

### Raspberry Pi Pico: browser auto-detection + prepared agent bridge
- The Web Serial API (required for connecting a board) is supported only in
  Chrome/Edge — this known limitation is now **documented** in
  `README.md`/`NOTICE.md`, not hidden.
- `js/extensions/pico.js`: added a `WEB_SERIAL_SUPPORTED` check
  (`'serial' in navigator`) when the Pico panel opens. In Chrome/Edge
  everything works as before (directly via Web Serial). In Firefox/Safari and
  other browsers the panel shows a prominent warning and the button
  offers connecting via a local agent instead of a silently
  non-working button.
- Added the `PicoAgentBridge` class — an architectural "joint" for a future
  connection via a lightweight local Python program (`pyserial` +
  a local server on `127.0.0.1:9871`). The agent itself (installers for
  Windows/Linux/macOS) is a separate development task, honestly recorded as
  such in `NOTICE.md`; `PicoAgentBridge.connect()` currently tells
  the user this transparently instead of pretending to be a working connection.

## Files
- `style.css` — toolbox redesign, panel splitters (`.panel-resizer`),
  `#runBtn` style, hiding the status pill, `.pico-agent-notice`
- `src/core/workspace.js` — `MyTheme.componentStyles` colors, `panelWidth`/`updatePanelLayout()`
  logic for the flex layout
- `src/core/ui.js` — `setupPanelResizers()`, updated
  `setPanelVisible()`
- `index.htm` — `.panel-resizer` elements between panels
- `js/vendor/skulpt/` — new folder: `skulpt.min.js`, `skulpt-stdlib.js`,
  `LICENSE`
- `js/extensions/pico.js` — `WEB_SERIAL_SUPPORTED`, `PicoAgentBridge`,
  warning in the Pico panel UI
- `README.md`, `NOTICE.md` — sections on offline mode and Pico limitations


# v0.1.6 — Module system (Turtle/Tkinter/Pico), "bare Python" by default, Raspberry Pi Pico, code highlighting

## 🧱 "Bare Python" from scratch + modules on demand
- The environment now starts with **no module**: only the basic
  categories are available (Start/Output/Variables/Arrays/Loops/Logic/Math/Functions).
- Turtle/Tkinter/Pico are equal "modules" enabled via "➕"
  (the extensions button): the corresponding categories (Movement/Pen/Shapes,
  Tkinter, Raspberry Pi Pico) appear only after enabling.
- The **"Start" category** now contains only the 🏁 block (a reference to the Scratch green
  flag, generates the comment `# Старт програми`) + import random/
  import math. Import blocks of enabled modules (Turtle/Tkinter/Pico)
  are added there dynamically, each in **its module's color**.
- **Automatic module enabling** (requirement): if a loaded `.xml` project, example, autosave
  or manually entered Python code contains blocks/
  commands of some module, that module is enabled automatically.

## 🧩 Tkinter decomposition: one Python line = one block
- Completely rewritten: window/widget creation, display (`pack`),
  messagebox, IntVar/StringVar, Checkbutton, Radiobutton, Entry — each
  as a separate block, each generating exactly one Python statement.
- Button: first "variable = tk.Button(...)" (a separate block), display is
  a separate `pack` block, as in "ordinary" tkinter code.

## 🍓 New module: Raspberry Pi Pico
- GPIO blocks: `machine.Pin`, set/read value, toggle,
  `time.sleep`, analog input (ADC).
- **Adaptive 3rd panel**: when the module is enabled, instead of the turtle
  canvas an SVG Pico board is shown + connection controls via the
  **Web Serial API** (MicroPython raw REPL protocol): connect,
  list of files on the board, upload the current code, run/delete
  files directly from the board. Requires Chrome/Edge + https/localhost.

## 🎨 Python syntax highlighting
- The "2) Python Code" panel now highlights keywords, strings, numbers,
  comments and function calls (own lightweight highlighter, without
  external dependencies).

## 🖱️ Button reorganization (requirement)
- Above the execution window only "▶ Run" and "⏹ Reset" remain.
- "🆕 New Project", "💡 Example", "💾 Save .xml", "📂 Load .xml", "⬇ .py"
  moved to the page header, next to "🧩 Hide/Show Blocks".

---

# v0.1.5 — Extensions (Tkinter) + styled language menu + multilanguage support (UA/EN)

## 🧩 Extension system + "Tkinter (windows)" extension

- **The "➕" button** (blue circle) at the bottom right of the block panel opens
  a list of available extensions with checkboxes.
- **Implemented as separate js files**, as requested:
  `js/extensions.js` — the catalog + the "➕" button + the dynamic
  loading mechanism; `js/extensions/tkinter.js` — the extension itself (blocks +
  Python generator + preview).
- An extension is loaded **dynamically** (the `<script>` is inserted into the
  page only when it is enabled), not at page load.
- Enabled extensions are **persisted** (localStorage) — they stay enabled
  after the page is reloaded.
- **Tkinter blocks:** create window (title, size), add label,
  add button (with a function call), add text field, show
  window. They generate **real, correct Python/tkinter code**.

### ⚠️ Important technical honesty
Python in the browser runs through Skulpt, and **Skulpt does not support
Tkinter** (real OS windows cannot be reproduced in a browser tab).
So the "▶ Run" button for code with `import tkinter` shows a **preview**
— a visual mockup of the window (title/labels/buttons/fields),
drawn right in the area where the turtle normally draws, honestly marked with a
banner as a simulation. The generated Python code itself is real: if you
copy it with the "⬇ .py" button and open it on a computer (Thonny/IDLE), the
window appears for real. Verified in a real browser: the code
is generated correctly, the mockup shows the right data,
and clicking the button in the mockup shows an explanation.

## 🎨 Styling of the language dropdown menu

The language selection menu (previously the browser's standard white `<select>`) is now
styled to match the environment's overall dark palette: dark background, a custom
arrow, hover/focus colors — like the rest of the buttons.

## 🌐 Multilanguage support (UK / EN), with the ability to add your own languages

- **A dropdown at the top right** for choosing the interface language.
- **The choice is persisted** (localStorage) — the next time the page is
  opened, the same language is kept until the user changes it.
  Verified: switched to English → reloaded the page → the language
  stayed English.
- **Architecture exactly as requested:** a separate `js/languages.js` (language
  registry + switching/persistence logic) + separate localization files
  `js/locales/uk.js` and `js/locales/en.js`. To add your own language,
  just copy `en.js`, translate the values and include one
  `<script>` in index.htm (detailed instructions are in the comment at the top of
  `js/languages.js`).
- Translated: the page and tab title, all header text, all
  buttons and tooltips (title), the names of the three panels, the hint text under
  the code, all status messages (Ready/Running/Error/...), and **the names of
  all 11 toolbox categories** (Старт/Рух/Виведення/Змінні/Масиви/...).
- **Not part of this iteration:** the text inside the blocks themselves (e.g.
  "Move forward") stays in English — fully translating the blocks
  requires deeper integration with Blockly's localization system
  (Blockly.Msg) and rebuilding the workspace on every language change;
  this can be added as a separate step if needed.

## ✨ New "Масиви" (Arrays/Lists) category

Added the "Масиви" category with the **"create list with"** block
(`lists_create_with`) — a built-in Blockly block with "cells and a
plus sign": the gear icon opens a mini-editor where clicking
+/− adds or removes list-item cells, and any value block (number,
text, expression) can be plugged into each one. Also added list
operations: length (`lists_length`), emptiness check
(`lists_isEmpty`), get/set an element by index
(`lists_getIndex`/`lists_setIndex`), element search (`lists_indexOf`).
Verified in a real browser: it correctly generates `[10, 20, 30, 40]`,
`item[(2) - 1]`, `len(item)`; all 11 toolbox categories still
render without failures.

A detailed step-by-step walkthrough of this example is in
`HOW_TO_ADD_BLOCKS.md`, section "Приклад 2" (Example 2).

## 🐞 Fixed (on repeated report): text "moved by itself" while typing

The previous fix (sync on Enter) removed the timer-driven jump, but a
hidden defect remained: during `applyCodeToBlocks()`, the call to
`workspace.clear()` **temporarily** triggered `refreshCode()` on a still
EMPTY workspace (before the new blocks had finished
loading). This corrupted the saved cursor position in the code
text field. When the user kept typing the next line right after Enter, the characters
landed in the wrong place — it looked as if the text
"moved by itself". Confirmed by a test: the line `t.forward(50)`,
typed character by character right after Enter, became `.forward(50)` (the first
letter was lost/shifted).

**Fix:** added a `suppressAutoRefresh` flag that, for the duration of
`workspace.clear()` + `domToWorkspace()`, disables the automatic intermediate
`refreshCode()` calls; the final code update happens once,
explicitly, after all blocks are loaded. Applied consistently in
all places that bulk-reload blocks (code→blocks sync,
Example, Load .xml). Verified by typing text character by character in a real
browser — no shifts remain.

## 🐞 Found and fixed bug: blocks in categories stopped displaying

**Cause (confirmed by direct testing in a headless browser, 80+ clicks
on categories):** a `colour_picker` block (visual colour picker) had been added to
the "Pen" category — but this particular build of `blockly.min.js`
has **no "colour" module** at all (`Blockly.Blocks['colour_picker']` does not
exist). As soon as Blockly tried to render this nonexistent type in the
flyout panel, it threw the exception `Invalid block definition for type:
colour_picker`. This exception occurs INSIDE Blockly's internal rendering
code and **breaks the flyout's internal state** — after that, the command
panel for ANY category (not only "Pen") stopped
showing blocks.

**Fix:** removed `colour_picker` from the toolbox and from the code. Verified:
80 clicks in a row across all 10 categories — blocks display reliably
in every one.

**General takeaway (see `HOW_TO_ADD_BLOCKS.md`):** this Blockly build is
not complete; it lacks some standard modules. Before adding
a "built-in" block type that was not previously in the project, check
`grep -c "block_type" js/blockly.min.js` — if `0`, the block is not in the build.

## 🐞 2 more bugs found while testing this fix

- **`applyCodeToBlocks` (code→blocks sync) did not update the code
  text field.** Blockly groups/suspends events during bulk
  loading of blocks from XML (`domToWorkspace`), so our
  `workspace.addChangeListener` did not always fire reliably right
  after loading — the code stayed stale ("# add blocks"), even though the
  blocks were in fact updated. Fixed by an explicit `refreshCode()` call
  right after `domToWorkspace`.
- **`Sk` (Skulpt) could throw a `ReferenceError` instead of handling the
  situation gracefully** if the CDN script failed to load: `if (Sk && ...)` throws
  an error for an UNDECLARED variable (unlike `if (window.Sk && ...)`
  or `typeof Sk !== 'undefined'`). Because of this, the "▶ Run" button could silently
  "do nothing" without any message. Now there is an explicit check and
  a clear message to the user if Skulpt is unavailable.

## ✨ New

- **Code→blocks sync is now on Enter, not on a timer.** Previously
  blocks were rebuilt automatically after a ~0.9s pause in typing —
  this looked like an involuntary "jump to a new line"/reformatting
  right while typing. Now: typing by itself rebuilds nothing; a block
  appears in the scripts area **only when Enter is pressed** (i.e. when the command
  line is complete). The cursor stays
  in place (previously it jumped to the start of the field).
- **"🆕 New Project" button** — fully clears the workspace, output,
  Turtle canvas, the localStorage autosave and internal state,
  and asks for confirmation if there are unsaved blocks.
- **`HOW_TO_ADD_BLOCKS.md`** — a step-by-step algorithm for adding your own
  blocks and Python commands: three mandatory parts (block definition →
  generator → toolbox), examples for value/statement blocks and blocks with
  nested blocks, a caveat about the incompleteness of the Blockly build, and a full
  "from scratch" example.

## Files
- `index.htm` — removed `colour_picker`, added the "New Project" button
- `app.js` — applyCodeToBlocks fixes, safe `Sk` checks,
  the `newProject()` function, removed the `colour_picker` generator
- `HOW_TO_ADD_BLOCKS.md` — new instruction file
- `style.css`, `js/blockly.min.js` — unchanged relative to v4

## Fixes after a screenshot (incorrect display of tkinter commands)

**Problem:** tkinter code typed/pasted manually (not by dragging
blocks) had no special recognition — so it ALWAYS fell into the generic
"set X to [raw expression]" block (the "Змінні" category), and a `.pack()` line on a
separate physical line (a typical manual-editing mistake) broke the
structure entirely — invalid Python was generated.

**Fixed:**
1. `tokenizeLines()` now merges a line that starts with `.` (it can never
   be a valid standalone statement) into the previous one, instead of
   parsing it as a separate "broken" command.
2. Added an extensible `window.UPY_LINE_RECOGNIZERS` system — tkinter.js
   registers recognizers for `root = tk.Tk()`, `X.title(...)`,
   `X.geometry(...)`, `X = tk.Label/Button/Entry/Checkbutton/Radiobutton/
   IntVar/StringVar(...)`, `X.pack(...)`, `messagebox.showinfo(...)`,
   `X.mainloop()` — including the one-line idiom
   `X = tk.Widget(...).pack()`, which is correctly split into TWO
   properly connected blocks. Now typical tkinter code entered
   MANUALLY becomes the CORRECT dedicated blocks — with no conflict with
   the generic "Змінні" category.

## Fixes after a screenshot (import tkinter displayed as a "foreign" block; clicking a button did not execute the function)

1. **Recognition of `import tkinter as tk` / `from tkinter import messagebox`**
   as standalone lines (not only inside more complex patterns) — they now
   become the CORRECT block of the "Старт" category, instead of the generic "raw"
   fallback block (which looked different — hence the "display glitch").
2. **Clicking a button in the preview now ACTUALLY executes the function** (via
   Skulpt — the same Python interpreter as the "▶ Запустити" button),
   instead of only showing the text message "in real Python this
   would call X()". If the function touches things that Skulpt does not
   support (tkinter widgets), a clear explanation is shown instead of
   a silent failure.

## Web Serial (Pico) reliability fixes after a real test via localhost

Observation: the connection succeeded and the file list updated, but
code upload ("Upload") timed out. Since it cannot be tested on a
physical board in this environment, I added several defensive
improvements that typically fix exactly this symptom ("the port opened, but the
board is silent"):

1. **DTR/RTS signals** are set right after the port is opened
   (`port.setSignals(...)`) — on Linux some USB-CDC devices do not start
   transmitting data until these signals are set.
2. **One silent retry** of entering raw REPL on the first timeout —
   eliminates typical transient races right after connecting.
3. **A more detailed timeout message** — it now suggests checking
   that the correct port was chosen, the firmware (MicroPython, not CircuitPython) and
   trying a hardware RESET.
4. **Automatic detection of physical disconnection** of the board (via
   `navigator.serial` / the read loop ending) — the status and button no longer
   "hang" in the "connected" state.

If the timeout recurs even with these fixes, most likely the port in the
browser's selection list is NOT the Pico board (e.g. another USB device),
or MicroPython is not flashed on the board (the Pico's out-of-the-box factory firmware is
not MicroPython; it must be flashed separately, UF2 file from micropython.org).

## Diagnosing "OSError: Read-only filesystem" (Pico)

This error when trying to write a file is almost always a consequence of the
board having **CircuitPython installed, not MicroPython** (CircuitPython does not
allow writing files through the REPL, only via the CIRCUITPY USB drive; this
tool's blocks are designed for MicroPython, the `machine` module).

Added:
- **Automatic firmware check** right after connecting
  (`sys.implementation.name`) — the status will show "🟡 Підключено (виявлено:
  circuitpython, не MicroPython!)" if it is not MicroPython, and immediately
  explain the problem in the output console, BEFORE any attempt to upload code.
- **An explanation directly in the error text** — if the REPL still returns
  "Read-only filesystem", the message now immediately suggests the likely
  cause and a link to the UF2 at micropython.org/download/RPI_PICO/.

## Parser fixes + interface/navigation updates

**Bugs (from a screenshot):**
- `root.geometry("300X200")` (capital "X") + a `#написано вручну` ("written manually") comment at
  the end of the line was not recognized → shown as a "foreign" grey block.
  Fixed: 1) comments (both a whole-line comment and a trailing "code #comment"
  at the end of a line) are now ALWAYS ignored when recognizing code into blocks — they
  never become blocks; 2) `geometry("...")` now accepts both "x" and
  "X" as the separator, and both single and double quotes.

**Interface:**
- A hamburger button "☰" at the top left → dropdown menu: Новий проєкт (New project),
  Приклад (Example), Зберегти .xml (Save .xml), Завантажити .xml (Load .xml), Зберегти .py (Save .py), **Імпорт .py** (Import .py)
  (new — loads a .py file from disk and converts it into blocks).
- Separate toggles "🧩 Сховати блоки" / "🐍 Сховати код" / "🖥 Сховати
  вивід" (Hide blocks / Hide code / Hide output) — each of the three panels can now be hidden independently; the grid
  automatically redistributes the space.
- The "⛶" button in the "Виконання" (Execution) panel header — expands the
  turtle/Tkinter/Pico area to full screen (Fullscreen API).

## Fix: Pico code also fell into the "generic" block (the same class of bug as tkinter earlier)

`import machine`, `X = machine.Pin(...)`, `X.value(...)`, `X.toggle()`,
`time.sleep(...)` had no recognizers in pico.js (unlike
tkinter.js, where this had already been fixed earlier) — so manually typed/pasted
Pico code always turned into the generic "set X to [raw expression]" with a
different block appearance. Added the same line recognizers as for
tkinter — now typical Pico code becomes the CORRECT blocks of the
"Raspberry Pi Pico" category.

## Fix: the "☰" menu was overlapped by the Blockly category panel

Cause: the menu was positioned rigidly (`top:52px; left:12px`) relative to the
header, and had an insufficient z-index — Blockly draws its toolbox/flyout in its
own SVG layer, which in certain layouts (e.g. when the header buttons
wrap onto a second row) ended up ON TOP of the menu.

Fixed:
- The position is now computed from the actual coordinates of the "☰" button
  (`getBoundingClientRect()`), as in the "➕ Модулі" popup, rather than hardcoded.
- `position: fixed` + z-index raised with a large margin (100000) — for both the
  "☰" menu and the "➕ Модулі" popup — so that they are always strictly on top of
  any internal Blockly UI.

## Fix: the "Блоки" panel did not expand when "Код"/"Вивід" were hidden

Cause: `handleBlocklyResize()` (which forcibly recalculates the size of the Blockly SVG
canvas) was called only when the "Блоки" panel ITSELF was hidden/shown
— not when "Код" or "Вивід" were hidden, even though this also changes the available
width for the blocks panel through the grid recalculation. Blockly does not watch
the size of its container on its own, so the free space simply showed
the black background of `#blocklyArea` instead of an expanded workspace.

Fixed: Blockly's size is now recalculated after hiding/showing
ANY of the three panels.

## Fix: "timeout" when running a file with an infinite loop on Pico

In fact the code on the board was running correctly (the LED was blinking) — the
timeout occurred because "▶ Run" via raw REPL WAITS for the script's completion
signal, and `while True:` never completes. This is not an error in my
client, but a protocol characteristic — yet the message looked like an error.

Added:
- **"⏹ Перервати"** (Interrupt) — sends Ctrl-C, correctly stops whatever is currently
  running on the board (even an infinite loop), right from the interface.
- **"🔁 Назавжди"** (Forever) for each file — the CORRECT way to run a
  program with an infinite loop: a soft reset of the board (Ctrl-D in the
  friendly REPL, like a physical RESET) — the board runs the file on its own,
  independent of the browser connection, without waiting for completion.
- The timeout message now explains that this is expected for
  infinite loops, rather than presenting it as an error.

## "▶ Run" now streams output in real time + simplification ("🔁 Назавжди" removed)

To the question "why can't we get the result in real time?" — we can;
it simply had not been implemented before. Web Serial already receives bytes
immediately as they arrive (`_readLoop()` continuously appends them to the
buffer) — the problem was only that I showed the accumulated output in
ONE piece, only after the command fully finished (waiting for the final
marker `\x04`).

Now `runStreaming()` checks the buffer every ~120ms and immediately passes new
data to the console — both for short scripts and for `while True:` (output
appears as `print()` calls happen, not only at the end, which may never
come). "⏹ Перервати" (Ctrl-C) can be pressed at any moment — the board
itself generates the completion (KeyboardInterrupt), and streaming closes
correctly, showing everything that managed to accumulate.

Removed the "🔁 Назавжди" button (soft reset) — it is no longer
needed: now a single "▶ Run" works equally well for scripts that
finish on their own and for those that run forever (just press "⏹
Перервати" when you have had enough).

## New: MicroPython library manager for Raspberry Pi Pico

Verified in fact (via search) what is built into the standard MicroPython
firmware for RP2040/Pico: `neopixel`, `dht`, `onewire`, `ds18x20`,
`asyncio`, `urequests`, `aioble` — NOTHING needs to be copied for these.
The rest (`ssd1306`, `st7789`/`ili9341`, `lcd1602`, `bh1750`, `bmp280`/
`bme280`, `mpu6050`, `hcsr04`, `servo`/`stepper`, `pca9685`, `umqtt.*`,
`sdcard`) need a separate .py file on the board.

- **📚 "Бібліотеки" (Libraries) modal window** (a button in the Pico panel — appears
  only when the Raspberry Pi Pico module is enabled) — categories with icons
  (`assets/icons/*.svg` — separate files, can be redrawn), a list of
  libraries with a description and a "вбудована" (built-in) / "потрібен .py файл" (.py file required) /
  "код завантажено ✓" (code loaded) badge.
- For libraries that are NOT built in — an "📥 Імпорт .py" (Import .py) button: the user
  uploads the real driver file once, and it is cached in the browser
  (localStorage) for all future projects.
- **Auto-copy on code upload**: each SELECTED library
  is copied to the board only if it is NOT already there (checked via
  `os.stat()` on the board, including libraries in subfolders, e.g.
  `umqtt/simple.py` — the needed folder is created automatically).
- **Foolproofing**: while code and libraries are being uploaded to the board,
  the "Блоки" and "Код" panels are blocked (a semi-transparent layer + a message),
  so that the user cannot edit what is being read and
  sent right now.

## Libraries are now stored in the project's /libraries, not pulled from the internet

Implemented exactly as requested: the real code of libraries that are not in
the MicroPython firmware now lives in a real `/libraries` folder of the project
(not in the browser's localStorage and not downloaded from the network at run time).

- `libraries/ssd1306.py`, `libraries/umqtt/simple.py`,
  `libraries/umqtt/robust.py` — exact copies of the official files from
  `github.com/micropython/micropython-lib` (MIT license; sources and
  explanations — `libraries/README.md`), checked for valid
  Python syntax.
- `js/extensions/pico.js` takes the library code FROM HERE (via
  `js/extensions/pico_libraries.js` — an embedded JS bundle, needed because
  `fetch()` of local files is blocked under `file://`, the same
  trick as for the board SVG). Priority rule: 1) the file from /libraries
  (bundled) → 2) what the user imported themselves (a .py without a single
  canonical source) → 3) nothing available — the modal window suggests
  importing one.
- For `st7789`/`ili9341`/`lcd1602`/`bh1750`/`bmp280`/`mpu6050`/`hcsr04`/
  `servo`/`stepper`/`pca9685`/`sdcard` there is no single official canonical
  driver in micropython-lib (many different community versions for
  different hardware) — presenting "some one" as the standard would be
  dishonest. For them, importing your own verified .py remains (explained in
  `/libraries/README.md`).

## Large "Modules" modal + real blocks for 6 microcontroller libraries

**Merging two windows into one:** the small "➕ Modules" popup (Turtle/
Tkinter/Pico) and the separate "📚 Libraries" window are now ONE large modal
window with icons (`assets/icons/turtle.svg`, `tkinter.svg`, `mcu.svg` —
new). The "Microcontroller libraries" section appears in the same
window, but ONLY when the Raspberry Pi Pico module is enabled (implemented
via a new shared hook `window.UPY_MODAL_EXTRA_SECTIONS`, which any extension can
use for its own section in the shared window).

**Libraries are inactive by default** (fixed — previously built-in ones
such as `dht`/`urequests` were shown as "always enabled"; now the checkbox
always reflects the user's real choice, "built-in" only affects the
badge/file copying, not the visibility of commands).

**6 libraries now have REAL command blocks** (not just file
management) — `assets/icons/neopixel.svg` (new icon) + categories
"NeoPixel", "SSD1306 (OLED)", "LCD1602", "DHT", "HC-SR04", "Servo":
each appears in the block panel as soon as the corresponding
library is ticked in the modal window (the same mechanism for showing/hiding
categories and Start blocks as for the main Turtle/Tkinter/
Pico modules — no separate subsystem). Each library also adds an
import block to the "Start" category — and has a recognizer for that line in the code
panel (so it does not fall into the generic fallback block).

Technically verified: all category/Start-block XML fragments (7),
all PY generators (26 blocks), all code-line recognizers — with unit
tests (simulating module loading).

## Fix: the new blocks (neopixel/ssd1306/lcd1602/dht/hcsr04/servo) also turned "grey"

The same problem as before with tkinter/pico: the constructors of these 6
libraries had no code-line recognizers — so any manual
edit (e.g. of the pin number) in the code panel immediately turned the block into
the generic "grey" fallback. A full set of recognizers was added for all
18 commands (verified by a unit test, including a changed pin
number — exactly the scenario from the report).

## New: auto-fix of minor syntax slips + notifications

`tokenizeLines()` now:
1. **Joins lines with unclosed parentheses** — if a function call
   is split across several physical lines (typical for auto-formatted/
   pasted code or a "wrapped parenthesis"), they are merged into one
   logical line before recognition.
2. **Normalizes extra/missing spaces** inside a line (outside
   string literals — the contents of "..."/'...' are never touched).
3. Every applied fix is shown as a **toast
   in the bottom-right corner of the screen** (new
   `#toastContainer`) — explaining exactly what was fixed.

Verified by unit tests: wrapped parenthesis, extra spaces, preserving
spaces inside string literals, combination with the earlier fix for a
"broken .pack()".

## Smart code editor + tiled layout of modules/libraries

**Auto-closing forgotten parentheses**: if the code ends with an unclosed parenthesis
(for example `print("hello"` without `)`) — it is appended automatically
(with the right character and in the right order, even for mixed bracket
types), with an explanation in a toast. A
real bug was found and fixed during development — a conflict of the variable name `stack` between the new
bracket logic and the old indentation logic (both used the same
name in one function) — renamed to `indentStack`.

**Smart Enter/Tab/Backspace** in the code panel:
- **Enter** after a line ending with `:` — moves into the body of the
  construct with indentation (+4 spaces to the current one).
- **Tab** inserts an indent (4 spaces) instead of moving focus out of the field.
- **Backspace** at a position inside pure indentation removes ONE indentation level
  at a time (not one character); when there is no indentation left — standard
  behavior (merging with the previous line).

**Tiled layout** for choosing modules (Turtle/Tkinter/Pico) and
microcontroller libraries — instead of a list, a grid of tiles with
vector icons (`assets/icons/*.svg`). Libraries without real
command blocks (urequests, umqtt, aioble, sdcard, etc.) are temporarily
hidden from the list — only the 6 that have full-fledged
blocks are shown (neopixel, ssd1306, lcd1602, dht, hcsr04, servo).

## Rebranding to uPyth + "?" help + critical editor fixes

**Rebranding**: the environment name is replaced everywhere with "uPyth" (page title,
header).

**The "?" button** — a modal window explaining the purpose of the environment (a smooth
transition from block programming to Python, educational purpose, not a
replacement for professional IDEs).

**Critical auto-fix bugfix** (lost command): if a line
broke off not at an unclosed parenthesis but at a dot without parentheses (e.g.
`np = neopixel.` on one line, `NeoPixel(...)` on the next) —
the previous logic did NOT catch this (it only checked parenthesis balance), so
part of the command was lost. Now the completeness of the
line (dot/operator at the end) is also checked — verified by a unit test on the exact
scenario from the screenshot.

**Critical Ctrl+Z bugfix**: direct assignment `textarea.value = ...`
(as the previous Enter/Tab/Backspace handler did) does not enter the
browser's native undo stack. Switched to
`document.execCommand('insertText'/'delete')` — Ctrl+Z works again.

**Localization (uk.js/en.js)**: verified that both files have EXACTLY the
same set of keys (83/83, no discrepancies) — ready for adding
Polish or other languages from the same key list. Added/moved to the
translation: the help window, auto-fix toasts, the Pico panel (buttons,
status, hints), confirmation dialogs (new project/example/
loading .xml/.py).

**Honestly about the limits of this step**: the names and field labels of the BLOCKS themselves
(e.g. "Pin", "NeoPixel", "Button") and some diagnostic messages
in the Pico console (`outf(...)`) still have no dynamic language
switching — that is a separate, much larger architectural task (Blockly blocks
are usually localized via `Blockly.Msg`/`%{BKY_...}` with a re-render on
language change) that needs a separate pass over ~80+ block definitions.

## Done: full block localization (uk.js/en.js) — editing mechanism 1

Implemented the infrastructure that was missing in the previous pass:

- **`window.UPY_BLOCK_REDEFINERS`** — a registry of block "redefinition" functions.
  Each module (`app.js` — core/Turtle/Functions, `tkinter.js`, `pico.js` —
  GPIO + all 6 libraries) registers ITS OWN function, which rebuilds
  `message0`/tooltip/dropdown labels through `t()` again.
- **`window.redefineAllBlocksForLanguage()`** — calls all registered
  functions, then saves the workspace to XML, clears it and reloads it —
  newly created block instances immediately show the new language (Blockly does not
  update the text of already placed blocks automatically when only the type is changed).
  Hooked into `window.onLanguageChanged`.
- 2 potential bugs were fixed already during development: (1) the code-line recognizers
  (`UPY_LINE_RECOGNIZERS`) would have been registered again on
  every language change — guard flags were added against duplication; (2)
  the one-time `workspace.addChangeListener` listener for call_function
  was previously inside the block-definition function — extracted into a separate
  `registerFunctionBlockWatcher()` so it does not multiply on redefinition.

**Translation scope**: 201/201 keys in uk.js/en.js (perfect match,
verified by a script). ALL own blocks were translated — message0, tooltips,
dropdown labels — for: the Start/Output/Functions/Turtle categories
(app.js, 24 blocks), Tkinter (11+6 blocks), Raspberry Pi Pico (7 base +
24 in 6 libraries: NeoPixel/SSD1306/LCD1602/DHT/HC-SR04/Servo).

Verified by unit tests: the full cycle "define in uk → switch to
en → redefine" for app.js, tkinter.js and pico.js separately — block labels
really change, recognizers are not duplicated.

**What was deliberately left out of scope**: the names of values in some
dropdowns that are also Python identifiers (e.g. the colors
"red"/"blue" in t_fillcolor_list, "DHT11"/"DHT22") — deliberately left in English,
because they are not human-readable labels but code constants.

## Localization fix (without page reload) + the "📖 Lessons" module

### Bugfix: translation is now applied instantly, without a reload
The cause was twofold:
1. The Output/Variables/Arrays/Loops/Logic/Math categories partly
   consist of STANDARD Blockly blocks (repeat/if/math/
   lists/variables) — their text is managed by the library's own `Blockly.Msg` system,
   which `blockly.min.js` contains ONLY in English (verified:
   0 Cyrillic characters in the file). Added a translation of 39 specific `Blockly.Msg`
   keys (`blockly_msg_*` in uk.js/en.js) — applied BEFORE
   `Blockly.inject()`, so it works from the first page load, without a
   reload.
2. The dynamic UI (the Pico panel) was not rebuilt on language change — the other
   parts already had this mechanism (modal windows), now the whole system
   is consistent.

**Translation scope now: 256/256 keys** in uk.js/en.js (verified by a
script) — including all standard Blockly blocks.

### New: the "📖 Lessons" module
- The "📖 Lessons" button in the header (next to "?") opens a modal window with
  tiles divided into **5 groups** (with icons): Examples, Python
  basics, Turtle, Tkinter, Raspberry Pi Pico.
- Each lesson is a separate `.xml` file in `/lessons/<group>/`. The real content
  is also embedded in `js/lessons.js` (the same trick as for the
  libraries/board SVG — `fetch()` of local files is blocked under
  `file://`).
- **The first group ("Examples") is filled in** — the former example from the
  "💡 Example" dropdown (removed from there) moved here as the first
  lesson. The other 4 groups are a ready structure with an honest "coming soon" instead of
  invented content.
- Fully localized: group names, lesson names and descriptions, window
  title, button — everything through the same `t()`/uk.js/en.js system.
