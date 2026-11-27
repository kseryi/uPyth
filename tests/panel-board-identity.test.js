// Панелі Pico і ESP32 діляться контейнером picoArea: кожна панель оновлюється лише для своєї плати.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'js/extensions/pico-board-panel.js'), 'utf8');

test('кореневий елемент панелі позначено id плати', () => {
    assert.ok(src.includes('<div class="pico-panel" data-board="${cfg.id}">'), 'немає data-board');
});

test('ранній вихід враховує плату: чужа панель у контейнері не блокує малювання', () => {
    assert.ok(src.includes('if (!force && mounted && mounted.dataset.board === cfg.id) return;'), 'ранній вихід не перевіряє плату');
});

test('оновлення при зміні мови перемальовує лише панель своєї плати', () => {
    assert.ok(src.includes("if (!root || root.dataset.board !== cfg.id) return;"), 'оновлення не перевіряє плату');
});
