// Оновлення динамічних частин інтерфейсу при зміні мови (реєстр I18N_REFRESH).
const test = require('node:test');
const { readPicoSource } = require('./helpers/pico-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('реєстр оновлення існує і setLanguage викликає його після applyTranslations', () => {
    const src = read('js/languages.js');
    assert.match(src, /window\.registerI18nRefresh = function registerI18nRefresh\(key, fn\)/);
    const i = src.indexOf('function setLanguage(code)');
    const body = src.slice(i, src.indexOf('\n}', i));
    const a = body.indexOf('applyTranslations();'), r = body.indexOf('runI18nRefresh();');
    assert.ok(a !== -1 && r > a, 'runI18nRefresh має йти після applyTranslations');
});

test('панель Pico при зміні мови перемальовується і синхронізується зі станом підключення', () => {
    const src = readPicoSource();
    assert.match(src, /function renderPicoPanel\(container, cfg, force\)/);
    assert.match(src, /if \(!force && mounted && mounted\.dataset\.board === cfg\.id\) return;/);
    assert.match(src, /setStatusConnected\(picoSerial\.connected\);/);
    assert.match(src, /registerI18nRefresh\('pico-panel-' \+ cfg\.id/);
    assert.match(src, /render\(container, cfg, true, deps\)/);
});

test('вікно Flash ESP32 і вікно модулів реєструють оновлення', () => {
    assert.match(read('js/extensions/esp32.js'), /registerI18nRefresh\('esp32-drawer', refreshDrawerTexts\)/);
    assert.match(read('js/extensions.js'), /registerI18nRefresh\('modules-modal'/);
});

// Поведінка самого реєстру: витягуємо блок між маркерами і виконуємо
const block = read('js/languages.js').split('// === I18N_REFRESH BEGIN ===')[1].split('// === I18N_REFRESH END ===')[0];
function makeRegistry() {
    const sb = { console, Map };
    sb.window = {};                 // блок реєстру звертається до window.*
    vm.createContext(sb);
    vm.runInContext(block, sb);
    return sb;
}

test('реєстр: повторна реєстрація того самого ключа не дублює виклик', () => {
    const sb = makeRegistry();
    let calls = 0;
    sb.window.registerI18nRefresh('panel', () => calls++);
    sb.window.registerI18nRefresh('panel', () => calls++);
    sb.runI18nRefresh();
    assert.equal(calls, 1);
});

test('реєстр: помилка в одній функції не зупиняє інші', () => {
    const sb = makeRegistry();
    const seen = [];
    sb.window.registerI18nRefresh('bad', () => { throw new Error('boom'); });
    sb.window.registerI18nRefresh('good', () => seen.push('good'));
    sb.runI18nRefresh();
    assert.deepEqual(seen, ['good']);
});

test('реєстр: кілька різних компонентів виконуються всі', () => {
    const sb = makeRegistry();
    const seen = [];
    sb.window.registerI18nRefresh('a', () => seen.push('a'));
    sb.window.registerI18nRefresh('b', () => seen.push('b'));
    sb.runI18nRefresh();
    assert.deepEqual(seen.sort(), ['a', 'b']);
});
