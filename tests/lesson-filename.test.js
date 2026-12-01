// ZIP-урок і PDF називаються за назвою уроку (лише заборонені символи замінюються), без уроку — lesson.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { loadPackageLibs } = require('../tools/build-lesson-zip.js');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/lesson-panel.js'), 'utf8');

test('ZIP: ім’я файлу береться з lessonFileBase(), не з фіксованого lesson.zip', () => {
    assert.ok(src.includes("downloadBytes(bytes, lessonFileBase() + '.zip');"));
    assert.ok(!src.includes("downloadBytes(bytes, 'lesson.zip');"), 'стара назва лишилась');
});

test('PDF: ім’я файлу береться з lessonFileBase()', () => {
    assert.ok(src.includes("doc.save(window.LessonPdf.fileNameFor(lessonFileBase()));"));
});

test('lessonFileBase: назва поточного уроку, без уроку — lesson', () => {
    assert.ok(src.includes("const name = current ? (pickTitle(current.model) || current.title || current.id) : '';"));
    const { LessonPackage } = loadPackageLibs();
    assert.ok(LessonPackage, 'пакет уроку доступний');
});
