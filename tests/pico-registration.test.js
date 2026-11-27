// Реєстрація модуля Pico виконується без помилок (ловить ReferenceError у публікації PicoCtx).
// Раніше публікація містила ім'я, оголошене всередині definePicoCoreBlocks, і модуль не реєструвався.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const { createSandbox, read } = require('./helpers/sandbox.js');

test('pico.js реєструється без помилок у пісочниці; PicoCtx опубліковано', () => {
    const { sb } = createSandbox({ enabled: { pico: true }, locale: true, registerAs: 'pico' });
    ['js/extensions/pico-catalog.js', 'js/extensions/pico-serial.js', 'js/extensions/pico-library-blocks.js', 'js/extensions/pico-board-panel.js']
        .forEach(f => vm.runInContext(read(f), sb, { filename: f }));
    assert.doesNotThrow(() => vm.runInContext(read('js/extensions/pico.js'), sb, { filename: 'pico.js' }));
    assert.ok(sb.PicoCtx, 'PicoCtx не опубліковано');
    assert.equal(typeof sb.PicoCtx.defineLibraryBlocks, 'function');
    assert.equal(typeof sb.PicoPanelLib.render, 'function', 'панель не зареєстрована');
});
