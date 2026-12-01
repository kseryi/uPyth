/* global window, document */
// =====================================================================
// js/htmlkit/builder.js — конструктор сторінки як частина редактора.
// =====================================================================
// Палітра праворуч, полотно посередині, керування над полотном: вирівнювання, розмір шрифту,
// заготовлені набори кольорів елемента, дія кнопки (JavaScript), фон сторінки.
// Код генерується з дерева; редактор синхронізує код і полотно (syncFromCode).
// =====================================================================
(function (root) {
    const HK = root.HtmlKit;
    const M = root.HtmlModel;
    const STAGE_W = 800, STAGE_H = 600;
    const ACCENT = '#38bdf8';
    const FONT_SIZES = ['12px', '14px', '16px', '20px', '24px', '32px'];
    const ELEMENT_THEME_KEYS = Object.keys(HK.ELEMENT_THEMES);
    const PAGE_THEME_KEYS = Object.keys(HK.PAGE_THEMES);
    const ACTION_TYPES = ['board'];

    const CHROME_CSS = [
        '.hkb-stage{position:relative;width:' + STAGE_W + 'px;height:' + STAGE_H + 'px;',
        'box-shadow:0 2px 12px rgba(0,0,0,.3);background-image:radial-gradient(rgba(255,255,255,.12) 1px,transparent 1px);background-size:20px 20px}',
        '.hkb-wrap{position:absolute;cursor:move;user-select:none;border-radius:6px}',
        '.hkb-wrap>*{pointer-events:none}',
        '.hkb-wrap.hkb-sel{outline:2px dashed ' + ACCENT + ';outline-offset:4px}',
        '.hkb-tile{padding:10px 12px;margin:6px 0;border-radius:10px;background:#1e2d45;color:#e2e8f0;cursor:grab;font-size:14px;border:1px solid #334155}',
        '.hkb-tile:hover{border-color:' + ACCENT + '}',
    ].join('');

    const state = { nodes: [], selectedId: null, drag: null, onCode: null, ui: null, locked: false, page: 'navy' };

    function el(tag, css, text) {
        const e = document.createElement(tag);
        if (css) e.style.cssText = css;
        if (text != null) e.textContent = text;
        return e;
    }

    function opt(select, text, value) {
        const o = el('option', null, text);
        o.value = value;
        select.appendChild(o);
        return o;
    }

    function renderCode() {
        if (state.onCode) state.onCode(M.buildPage(state.nodes, { title: 'My page', page: state.page }));
    }

    // Керування: увімкнене лише з вибраним елементом і без блокування
    function syncControls() {
        const n = state.selectedId ? M.find(state.nodes, state.selectedId) : null;
        const ui = state.ui;
        const on = !!n && !state.locked;
        ui.align.forEach(b => { b.disabled = !on; });
        ui.del.disabled = !on;
        ui.font.disabled = !on;
        ui.theme.disabled = !on;
        ui.action.disabled = !on;
        ui.value.disabled = !on || !(n && n.action && n.action.type === 'board');
        ui.value.value = (n && n.action && n.action.value) || '';
        const isPoll = !!(n && n.type === 'value');
        ui.route.disabled = !on || !(isPoll || (n && n.action && n.action.type === 'board'));
        ui.route.value = isPoll ? ((n.poll && n.poll.route) || '') : ((n && n.action && n.action.route) || '');
        ui.interval.disabled = !on || !isPoll;
        ui.interval.value = String((isPoll && n.poll && n.poll.interval) || 1000);
        ui.font.value = (n && n.style && n.style.fontSize) || '';
        ui.theme.value = (n && n.style && n.style.theme) || '';
        ui.action.value = (n && n.action && n.action.type) || '';
        ui.page.disabled = state.locked;
        ui.page.value = state.page;
        ui.stage.style.background = HK.PAGE_THEMES[state.page].background;
        ui.stage.style.setProperty('--ink', HK.PAGE_THEMES[state.page].ink);
    }

    function renderStage(skipCode) {
        const ui = state.ui;
        ui.stage.innerHTML = '<style>' + HK.elementCss(state.nodes) + HK.elementRules(state.nodes) + CHROME_CSS + '</style>' + state.nodes.map(n => {
            const p = n.pos || { x: 0, y: 0 };
            const sel = n.id === state.selectedId ? ' hkb-sel' : '';
            return '<div class="hkb-wrap' + sel + '" data-id="' + n.id + '" style="left:' + p.x + 'px;top:' + p.y + 'px">' +
                HK.renderNodeHtml(n) + '</div>';
        }).join('');
        syncControls();
        if (!skipCode) renderCode();
    }

    function setWrapPos(id) {
        const n = M.find(state.nodes, id);
        const w = state.ui.stage.querySelector('.hkb-wrap[data-id="' + id + '"]');
        if (n && w && n.pos) { w.style.left = n.pos.x + 'px'; w.style.top = n.pos.y + 'px'; }
    }

    function stagePoint(e) {
        const r = state.ui.stage.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    function select(id) {
        state.selectedId = id;
        state.ui.stage.querySelectorAll('.hkb-wrap').forEach(w => w.classList.toggle('hkb-sel', w.dataset.id === id));
        syncControls();
    }

    function onStageDown(e) {
        if (state.locked) return;
        const wrap = e.target.closest ? e.target.closest('.hkb-wrap') : null;
        if (!wrap) { select(null); return; }
        const id = wrap.dataset.id;
        select(id);
        const n = M.find(state.nodes, id);
        if (!n || !n.pos) { select(null); return; }     // елемент не знайдено в дереві — не падаємо
        const pt = stagePoint(e);
        state.drag = { id, dx: pt.x - n.pos.x, dy: pt.y - n.pos.y, moved: false };
        e.preventDefault();
    }

    function onWindowMove(e) {
        if (!state.drag) return;
        const pt = stagePoint(e);
        M.moveNode(state.nodes, state.drag.id, pt.x - state.drag.dx, pt.y - state.drag.dy);
        state.drag.moved = true;
        setWrapPos(state.drag.id);
    }

    function onWindowUp() {
        if (!state.drag) return;
        const moved = state.drag.moved;
        state.drag = null;
        if (moved) renderCode();
    }

    function onStageDrop(e) {
        e.preventDefault();
        if (state.locked) return;
        const type = e.dataTransfer ? e.dataTransfer.getData('text/plain') : '';
        if (!type) return;
        const pt = stagePoint(e);
        const n = M.addNode(state.nodes, type, pt.x - 20, pt.y - 12);
        state.selectedId = n.id;
        renderStage();
    }

    function alignSelected(mode) {
        if (!state.selectedId || state.locked) return;
        const w = state.ui.stage.querySelector('.hkb-wrap[data-id="' + state.selectedId + '"]');
        M.alignNode(state.nodes, state.selectedId, mode, state.ui.stage.clientWidth, w ? w.offsetWidth : 0);
        setWrapPos(state.selectedId);
        renderCode();
    }

    function updateSelected(fn) {
        if (!state.selectedId || state.locked) return;
        const n = M.find(state.nodes, state.selectedId);
        fn(n);
        renderStage();
    }

    function removeSelected() {
        if (!state.selectedId || state.locked) return;
        M.removeNode(state.nodes, state.selectedId);
        state.selectedId = null;
        renderStage();
    }

    // Монтує конструктор у колонки редактора (один раз)
    function mount(opts) {
        const host = opts.host;
        const palette = opts.palette;
        state.onCode = opts.onCode || null;

        // Фон сторінки — окремий рядок над полотном
        const pageRow = el('div', 'display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:wrap');
        pageRow.appendChild(el('span', 'font-size:13px;opacity:.85', root.t('bld_page')));
        const page = el('select', 'padding:5px;cursor:pointer');
        PAGE_THEME_KEYS.forEach(k => opt(page, root.t('pg_' + k), k));
        page.addEventListener('change', () => { state.page = page.value; renderStage(); });
        pageRow.appendChild(page);

        // Керування вибраним елементом
        const toolbar = el('div', 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px');
        const align = ['left', 'center', 'right'].map(mode => {
            const b = el('button', 'padding:6px 12px;cursor:pointer', root.t('bld_align_' + mode));
            b.addEventListener('click', () => alignSelected(mode));
            toolbar.appendChild(b);
            return b;
        });
        const font = el('select', 'padding:5px;cursor:pointer');
        opt(font, root.t('bld_font_size'), '');
        FONT_SIZES.forEach(sz => opt(font, sz, sz));
        font.addEventListener('change', () => updateSelected(n => { n.style = Object.assign({}, n.style || {}, { fontSize: font.value || undefined }); }));
        const theme = el('select', 'padding:5px;cursor:pointer');
        opt(theme, root.t('bld_theme'), '');
        ELEMENT_THEME_KEYS.forEach(k => opt(theme, root.t('th_' + k), k));
        theme.addEventListener('change', () => updateSelected(n => { n.style = Object.assign({}, n.style || {}, { theme: theme.value || undefined }); }));
        const action = el('select', 'padding:5px;cursor:pointer');
        opt(action, root.t('bld_action_none'), '');
        ACTION_TYPES.forEach(a => opt(action, root.t('bld_action_' + a), a));
        action.addEventListener('change', () => updateSelected(n => {
            if (!action.value) { n.action = undefined; return; }
            n.action = { type: 'board', route: (n.action && n.action.route) || n.id, value: (n.action && n.action.value) || '' };
        }));
        const route = el('input', 'padding:5px;width:110px');
        route.placeholder = root.t('bld_route');
        route.addEventListener('change', () => updateSelected(n => {
            if (n.type === 'value') n.poll = Object.assign({}, n.poll || {}, { route: route.value.trim(), interval: (n.poll && n.poll.interval) || 1000 });
            else if (n.action && n.action.type === 'board') n.action = Object.assign({}, n.action, { route: route.value.trim() });
        }));
        // Період опитування показника (мс)
        const interval = el('select', 'padding:5px;cursor:pointer');
        [500, 1000, 2000, 5000].forEach(ms => opt(interval, ms + ' ms', String(ms)));
        interval.addEventListener('change', () => updateSelected(n => {
            if (n.type === 'value') n.poll = Object.assign({}, n.poll || {}, { interval: Number(interval.value) });
        }));
        const value = el('input', 'padding:5px;width:90px');
        value.placeholder = root.t('bld_value');
        value.addEventListener('change', () => updateSelected(n => {
            if (n.action && n.action.type === 'board') n.action = Object.assign({}, n.action, { value: value.value.trim() });
        }));
        const del = el('button', 'padding:6px 12px;cursor:pointer;margin-left:auto', root.t('bld_delete'));
        del.addEventListener('click', removeSelected);
        toolbar.append(font, theme, action, route, interval, value, del);

        const scroll = el('div', 'overflow:auto;flex:1;min-height:0;background:#0f172a;border-radius:6px;padding:14px');
        const stage = el('div');
        stage.className = 'hkb-stage';
        scroll.appendChild(stage);

        host.append(pageRow, toolbar, scroll);

        palette.appendChild(el('div', 'font-size:12px;opacity:.8;margin-bottom:4px', root.t('bld_palette')));
        HK.TYPE_NAMES.forEach(type => {
            const tile = el('div', null, root.t('el_' + type));
            tile.className = 'hkb-tile';
            tile.draggable = true;
            tile.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', type); });
            palette.appendChild(tile);
        });

        stage.addEventListener('mousedown', onStageDown);
        stage.addEventListener('dragover', e => e.preventDefault());
        stage.addEventListener('drop', onStageDrop);
        document.addEventListener('mousemove', onWindowMove);
        document.addEventListener('mouseup', onWindowUp);

        state.ui = { stage, align, del, font, theme, action, route, interval, value, page };
    }

    root.HtmlBuilder = {
        mount,
        // Полотно заблоковане, поки код містить розмітку, яку конструктор не розпізнає
        setLocked(v) { state.locked = !!v; if (state.ui) syncControls(); },
        // Оновлює дерево і фон з розібраного коду; код не перезаписується
        syncFromCode(list, pageKey) {
            state.nodes.splice(0, state.nodes.length, ...list);
            if (pageKey && HK.PAGE_THEMES[pageKey]) state.page = pageKey;
            if (state.selectedId && !M.find(state.nodes, state.selectedId)) state.selectedId = null;
            renderStage(true);
        },
        activate() { renderStage(); },
        nodes() { return state.nodes; },
    };
})(typeof window !== 'undefined' ? window : globalThis);
