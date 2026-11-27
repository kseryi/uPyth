/* global module, window */
// =====================================================================
// js/htmlkit/elements.js — набори елементів для конструктора веб-сторінок (альфа).
// =====================================================================
// Кожен елемент — заготовлений HTML + CSS. Сторінка збирається з дерева вузлів
// в один односторінковий документ (CSS вбудовано, JS — окремий блок для прив'язки пізніше).
// Модуль не залежить від браузера: його можна тестувати в Node.js.
// =====================================================================
(function (root) {
    const esc = s => String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

    // ----- базова тема: темна, із акцентами, закруглені картки -----
    const THEME_CSS = `:root{--bg:#0b1220;--card:#162236;--card2:#1e2d45;--ink:#e2e8f0;--muted:#94a3b8;--accent:#38bdf8;--accent2:#6366f1;--ok:#22c55e;--warn:#f59e0b;--bad:#ef4444;--radius:14px;--shadow:0 8px 24px rgba(0,0,0,.35)}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,"Segoe UI",Roboto,sans-serif;background:radial-gradient(1200px 600px at 10% -10%,#1e3a5f 0%,var(--bg) 60%);color:var(--ink);min-height:100vh;padding:24px}
.hk-canvas{position:relative;min-height:calc(100vh - 48px);display:flex;flex-direction:column;gap:16px}
h1,h2,h3{margin:0 0 8px;font-weight:650;letter-spacing:.2px}
.hk-text{margin:0;line-height:1.5}
.hk-label{color:var(--muted);font-size:13px;letter-spacing:.3px;text-transform:uppercase}`;

    const CSS = {
        btn: `.hk-btn{appearance:none;border:0;cursor:pointer;padding:11px 20px;border-radius:999px;color:#fff;font-weight:600;font-size:15px;background:linear-gradient(135deg,var(--accent2),var(--accent));box-shadow:var(--shadow);transition:transform .12s,filter .12s}
.hk-btn:hover{filter:brightness(1.1)}.hk-btn:active{transform:translateY(1px) scale(.98)}`,
        switch: `.hk-switch{display:inline-flex;align-items:center;gap:10px;cursor:pointer;user-select:none}
.hk-switch input{position:absolute;opacity:0;width:0;height:0}
.hk-track{position:relative;width:52px;height:28px;border-radius:999px;background:#334155;transition:background .2s;flex:0 0 auto}
.hk-track::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.4);transition:transform .2s}
.hk-switch input:checked + .hk-track{background:linear-gradient(135deg,var(--ok),#14b8a6)}
.hk-switch input:checked + .hk-track::after{transform:translateX(24px)}
.hk-switch input:focus-visible + .hk-track{outline:2px solid var(--accent);outline-offset:3px}`,
        slider: `.hk-field{display:flex;flex-direction:column;gap:6px;min-width:200px}
.hk-range{width:100%;accent-color:var(--accent)}`,
        check: `.hk-check{display:inline-flex;align-items:center;gap:10px;cursor:pointer}
.hk-check input{width:20px;height:20px;accent-color:var(--accent2);cursor:pointer}`,
        radio: `.hk-radios{border:1px solid #334155;border-radius:var(--radius);padding:12px 16px;margin:0;display:flex;flex-direction:column;gap:8px;background:var(--card)}
.hk-radios legend{padding:0 6px;color:var(--muted);font-size:13px}
.hk-radios label{display:flex;align-items:center;gap:10px;cursor:pointer}
.hk-radios input{width:18px;height:18px;accent-color:var(--accent)}`,
        input: `.hk-input{width:100%;padding:10px 12px;border-radius:10px;border:1px solid #334155;background:#0f172a;color:var(--ink);font-size:15px;outline:none}
.hk-input:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(56,189,248,.25)}`,
        value: `.hk-value{display:inline-flex;flex-direction:column;gap:4px;min-width:150px;padding:14px 18px;border-radius:var(--radius);background:linear-gradient(160deg,var(--card2),var(--card));box-shadow:var(--shadow)}
.hk-value-num{font-size:34px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--accent)}
.hk-unit{color:var(--muted);font-size:14px}`,
        led: `.hk-led-wrap{display:inline-flex;align-items:center;gap:10px}
.hk-led{width:18px;height:18px;border-radius:50%;background:#475569;box-shadow:inset 0 -2px 4px rgba(0,0,0,.4)}
.hk-led[data-state="on"]{background:var(--ok);box-shadow:0 0 14px var(--ok)}`,
        table: `.hk-table{border-collapse:separate;border-spacing:0;border-radius:var(--radius);overflow:hidden;box-shadow:var(--shadow);background:var(--card)}
.hk-table td{padding:12px 14px;border-bottom:1px solid #243349;border-right:1px solid #243349;vertical-align:middle}
.hk-table tr:last-child td{border-bottom:0}.hk-table td:last-child{border-right:0}
.hk-table tr:nth-child(even) td{background:rgba(255,255,255,.02)}
.hk-table th{padding:12px 14px;text-align:left;background:var(--card2);color:var(--muted);font-size:13px;text-transform:uppercase;letter-spacing:.4px}`,
        box: `.hk-box{background:var(--card);border-radius:var(--radius);padding:16px;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:12px}`,
        center: `.hk-center{display:flex;justify-content:center;align-items:center;text-align:center}
.hk-left{text-align:left}.hk-right{text-align:right}`,
    };

    // Заготовлені набори кольорів елемента: задають змінні, які використовують стилі елементів
    const ELEMENT_THEMES = {
        indigo: { accent: '#38bdf8', accent2: '#6366f1', ink: '#e2e8f0', muted: '#94a3b8', card: '#162236', card2: '#1e2d45' },
        green: { accent: '#22c55e', accent2: '#14b8a6', ink: '#ecfdf5', muted: '#a7f3d0', card: '#052e1b', card2: '#0b3d25' },
        orange: { accent: '#f59e0b', accent2: '#ef4444', ink: '#fff7ed', muted: '#fed7aa', card: '#3b1d06', card2: '#4a2609' },
        pink: { accent: '#ec4899', accent2: '#a855f7', ink: '#fdf2f8', muted: '#f9a8d4', card: '#3b0a2a', card2: '#4c0f37' },
        light: { accent: '#2563eb', accent2: '#0ea5e9', ink: '#0f172a', muted: '#475569', card: '#ffffff', card2: '#f1f5f9' },
        gray: { accent: '#94a3b8', accent2: '#64748b', ink: '#f1f5f9', muted: '#cbd5e1', card: '#334155', card2: '#475569' },
    };

    // Заготовлені набори фону сторінки: фон і колір тексту за замовчуванням
    const PAGE_THEMES = {
        navy: { background: 'radial-gradient(1200px 600px at 10% -10%,#1e3a5f 0%,#0b1220 60%)', ink: '#e2e8f0', muted: '#94a3b8' },
        black: { background: '#000000', ink: '#e5e5e5', muted: '#a3a3a3' },
        white: { background: '#ffffff', ink: '#0f172a', muted: '#475569' },
        graphite: { background: '#1f2937', ink: '#f3f4f6', muted: '#9ca3af' },
        green: { background: '#052e1b', ink: '#ecfdf5', muted: '#a7f3d0' },
        beige: { background: '#f5f0e6', ink: '#3f2e1b', muted: '#6b5842' },
    };

    let autoId = 0;
    const nextId = type => 'hk-' + type + '-' + (++autoId);

    // Кожен тип: css-ключі, які йому потрібні, і функція генерації HTML
    const TYPES = {
        button: { css: ['btn'], render: (n, id) => `<button class="hk-btn" id="${id}" type="button"${actionAttrs(n)}>${esc(n.label || 'Button')}</button>` },
        switch: { css: ['switch'], render: (n, id) =>
            `<label class="hk-switch"><input type="checkbox" id="${id}"${actionAttrs(n)}><span class="hk-track"></span><span>${esc(n.label || 'Switch')}</span></label>` },
        slider: { css: ['slider'], render: (n, id) =>
            `<label class="hk-field"><span class="hk-label">${esc(n.label || 'Slider')}</span><input class="hk-range" type="range" id="${id}" min="${num(n.min, 0)}" max="${num(n.max, 100)}" value="${num(n.value, 50)}"></label>` },
        check: { css: ['check'], render: (n, id) =>
            `<label class="hk-check"><input type="checkbox" id="${id}"><span>${esc(n.label || 'Checkbox')}</span></label>` },
        radio: { css: ['radio'], render: (n, id) => {
            const group = esc(n.group || id);
            const opts = (n.options || ['Option 1', 'Option 2']).map((o, i) =>
                `<label><input type="radio" name="${group}" value="${esc(o)}"${i === 0 ? ' checked' : ''}><span>${esc(o)}</span></label>`).join('');
            return `<fieldset class="hk-radios" id="${id}"><legend>${esc(n.label || 'Choose one')}</legend>${opts}</fieldset>`; } },
        input: { css: ['input'], render: (n, id) =>
            `<label class="hk-field"><span class="hk-label">${esc(n.label || 'Text')}</span><input class="hk-input" type="text" id="${id}" placeholder="${esc(n.placeholder || '')}"></label>` },
        text: { css: [], render: (n) => {
            const lvl = Math.min(3, Math.max(0, num(n.level, 0)));
            return lvl ? `<h${lvl + 1} class="hk-h">${esc(n.label || 'Heading')}</h${lvl + 1}>` : `<p class="hk-text">${esc(n.label || 'Text')}</p>`; } },
        value: { css: ['value'], render: (n, id) =>
            `<div class="hk-value" id="${id}" data-source="${esc(n.source || '')}"${pollAttrs(n)}><span class="hk-label">${esc(n.label || 'Sensor')}</span><span class="hk-value-num">${esc(n.value == null ? '--' : n.value)}</span><span class="hk-unit">${esc(n.unit || '')}</span></div>` },
        led: { css: ['led'], render: (n, id) =>
            `<span class="hk-led-wrap"><span class="hk-led" id="${id}" data-state="${n.on ? 'on' : 'off'}"></span><span>${esc(n.label || 'LED')}</span></span>` },
        table: { css: ['table'], render: (n, id, ctx) => {
            const rows = Math.max(1, num(n.rows, 2)), cols = Math.max(1, num(n.cols, 2));
            const cells = n.cells || [];
            let html = `<table class="hk-table" id="${id}">`;
            for (let r = 0; r < rows; r++) {
                html += '<tr>';
                for (let c = 0; c < cols; c++) {
                    const kids = (cells[r] && cells[r][c]) || [];
                    html += '<td>' + kids.map(k => renderNode(k, ctx)).join('') + '</td>';
                }
                html += '</tr>';
            }
            return html + '</table>'; } },
        box: { css: ['box'], render: (n, id, ctx) =>
            `<div class="hk-box" id="${id}">${(n.children || []).map(k => renderNode(k, ctx)).join('')}</div>` },
    };

    function num(v, d) { const x = Number(v); return Number.isFinite(x) ? x : d; }

    // Позиція для майбутнього перетягування: абсолютне розміщення, якщо задано pos
    const REF_W = 800, REF_H = 600;          // еталонне полотно конструктора
    const pct = v => String(Number(Number(v).toFixed(3)));

    // Стиль елемента з дерева: розмір шрифту і колір тексту (обгортка з inline-стилем)
    // Стиль елемента — у style.css (правило #s-id); тут лише id і data-атрибути для розбору назад
    function styleWrap(n, id, html) {
        const st = n.style || {};
        if (!st.theme && !st.fontSize) return html;
        const attrs = (st.theme && ELEMENT_THEMES[st.theme] ? ' data-theme="' + esc(st.theme) + '"' : '') +
            (st.fontSize ? ' data-font-size="' + esc(String(st.fontSize).replace(/[^0-9.a-z%]/gi, '')) + '"' : '');
        return '<div id="s-' + id + '"' + attrs + '>' + html + '</div>';
    }

    // Ідентифікатори: власні або детерміновані за позицією (однакові для HTML і CSS)
    function withIds(list, prefix) {
        return (list || []).map((n, i) => {
            const id = n.id || (prefix + i);
            const c = Object.assign({}, n, { id });
            if (n.children) c.children = withIds(n.children, id + '-');
            if (n.cells) c.cells = n.cells.map((row, r) => (row || []).map((cell, k) => withIds(cell, id + '-' + r + '-' + k + '-')));
            return c;
        });
    }

    // Опитування показника: data-poll (маршрут) і data-interval (мс)
    function pollAttrs(n) {
        if (!n.poll || !n.poll.route) return '';
        return ' data-poll="' + esc(n.poll.route) + '" data-interval="' + esc(String(n.poll.interval || 1000)) + '"';
    }

    // Атрибути дії кнопки: data-action / data-target (для обробника в <script>)
    function actionAttrs(n) {
        const a = n.action;
        if (!a || a.type !== 'board' || !a.route) return '';
        return ' data-route="' + esc(a.route) + '"' + (a.value ? ' data-value="' + esc(a.value) + '"' : '');
    }

    function renderNode(n, ctx) {
        const def = TYPES[n.type];
        if (!def) throw new Error('Unknown element type: ' + n.type);
        const id = esc(n.id || nextId(n.type));
        def.css.forEach(k => ctx.css.add(k));
        const html = styleWrap(n, id, def.render(n, id, ctx));
        if (n.pos) {
            const x = pct(num(n.pos.x, 0) * 100 / REF_W), y = pct(num(n.pos.y, 0) * 100 / REF_H);
            return `<div class="hk-abs" id="w-${id}" data-x="${x}" data-y="${y}">${html}</div>`;
        }
        return html;
    }

    // Скрипт сторінки: кнопка надсилає значення на плату (GET /маршрут?v=значення). Логіки тут немає.
    const ACTION_SCRIPT = [
        "(function () {",
        "  function send(el, value) {",
        "    var url = '/' + encodeURIComponent(el.getAttribute('data-route')) + '?v=' + encodeURIComponent(value);",
        "    fetch(url, { cache: 'no-store' })",
        "      .then(function (r) { return r.text(); })",
        "      .then(function (t) { el.setAttribute('data-last', t); })",
        "      .catch(function (e) { el.setAttribute('data-error', String(e)); });",
        "  }",
        "  document.querySelectorAll('button[data-route]').forEach(function (el) {",
        "    el.addEventListener('click', function () { send(el, el.getAttribute('data-value') || ''); });",
        "  });",
        "  document.querySelectorAll('[data-poll]').forEach(function (el) {",
        "    var box = el.querySelector('.hk-value-num');",
        "    function tick() {",
        "      fetch('/' + encodeURIComponent(el.getAttribute('data-poll')), { cache: 'no-store' })",
        "        .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.text(); })",
        "        .then(function (t) { if (box) box.textContent = t; })",
        "        .catch(function () { if (box) box.textContent = '--'; });",
        "    }",
        "    tick();",
        "    setInterval(tick, parseInt(el.getAttribute('data-interval') || '1000', 10));",
        "  });",
        "  document.querySelectorAll('input[type=checkbox][data-route]').forEach(function (el) {",
        "    el.addEventListener('change', function () { send(el, el.checked ? 'on' : 'off'); });",
        "  });",
        "})();",
    ].join('\n');

    // Правила для кожного елемента: позиція (#w-id) і колір/розмір (#s-id). Ідентифікатори — як у HTML.
    function elementRules(nodes) {
        const out = [];
        const walk = list => (list || []).forEach(n => {
            if (n.pos) out.push('#w-' + n.id + '{position:absolute;left:' + pct(num(n.pos.x, 0) * 100 / REF_W) + '%;top:' + pct(num(n.pos.y, 0) * 100 / REF_H) + '%}');
            const st = n.style || {};
            const th = ELEMENT_THEMES[st.theme];
            const parts = [];
            if (st.fontSize) parts.push('font-size:' + String(st.fontSize).replace(/[^0-9.a-z%]/gi, ''));
            if (th) Object.keys(th).forEach(k => parts.push('--' + k + ':' + th[k]));
            if (parts.length) out.push('#s-' + n.id + '{' + parts.join(';') + '}');
            (n.children || []).forEach(c => walk([c]));
            (n.cells || []).forEach(row => (row || []).forEach(cell => walk(cell)));
        });
        walk(withIds(nodes, 'e'));
        return out.join('\n');
    }

    const MANUAL_MARK = '/* Manual CSS edits (CSS tab) */';

    // CSS-файл style.css: тема, стилі всіх елементів, фони сторінок, адаптивність, ручні правки
    function buildStyleCss(custom, nodes) {
        const pages = Object.keys(PAGE_THEMES).map(k => {
            const p = PAGE_THEMES[k];
            return 'body[data-page="' + k + '"]{--ink:' + p.ink + ';--muted:' + p.muted + ';background:' + p.background + ';color:var(--ink)}';
        }).join('\n');
        // Вузькі екрани (телефон): елементи йдуть один під одним, а не за координатами
        const mobile = '@media (max-width:640px){.hk-canvas{display:block}.hk-abs{position:static!important;left:auto!important;top:auto!important;margin:0 0 12px}}';
        return [THEME_CSS, Object.values(CSS).join('\n'), '.hk-abs{position:absolute}', pages, elementRules(nodes || []), mobile,
            MANUAL_MARK, custom || ''].join('\n');
    }

    // Ручні правки — після позначки. Текст без позначки вважається ручними правками (старі проєкти).
    function extractManualCss(text) {
        const s = String(text || '');
        const i = s.indexOf(MANUAL_MARK);
        return i === -1 ? s : s.slice(i + MANUAL_MARK.length).replace(/^\n/, '');
    }

    // Повний style.css: базова частина з поточної сторінки + ручні правки з попереднього тексту
    function mergeCss(text, nodes) { return buildStyleCss(extractManualCss(text), nodes); }

    // Для перегляду: замінює посилання на style.css вбудованим <style>
    function inlineStyle(html, css) {
        return String(html).replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>');
    }

    // Збирає односторінковий документ: HTML + JavaScript; CSS — у style.css (посилання в <head>)
    function buildDocument(nodes, opts) {
        const o = opts || {};
        const ctx = { css: new Set() };
        const withId = withIds(nodes, 'e');
        const body = withId.map(n => renderNode(n, ctx)).join('\n');
        const page = PAGE_THEMES[o.page] ? o.page : 'navy';
        const hasActions = withId.some(function walk(n) {
            if (n.action && n.action.type === 'board') return true;
            if (n.poll && n.poll.route) return true;
            return (n.children || []).some(walk) || (n.cells || []).some(row => (row || []).some(cell => cell.some(walk)));
        });
        return [
            '<!doctype html>',
            '<html lang="' + esc(o.lang || 'en') + '">',
            '<head>',
            '<meta charset="utf-8">',
            '<meta name="viewport" content="width=device-width, initial-scale=1">',
            '<title>' + esc(o.title || 'My page') + '</title>',
            '<link rel="stylesheet" href="style.css">',
            '</head>',
            '<body data-page="' + esc(page) + '">',
            '<main class="hk-canvas">',
            body,
            '</main>',
            '<script>',
            hasActions ? ACTION_SCRIPT : '// No actions yet: add a button action in the builder.',
            '</script>',
            '</body>',
            '</html>',
            ''
        ].join('\n');
    }

    // Рендер одного елемента без позиції (для полотна конструктора, яке позиціонує сам)
    function renderNodeHtml(n) {
        const copy = Object.assign({}, n);
        delete copy.pos;
        return renderNode(copy, { css: new Set() });
    }

    // CSS лише для типів, які використані в дереві (включно з вкладеними елементами таблиці і блоків)
    function elementCss(nodes) {
        const keys = new Set();
        const walk = list => (list || []).forEach(n => {
            const def = TYPES[n.type];
            if (def) def.css.forEach(k => keys.add(k));
            (n.children || []).forEach(c => walk([c]));
            (n.cells || []).forEach(row => (row || []).forEach(cell => walk(cell)));
        });
        walk(nodes);
        return Array.from(keys).map(k => CSS[k]).join('\n');
    }

    const TYPE_NAMES = Object.keys(TYPES);
    const api = { buildDocument, buildStyleCss, mergeCss, extractManualCss, elementRules, withIds, inlineStyle, renderNodeHtml, elementCss, TYPE_NAMES, THEME_CSS, CSS, esc, ELEMENT_THEMES, PAGE_THEMES };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.HtmlKit = api;
})(typeof window !== 'undefined' ? window : globalThis);
