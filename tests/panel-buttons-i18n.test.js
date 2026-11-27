// Кнопки «Сховати/Показати» панелей: підписи з перекладів, без жорсткої англійської в ui.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('ui.js не містить жорстких англійських підписів кнопок панелей', () => {
    const ui = read('src/core/ui.js');
    assert.ok(!/'[^']*\b(Show|Hide) (Blocks|Code|Output)'/.test(ui));
    assert.match(ui, /registerI18nRefresh\('panel-buttons'/);
});

test('є переклади «Сховати/Показати» для блоків, коду і виводу (uk, en)', () => {
    for (const lang of ['uk', 'en']) {
        const loc = read('js/locales/' + lang + '.js');
        for (const k of ['blocks', 'code', 'output']) {
            for (const a of ['show', 'hide']) assert.match(loc, new RegExp('^\\s{4}btn_' + a + '_' + k + ':', 'm'), lang + ' btn_' + a + '_' + k);
        }
    }
});
