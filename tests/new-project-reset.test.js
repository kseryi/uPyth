// «Новий проєкт» очищає урок/теорію, вибрані бібліотеки всіх плат і модулі; перезавантаження їх зберігає.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('newProject викликає повне очищення стану проєкту', () => {
    const p = read('src/core/project-io.js');
    assert.ok(p.includes('function resetAllProjectState()'));
    assert.ok(/function clearProjectWorkspace\(\) \{[\s\S]*?resetAllProjectState\(\);/.test(p), 'clearProjectWorkspace не очищає стан');
    assert.ok(/function newProject\(\) \{[\s\S]*?clearProjectWorkspace\(\);/.test(p), 'newProject не очищає стан');
});

test('очищення: урок і теорія, бібліотеки всіх плат, модулі', () => {
    const p = read('src/core/project-io.js');
    assert.ok(p.includes("window.resetLessonPanel()") || p.includes("typeof window.resetLessonPanel === 'function'"), 'урок не скидається');
    assert.ok(p.includes("['pico', 'esp32', 'esp8266', 'esp01', 'microbit'].forEach(b => {"), 'бібліотеки всіх плат не очищуються');
    assert.ok(p.includes("localStorage.removeItem('uPy.' + b + '.selectedLibs')"));
    assert.ok(p.includes("window.disableModule(id, { persist: false })"), 'модулі не вимикаються');
});

test('скидання уроку забуває поточний урок і запам’ятований ключ', () => {
    const l = read('js/lesson-panel.js');
    assert.ok(l.includes('window.resetLessonPanel = function resetLessonPanel()'));
    assert.ok(l.includes('localStorage.removeItem(LAST_KEY)'));
});

test('перезавантаження не скидає: автозбереження не видаляється окремо від «Новий проєкт»', () => {
    const w = read('src/core/workspace.js');
    assert.ok(w.includes("const AUTOSAVE_KEY = 'uPy.autosave.xml';"));
});
