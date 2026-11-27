// Спливаюче повідомлення: бібліотека з import не підтримується вибраною платою.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ext = read('js/extensions.js');

test('функція спливаючого повідомлення створює елемент з класом code-toast і зникає сама', () => {
    assert.ok(ext.includes('function showCodeToast(message)'));
    assert.ok(ext.includes("toast.className = 'code-toast';"));
    assert.ok(ext.includes("setTimeout(() => toast.remove(), 8000);"));
});

test('повідомлення показується лише для бібліотек, які не підтримують плату', () => {
    assert.ok(ext.includes('const unsupported = wanted.filter(id => boardsOf(id).length > 0 && boardsOf(id).indexOf(board) === -1);'));
    assert.ok(ext.includes("showCodeToast(tf('lib_unsupported_for_board', {"));
});

test('стиль спливаючого повідомлення є в style.css', () => {
    assert.match(read('style.css'), /\.code-toast \{[^}]*position: fixed;[^}]*#fde68a/);
});

test('переклад з підстановками {lib} і {board} в uk і en', () => {
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        const m = src.match(/^\s{4}lib_unsupported_for_board: '([^']*)'/m);
        assert.ok(m, lang + ': немає ключа');
        assert.ok(m[1].includes('{lib}') && m[1].includes('{board}'), lang + ': немає підстановок');
    }
});
