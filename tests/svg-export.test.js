// Експорт скрипту у SVG: побудова документа, вбудовані стилі, пункт меню, підключення і переклади.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const win = {};
new Function('window', read('js/svg-export.js'))(win);
const SE = win.SvgExport;
const dom = new JSDOM('<!doctype html><html><body></body></html>');
const doc = dom.window.document;
const ser = el => new dom.window.XMLSerializer().serializeToString(el);

function sampleCanvas() {
    const g = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', 'translate(300, 400) scale(1.5)');
    const r = doc.createElementNS('http://www.w3.org/2000/svg', 'rect');
    r.setAttribute('x', '100'); r.setAttribute('y', '50'); r.setAttribute('width', '80'); r.setAttribute('height', '30');
    r.setAttribute('fill', '#0ea5e9');
    g.appendChild(r);
    return g;
}

test('побудова SVG: межі з відступом, поворот полотна, вбудований стиль, коректний XML', () => {
    const svg = SE.buildSvgDocument(sampleCanvas(), { left: 100, top: 50, right: 180, bottom: 80 },
        '.blocklyPath{fill:#0ea5e9}', ser);
    assert.ok(svg.startsWith('<?xml'), 'немає заголовка XML');
    const w = 80 + 2 * SE.PAD, h = 30 + 2 * SE.PAD;
    assert.ok(svg.includes(`width="${w}" height="${h}"`), 'неправильні розміри');
    assert.ok(svg.includes(`translate(${-(100 - SE.PAD)}, ${-(50 - SE.PAD)})`), 'неправильний зсув');
    assert.ok(svg.includes('.blocklyPath{fill:#0ea5e9}'), 'немає вбудованих стилів');
    assert.ok(svg.includes('fill="#0ea5e9"'), 'немає кольору блоків');
    const parsed = new dom.window.DOMParser().parseFromString(svg.replace(/^<\?xml[^>]*\?>\s*/, ''), 'image/svg+xml');
    assert.equal(parsed.getElementsByTagName('parsererror').length, 0, 'SVG не є коректним XML');
});

test('побудова SVG: без меж повертає null (порожній файл не створюється)', () => {
    assert.equal(SE.buildSvgDocument(sampleCanvas(), null, '', ser), null);
    assert.equal(SE.buildSvgDocument(sampleCanvas(), { left: NaN, top: 0, right: NaN, bottom: 0 }, '', ser), null);
});

test('пункт меню: реєструється для полотна і блоків, без дублікатів при повторному виклику', () => {
    const items = new Map();
    const Blockly = {
        ContextMenuRegistry: {
            ScopeType: { WORKSPACE: 'workspace', BLOCK: 'block' },
            registry: {
                getItem: id => items.get(id) || null,
                register: item => { items.set(item.id, item); },
            },
        },
    };
    SE.registerSvgMenu(Blockly, k => k, () => {});
    SE.registerSvgMenu(Blockly, k => k, () => {});
    assert.equal(items.size, 4);
    assert.equal(items.get('uPythSaveSvgCurvesWorkspace').weight, 201);
    const ws = items.get('uPythSaveSvgWorkspace'), bl = items.get('uPythSaveSvgBlock');
    assert.equal(ws.scopeType, 'workspace');
    assert.equal(bl.scopeType, 'block');
    assert.equal(ws.displayText(), 'ctx_save_svg');
});

test('робоча область викликає реєстрацію пункту; скрипт підключено до workspace.js', () => {
    const ws = read('src/core/workspace.js');
    assert.ok(ws.includes('window.SvgExport.registerSvgMenu(Blockly'), 'пункт меню не реєструється');
    const idx = read('index.htm');
    assert.ok(idx.indexOf('js/svg-export.js') !== -1 && idx.indexOf('js/svg-export.js') < idx.indexOf('src/core/workspace.js'), 'порядок підключення');
});

test('переклади пункту меню і повідомлень є в uk і en', () => {
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        for (const k of ['ctx_save_svg', 'svg_export_empty', 'svg_export_error']) {
            assert.ok(new RegExp('^    ' + k + ':', 'm').test(src), lang + ': ' + k);
        }
    }
});

