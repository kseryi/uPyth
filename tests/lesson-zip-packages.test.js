// Уроки — ZIP-пакети: пакет читається, зображення зберігаються і підставляються в теорію як дані.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { loadPackageLibs } = require('../tools/build-lesson-zip.js');

const root = path.join(__dirname, '..');
const sb = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'lessons/catalog.js'), 'utf8'), sb);
const CAT = sb.window.LESSON_CATALOG;

test('каталог: усі уроки — пакети .zip, що існують у своїй папці категорії', () => {
    for (const l of CAT.lessons) {
        assert.match(l.file, /\.zip$/, l.id + ': файл має бути .zip');
        assert.ok(fs.existsSync(path.join(root, l.file)), l.id + ': немає ' + l.file);
    }
});

test('пакет уроку читається: манифест, блоки і теорія обома мовами', () => {
    const libs = loadPackageLibs();
    for (const l of CAT.lessons) {
        const pkg = libs.LessonPackage.read(new Uint8Array(fs.readFileSync(path.join(root, l.file))));
        assert.equal(pkg.id, l.id);
        assert.ok(pkg.lessonXml.includes('<xml'), l.id + ': немає блоків');
        assert.ok(pkg.theory.uk && pkg.theory.en, l.id + ': теорія не в обох мовах');
    }
});

test('зображення: пакет зберігає assets/, а теорія отримує їх як data URL', () => {
    const libs = loadPackageLibs();
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const bytes = libs.LessonPackage.build({
        id: 'img-test', titles: { uk: 'Тест' }, lessonXml: '<xml/>',
        theory: { uk: { format: 'md', body: 'Малюнок: ![кол](assets/circle.png)' } },
        assets: { 'assets/circle.png': png },
    });
    const back = libs.LessonPackage.read(bytes);
    assert.deepEqual(Array.from(back.assets['assets/circle.png']), Array.from(png));
    const resolved = libs.LessonPackage.resolveAssets(back.theory.uk.body, back.assets);
    assert.ok(resolved.includes('](data:image/png;base64,'), resolved);
    assert.ok(!resolved.includes('assets/circle.png'), 'посилання не замінено');
});

test('недозволене ім’я зображення відхиляється при збиранні', () => {
    const libs = loadPackageLibs();
    assert.throws(() => libs.LessonPackage.build({ id: 'x', titles: {}, lessonXml: '<xml/>', theory: {}, assets: { '../evil.png': new Uint8Array([1]) } }), /invalid asset name/);
});

test('завантаження уроку: .zip розпаковується в lessons.js (теорія і зображення в XML)', () => {
    const ls = fs.readFileSync(path.join(root, 'js/lessons.js'), 'utf8');
    assert.ok(ls.includes("if (/\\.zip$/i.test(path)) {"), 'гілки для .zip немає');
    assert.ok(ls.includes("window.LessonPackage.resolveAssets(pkg.theory[lang].body, pkg.assets)"));
});
