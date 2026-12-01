// Вікно черепашки / tkinter / Pico: видимість, розмітка і висота консолі.
const test = require('node:test');
const { readPicoSource } = require('./helpers/pico-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

// Видимість: витягуємо функцію з ui.js і запускаємо з фейковим DOM
function loadVisibility(enabled, providers, picoHidden) {
    const src = read('src/core/ui.js');
    const start = src.indexOf('function refreshCanvasWindowVisibility()');
    const end = src.indexOf('\n}\n', start) + 3;
    assert.ok(start !== -1 && end > start, 'функцію не знайдено');
    const els = {
        canvasWrap: { hidden: true },
        picoArea: { hidden: picoHidden !== undefined ? picoHidden : true },
        consoleSplitter: { hidden: false },
    };
    const panel = { classList: { _on: new Set(), toggle(c, on) { on ? this._on.add(c) : this._on.delete(c); } } };
    const sandbox = {
        window: { UPY_EXTENSIONS_ENABLED: enabled, UPY_PANEL_PROVIDERS: providers || {} },
        document: {
            getElementById: id => els[id] || null,
            querySelector: sel => (sel === '.panel[data-panel="output"]' ? panel : null),
        },
    };
    vm.runInNewContext(src.slice(start, end) + '\nthis.refresh = refreshCanvasWindowVisibility;', sandbox);
    sandbox.refresh();
    return {
        canvasHidden: els.canvasWrap.hidden,
        noTopArea: panel.classList._on.has('no-canvas-window'),
        splitterHidden: els.consoleSplitter.hidden,
    };
}

test('без модулів: немає вікна і верхньої частини, консоль на всю панель, роздільника немає', () => {
    assert.deepEqual(loadVisibility({}), { canvasHidden: true, noTopArea: true, splitterHidden: true });
});

test('модуль Turtle: вікно видно, є роздільник над консоллю', () => {
    assert.deepEqual(loadVisibility({ turtle: true }), { canvasHidden: false, noTopArea: false, splitterHidden: false });
});

test('модуль Tkinter: вікно видно (tkinter малює в тій самій області)', () => {
    assert.deepEqual(loadVisibility({ tkinter: true }), { canvasHidden: false, noTopArea: false, splitterHidden: false });
});

test('Pico: вікна черепашки немає, але є верхня частина (панель Pico) і роздільник', () => {
    assert.deepEqual(loadVisibility({ pico: true }, { pico: {} }, false), { canvasHidden: true, noTopArea: false, splitterHidden: false });
});

test('розмітка: вікно за замовчуванням приховане і без ручок розміру', () => {
    const html = read('index.htm');
    const wrap = html.slice(html.indexOf('<div class="canvasWrap"'), html.indexOf('<pre id="output"'));
    assert.ok(/<div class="canvasWrap" id="canvasWrap" hidden>/.test(wrap));
    assert.equal((wrap.match(/cw-resize/g) || []).length, 0, 'ручок розміру на вікні бути не має');
});

test('ширина вікна черепашки — вся права панель: на вікні немає власного розміру', () => {
    const ui = read('src/core/ui.js');
    assert.ok(!/canvasWrap\.style\.(width|height)/.test(ui));
    assert.ok(!/applyCanvasWindowSize/.test(ui));
});

test('між верхньою частиною і консоллю є один роздільник висоти над #output', () => {
    const html = read('index.htm');
    const split = html.indexOf('id="consoleSplitter"');
    const out = html.indexOf('id="output"');
    assert.ok(split !== -1 && split < out, 'роздільник має бути над консоллю');
    assert.match(read('style.css'), /\.split-h\s*\{[^}]*cursor:\s*ns-resize/);
});

test('висота консолі обмежена мінімумом консолі і мінімумом верхньої частини', () => {
    const ui = read('src/core/ui.js');
    assert.match(ui, /CONSOLE_MIN_H = 80/);
    assert.match(ui, /TOP_MIN_H = 120/);
    assert.match(ui, /clampConsoleHeight/);
});

test('верхня частина Pico займає решту простору (flex), а не фіксовану висоту', () => {
    assert.match(read('style.css'), /\.pico-area\s*\{[^}]*flex:\s*1 1 auto/);
});

test('панель Pico монтується в #picoArea, а не в #turtle-area', () => {
    const ext = read('js/extensions.js');
    assert.match(ext, /getElementById\('picoArea'\)/);
    const i = ext.indexOf('window.updateActivePanel');
    assert.ok(!/turtle-area/.test(ext.slice(i, i + 900)));
});

test('кнопка «Фото плати» ховає зображення і запам\'ятовує вибір', () => {
    const pico = readPicoSource();
    assert.match(pico, /id="picoBoardToggle"/);
    assert.match(pico, /pico-board--hidden/);
    assert.match(pico, /board_hidden/);
});

test('extensions.js оновлює видимість вікна при зміні модуля і панелі', () => {
    const ext = read('js/extensions.js');
    assert.match(ext, /window\.refreshCanvasWindowVisibility\(\)/);
    assert.match(ext, /updateActivePanel[\s\S]*refreshCanvasWindowVisibility/);
});

test('панель теорії лежить вище координатних осей XY', () => {
    const css = read('style.css');
    const z = sel => parseInt((css.match(new RegExp(sel.replace(/\./g, '\\.') + '\\s*\\{[^}]*z-index:\\s*(\\d+)')) || [])[1], 10);
    const lesson = z('.lesson-panel');
    const axes = z('.axes-overlay');
    assert.ok(lesson > axes, 'lesson-panel=' + lesson + ' axes=' + axes);
});

test('у повноекранному режимі є кнопки запуску, зупинки, скидання і XY', () => {
    const html = read('index.htm');
    const wrap = html.indexOf('id="canvasWrap"');
    const fs = html.indexOf('id="fsControls"');
    const out = html.indexOf('<pre id="output"');
    assert.ok(fs > wrap && fs < out, 'fsControls має бути всередині canvasWrap');
    for (const id of ['fsRunBtn', 'fsStopBtn', 'fsResetBtn', 'fsXYBtn']) {
        assert.ok(html.includes('id="' + id + '"'), id);
    }
});

test('кнопки в кутку видимі тільки у повноекранному режимі', () => {
    const css = read('style.css');
    assert.match(css, /#canvasWrap\.is-fullscreen \.fs-controls\s*\{\s*display:\s*flex/);
    assert.match(css, /\.fs-controls\s*\{[^}]*z-index:\s*1050/);
});

test('кнопки в кутку делегують оригінальним кнопкам панелі і синхронізуються з ними', () => {
    const ui = read('src/core/ui.js');
    assert.match(ui, /\['fsRunBtn', 'runBtn'\]/);
    assert.match(ui, /\['fsStopBtn', 'stopRunBtn'\]/);
    assert.match(ui, /\['fsResetBtn', 'stopBtn'\]/);
    assert.match(ui, /\['fsXYBtn', 'axesBtn'\]/);
    assert.match(ui, /new MutationObserver\(sync\)/);
});
