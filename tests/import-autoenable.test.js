// Автоматичне вмикання бібліотек за import у вставленому коді: стандарт Pico, плата, підтримка плати.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ext = read('js/extensions.js');

// Витягуємо розбір імпортів з файлу і виконуємо в ізольованому контексті (з каталогом бібліотек)
const win = {};
new Function('window', read('js/extensions/pico-catalog.js'))(win);
const start = ext.indexOf('let _importModuleMap');
const end = ext.indexOf('\n}\n', ext.indexOf('function librariesFromImports(code) {')) + 3;
const IMPORT_LIBRARY_MAP_SRC = ext.slice(ext.indexOf('const IMPORT_LIBRARY_MAP'), ext.indexOf(';', ext.indexOf('const IMPORT_LIBRARY_MAP')) + 1);
const fn = new Function('window', IMPORT_LIBRARY_MAP_SRC + '\n' + ext.slice(start, end) + '\nreturn librariesFromImports;')(win);

test('import ssd1306 і import dht → бібліотеки ssd1306 і dht', () => {
    const ids = fn('import machine\nimport ssd1306\nimport dht\n');
    assert.ok(ids.includes('ssd1306') && ids.includes('dht'), ids.join(','));
    assert.ok(!ids.includes('i2c'), 'import machine не має вмикати I2C');
});

test('from machine import Pin, SoftI2C → бібліотека I2C', () => {
    assert.ok(fn('from machine import Pin, SoftI2C\n').includes('i2c'));
});

test('код без імпортів бібліотек → порожній список (нічого не вмикаємо)', () => {
    assert.deepEqual(fn('x = 1\nprint(x)\n'), []);
});

test('порядок: вмикання бібліотек з import відбувається до формування XML', () => {
    const p = read('src/core/py-parser.js');
    const iLib = p.indexOf('await window.ensureLibrariesForCode(code);');
    const iMod = p.indexOf('const modulesBefore');
    assert.ok(iLib !== -1 && iMod > iLib, 'бібліотеки мають вмикатися раніше модулів');
});

test('вибір бібліотек фільтрує за плату і враховує залежності', () => {
    const pico = read('js/extensions/pico.js');
    assert.ok(pico.includes('window.selectLibrariesForCode = async function selectLibrariesForCode(ids, board)'));
    assert.ok(pico.includes('withDependencies(ids.filter(id => libBoards(id).includes(board)))'), 'немає фільтра за платою');
});

test('стандарт — Raspberry Pi Pico, якщо плата не вибрана', () => {
    assert.ok(ext.includes("if (!board) { if (window.enableModule) await window.enableModule('pico'); board = 'pico'; }"));
});

test('орієнтир — import: бібліотеки з каталогу за іменем файлу (stepper, bmp280, st7789py, umqtt.simple, servo)', () => {
    const ids = fn('import stepper\nimport bmp280\nimport st7789py\nfrom umqtt.simple import MQTTClient\nimport servo\n');
    for (const id of ['stepper', 'bmp280', 'st7789', 'umqtt_simple', 'servo']) assert.ok(ids.includes(id), id + ': ' + ids.join(','));
});

test('machine.I2C(...) без окремого імпорту → I2C', () => {
    assert.ok(fn('import machine\ni2c = machine.I2C(0, sda=machine.Pin(0), scl=machine.Pin(1))\n').includes('i2c'));
    assert.ok(fn('import machine\ni2c = machine.SoftI2C(scl=machine.Pin(5), sda=machine.Pin(4))\n').includes('i2c'));
});

test('syncLibrariesToDevice бере лише бібліотеки з import у коді (вибрані плитки без import не завантажуються)', () => {
    const pico = read('js/extensions/pico.js');
    const i = pico.indexOf('async function syncLibrariesToDevice');
    const body = pico.slice(i, i + 1500);
    const j = pico.indexOf('function libraryIdsForCode');
    const sel = pico.slice(j, j + 600);
    assert.ok(sel.includes('librariesFromImports(code)') && sel.includes('withDependencies(moduleLibsUsedInCode(code).concat(imported))') && body.includes('libraryIdsForCode(code)') && !body.includes('getSelectedLibraryIds'),
        'на плату — лише імпортовані бібліотеки, без вибраних плиток');
});