test('криві: текст блока стає групою контурів у тій самій позиції і кольорі', () => {
    const glyphs = { upm: 1000, g: { 65: ['M0 0L500 0L250 -700Z', 600], 32: [null, 300] } };
    const live = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    const lt = doc.createElementNS('http://www.w3.org/2000/svg', 'text');
    lt.setAttribute('x', '10'); lt.setAttribute('y', '20');
    lt.setAttribute('style', 'font-size: 10px; fill: #ff0000');
    lt.textContent = 'A A';
    lt.setAttribute('data-upy-i', '0');
    live.appendChild(lt);
    const clone = live.cloneNode(true);
    SE.convertTextToPaths(live, clone, { regular: glyphs, bold: glyphs }, dom.window);
    assert.equal(clone.querySelectorAll('text').length, 0, 'текст не замінено');
    const g = clone.querySelector('g[fill]');
    assert.ok(g, 'немає групи контурів');
    const paths = Array.from(g.querySelectorAll('path'));
    assert.equal(paths.length, 2, 'два гліфи A (пробіл без контуру)');
    assert.ok(paths[0].getAttribute('transform').startsWith('translate(10.000 20.000)'), paths[0].getAttribute('transform'));
    // друга A: після першої (600 одиниць × 0.01) і пробілу (300 × 0.01) → 10 + 6 + 3 = 19
    assert.ok(paths[1].getAttribute('transform').startsWith('translate(19.000 20.000)'), paths[1].getAttribute('transform'));
});

test('таблиця контурів шрифту згенерована: upm і кирилиця', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js/fonts/liberation-paths.js'), 'utf8');
    assert.ok(src.includes('"upm":2048'), 'немає одиниць шрифту');
    assert.ok(src.includes('"1040":['), 'немає кирилиці (А = 1040)');
});

test('пункт «криві» є в перекладах uk і en', () => {
    for (const lang of ['uk', 'en']) {
        assert.ok(new RegExp('^\\s{4}ctx_save_svg_curves:', 'm').test(fs.readFileSync(path.join(__dirname, '..', 'js/locales/' + lang + '.js'), 'utf8')), lang);
    }
});

test('криві: тексти зіставляються за міткою, а не за порядком', () => {
    const glyphs = { upm: 1000, g: { 65: ['M0 0L500 0L250 -700Z', 600] } };
    const live = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    const a = doc.createElementNS('http://www.w3.org/2000/svg', 'text');
    a.setAttribute('x', '0'); a.setAttribute('y', '0'); a.setAttribute('style', 'font-size: 10px; fill: #111111'); a.textContent = 'A';
    a.setAttribute('data-upy-i', '0');
    const b = doc.createElementNS('http://www.w3.org/2000/svg', 'text');
    b.setAttribute('x', '50'); b.setAttribute('y', '0'); b.setAttribute('style', 'font-size: 10px; fill: #222222'); b.textContent = 'A';
    b.setAttribute('data-upy-i', '1');
    live.appendChild(a); live.appendChild(b);
    const clone = live.cloneNode(true);
    // порядок у клоні змінено: спершу другий текст
    clone.insertBefore(clone.querySelector('text[data-upy-i="1"]'), clone.firstChild);
    SE.convertTextToPaths(live, clone, { regular: glyphs, bold: glyphs }, dom.window);
    const groups = Array.from(clone.querySelectorAll('g[fill]'));
    assert.equal(groups[0].getAttribute('fill'), '#222222');
    assert.ok(groups[0].querySelector('path').getAttribute('transform').startsWith('translate(50.000 0.000)'));
    assert.equal(groups[1].getAttribute('fill'), '#111111');
});

test('криві: жирний текст бере жирну таблицю контурів', () => {
    const reg = { upm: 1000, g: { 65: ['REG', 600] } };
    const bold = { upm: 1000, g: { 65: ['BOLD', 700] } };
    const live = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    const lt = doc.createElementNS('http://www.w3.org/2000/svg', 'text');
    lt.setAttribute('x', '0'); lt.setAttribute('y', '0'); lt.setAttribute('style', 'font-size: 10px; font-weight: 700');
    lt.textContent = 'A'; lt.setAttribute('data-upy-i', '0');
    live.appendChild(lt);
    const clone = live.cloneNode(true);
    SE.convertTextToPaths(live, clone, { regular: reg, bold }, dom.window);
    assert.equal(clone.querySelector('path').getAttribute('d'), 'BOLD');
});

