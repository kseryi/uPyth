// Журнал консолі: позначка плати береться з активної плати, а не жорстко «Pico».
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const src = read('js/extensions/pico-board-panel.js');

function loadPanelHelpers(win) {
    const end = src.indexOf('/* global');
    const tfStub = (key, vars) => key + '|' + JSON.stringify(vars);
    return new Function('window', 'tf', src.slice(0, end) + '; return { boardLogName, tfb: window.tfb };')(win, tfStub);
}

test('жодної жорсткої позначки [Pico] у локалях і панелі плати', () => {
    assert.ok(!/\[Pico\]/.test(src), 'у панелі лишилась позначка [Pico]');
    for (const lang of ['uk', 'en']) {
        const loc = read('js/locales/' + lang + '.js');
        assert.ok(!/\[Pico\]|\[Pico /.test(loc), 'у локалі ' + lang + ' лишилась позначка [Pico]');
        assert.match(loc, /pico_log_upload: '\\n\[\{board\}\]/);
        assert.match(loc, /err_pico_prefix: '\[\{board\}/);
    }
});

test('boardLogName: назва активної плати (Pico, Pico W, ESP32, ESP8266, ESP-01)', () => {
    const name = enabled => loadPanelHelpers({ UPY_EXTENSIONS_ENABLED: enabled }).boardLogName();
    assert.equal(name({ pico: true }), 'Pico');
    assert.equal(name({ esp32: true }), 'ESP32');
    assert.equal(name({ esp8266: true }), 'ESP8266');
    assert.equal(name({ esp01: true }), 'ESP-01');
    assert.equal(loadPanelHelpers({ UPY_EXTENSIONS_ENABLED: { pico: true }, PICO_VARIANT: { variant: 'picow' } }).boardLogName(), 'Pico W');
});

test('tfb підставляє {board}', () => {
    const h = loadPanelHelpers({ UPY_EXTENSIONS_ENABLED: { esp32: true } });
    assert.match(h.tfb('k', { a: 1 }), /"board":"ESP32"/);
});

test('повідомлення про плату пишуть мітку активної плати, а не «Pico» з os.uname', () => {
    assert.ok(src.includes("'\\n[' + boardLogName() + '] ' + t('pico_variant_detected')"));
    assert.ok(!src.includes('PICO_VARIANT.tag'));
});
