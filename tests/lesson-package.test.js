// Архів уроку (ZIP): роундтрип блоків і теорії обома мовами, відхилення неправильних архівів, інтеграція в панель.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const win = {};
new Function('window', read('js/zip-lite.js'))(win);
new Function('window', read('js/lesson-package.js'))(win);
const LP = win.LessonPackage;
const ZL = win.ZipLite;

const LESSON_XML = '<xml><lesson id="01-output"><title lang="uk">Вивід</title></lesson><block type="text_print"></block></xml>';

test('роундтрип: блоки, назви і теорія uk та en', () => {
    const bytes = LP.build({
        id: '01-output', titles: { uk: 'Вивід', en: 'Output' }, lessonXml: LESSON_XML,
        theory: { uk: { format: 'md', body: '# Вивід\nТекст з «лапками» і <тегами>' }, en: { format: 'md', body: '# Output\nText' } },
    });
    const back = LP.read(bytes);
    assert.equal(back.id, '01-output');
    assert.equal(back.titles.uk, 'Вивід');
    assert.equal(back.lessonXml, LESSON_XML);
    assert.equal(back.theory.uk.body, '# Вивід\nТекст з «лапками» і <тегами>');
    assert.equal(back.theory.en.body, '# Output\nText');
    assert.equal(back.theory.en.format, 'md');
});

test('архів без теорії теж працює', () => {
    const back = LP.read(LP.build({ id: 'x1', titles: {}, lessonXml: LESSON_XML, theory: {} }));
    assert.deepEqual(back.theory, {});
});

test('відхиляє невірний id, мову і порожній lesson.xml при збиранні', () => {
    assert.throws(() => LP.build({ id: '../evil', lessonXml: LESSON_XML, theory: {} }), /invalid id/);
    assert.throws(() => LP.build({ id: 'ok', lessonXml: '', theory: {} }), /missing lesson.xml/);
    assert.throws(() => LP.build({ id: 'ok', lessonXml: LESSON_XML, theory: { ukr: { format: 'md', body: 'x' } } }), /invalid language/);
});

test('відхиляє архів чужого формату і невідому версію', () => {
    const enc = new TextEncoder();
    const bad = (manifest) => ZL.build([
        { name: 'manifest.json', data: enc.encode(JSON.stringify(manifest)) },
        { name: 'lesson.xml', data: enc.encode(LESSON_XML) },
    ]);
    assert.throws(() => LP.read(bad({ format: 'other', version: 1, id: 'a', theoryLangs: [] })), /not a uPyth lesson/);
    assert.throws(() => LP.read(bad({ format: 'uPyth-lesson', version: 99, id: 'a', theoryLangs: [] })), /unsupported version/);
});

test('відхиляє архів, де немає файлу теорії, перелічені в manifest', () => {
    const enc = new TextEncoder();
    const bytes = ZL.build([
        { name: 'manifest.json', data: enc.encode(JSON.stringify({ format: 'uPyth-lesson', version: 1, id: 'a', theoryLangs: ['uk'] })) },
        { name: 'lesson.xml', data: enc.encode(LESSON_XML) },
    ]);
    assert.throws(() => LP.read(bytes), /missing theory\/uk.md/);
});

test('відхиляє архів без manifest.json або lesson.xml', () => {
    const enc = new TextEncoder();
    assert.throws(() => LP.read(ZL.build([{ name: 'lesson.xml', data: enc.encode(LESSON_XML) }])), /no manifest.json/);
    assert.throws(() => LP.read(ZL.build([{ name: 'manifest.json', data: enc.encode('{}') }])), /no lesson.xml/);
});

test('панель уроків: кнопки ZIP, відкриття через звичайний шлях проєкту, файли підключені', () => {
    const panel = read('js/lesson-panel.js');
    assert.ok(!panel.includes("label('lp_zip_save')") && !panel.includes("label('lp_zip_open')"), 'кнопки ZIP мають бути в меню, а не в панелі уроків');
    assert.ok(panel.includes('handleProjectFileUpload({ target: { files: [xmlFile] } })'), 'відкриття не йде через проєкт');
    assert.ok(panel.includes('LessonPackage.build') && panel.includes('LessonPackage.read'), 'немає використання формату');
    const idx = read('index.htm');
    const iZip = idx.indexOf('js/zip-lite.js'), iPkg = idx.indexOf('js/lesson-package.js'), iPanel = idx.indexOf('js/lesson-panel.js');
    assert.ok(iZip !== -1 && iZip < iPkg && iPkg < iPanel, 'порядок підключення архіву і панелі');
});
