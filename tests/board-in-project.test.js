// Плата зберігається в XML проєкту і в ZIP-уроці; при завантаженні плата вмикається до розбору блоків.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const { loadPackageLibs } = require('../tools/build-lesson-zip.js');

test('XML проєкту: плата записується тегом <board id="…"/> (addBoardToDom, saveProjectXml)', () => {
    const src = read('src/core/project-io.js');
    assert.ok(src.includes('function addBoardToDom(dom)'));
    assert.ok(src.includes("el.setAttribute('id', id);"));
    assert.ok(src.includes('addBoardToDom(dom);'), 'не викликається при збереженні');
});

test('завантаження: плата з XML вмикається до розбору (applyBoardFromXml) з вимкненим повторним розбором', () => {
    const src = read('src/core/project-io.js');
    assert.ok(src.includes('async function applyBoardFromXml(xmlText)'));
    assert.ok(src.includes('window.UPY_SUPPRESS_REPARSE = true;'));
    assert.ok(read('js/extensions.js').includes('!window.UPY_SUPPRESS_REPARSE'));
    // вмикання плати стоїть раніше за розбір модулів у обох місцях завантаження
    assert.ok(src.indexOf('await applyBoardFromXml(xmlText);') < src.indexOf('await window.ensureModulesForXmlText(xmlText);'));
    assert.ok(src.lastIndexOf('await applyBoardFromXml(xmlText);') > src.indexOf('async function loadProjectXmlText('), 'проєкт і урок завантажуються з однаковим порядком');
});

test('ZIP-урок: плата записується в маніфест і повертається при читанні', () => {
    const libs = loadPackageLibs();
    const bytes = libs.LessonPackage.build({ id: 'esp-lesson', titles: { uk: 'Тест' }, lessonXml: '<xml/>', theory: {}, board: 'esp01' });
    assert.equal(libs.LessonPackage.read(bytes).board, 'esp01');
});

test('ZIP-урок: невідома плата в маніфесті ігнорується (null), без плати — null', () => {
    const libs = loadPackageLibs();
    const bad = libs.LessonPackage.build({ id: 'x', titles: {}, lessonXml: '<xml/>', theory: {}, board: 'arduino' });
    assert.equal(libs.LessonPackage.read(bad).board, null);
    const none = libs.LessonPackage.build({ id: 'y', titles: {}, lessonXml: '<xml/>', theory: {} });
    assert.equal(libs.LessonPackage.read(none).board, null);
});

test('відкриття ZIP: плата з маніфесту додається в XML до завантаження', () => {
    const src = read('js/lesson-panel.js');
    assert.ok(src.includes("if (pkg.board && !doc.getElementsByTagName('board').length)"));
});
