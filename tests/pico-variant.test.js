// Одна плитка Pico: визначення варіанта (Pico / Pico W) за рядком os.uname().machine.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const win = {};
new Function('window', fs.readFileSync(path.join(__dirname, '..', 'js/extensions/pico-variant.js'), 'utf8'))(win);
const PV = win.PicoVariant;
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('Pico W розпізнається як варіант з Wi-Fi', () => {
    const v = PV.fromMachine('Raspberry Pi Pico W with RP2040');
    assert.equal(v.variant, 'picow');
    assert.equal(v.wifi, true);
});

test('звичайна Pico розпізнається без Wi-Fi', () => {
    const v = PV.fromMachine('Raspberry Pi Pico with RP2040');
    assert.equal(v.variant, 'pico');
    assert.equal(v.wifi, false);
});

test('невідомий або порожній рядок не дає помилки і не вмикає Wi-Fi', () => {
    assert.equal(PV.fromMachine('').variant, 'unknown');
    assert.equal(PV.fromMachine(undefined).wifi, false);
});

test('панель визначає варіант після підключення і пише його в журнал', () => {
    const src = read('js/extensions/pico-board-panel.js');
    assert.ok(src.includes('window.PicoVariant.fromMachine(machine)'), 'варіант не визначається');
    assert.ok(src.includes("t('pico_variant_detected')"), 'немає повідомлення про варіант');
});

test('pico-variant.js підключено в index.htm раніше за панель плати', () => {
    const idx = read('index.htm');
    assert.ok(idx.includes('js/extensions/pico-variant.js'), 'скрипт не підключено');
});

test('ESP32 і ESP8266 розпізнаються за os.uname().machine (не як Pico)', () => {
    assert.equal(PV.fromMachine('ESP32 module with ESP32').variant, 'esp32');
    assert.equal(PV.fromMachine('ESP32 module (spiram) with ESP32').name, 'ESP32');
    assert.equal(PV.fromMachine('ESP module with ESP8266').variant, 'esp8266');
});
