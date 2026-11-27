// Збереження малюнка черепашки в PNG: пошук canvas, кнопка, переклади, порядок підключення.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const win = {};
new Function('window', read('js/turtle-png.js'))(win);
const TP = win.TurtlePng;

test('canvas малюнка черепашки знаходиться в #turtle-area', () => {
    const dom = new JSDOM('<!doctype html><body><div id="turtle-area"><canvas width="10" height="10"></canvas></div></body>');
    const c = TP.turtleCanvasOf(dom.window.document);
    assert.ok(c && c.tagName === 'CANVAS');
});

test('без малюнка повертає null (порожнє полотно не зберігається)', () => {
    const dom = new JSDOM('<!doctype html><body><div id="turtle-area"></div></body>');
    assert.equal(TP.turtleCanvasOf(dom.window.document), null);
    assert.equal(TP.turtleCanvasOf(new JSDOM('<!doctype html><body></body>').window.document), null);
});

test('ім’я файлу містить дату РРРР-ММ-ДД', () => {
    assert.equal(TP.fileStamp(new Date(2026, 10, 12)), '2026-11-12');
});

test('кнопка PNG є в розмітці поруч із полотном черепашки', () => {
    const idx = read('index.htm');
    assert.ok(idx.includes('id="pngSaveBtn"'), 'немає кнопки');
    assert.ok(idx.indexOf('js/turtle-png.js') !== -1, 'скрипт не підключено');
});

test('переклади кнопки PNG є в uk і en', () => {
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        for (const k of ['btn_save_png', 'title_save_png', 'turtle_png_empty']) {
            assert.ok(new RegExp('^    ' + k + ':', 'm').test(src), lang + ': ' + k);
        }
    }
});

test('осі: видимість шару осей визначається атрибутом hidden', () => {
    const shown = new JSDOM('<!doctype html><body><div id="axesOverlay"><svg id="axesSvg"></svg></div></body>').window.document;
    assert.equal(TP.axesVisible(shown), true);
    const hidden = new JSDOM('<!doctype html><body><div id="axesOverlay" hidden><svg id="axesSvg"></svg></div></body>').window.document;
    assert.equal(TP.axesVisible(hidden), false);
    assert.equal(TP.axesVisible(new JSDOM('<!doctype html><body></body>').window.document), false);
});

test('малюнок: усі canvas у #turtle-area збираються в порядку шарів', () => {
    const dom = new JSDOM('<!doctype html><body><div id="turtle-area"><canvas width="10" height="10"></canvas><canvas width="10" height="10"></canvas></div></body>');
    assert.equal(TP.turtleCanvasesOf(dom.window.document).length, 2);
    assert.equal(TP.turtleCanvasesOf(new JSDOM('<!doctype html><body></body>').window.document).length, 0);
});

test('осі: стилі ліній переносяться в атрибути копії (CSS у зображенні не працює)', () => {
    const dom = new JSDOM('<!doctype html><body><svg id="s"><line style="stroke: #123456; stroke-width: 2px"></line></svg></body>');
    const live = dom.window.document.getElementById('s');
    const clone = live.cloneNode(true);
    TP.inlineSvgStyles(live, clone, dom.window);
    assert.ok(clone.querySelector('line').getAttribute('stroke').includes('#123456') || clone.querySelector('line').getAttribute('stroke') === 'rgb(18, 52, 86)', 'колір лінії не перенесено');
});

test('кнопка PNG видима для Turtle і Tkinter, а не для інших модулів', () => {
    assert.equal(TP.pngAvailable({ turtle: true }), true);
    assert.equal(TP.pngAvailable({ tkinter: true }), true);
    assert.equal(TP.pngAvailable({ turtle: false, tkinter: false, pico: true }), false);
    assert.equal(TP.pngAvailable(undefined), false);
});

test('ui.js керує видимістю кнопки PNG разом з XY; кнопка спочатку прихована', () => {
    const ui = read('src/core/ui.js');
    assert.ok(ui.includes("pngBtn.hidden = !(enAll.turtle || enAll.tkinter)"), 'видимість PNG не керується');
    assert.ok(read('index.htm').includes('id="pngSaveBtn" hidden'), 'кнопка має бути прихована спочатку');
});

test('повноекранний режим: кнопка PNG дзеркалить оригінальну (як XY), приховано спочатку', () => {
    const idx = read('index.htm');
    assert.ok(idx.includes('id="fsPngBtn"') && /id="fsPngBtn"[^>]*hidden/.test(idx), 'немає прихованої кнопки в повноекранному режимі');
    assert.ok(read('src/core/ui.js').includes("['fsPngBtn', 'pngSaveBtn']"), 'кнопка не дзеркалиться з оригіналом');
});

test('розмір файлу відповідає видимому вікну (маленьке або повноекранне)', () => {
    assert.deepEqual(TP.frameSize(400, 300, 2), { w: 800, h: 600 });
    assert.deepEqual(TP.frameSize(1920, 1080, 2), { w: 3840, h: 2160 });
    assert.ok(TP.outputScale({ devicePixelRatio: 1 }) >= 2);
    assert.equal(TP.outputScale({ devicePixelRatio: 3 }), 3);
});

test('шар черепашки розміщується в тому самому місці і розмірі, що й на екрані', () => {
    const base = { left: 100, top: 50, width: 400, height: 300 };
    const canvasRect = { left: 110, top: 60, width: 200, height: 100 };
    assert.deepEqual(TP.placement(canvasRect, base, 2), { x: 20, y: 20, w: 400, h: 200 });
});
