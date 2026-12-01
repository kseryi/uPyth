// Розбір HTML назад у дерево (js/htmlkit/parse.js): двостороння синхронізація конструктора і коду.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { JSDOM } = require('jsdom');
const HK = require(path.join(__dirname, '..', 'js/htmlkit/elements.js'));
const M = require(path.join(__dirname, '..', 'js/htmlkit/model.js'));
const P = require(path.join(__dirname, '..', 'js/htmlkit/parse.js'));

const DOMParserCtor = new JSDOM('').window.DOMParser;

// Порівнюємо суттєві поля (id і порядок не важливі для змісту)
function essence(nodes) {
    return nodes.map(n => {
        const o = { type: n.type };
        ['label', 'level', 'value', 'unit', 'source', 'placeholder', 'min', 'max', 'on', 'group', 'options', 'rows', 'cols'].forEach(k => {
            if (n[k] !== undefined) o[k] = n[k];
        });
        if (n.type === 'text' && n.level === undefined) o.level = 0;   // звичайний абзац за замовчуванням
        if (n.pos) o.pos = n.pos;
        if (n.style) o.style = n.style;
        if (n.children) o.children = essence(n.children);
        if (n.cells) o.cells = n.cells.map(row => row.map(cell => essence(cell)));
        return o;
    });
}

test('двостороння синхронізація: дерево → HTML → дерево дає те саме (усі типи)', () => {
    const nodes = [];
    M.addNode(nodes, 'button', 10, 20); nodes[0].label = 'Go';
    M.addNode(nodes, 'switch', 30, 40); nodes[1].label = 'Light';
    M.addNode(nodes, 'slider', 50, 60); Object.assign(nodes[2], { label: 'Speed', min: 0, max: 100, value: 40 });
    M.addNode(nodes, 'check', 70, 80); nodes[3].label = 'Agree';
    M.addNode(nodes, 'radio', 90, 100); Object.assign(nodes[4], { label: 'Mode', group: 'mode', options: ['A', 'B'] });
    M.addNode(nodes, 'input', 110, 120); Object.assign(nodes[5], { label: 'Name', placeholder: 'type' });
    M.addNode(nodes, 'text', 130, 140); nodes[6].label = 'Hello';
    M.addNode(nodes, 'text', 150, 160); Object.assign(nodes[7], { label: 'Title', level: 1 });
    M.addNode(nodes, 'value', 170, 180); Object.assign(nodes[8], { label: 'Temp', value: '23.5', unit: '°C', source: 'bmp280.temperature' });
    M.addNode(nodes, 'led', 190, 200); Object.assign(nodes[9], { label: 'Relay', on: true });
    M.addNode(nodes, 'table', 210, 220); Object.assign(nodes[10], { rows: 1, cols: 2, cells: [[[{ type: 'button', label: 'A' }], [{ type: 'text', label: 'B' }]]] });
    nodes[0].style = { fontSize: '20px', theme: 'green' };
    const html = M.buildPage(nodes);
    const r = P.parsePage(html, DOMParserCtor);
    assert.equal(r.ok, true, r.error);
    assert.equal(r.unknown, 0);
    assert.deepEqual(essence(r.nodes), essence(nodes));
});

test('розбір: ідентифікатори елементів зберігаються', () => {
    const html = HK.buildDocument([{ type: 'button', id: 'my-btn', label: 'Go', pos: { x: 1, y: 2 } }]);
    const r = P.parsePage(html, DOMParserCtor);
    assert.equal(r.nodes[0].id, 'my-btn');
});

test('розбір: чужа розмітка в полотні позначається як нерозпізнана (не губиться мовчки)', () => {
    const html = '<!doctype html><html><body><main class="hk-canvas"><section>custom</section><div class="hk-abs" style="position:absolute;left:5px;top:6px"><button class="hk-btn">Ok</button></div></main></body></html>';
    const r = P.parsePage(html, DOMParserCtor);
    assert.equal(r.ok, true);
    assert.equal(r.unknown, 1);
    assert.equal(r.nodes.length, 1);
});

test('розбір: документ без полотна — помилка, а не порожнє дерево', () => {
    const r = P.parsePage('<html><body><p>plain</p></body></html>', DOMParserCtor);
    assert.equal(r.ok, false);
});

test('редактор: при нерозпізнаній розмітці полотно блокується, код не перезаписується', () => {
    const fs = require('fs');
    const b = fs.readFileSync(path.join(__dirname, '..', 'js/htmlkit/builder.js'), 'utf8');
    assert.ok(b.includes('if (state.locked) return;'), 'немає перевірки блокування');
    const w = fs.readFileSync(path.join(__dirname, '..', 'js/extensions/wifi-blocks.js'), 'utf8');
    assert.ok(w.includes("window.HtmlBuilder.setLocked(true)"), 'полотно не блокується');
    assert.ok(w.includes("'js/htmlkit/parse.js'"), 'parse.js не підвантажується');
});

test('кольори елемента, дія кнопки (маршрут і значення) і фон сторінки переживають роундтрип', () => {
    const nodes = [];
    M.addNode(nodes, 'button', 10, 20); Object.assign(nodes[0], { label: 'Go', style: { theme: 'green', fontSize: '20px' }, action: { type: 'board', route: 'led', value: 'on' } });
    const html = M.buildPage(nodes, { page: 'white' });
    assert.ok(html.includes('data-route="led"'), 'немає маршруту');
    assert.ok(html.includes('data-page="white"'), 'немає фону сторінки');
    const r = P.parsePage(html, DOMParserCtor);
    assert.equal(r.ok, true);
    assert.equal(r.page, 'white');
    assert.equal(r.nodes[0].action.type, 'board');
    assert.equal(r.nodes[0].action.route, 'led');
    assert.equal(r.nodes[0].action.value, 'on');
    assert.equal(r.nodes[0].style.theme, 'green');
    assert.equal(r.nodes[0].style.fontSize, '20px');
});

test('розбір: ідентифікатори перемикача, чекбокса, повзунка, радіо, поля, показника, світлодіода зберігаються', () => {
    const nodes = [
        { id: 'sw1', type: 'switch', label: 'S', pos: { x: 80, y: 60 } },
        { id: 'ck1', type: 'check', label: 'C', pos: { x: 80, y: 120 } },
        { id: 'sl1', type: 'slider', label: 'L', min: 0, max: 100, value: 40, pos: { x: 80, y: 180 } },
        { id: 'rd1', type: 'radio', label: 'M', group: 'mode', options: ['A', 'B'], pos: { x: 80, y: 240 } },
        { id: 'in1', type: 'input', label: 'N', placeholder: 'p', pos: { x: 80, y: 300 } },
        { id: 'vl1', type: 'value', label: 'T', value: '1', unit: 'C', source: 's', pos: { x: 80, y: 360 } },
        { id: 'ld1', type: 'led', label: 'R', on: true, pos: { x: 80, y: 420 } },
    ];
    const r = P.parsePage(M.buildPage(nodes), DOMParserCtor);
    assert.equal(r.ok, true);
    assert.deepEqual(r.nodes.map(n => n.id), nodes.map(n => n.id));
});
