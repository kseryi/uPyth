# Сторонні компоненти та їхні ліцензії

Власний код uPyth — MIT ([`LICENSE`](LICENSE)); навчальний контент — CC BY-NC-SA 4.0
([`LICENSE-CONTENT.md`](LICENSE-CONTENT.md)). Нижче — **усі** сторонні компоненти, що входять у збірку.
Усі вони поширюються за дозвільними ліцензіями, сумісними з MIT; копілефтних (GPL/LGPL/AGPL) компонентів немає.
Повні тексти ліцензій — у теці [`LICENSES/`](LICENSES/README.md) і поруч із компонентами.

> Ліцензії MIT, Apache 2.0, BSD вимагають зберігати текст ліцензії та повідомлення про авторство при
> поширенні копій. Не видаляйте файли ліцензій і заголовки в вендорних файлах.

## Бібліотеки в `js/`

| Компонент | Де в проєкті | Власник прав | Ліцензія | Текст |
|---|---|---|---|---|
| Blockly 12.3.0 | `js/blockly.min.js`, `media/` (спрайти, звуки, курсори) | Google LLC; з 10.11.2025 проєкт веде Raspberry Pi Foundation | Apache 2.0 | `media/LICENSE-Blockly.txt` |
| Skulpt 1.2.0 (Turtle, Tkinter, Python) | `js/vendor/skulpt/` | Scott Graham та учасники Skulpt Project | MIT | `js/vendor/skulpt/LICENSE` |
| Модулі Python stdlib усередині Skulpt | `js/vendor/skulpt/skulpt-stdlib.js` | Python Software Foundation та ін. (див. нижче) | PSF License 2 | `LICENSES/PSF-2.0.txt` |
| CodeMirror 6 (+ lezer, theme-one-dark) | `js/vendor/codemirror/` | Marijn Haverbeke та учасники | MIT | `js/vendor/codemirror/LICENSE.codemirror.txt` |
| esptool-js | `js/vendor/esptool/` | Espressif Systems (Shanghai) CO LTD | Apache 2.0 | `js/vendor/esptool/LICENSE` |
| pako (всередині esptool-js) | `js/vendor/esptool/esptool.js` | Vitaly Puzrin, Andrei Tuputcyn | MIT AND Zlib (заголовок збережено у файлі) | у заголовку файлу |
| jsPDF 2.5.2 (експорт уроку в PDF) | `js/vendor/jspdf/jspdf.umd.min.js` | James Hall, yWorks GmbH та ін. (перелік у заголовку файлу) | MIT | `js/vendor/jspdf/LICENSE-jspdf.txt` |
| Фрагмент jsPDF з коду Adobe | там само | Adobe Systems Incorporated | BSD 3-Clause | `LICENSES/BSD-3-Clause-Adobe.txt` |
| Liberation Sans, Liberation Mono (підмножини, base64) | `js/fonts/liberation-sans.js`, `js/fonts/liberation-pdf.js` | Red Hat, Inc.; Google Corporation (Arimo, Tinos, Cousine) | SIL OFL 1.1 | `js/fonts/LICENSE-LiberationSans.txt` |
| @microbit/microbit-connection 1.0.3 (WebUSB: підключення і прошивання micro:bit; у збірці — microbit-universal-hex, nrf-intel-hex) | `js/vendor/microbit-connection/` | Micro:bit Educational Foundation | MIT; BSD 3-Clause (nrf-intel-hex) | `js/vendor/microbit-connection/LICENSE.microbit-connection.txt` |
| microbit-fs 0.11.0, microbit-universal-hex 0.3.1, nrf-intel-hex (збирання .hex для micro:bit) | `js/vendor/microbit-fs/` | Micro:bit Educational Foundation; Nordic Semiconductor ASA (nrf-intel-hex) | MIT; BSD 3-Clause (nrf-intel-hex) | `js/vendor/microbit-fs/LICENSE.microbit-fs.txt`, `LICENSE.microbit-universal-hex.txt`, `LICENSE.nrf-intel-hex.txt` |
| MicroPython для micro:bit (Universal Hex) | `assets/firmware/microbit-micropython.hex` — секція V1: MicroPython 1.9.2 (micro:bit v1.0.1, з пакета uflash 2.0.0); секція V2: MicroPython 1.18 (micro:bit v2.1.1, надано автором проєкту) | MicroPython contributors; Micro:bit Educational Foundation; Damien George | MIT (MicroPython, micro:bit runtime); окремі компоненти — за ліцензіями в репозиторіях bbcmicrobit/micropython і microbit-foundation/micropython-microbit-v2 | текст MIT — `LICENSES/MIT.txt`; повний перелік компонентів прошивки треба уточнити в репозиторіях-джерелах |
| MicroPython (прошивка Pico, ESP; для micro:bit див. рядок вище) | не входить у збірку | MicroPython contributors | MIT | — |

