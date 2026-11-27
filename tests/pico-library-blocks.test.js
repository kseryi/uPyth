// Блоки бібліотек Pico/ESP32 винесено в pico-library-blocks.js з явними залежностями (deps).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const blocks = read('js/extensions/pico-library-blocks.js');
const pico = read('js/extensions/pico.js');
const index = read('index.htm');

test('pico-library-blocks.js експортує defineLibraryBlocks і toggleLibraryBlocks', () => {
    assert.ok(blocks.includes('root.PicoLibBlocks = { defineLibraryBlocks, toggleLibraryBlocks: toggle };'));
    assert.ok(blocks.includes('function defineLibraryBlocks(deps) {'));
    assert.ok(blocks.includes('function toggle(libId, enabled, deps) {'));
});

test('залежності передаються явно: без звернень до замикання pico.js', () => {
    assert.ok(blocks.includes('const { PY, valueToCode, escapeXml, ident, LIB_MODULES } = deps;'));
    assert.ok(blocks.includes('const { LIB_MODULES } = deps;'));
});

test('pico.js має обгортки з явними залежностями, а виклик при запуску збережено', () => {
    assert.ok(pico.includes('function libDeps() { return { PY, valueToCode, escapeXml, ident, LIB_MODULES }; }'));
    assert.ok(pico.includes('function defineLibraryBlocks() { return window.PicoLibBlocks.defineLibraryBlocks(libDeps()); }'));
    assert.ok(pico.includes('function toggleLibraryBlocks(libId, enabled) { return window.PicoLibBlocks.toggleLibraryBlocks(libId, enabled, libDeps()); }'));
    assert.ok(/^\s*defineLibraryBlocks\(\);/m.test(pico), 'виклик defineLibraryBlocks() при запуску зник');
});

test('index.htm підключає pico-library-blocks.js до extensions.js', () => {
    const iBlocks = index.indexOf('js/extensions/pico-library-blocks.js');
    const iExt = index.indexOf('<script src="js/extensions.js">');
    assert.ok(iBlocks !== -1 && iExt !== -1 && iBlocks < iExt, 'порядок підключення');
});
