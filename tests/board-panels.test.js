// Панелі плат: Raspberry Pi Pico і ESP32 з окремими зображеннями і кнопкою Flash для ESP32.
const test = require('node:test');
const { readPicoSource } = require('./helpers/pico-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('зображення плат — окремі SVG-файли в assets/boards', () => {
    for (const f of ['assets/boards/rpi_pico.svg', 'assets/boards/esp32.svg']) {
        const p = path.join(root, f);
        assert.ok(fs.existsSync(p), f);
        assert.match(fs.readFileSync(p, 'utf8').slice(0, 2000), /<svg/, f);
    }
});

test('жодного вбудованого SVG плати в JavaScript: панель Pico використовує посилання на файл', () => {
    const pico = readPicoSource();
    assert.ok(!pico.includes('PICO_SVG'), 'PICO_SVG ще є');
    assert.match(pico, /img: 'assets\/boards\/rpi_pico\.svg'/);
    assert.match(pico, /<img class="board-img" src="\$\{cfg\.img\}"/);
});

test('панель Pico параметризована і експортується для ESP32', () => {
    const pico = readPicoSource();
    assert.match(pico, /function renderPicoPanel\(container, cfg(, force)?\)/);
    assert.match(pico, /window\.PicoBoardPanel = \{ make: cfg =>/);
    assert.match(pico, /const BOARD_KEY = 'upy_' \+ cfg\.id \+ '_board_hidden';/);
});

test('ESP32 використовує ту саму панель, зображення ESP32 і кнопку Flash', () => {
    const src = read('js/extensions/esp32.js');
    assert.match(src, /img: 'assets\/boards\/esp32\.svg'/);
    assert.match(src, /flash: true/);
    assert.match(src, /loadExtensionScript\(PICO_SRC\)/);
    assert.match(src, /window\.PicoBoardPanel\.make\(ESP_BOARD\)/);
    assert.match(src, /#picoFlashBtn/);
});

test('кнопка Flash відкриває висувну панель esp32Drawer з прошивкою .bin', () => {
    const src = read('js/extensions/esp32.js');
    assert.match(src, /drawer\.id = 'esp32Drawer'/);
    assert.match(src, /classList\.add\('open'\)/);
    assert.match(src, /accept = '\.bin'/);
    assert.match(read('style.css'), /\.esp32-drawer\.open \{ transform: translateX\(0\)/);
});

test('нові тексти є в uk і en', () => {
    const keys = ['esp32_flash_btn', 'esp32_drawer_title', 'esp32_drawer_close', 'esp32_disconnect_first'];
    for (const lang of ['uk', 'en']) {
        const d = read('js/locales/' + lang + '.js');
        for (const k of keys) assert.match(d, new RegExp('\\n    ' + k + ':'), lang + ' ' + k);
    }
});
