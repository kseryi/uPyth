// Вбудований шрифт Liberation Sans: файл з даними, ліцензія OFL, тема блоків, SVG-експорт з вбудованим шрифтом.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('шрифт вбудовано як WOFF data-URL з правильною назвою сімейства', () => {
    const js = read('js/fonts/liberation-sans.js');
    assert.ok(js.includes("const FAMILY = 'UPY Liberation Sans';"), 'немає назви сімейства');
    assert.ok(js.includes("@font-face{font-family:'\" + FAMILY"), 'немає правила @font-face');
    const m = js.match(/data:font\/woff;base64,([A-Za-z0-9+/=]+)/);
    assert.ok(m, 'немає даних шрифту');
    const bytes = Buffer.from(m[1], 'base64');
    assert.equal(bytes.slice(0, 4).toString('ascii'), 'wOFF', 'не WOFF');
    assert.ok(bytes.length > 10000 && bytes.length < 200000, 'розмір шрифту поза очікуванням');
});

test('ліцензія SIL Open Font License додана разом зі шрифтом', () => {
    const lic = read('js/fonts/LICENSE-LiberationSans.txt');
    assert.ok(lic.includes('SIL') && lic.includes('OFL'), 'немає ліцензії OFL');
});

test('тема блоків використовує вбудований шрифт', () => {
    const ws = read('src/core/workspace.js');
    assert.match(ws, /fontStyle: \{ family: "'UPY Liberation Sans'/);
});

test('SVG-експорт містить вбудований шрифт', () => {
    const win = {};
    win.UPY_FONT_CSS = "@font-face{font-family:'UPY Liberation Sans';src:url(data:font/woff;base64,AAAA) format('woff');}";
    new Function('window', read('js/svg-export.js'))(win);
    const css = win.SvgExport.collectBlocklyCss({ styleSheets: [] });
    assert.ok(css.includes("@font-face{font-family:'UPY Liberation Sans'"), 'шрифт не потрапив в SVG');
});

test('шрифт підключено в index.htm раніше за робочу область', () => {
    const idx = read('index.htm');
    assert.ok(idx.indexOf('js/fonts/liberation-sans.js') !== -1 && idx.indexOf('js/fonts/liberation-sans.js') < idx.indexOf('src/core/workspace.js'), 'порядок підключення');
});

test('текст блоків перекрито правилом CSS з вбудованим шрифтом (Blockly не застосовує fontStyle теми)', () => {
    const css = read('style.css');
    const m = css.match(/\.blocklyText[^{]*\{\s*font-family:\s*'UPY Liberation Sans'[^}]*!important;?\s*\}/);
    assert.ok(m, 'немає правила для текстів блоків');
});
