// Перевірка трьох патчів: імпорт network/urequests, вибір бібліотек при завантаженні (проєкт і урок), функції визначень.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('патч 1: network і urequests є у переліку імпорту', () => {
    assert.match(read('src/core/blocks-turtle.js'), /const IMPORT_MODULES = \[[^\]]*'network', 'urequests'(?:, '\w+')*\];/);
});

test('патч 2: проєкт і урок вмикають бібліотеки за import (ensureLibrariesForCode + syncLibraryCategories)', () => {
    const p = read('src/core/project-io.js');
    const project = p.slice(p.indexOf('async function loadProjectXmlText('), p.indexOf('function handleProjectFileUpload('));
    assert.ok(project.includes('await window.ensureLibrariesForCode(importLinesFromXml(xmlText))'), 'проєкт не вмикає бібліотеки');
    assert.ok(project.includes('syncLibraryCategories'), 'проєкт не оновлює категорії бібліотек');
    const lesson = p.slice(p.indexOf('async function loadLessonXmlCore'), p.indexOf('suppressAutoRefresh = true;', p.indexOf('async function loadLessonXmlCore')));
    assert.ok(lesson.includes('ensureLibrariesForCode(importLinesFromXml(xmlText))'), 'урок не вмикає бібліотеки');
    assert.ok(lesson.includes('syncLibraryCategories'), 'урок не оновлює категорії бібліотек');
});

test('патч 3: допоміжні функції визначень експортуються на window', () => {
    const src = read('src/core/blocks-turtle.js');
    for (const n of ['getDefinedFunctionNames', 'getFunctionParameters', 'findParentFunction']) {
        assert.ok(src.includes('window.' + n + ' = ' + n + ';'), n + ' не експортовано');
    }
});

test('функції, які викликає registerFunctionBlockWatcher, доступні з window (немає ReferenceError)', () => {
    const src = read('src/core/blocks-turtle.js');
    const start = src.indexOf('function registerFunctionBlockWatcher() {');
    const end = src.indexOf('\n}\n', start);
    const body = src.slice(start, end);
    const used = ['getDefinedFunctionNames', 'getFunctionParameters', 'findParentFunction'].filter(n => body.includes(n + '('));
    assert.ok(used.length > 0, 'watcher має викликати допоміжні функції');
    for (const n of used) assert.ok(src.includes('window.' + n + ' = ' + n + ';'), n + ' викликається з watcher, але не експортовано');
});