Примітки:
- jsPDF може підвантажувати необов'язкові залежності (DOMPurify, canvg, html2canvas) лише якщо вони присутні в
  середовищі. У збірку вони **не входять** і не використовуються.
- Шрифти Liberation вбудовано як підмножини (кирилиця, латиниця). Згідно з OFL 1.1 шрифти залишаються під OFL;
  шрифт не продається окремо. Внутрішній ідентифікатор `LiberationSans` у PDF-модулі — лише назва, а не
  розповсюдження шрифту під цією назвою як окремого продукту.

## Бібліотеки для плат (`libraries/`)

Файли вбудовуються у збірку скриптом `tools/build_pico_libraries.py` і копіюються на плату в проєктах учнів.

| Файл | Автор / джерело | Ліцензія |
|---|---|---|
| `ssd1306.py` | micropython-lib (`micropython/drivers/display/ssd1306`) | MIT |
| `umqtt/simple.py`, `umqtt/robust.py` | micropython-lib (`micropython/umqtt.*`) | MIT |
| `sdcard.py` | micropython-lib (`micropython/drivers/storage/sdcard`) | MIT (ліцензія репозиторію micropython-lib) |
| `ili9341.py` | rdagger/micropython-ili9341 | MIT |
| `st7789py.py` | devbis/st7789py_mpy | MIT |
| `hcsr04.py` | Roberto Sánchez (rsc1975/micropython-hcsr04), `__license__` у файлі | **Apache 2.0** (`LICENSES/Apache-2.0.txt`) |
| `machine_i2c_lcd.py`, `lcd_api.py` | Dave Hylands (dhylands/python_lcd) | MIT |
| `bmp280.py` | David Stenwall (dafvid/micropython-bmp280) | MIT |
| `pca9685.py` | Adafruit (micropython-adafruit-pca9685) | MIT |
| `stepper.py` | Tony DiCola / Adafruit (micropython-adafruit-pca9685) | MIT |
| `servo.py`, `waveshareMD.py`, `webserver.py` | власний код uPyth | MIT (як увесь проєкт) |
| `maqueen.py` | Kristoffer Holm (kholm777/maqueen) | MIT (`libraries/LICENSE-maqueen.txt`) |
| `mb_ssd1306.py` | власний код uPyth; шрифт 8×8 — `CP437_FONT` з luma.core (Richard Hull) | MIT |
| `mb_servo.py`, `mb_hcsr04.py`, `mb_dht11.py`, `mb_lcd1602.py`, `mecanum_v2.py` | власний код uPyth (драйвер Mecanum V2 написано за протоколом kseryi/mecanum_robot_v2) | MIT (як увесь проєкт) |

Точні роки й тексти `Copyright` — у репозиторіях-джерелах (посилання в `libraries/README.md`).
Файли драйверів зберігаються без змін; текст MIT — `LICENSES/MIT.txt`.

## Відкриті питання (що варто уточнити перед широким поширенням)

1. **Модулі Python stdlib у `skulpt-stdlib.js`.** Більшість — похідні від CPython (PSF License 2). Кілька навчальних
   модулів структур даних (стек, черга, дерева) мають заголовок «Copyright 2005 Brad Miller, David Ranum,
   Luther College». Ліцензію цих модулів у складі Skulpt підтвердити не вдалося. Вони не використовуються в уроках
   uPyth; за потреби їх можна прибрати зі збірки.
2. **Графіка `assets/` (плати, піктограми, пінаути).** Вважається власним матеріалом проєкту (MIT).
   Якщо якісь зображення створено на основі чужих — додайте джерело сюди.
   Виняток: `assets/boards/microbit.svg` (малюнок плати BBC micro:bit) надано автором проєкту; ймовірне походження — бібліотека деталей Fritzing (CC BY-SA 3.0), що **не підтверджено** — перед публічним релізом уточніть джерело й ліцензію. `assets/pinouts/microbit.svg` будується з нього скриптом `tools/build-microbit-pinout.js`.
3. **Мультимедіа `media/` (спрайти й звуки Blockly).** Поширюється з Blockly за Apache 2.0.
