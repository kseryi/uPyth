// micro:bit: плитка, список плат, розпіновка, локалізація, обмеження швидкості послідовного порту.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const keysOf = f => new Set([...read(f).matchAll(/^\s*'?([a-zA-Z0-9_]+)'?\s*:/gm)].map(m => m[1]));

test('плитка: запис у MODULE_CATALOG, значок і малюнок плати існують', () => {
    const ext = read('js/extensions.js');
    assert.match(ext, /id: 'microbit',/);
    assert.match(ext, /assets\/icons\/board_microbit\.svg/);
    for (const f of ['assets/icons/board_microbit.svg', 'assets/boards/microbit.svg', 'assets/pinouts/microbit.svg', 'js/extensions/microbit.js', 'js/extensions/microbit-hex.js'])
        assert.ok(fs.existsSync(path.join(__dirname, '..', f)), f);
});

test('micro:bit — одна з взаємовиключних плат у всіх списках', () => {
    assert.match(read('js/extensions.js'), /const MCU_MODULES = \[[^\]]*'microbit'\]/);
    assert.match(read('src/core/project-io.js'), /KNOWN_BOARDS[^\n]*'microbit'/);
    assert.match(read('js/lesson-package.js'), /BOARDS[^\n]*'microbit'/);
    assert.match(read('js/pinouts.js'), /microbit/);
});

test('index.htm підключає прошивку micro:bit і каталог уроків', () => {
    const idx = read('index.htm');
    assert.ok(idx.includes('js/extensions/microbit-hex.js'));
    assert.ok(idx.includes('lessons/microbit/catalog.js'));
});

test('локалізація: ключі micro:bit однакові в uk і en, англійські без кирилиці', () => {
    const uk = keysOf('js/locales/uk.js'), en = keysOf('js/locales/en.js');
    const mb = k => /^(mod_microbit|cat_mb_|cat_mbl_|cat_microbit|blk_mb|blkopt_mb|blktip_mb|lib_desc_mb|lib_desc_maqueen|lib_desc_mecanum|mb_up_|mb_fw_|microbit_log)/.test(k);
    const a = [...uk].filter(mb).sort(), b = [...en].filter(mb).sort();
    assert.ok(a.length > 80, 'ключів: ' + a.length);
    assert.deepEqual(a, b);
    const enSrc = read('js/locales/en.js').split('\n').filter(l => /(blk_mb_|mb_up_|mb_fw_|cat_mb_)/.test(l)).join('\n');
    assert.ok(!/[А-Яа-яІіЇїЄєҐґ]/.test(enSrc));
});

test('панель micro:bit — «Підключити micro:bit» і «Завантажити код», без файлів, Web Serial і вибору прошивки', () => {
    const panel = read('js/extensions/microbit-panel.js');
    assert.match(panel, /mbConnectBtn/);
    assert.match(panel, /mbUploadBtn/);
    assert.ok(!/picoConnectBtn|picoFiles|PicoSerial|mbFwBtn/.test(panel));
    assert.match(read('js/extensions/pico-board-panel.js'), /cfg\.id === 'microbit' && root\.MicrobitPanel/);
    assert.ok(read('index.htm').includes('js/extensions/microbit-panel.js'));
});

test('бандл microbit-fs і ліцензії лежать у js/vendor/microbit-fs', () => {
    for (const f of ['microbit-fs.min.js', 'LICENSE.microbit-fs.txt', 'LICENSE.microbit-universal-hex.txt', 'LICENSE.nrf-intel-hex.txt', 'README.md'])
        assert.ok(fs.existsSync(path.join(__dirname, '..', 'js/vendor/microbit-fs', f)), f);
});

test('бандл microbit-connection (WebUSB) і ліцензії лежать у js/vendor/microbit-connection', () => {
    for (const f of ['microbit-connection.min.js', 'LICENSE.microbit-connection.txt', 'README.md'])
        assert.ok(fs.existsSync(path.join(__dirname, '..', 'js/vendor/microbit-connection', f)), f);
});

test('NeoPixel — окрема бібліотека micro:bit (builtin), а не стандартна категорія', () => {
    const cat = read('js/extensions/pico-catalog.js');
    assert.match(cat, /id: 'mb_neopixel'[^\n]*builtin: true[^\n]*boards: \['microbit'\]/);
    const mb = read('js/extensions/microbit.js');
    assert.ok(!/categoryOf\('neo'/.test(mb.split('function buildCategoryXml')[1].split('}')[0]), 'NeoPixel лишився у стандартних командах');
    assert.match(read('js/extensions/microbit-libs.js'), /mb_neopixel: \{ cat: 'neo'/);
    assert.match(mb, /id === 'mb_neopixel' \? 'neopixel'/);   // блок import neopixel у «Старт» бібліотеки
});
