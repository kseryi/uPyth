'use strict';
// Відновлення збереженого проєкту не повинно задвоювати блоки, якщо браузер уже відновив текст у полі коду
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

test('restoreAutoSavedWorkspace очищає полотно перед завантаженням проєкту', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'core', 'workspace.js'), 'utf8');
    const fn = src.slice(src.indexOf('async function restoreAutoSavedWorkspace'));
    assert.ok(fn.indexOf('workspace.clear()') > 0 && fn.indexOf('workspace.clear()') < fn.indexOf('domToWorkspace'));
});
test('поле коду не відновлюється браузером саме (autocomplete=off)', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.htm'), 'utf8');
    assert.match(html, /<textarea id="code"[^>]*autocomplete="off"/);
});

test('клітинка світлодіода micro:bit перемальовується при зміні значення', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'extensions', 'microbit.js'), 'utf8');
    const i = src.indexOf('class MbLedCell');
    assert.ok(i > 0 && /doValueUpdate_\(newValue\)[\s\S]{0,120}paintLed_\(\)/.test(src.slice(i, i + 1800)));
});
