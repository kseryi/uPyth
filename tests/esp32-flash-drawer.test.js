// Вікно прошивання ESP32: кроки, примітка, кнопка закриття ✕, стиль кнопки файлу, переклади.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const KEYS = ['esp32_step1', 'esp32_step2', 'esp32_step3', 'esp32_browser_note'];

test('нові тексти вікна прошивки є в uk і en', () => {
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        for (const k of KEYS) assert.ok(new RegExp('^    ' + k + ':', 'm').test(src), lang + ': ' + k);
    }
});

test('вікно має три кроки і примітку про браузер', () => {
    const js = read('js/extensions/esp32.js');
    for (const k of ['esp32_step1', 'esp32_step2', 'esp32_step3']) assert.ok(js.includes("'" + k + "'"), k);
    assert.ok(js.includes("el('ol', 'esp32-steps')"), 'кроки мають бути нумерованим списком');
    assert.ok(js.includes("t('esp32_browser_note')"), 'немає примітки про браузер');
});

test('кнопка закриття — ✕ у скругленому квадраті, назва залишається в title', () => {
    const js = read('js/extensions/esp32.js');
    assert.ok(js.includes("el('button', 'lp-btn esp32-close', '✕')"), 'кнопка закриття не ✕');
    assert.ok(js.includes("closeBtn.title = t('esp32_drawer_close')"), 'немає title для доступності');
    const css = read('style.css');
    assert.match(css, /\.esp32-drawer \.esp32-close \{[^}]*border-radius: 8px/);
});

test('кнопка вибору файлу стилізована як базові кнопки', () => {
    const css = read('style.css');
    assert.match(css, /input\[type=file\]::file-selector-button \{[^}]*background: var\(--muted\)/);
    assert.match(css, /input\[type=file\]::file-selector-button \{[^}]*border-radius: 6px/);
});

test('заголовок збільшено, ширина вікна не змінена', () => {
    const css = read('style.css');
    assert.match(css, /\.esp32-drawer-title \{ font-size: 20px/);
    assert.match(css, /\.esp32-drawer \{\s*position: fixed;[^}]*width: min\(380px, 92vw\)/);
});
