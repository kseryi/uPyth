// Автоматичне вмикання бібліотек за import у вставленому коді: стандарт Pico, плата, підтримка плати.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ext = read('js/extensions.js');

// Витягуємо функцію librariesFromImports з файлу і виконуємо її в ізольованому контексті
const start = ext.indexOf('function librariesFromImports(code) {');
const end = ext.indexOf('\n}\n', start) + 3;
const librariesFromImports = new Function(ext.slice(start, end).replace('function librariesFromImports', 'return function librariesFromImports').replace(/\n}\n$/, '\n};') + '')
    ;
const IMPORT_LIBRARY_MAP_SRC = ext.slice(ext.indexOf('const IMPORT_LIBRARY_MAP'), ext.indexOf(';', ext.indexOf('const IMPORT_LIBRARY_MAP')) + 1);
const fn = new Function(IMPORT_LIBRARY_MAP_SRC + '\n' + ext.slice(start, end) + '\nreturn librariesFromImports;')();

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
