// Pico і ESP32 як окремі MCU-модулі: один одночасно, без дубльованих секцій і скриптів.
const test = require('node:test');
const { readPicoSource } = require('./helpers/pico-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('вмикання одного MCU вимикає інший', () => {
    const ext = read('js/extensions.js');
    assert.match(ext, /const MCU_MODULES = \['pico', 'esp32', 'esp8266', 'esp01', 'microbit'\];/);
    assert.match(ext, /MCU_MODULES\.filter\(other => other !== id && window\.UPY_EXTENSIONS_ENABLED\[other\]\)/);
});

test('скрипти розширень завантажуються один раз (кеш Promise)', () => {
    const ext = read('js/extensions.js');
    assert.match(ext, /window\.UPY_SCRIPT_PROMISES\[src\]/);
});

test('секція бібліотек Pico реєструється один раз', () => {
    const pico = readPicoSource();
    assert.match(pico, /if \(!window\.__picoLibSectionRegistered\) \{/);
});

test('розпізнавачі Pico вимикаються, коли активний ESP32', () => {
    const pico = readPicoSource();
    const guards = pico.split("UpyHooks.on('exprRecognizer', function (s) {").length - 1;
    assert.ok(pico.includes("if (window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU() && window.UPY_CURRENT_MCU() !== 'pico') return null;"));
    assert.ok(guards >= 1);
});

test('група ESP32 має назву ESP32 і перекладається', () => {
    const src = read('js/extensions/esp32.js');
    assert.match(src, /<category name="ESP32"[^>]*data-i18n-cat="cat_esp32"/);
    for (const lang of ['uk', 'en']) {
        assert.match(read('js/locales/' + lang + '.js'), /\n {4}cat_esp32:/, lang);
    }
});

test('переклади блоків ESP32 є в uk і en', () => {
    const keys = ['blk_esp32_pin_setup', 'blk_esp32_pin_prefix', 'blk_esp32_set_value', 'blkopt_esp32_high', 'blkopt_esp32_low',
        'blkopt_esp32_out', 'blkopt_esp32_in', 'blk_esp32_toggle', 'blk_esp32_value_of_pin', 'blk_esp32_sleep', 'blk_esp32_adc_read'];
    for (const lang of ['uk', 'en']) {
        const d = read('js/locales/' + lang + '.js');
        for (const k of keys) assert.match(d, new RegExp('\\n {4}' + k + ':'), lang + ' ' + k);
    }
});
