// Конструктор сторінки (етап 1): модель полотна, генерація коду з дерева, інтерфейс і переклади.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const HK = require(path.join(__dirname, '..', 'js/htmlkit/elements.js'));
const M = require(path.join(__dirname, '..', 'js/htmlkit/model.js'));

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('модель: додавання елемента на полотно з позицією', () => {
    const nodes = [];
    const n = M.addNode(nodes, 'button', 40, 60);
    assert.equal(nodes.length, 1);
    assert.deepEqual(n.pos, { x: 40, y: 60 });
    assert.equal(n.type, 'button');
});

test('модель: невідомий тип не додається', () => {
    assert.throws(() => M.addNode([], 'nope', 0, 0), /Unknown element type: nope/);
});

test('модель: перетягування змінює позицію і не дає від\'ємних координат', () => {
    const nodes = [];
    const n = M.addNode(nodes, 'switch', 10, 10);
    M.moveNode(nodes, n.id, 120, 200);
    assert.deepEqual(M.find(nodes, n.id).pos, { x: 120, y: 200 });
    M.moveNode(nodes, n.id, -50, -5);
    assert.deepEqual(M.find(nodes, n.id).pos, { x: 0, y: 0 });
});

test('модель: вирівнювання по центру і праворуч', () => {
    const nodes = [];
    const n = M.addNode(nodes, 'button', 0, 0);
    M.alignNode(nodes, n.id, 'center', 800, 120);
    assert.equal(M.find(nodes, n.id).pos.x, 340);
    M.alignNode(nodes, n.id, 'right', 800, 120);
    assert.equal(M.find(nodes, n.id).pos.x, 680);
    M.alignNode(nodes, n.id, 'left', 800, 120);
    assert.equal(M.find(nodes, n.id).pos.x, 0);
});

test('модель: видалення елемента', () => {
    const nodes = [];
    const n = M.addNode(nodes, 'led', 5, 5);
    assert.equal(M.removeNode(nodes, n.id), true);
    assert.equal(nodes.length, 0);
    assert.equal(M.removeNode(nodes, 'missing'), false);
});

test('код генерується з дерева: позиція потрапляє в HTML, елемент — у документ', () => {
    const nodes = [];
    M.addNode(nodes, 'value', 30, 40);
    nodes[0].label = 'Temperature';
    nodes[0].value = '23.5';
    const html = M.buildPage(nodes);
    assert.ok(html.includes('data-x="3.75"') && html.includes('data-y="6.667"'), 'немає позиції в HTML');
    assert.ok(HK.buildStyleCss('', nodes).includes('left:3.75%;top:6.667%'), 'немає позиції в CSS');
    assert.ok(html.includes('23.5'), 'немає значення');
    assert.ok(html.includes('class="hk-value"'), 'немає елемента');
});

test('CSS полотна містить лише використані типи', () => {
    const css = HK.elementCss([{ type: 'button' }]);
    assert.ok(css.includes('.hk-btn{'));
    assert.ok(!css.includes('.hk-table{'));
});

test('рендер окремого елемента без обгортки позиції (для полотна)', () => {
    const html = HK.renderNodeHtml({ type: 'button', label: 'Go', pos: { x: 9, y: 9 } });
    assert.ok(html.startsWith('<button class="hk-btn"'));
    assert.ok(!html.includes('position:absolute'));
});

test('інтерфейс конструктора: палітра, полотно, вирівнювання, шрифт, колір і генерація коду', () => {
    const b = read('js/htmlkit/builder.js');
    assert.ok(b.includes("tile.addEventListener('dragstart'"), 'немає перетягування з палітри');
    assert.ok(b.includes("stage.addEventListener('drop', onStageDrop)"), 'немає скидання на полотно');
    assert.ok(b.includes('state.onCode(M.buildPage'), 'код не генерується з дерева');
    assert.ok(b.includes("['left', 'center', 'right'].map(mode"), 'немає вирівнювання');
    assert.ok(b.includes('fontSize:'), 'немає розміру шрифту');
    assert.ok(b.includes('ELEMENT_THEME_KEYS'), 'немає наборів кольорів елемента');
    assert.ok(b.includes('PAGE_THEME_KEYS'), 'немає наборів фону сторінки');
});

test('редактор: конструктор вбудований (три колонки, перемикач, підтвердження), кнопка HTML у верхній панелі', () => {
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(w.includes("document.querySelector('.header-actions')"), 'кнопка HTML не в панелі дій');
    assert.ok(w.includes("'js/htmlkit/builder.js'"), 'builder.js не підвантажується');
    assert.ok(w.includes("window.confirm(t('bld_confirm_overwrite'))"), 'немає підтвердження');
    assert.ok(w.includes("builderBtn.addEventListener('click'"), 'немає перемикача конструктора');
    assert.ok(!w.includes('overlay.style.display = \'flex\';') || w.includes('applyMode(builderMode)'), 'режим не відновлюється');
});

test('переклади палітри і конструктора є в uk і en', () => {
    const keys = ['bld_open','bld_title','bld_hint','bld_code','bld_palette','bld_align_left','bld_align_center','bld_align_right','bld_delete','bld_close',
        'bld_back','bld_font_size','bld_color','bld_confirm_overwrite','el_button','el_switch','el_slider','el_check','el_radio','el_input','el_text','el_value','el_led','el_table','el_box'];
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        for (const k of keys) assert.ok(new RegExp('\\n {4}' + k + ':').test(src), lang + ' ' + k);
    }
});

test('конструктор: полотно бере фон і колір тексту з набору сторінки', () => {
    const b = read('js/htmlkit/builder.js');
    assert.ok(b.includes('HK.PAGE_THEMES[state.page].background'), 'полотно не бере фон сторінки');
    assert.ok(b.includes("setProperty('--ink'"), 'полотно не бере колір тексту');
});

test('набори кольорів: елемент і сторінка мають заготовлені набори; переклади є', () => {
    const k = require(path.join(__dirname, '..', 'js/htmlkit/elements.js'));
    assert.ok(Object.keys(k.ELEMENT_THEMES).length >= 6);
    assert.ok(Object.keys(k.PAGE_THEMES).length >= 6);
    const keys = ['bld_page','bld_theme','bld_action_none','bld_action_toggle','bld_action_hide','bld_action_show','th_indigo','th_green','th_orange','th_pink','th_light','th_gray','pg_navy','pg_black','pg_white','pg_graphite','pg_green','pg_beige'];
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        for (const kk of keys) assert.ok(new RegExp('\\n {4}' + kk + ':').test(src), lang + ' ' + kk);
    }
});

test('CSS: злиття оновлює базову частину і зберігає ручні правки', () => {
    const k = require(path.join(__dirname, '..', 'js/htmlkit/elements.js'));
    const nodesA = [{ type: 'button', id: 'b1', label: 'A', pos: { x: 0, y: 0 } }];
    const first = k.mergeCss('', nodesA);
    const edited = first + 'button{border-radius:0}';
    const again = k.mergeCss(edited, [{ type: 'button', id: 'b1', label: 'A', pos: { x: 80, y: 60 } }]);
    assert.ok(again.includes('#w-b1{position:absolute;left:10%;top:10%}'), 'базова частина не оновилась');
    assert.ok(again.includes('button{border-radius:0}'), 'ручні правки втрачено');
    assert.equal(k.extractManualCss('body{}'), 'body{}', 'текст без позначки — ручні правки');
});
