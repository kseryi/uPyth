// Відредагована назва уроку показується в заголовку панелі (не перезаписується назвою з каталогу).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/lesson-panel.js'), 'utf8');

test('заголовок: спершу назва з редагування, потім назва з каталогу', () => {
    assert.ok(src.includes('const edited = pickTitle(model);'));
    assert.ok(src.includes("titleEl.textContent = edited || (current.nameKey ? label(current.nameKey) : (current.title || current.id));"));
    assert.ok(!src.includes("if (!current.nameKey) titleEl.textContent = pickTitle(model) || current.title || current.id;"), 'стара умова лишилась');
});

test('збереження редактора записує назву в model.titles', () => {
    assert.ok(src.includes('if (title) model.titles[lang] = title;'));
});
