// Реєстр хуків (src/core/hooks.js): список обробників і одна реалізація.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('./helpers/sandbox.js');

test('реєстр: on/emit викликає всі обробники з аргументом у порядку додавання', () => {
    const { sb } = createSandbox({});
    const calls = [];
    sb.UpyHooks.on('projectSave', x => calls.push('a:' + x));
    sb.UpyHooks.on('projectSave', x => calls.push('b:' + x));
    sb.UpyHooks.emit('projectSave', 1);
    assert.deepEqual(calls, ['a:1', 'b:1']);
});

test('реєстр: emit без обробників нічого не робить', () => {
    const { sb } = createSandbox({});
    assert.doesNotThrow(() => sb.UpyHooks.emit('nobody', 5));
    assert.equal(sb.UpyHooks.has('nobody'), false);
});

test('реєстр: set/call — одна реалізація; без неї call повертає undefined', () => {
    const { sb } = createSandbox({});
    assert.equal(sb.UpyHooks.call('extraUploads'), undefined);
    sb.UpyHooks.set('extraUploads', (a, b) => a + b);
    assert.equal(sb.UpyHooks.call('extraUploads', 2, 3), 5);
    assert.equal(sb.UpyHooks.has('extraUploads'), true);
});

test('реєстр: пункти розширення використовують реєстр (без window.UPY_*_HOOKS)', () => {
    const fs = require('fs'), path = require('path');
    const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    for (const f of ['js/extensions/wifi-blocks.js', 'js/extensions/pico.js', 'src/core/workspace.js']) {
        assert.ok(!/window\.UPY_(PROJECT_SAVE|PROJECT_LOAD|EXTRA_UPLOADS|OPEN_PAGE)/.test(read(f)), f + ' ще має старі хуки');
    }
});
