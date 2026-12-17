# microbit-fs (бандл для браузера)

`microbit-fs.min.js` — збірка esbuild (IIFE, глобальний об'єкт `window.MicrobitFs`) з пакетів:

- `@microbit/microbit-fs` 0.11.0 — MIT, © Micro:bit Educational Foundation and contributors;
- `@microbit/microbit-universal-hex` 0.3.1 — MIT, © Micro:bit Educational Foundation;
- `nrf-intel-hex` 1.4.0 — BSD 3-Clause, © Nordic Semiconductor ASA.

Вкладає файли (main.py, бібліотеки) у файлову систему образу MicroPython для micro:bit (V1 і V2) та збирає
Intel HEX / Universal Hex. Це та сама бібліотека, яку використовує редактор python.microbit.org.
Тексти ліцензій — у файлах `LICENSE.*.txt` поруч. Скрипт збірки — `tools/build-microbit-fs-vendor.sh`.
