// Координатні осі XY і центр полотна черепашки.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { axisGeometry } = require('../js/turtle-axes.js');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('центр полотна — середина ширини і висоти', () => {
    const g = axisGeometry(600, 400, 50);
    assert.equal(g.cx, 300);
    assert.equal(g.cy, 200);
    assert.deepEqual(g.xAxis, { x1: 0, y1: 200, x2: 600, y2: 200 });
    assert.deepEqual(g.yAxis, { x1: 300, y1: 0, x2: 300, y2: 400 });
});

test('позначки симетричні відносно центру (x і y)', () => {
    const g = axisGeometry(600, 400, 50);
    const xs = g.ticks.filter(t => t.axis === 'x').map(t => t.value).sort((a, b) => a - b);
    const ys = g.ticks.filter(t => t.axis === 'y').map(t => t.value).sort((a, b) => a - b);
    assert.deepEqual(xs, xs.map(v => -v).reverse());
    assert.deepEqual(ys, ys.map(v => -v).reverse());
});

test('значення позначок збігаються з координатами черепашки (Y вгору)', () => {
    const g = axisGeometry(600, 400, 50);
    const up = g.ticks.find(t => t.axis === 'y' && t.value === 50);
    assert.equal(up.py, 200 - 50);                 // вгору — менша координата пікселя
    const right = g.ticks.find(t => t.axis === 'x' && t.value === 100);
    assert.equal(right.px, 300 + 100);
});

test('позначки лежать тільки всередині полотна', () => {
    const g = axisGeometry(333, 221, 50);
    for (const t of g.ticks) {
        if (t.axis === 'x') assert.ok(t.px >= 0 && t.px <= 333, JSON.stringify(t));
        else assert.ok(t.py >= 0 && t.py <= 221, JSON.stringify(t));
    }
});

test('нульовий або від\'ємний розмір не ламає геометрію', () => {
    const g = axisGeometry(0, -5, 50);
    assert.deepEqual(g.ticks, []);
    assert.equal(g.cx, 0);
});

test('крок за замовчуванням 50 пікселів', () => {
    const g = axisGeometry(200, 200);
    assert.ok(g.ticks.some(t => t.axis === 'x' && t.value === 50));
});

test('кнопка XY стоїть у панелі запуску одразу після «Скинути» і спочатку схована', () => {
    const html = read('index.htm');
    const reset = html.indexOf('id="stopBtn"');
    const xy = html.indexOf('id="axesBtn"');
    const runbarEnd = html.indexOf('</div>', reset);
    assert.ok(reset !== -1 && xy > reset && xy < runbarEnd, 'XY має стояти одразу після Скинути в #runbar');
    const tag = html.slice(html.lastIndexOf('<button', xy), html.indexOf('>', xy) + 1);
    assert.match(tag, /\shidden[\s>]/, 'кнопка XY має бути схована за замовчуванням');
    assert.match(read('src/core/ui.js'), /function toggleAxes\(\)/);
    assert.match(read('src/core/ui.js'), /axesBtn'\)\.addEventListener\('click', toggleAxes\)/);
});

test('видимість XY прив\'язана до модуля Turtle (applyModuleUI → updateAxesButtonVisibility)', () => {
    const ext = read('js/extensions.js');
    assert.match(ext, /window\.updateAxesButtonVisibility\(\)/);
    const ui = read('src/core/ui.js');
    assert.match(ui, /UPY_EXTENSIONS_ENABLED\.turtle/);
    assert.match(ui, /btn\.hidden = !turtleOn/);
    assert.match(ui, /if \(!turtleOn\) overlay\.hidden = true/);
});

test('шар осей всередині canvasWrap і поза turtle-area (Skulpt очищає turtle-area)', () => {
    const html = read('index.htm');
    const wrapStart = html.indexOf('id="canvasWrap"');
    const overlay = html.indexOf('id="axesOverlay"');
    assert.ok(wrapStart !== -1 && overlay > wrapStart);
    assert.ok(!html.slice(html.indexOf('id="turtle-area"'), overlay).includes('axesOverlay'));
});

test('канвас черепашки центрується в контейнері (CSS)', () => {
    const css = read('style.css');
    assert.match(css, /#turtle-area canvas\s*\{[^}]*left:\s*50%[^}]*top:\s*50%[^}]*translate\(-50%,\s*-50%\)/);
});

test('переклади назви кнопки XY є в uk і en', () => {
    assert.match(read('js/locales/uk.js'), /title_axes:/);
    assert.match(read('js/locales/en.js'), /title_axes:/);
});

test('turtle-axes.js підключено до ui.js у index.htm', () => {
    const html = read('index.htm');
    assert.ok(html.indexOf('js/turtle-axes.js') !== -1);
    assert.ok(html.indexOf('js/turtle-axes.js') < html.indexOf('src/core/ui.js'));
});
