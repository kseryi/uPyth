// Зміна MCU-плати перебудовує полотно з коду панелі (після запуску), примусовий розбір, без перезапису під час старту.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('applyCodeToBlocks має параметр force; примусовий розбір обходить пропуск і інкремент', () => {
    const p = read('src/core/py-parser.js');
    assert.ok(p.includes('function applyCodeToBlocks(code, force) {'));
    assert.ok(p.includes('if (!force && !modulesChanged && blocksCode === code) {'));
    assert.ok(p.includes('done = (force || modulesChanged) ? false : syncIncremental(workspace, code);'));
});

test('window.reparseCode розбирає поточний код з панелі примусово', () => {
    const p = read('src/core/py-parser.js');
    assert.ok(p.includes('window.reparseCode = function reparseCode()'));
    assert.ok(p.includes("return applyCodeToBlocks(el.value, true);"));
});

test('зміна MCU-плати викликає повторний розбір лише після запуску', () => {
    const x = read('js/extensions.js');
    assert.ok(x.includes("if (MCU_MODULES.indexOf(id) !== -1 && window.UPY_STARTUP_DONE && !window.UPY_SUPPRESS_REPARSE && typeof window.reparseCode === 'function') window.reparseCode();"));
    assert.ok(read('src/core/ui.js').includes('window.UPY_STARTUP_DONE = true;'));
});
