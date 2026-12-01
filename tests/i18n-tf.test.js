// tf(key, vars): підстановка змінних у переклад (languages.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'js/languages.js'), 'utf8');
const m = src.match(/window\.tf = function tf\([\s\S]*?\n\};/);
assert.ok(m, 'функцію tf не знайдено в languages.js');

function makeTf(dict) {
    const sb = { window: {}, t: k => (dict[k] !== undefined ? dict[k] : k) };
    vm.createContext(sb);
    vm.runInContext(m[0], sb);
    return sb.window.tf;
}

test('tf підставляє змінні у переклад', () => {
    const tf = makeTf({ open: 'Відкриваю {name}…' });
    assert.equal(tf('open', { name: 'main.py' }), 'Відкриваю main.py…');
});

test('tf: кілька змінних у різних місцях речення', () => {
    const tf = makeTf({ copy: 'Copying "{name}" to the board ({file})…' });
    assert.equal(tf('copy', { name: 'ssd1306', file: 'ssd1306.py' }), 'Copying "ssd1306" to the board (ssd1306.py)…');
});

test('tf: змінна, якої немає у vars, лишається плейсхолдером (видно при помилці)', () => {
    const tf = makeTf({ k: 'Hello {who}, {what}' });
    assert.equal(tf('k', { who: 'Ann' }), 'Hello Ann, {what}');
});

test('tf: відсутній ключ повертає сам ключ (як t())', () => {
    const tf = makeTf({});
    assert.equal(tf('missing_key', { a: 1 }), 'missing_key');
});
