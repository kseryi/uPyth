// Урок-ZIP зберігає сторінку index.htm і style.css з редактора HTML (хук projectSave), як і «Save .xml».
const test = require('node:test');
const assert = require('node:assert/strict');
const { read } = require('./helpers/sandbox.js');

test('saveLessonZip викликає projectSave до видалення теорії', () => {
    const s = read('js/lesson-panel.js');
    const i = s.indexOf('function saveLessonZip');
    const body = s.slice(i, i + 1400);
    const emit = body.indexOf("UpyHooks.emit('projectSave', dom)");
    assert.ok(emit > 0, 'немає projectSave у saveLessonZip');
    assert.ok(emit < body.indexOf('LessonPackage.build'), 'projectSave має бути до build');
});
