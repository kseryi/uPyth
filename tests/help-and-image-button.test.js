// Довідка (?) і кнопка зображення плати: ключі є в обох мовах, текст кнопки перейменовано.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const KEYS = ['help_p1', 'help_li1', 'help_li2', 'help_li3', 'help_li4', 'help_p2', 'pico_board_toggle'];

test('ключі довідки і кнопки є в uk і en', () => {
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        for (const k of KEYS) assert.ok(new RegExp('^    ' + k + ':', 'm').test(src), lang + ': ' + k);
    }
});

test('index.htm посилається лише на існуючі ключі довідки', () => {
    const idx = read('index.htm');
    const uk = read('js/locales/uk.js');
    for (const m of idx.matchAll(/data-i18n="(help_[a-z0-9]+)"/g)) {
        assert.ok(new RegExp('^    ' + m[1] + ':', 'm').test(uk), 'немає ключа: ' + m[1]);
    }
    assert.ok(idx.includes('class="help-list"'), 'немає списку довідки');
});

test('кнопка зображення плати: uk «Показати зображення», en «Show image»', () => {
    assert.match(read('js/locales/uk.js'), /pico_board_toggle: 'Показати зображення'/);
    assert.match(read('js/locales/en.js'), /pico_board_toggle: 'Show image'/);
});

test('вікно модулів: ширина до HD (1280 px), а не 720', () => {
    const css = read('style.css');
    assert.match(css, /\.big-modal-box \{[^}]*width: min\(1280px, 96vw\)/);
});

test('аудит блоків задокументовано у docs/BLOCK_AUDIT.md з групами і пріоритетами', () => {
    const doc = read('docs/BLOCK_AUDIT.md');
    for (const g of ['Група A', 'Група B', 'Група C', 'Група D']) assert.ok(doc.includes(g), g);
});