test('криві: dominant-baseline central зсуває базову лінію вниз (не вгору)', () => {
    const glyphs = { upm: 1000, asc: 900, desc: -200, xh: 500, g: { 65: ['M0 0', 600] } };
    const live = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    const lt = doc.createElementNS('http://www.w3.org/2000/svg', 'text');
    lt.setAttribute('x', '0'); lt.setAttribute('y', '100');
    lt.setAttribute('dominant-baseline', 'central');
    lt.setAttribute('style', 'font-size: 10px');
    lt.textContent = 'A'; lt.setAttribute('data-upy-i', '0');
    live.appendChild(lt);
    const clone = live.cloneNode(true);
    SE.convertTextToPaths(live, clone, { regular: glyphs, bold: glyphs }, dom.window);
    // центр em-квадрата: (900 - 200) / 2 / 1000 = 0.35 em → 3.5 px при розмірі 10
    assert.ok(clone.querySelector('path').getAttribute('transform').includes('103.500'), clone.querySelector('path').getAttribute('transform'));
});

test('експорт: класи виділення і перетягування не потрапляють у копію полотна', () => {
    const canvas = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    const r = doc.createElementNS('http://www.w3.org/2000/svg', 'rect');
    r.setAttribute('x', '0'); r.setAttribute('y', '0'); r.setAttribute('width', '40'); r.setAttribute('height', '20');
    r.setAttribute('class', 'blocklyPath blocklySelected');
    canvas.appendChild(r);
    const svg = SE.buildSvgDocument(canvas, { left: 0, top: 0, right: 40, bottom: 20 }, '', ser);
    assert.ok(!svg.includes('blocklySelected'), 'клас виділення залишився у файлі');
    assert.ok(svg.includes('blocklyPath'), 'звичайні класи мають лишитися');
});

test('експорт: дубль контуру виділеного блока (підсвітка) прибирається, оригінал лишається', () => {
    const canvas = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    const blk = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    blk.setAttribute('class', 'import_turtle blocklyBlock blocklySelected');
    const p1 = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    p1.setAttribute('id', 'blockly-d'); p1.setAttribute('class', 'blocklyPath'); p1.setAttribute('d', 'M0 0L10 0Z'); p1.setAttribute('fill', '#343bba');
    const p2 = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    p2.setAttribute('class', 'blocklyPath'); p2.setAttribute('d', 'M0 0L10 0Z'); p2.setAttribute('fill', '#343bba');
    blk.appendChild(p1); blk.appendChild(p2);
    canvas.appendChild(blk);
    const svg = SE.buildSvgDocument(canvas, { left: 0, top: 0, right: 10, bottom: 10 }, '', ser);
    assert.equal((svg.match(/<path /g) || []).length, 1, 'дубль контуру не прибрано');
    assert.ok(svg.includes('id="blockly-d"'), 'оригінальний контур втрачено');
});

test('експорт: прямокутник поля без fill отримує обчислену заливку (не чорну)', () => {
    const live = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
    const lr = doc.createElementNS('http://www.w3.org/2000/svg', 'rect');
    lr.setAttribute('x', '0'); lr.setAttribute('y', '0'); lr.setAttribute('width', '20'); lr.setAttribute('height', '10');
    lr.setAttribute('style', 'fill: #ffffff; stroke: #ae8602');
    lr.setAttribute('data-upy-r', '0');
    live.appendChild(lr);
    const clone = live.cloneNode(true);
    SE.inlineRectStyles(live, clone, dom.window);
    const cr = clone.querySelector('rect');
    assert.equal(cr.getAttribute('fill'), '#ffffff', 'заливка не перенесена');
    assert.equal(cr.getAttribute('stroke'), '#ae8602', 'обводка не перенесена');
});
