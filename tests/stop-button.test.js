// Кнопка «🛑 Зупинити» і відсутність лімітів часу виконання.
// Структурні перевірки: DOM-тестів у проєкті немає, тому перевіряємо розмітку,
// прив'язки і налаштування Skulpt у вихідному коді.
const test = require('node:test');
const { readWorkspaceSource } = require('./helpers/workspace-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('кнопка Зупинити стоїть між Запустити і Скинути', () => {
    const html = read('index.htm');
    const run = html.indexOf('id="runBtn"');
    const stop = html.indexOf('id="stopRunBtn"');
    const reset = html.indexOf('id="stopBtn"');
    assert.ok(run !== -1 && stop !== -1 && reset !== -1, 'кнопку не знайдено');
    assert.ok(run < stop && stop < reset, 'порядок має бути Запустити → Зупинити → Скинути');
});

test('кнопка Зупинити має червоний стиль і підписи в локалях', () => {
    assert.match(read('style.css'), /\.stop-run-btn\s*\{[^}]*#ef4444/);
    for (const lang of ['uk', 'en']) {
        const dict = read('js/locales/' + lang + '.js');
        assert.match(dict, /btn_stop:/, lang);
        assert.match(dict, /title_stop:/, lang);
        assert.match(dict, /status_stopped:/, lang);
    }
});

test('ui.js прив\'язує кнопку до stopRun', () => {
    assert.match(read('src/core/ui.js'), /getElementById\('stopRunBtn'\)\.addEventListener\('click', stopRun\)/);
});

test('ліміт часу виконання вимкнено: немає скінченного execLimit у налаштуваннях', () => {
    const ws = readWorkspaceSource();
    assert.ok(!/execLimit:\s*\d/.test(ws), 'у workspace.js ще є числовий execLimit');
    assert.ok(!/executionLimitFor|timeoutHint|EXEC_LIMIT_/.test(ws), 'залишились функції ліміту');
    assert.match(ws, /execLimit:\s*Infinity/);
    const tk = read('js/extensions/tkinter.js');
    assert.ok(!/execLimit:\s*\d/.test(tk), 'у tkinter.js ще є числовий execLimit');
});

test('зупинка: прапорець, ліміт 0 і обробник призупинень', () => {
    const ws = readWorkspaceSource();
    assert.match(ws, /function stopRun\(\)/);
    assert.match(ws, /stopRequested = true/);
    assert.match(ws, /Sk\.execLimit = 0/);
    assert.match(ws, /SKULPT_STOP_HANDLERS/);
    assert.match(ws, /STOPPED_BY_USER/);
});

test('зупинка не показується як помилка програми', () => {
    const ws = readWorkspaceSource();
    // у блоці catch зупинка має вийти раніше за вивід [Execution Error]
    const catchIdx = ws.indexOf('if (stopRequested) {');
    const errIdx = ws.indexOf("outf('\\n[Execution Error] '");
    assert.ok(catchIdx !== -1 && errIdx !== -1 && catchIdx < errIdx);
});
