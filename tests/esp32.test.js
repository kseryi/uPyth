// Модуль ESP32 (альфа): перевірки прошивки, каталог, переклади, вбудований esptool.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const U = require('../js/extensions/esp32-utils.js');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('адреса прошивки: hex з 0x, десяткове число; некоректне відхиляється', () => {
    assert.equal(U.parseFlashOffset('0x1000'), 0x1000);
    assert.equal(U.parseFlashOffset('0X1000'), 0x1000);
    assert.equal(U.parseFlashOffset('4096'), 4096);
    assert.equal(U.parseFlashOffset(' 0x0 '), 0);
    // Без 0x число трактується як десяткове: «1000» означає 1000, а не 0x1000 (підказка в UI це пояснює)
    assert.equal(U.parseFlashOffset('1000'), 1000);
});

test('адреса: порожнє, літери, від\'ємне і завелике — null', () => {
    assert.equal(U.parseFlashOffset(''), null);
    assert.equal(U.parseFlashOffset('0xZZ'), null);
    assert.equal(U.parseFlashOffset('-1'), null);
    assert.equal(U.parseFlashOffset('0x2000000'), null);   // 32 МБ > 16 МБ
});

test('файл прошивки: тільки .bin, не порожній, до 16 МБ', () => {
    assert.deepEqual(U.checkFirmwareFile('firmware.bin', 1000), { ok: true });
    assert.deepEqual(U.checkFirmwareFile('FIRM.BIN', 5), { ok: true });
    assert.equal(U.checkFirmwareFile('main.py', 10).error, 'not_bin');
    assert.equal(U.checkFirmwareFile('a.bin', 0).error, 'empty');
    assert.equal(U.checkFirmwareFile('a.bin', U.MAX_FLASH_BYTES + 1).error, 'too_big');
    assert.equal(U.checkFirmwareFile(undefined, 10).error, 'not_bin');
});

test('esp32 зареєстровано в каталозі модулів зі скриптом і без блоків', () => {
    const ext = read('js/extensions.js');
    const i = ext.indexOf("id: 'esp32'");
    assert.ok(i !== -1, 'запису esp32 немає в MODULE_CATALOG');
    const block = ext.slice(i, ext.indexOf('\n    }', i));
    assert.match(block, /script: 'js\/extensions\/esp32\.js'/);
    assert.match(block, /detect: type => typeof type === 'string' && type\.indexOf\('esp32_'\) === 0/);
});

test('розширення реєструється як esp32 і має панель', () => {
    const src = read('js/extensions/esp32.js');
    assert.match(src, /registerExtension\('esp32'/);
    assert.match(src, /panel,/);
    assert.match(src, /loadExtensionScript\(ESPTOOL_SRC\)/);
});

test('усі ключі перекладу esp32 є в uk і en', () => {
    const src = read('js/extensions/esp32.js');
    const keys = new Set([...src.matchAll(/t\('(esp32_[a-z_]+)'\)/g)].map(m => m[1]));
    // коди помилок перевірки файлу: esp32_err_<код>
    for (const code of ['not_bin', 'empty', 'too_big']) keys.add('esp32_err_' + code);
    keys.add('esp32_err_offset');
    assert.ok(keys.size >= 14, 'ключів: ' + keys.size);
    for (const lang of ['uk', 'en']) {
        const d = read('js/locales/' + lang + '.js');
        for (const k of keys) assert.match(d, new RegExp('\\n    ' + k + ':'), lang + ' ' + k);
    }
});

test('вбудований esptool: IIFE з глобальним EsptoolJS, класи ESPLoader і Transport, ліцензія Apache-2.0', () => {
    const code = read('js/vendor/esptool/esptool.js');
    const sb = { window: {}, navigator: {}, TextEncoder, TextDecoder, console, setTimeout, clearTimeout };
    vm.createContext(sb);
    vm.runInContext(code, sb);
    assert.equal(typeof sb.EsptoolJS.ESPLoader, 'function');
    assert.equal(typeof sb.EsptoolJS.Transport, 'function');
    assert.match(read('js/vendor/esptool/LICENSE'), /Apache License/);
});

test('index.htm підключає утиліти ESP32 до застосунку', () => {
    const html = read('index.htm');
    assert.ok(html.indexOf('js/extensions/esp32-utils.js') !== -1);
});
