// Ядро воркспейсу розбито на частини: усі файли є і підключаються в порядку, від якого залежить завантаження.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ORDER = ['src/core/workspace.js', 'src/core/py-parser.js', 'src/core/run-code.js', 'src/core/project-io.js', 'src/core/panels.js'];

test('частини ядра існують', () => {
    for (const f of ORDER) assert.ok(fs.existsSync(path.join(ROOT, f)), f);
});

test('index.htm підключає частини ядра по порядку, до ui.js', () => {
    const idx = fs.readFileSync(path.join(ROOT, 'index.htm'), 'utf8');
    const pos = ORDER.map(f => idx.indexOf('<script src="' + f + '">'));
    assert.ok(pos.every(p => p !== -1), 'не всі частини підключено');
    assert.deepEqual(pos, [...pos].sort((a, b) => a - b), 'порядок підключення');
    assert.ok(pos[pos.length - 1] < idx.indexOf('<script src="src/core/ui.js">'), 'ядро має бути до ui.js, який його використовує');
});

test('кожна частина ядра синтаксично коректна (виконується у пісочниці)', () => {
    const { createSandbox } = require('./helpers/sandbox.js');
    assert.doesNotThrow(() => createSandbox({}));
});

test('реєстр хуків (hooks.js) підключається раніше за будь-яке розширення', () => {
    const idx = fs.readFileSync(path.join(ROOT, 'index.htm'), 'utf8');
    const hooks = idx.indexOf('<script src="src/core/hooks.js">');
    assert.ok(hooks !== -1, 'hooks.js не підключено');
    assert.equal(idx.split('<script src="src/core/hooks.js">').length - 1, 1, 'hooks.js має підключатись один раз');
    const firstExt = idx.indexOf('<script src="js/extensions/');
    assert.ok(hooks < firstExt, 'hooks.js після розширень');
});
