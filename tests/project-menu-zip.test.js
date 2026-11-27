// Меню проєкту: пункти «Зберегти урок (ZIP)» і «Відкрити урок (ZIP)» є, підключені й перекладені.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('меню проєкту містить обидва пункти ZIP і поле вибору архіву', () => {
    const idx = read('index.htm');
    const menu = idx.slice(idx.indexOf('id="menuDropdown"'), idx.indexOf('<div class="header-actions">'));
    assert.ok(menu.includes('id="saveLessonZipBtn"'), 'немає пункту «Зберегти урок (ZIP)»');
    assert.ok(menu.includes('id="openLessonZipBtn"'), 'немає пункту «Відкрити урок (ZIP)»');
    assert.ok(menu.includes('id="openLessonZipInput"') && menu.includes('accept=".zip"'), 'немає поля вибору архіву');
});

test('пункти меню підключені в ui.js, функції експортовані з панелі уроків', () => {
    const ui = read('src/core/ui.js');
    assert.ok(ui.includes("getElementById('saveLessonZipBtn').addEventListener"), 'немає обробника збереження');
    assert.ok(ui.includes("getElementById('openLessonZipBtn').addEventListener"), 'немає обробника відкриття');
    const panel = read('js/lesson-panel.js');
    assert.ok(panel.includes('window.saveLessonZip = saveLessonZip;'), 'збереження не експортовано');
    assert.ok(panel.includes('window.openLessonZip = openLessonZip;'), 'відкриття не експортовано');
});

test('переклади пунктів меню є в uk і en', () => {
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        for (const k of ['btn_save_lesson_zip', 'btn_open_lesson_zip', 'title_save_lesson_zip', 'title_open_lesson_zip']) {
            assert.ok(new RegExp('^    ' + k + ':', 'm').test(src), lang + ': ' + k);
        }
    }
});
