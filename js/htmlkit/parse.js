/* global module, require, window */
// =====================================================================
// js/htmlkit/parse.js — розбір HTML (згенерованого конструктором) назад у дерево вузлів.
// =====================================================================
// Розпізнає розмітку, яку створює elements.js. Невідома розмітка пропускається
// і рахується в unknown, щоб редактор міг попередити користувача.
// =====================================================================
(function (root) {
    const HK = (typeof module !== 'undefined' && module.exports) ? require('./elements.js') : root.HtmlKit;

    const txt = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
    const num = (v, d) => { const x = Number(v); return Number.isFinite(x) ? x : d; };

    // Стиль-обгортка <div id="s-…" data-theme="…" data-font-size="…"> (стилі — у style.css)
    function readStyle(el) {
        const st = {};
        const theme = el.getAttribute('data-theme');
        if (theme) st.theme = theme;
        const fs = el.getAttribute('data-font-size');
        if (fs) st.fontSize = fs;
        return Object.keys(st).length ? st : null;
    }

    const REF_W = 800, REF_H = 600;      // еталонне полотно (як у elements.js)

    // Позиція: data-x / data-y (відсотки від полотна); для старих проєктів — стиль px
    function readPos(el) {
        if (el.hasAttribute('data-x') && el.hasAttribute('data-y')) {
            return { x: Math.round(Number(el.getAttribute('data-x')) * REF_W / 100), y: Math.round(Number(el.getAttribute('data-y')) * REF_H / 100) };
        }
        const m = (el.getAttribute('style') || '').match(/left:\s*(-?[\d.]+)px;\s*top:\s*(-?[\d.]+)px/);
        return m ? { x: Math.round(Number(m[1])), y: Math.round(Number(m[2])) } : null;
    }

    let unknown = 0;

    // Елемент (без обгортки позиції) → вузол; null, якщо розмітка невідома
    function elementToNode(el) {
        const inner = el.querySelector('[id]');
        const id = el.id || (inner ? inner.id : undefined) || undefined;
        const withId = n => { if (id) n.id = id; return n; };
        const cls = el.classList;
        if (el.tagName === 'BUTTON' && cls.contains('hk-btn')) {
            const n = { type: 'button', label: txt(el) };
            const act = el.getAttribute('data-action');
            if (act === 'board' || el.getAttribute('data-route')) n.action = { type: 'board', route: el.getAttribute('data-route') || '', value: el.getAttribute('data-value') || '' };
            return withId(n);
        }
        if (el.tagName === 'LABEL' && cls.contains('hk-switch')) {
            const sp = el.querySelectorAll('span');
            const n = { type: 'switch', label: txt(sp[sp.length - 1]) };
            const inp = el.querySelector('input');
            if (inp && inp.getAttribute('data-route')) n.action = { type: 'board', route: inp.getAttribute('data-route'), value: '' };
            return withId(n);
        }
        if (el.tagName === 'LABEL' && cls.contains('hk-check')) {
            return withId({ type: 'check', label: txt(el.querySelector('span')) });
        }
        if (el.tagName === 'LABEL' && cls.contains('hk-field')) {
            const input = el.querySelector('input');
            if (input && input.type === 'range') {
                return withId({ type: 'slider', label: txt(el.querySelector('.hk-label')), min: num(input.min, 0), max: num(input.max, 100), value: num(input.value, 50) });
            }
            if (input && cls && input.classList.contains('hk-input')) {
                return withId({ type: 'input', label: txt(el.querySelector('.hk-label')), placeholder: input.getAttribute('placeholder') || '' });
            }
        }
        if (el.tagName === 'FIELDSET' && cls.contains('hk-radios')) {
            const inputs = Array.from(el.querySelectorAll('input'));
            return withId({ type: 'radio', label: txt(el.querySelector('legend')), group: inputs.length ? inputs[0].name : '', options: inputs.map(i => i.value) });
        }
        if (el.tagName === 'P' && cls.contains('hk-text')) return withId({ type: 'text', level: 0, label: txt(el) });
        if (/^H[2-4]$/.test(el.tagName) && cls.contains('hk-h')) return withId({ type: 'text', level: Number(el.tagName[1]) - 1, label: txt(el) });
        if (el.tagName === 'DIV' && cls.contains('hk-value')) {
            const n = { type: 'value', label: txt(el.querySelector('.hk-label')), value: txt(el.querySelector('.hk-value-num')), unit: txt(el.querySelector('.hk-unit')), source: el.getAttribute('data-source') || '' };
            if (el.getAttribute('data-poll')) n.poll = { route: el.getAttribute('data-poll'), interval: num(el.getAttribute('data-interval'), 1000) };
            return withId(n);
        }
        if (el.tagName === 'SPAN' && cls.contains('hk-led-wrap')) {
            const led = el.querySelector('.hk-led'); const sp = el.querySelectorAll('span');
            return withId({ type: 'led', on: !!led && led.getAttribute('data-state') === 'on', label: txt(sp[sp.length - 1]) });
        }
        if (el.tagName === 'TABLE' && cls.contains('hk-table')) {
            const rows = Array.from(el.querySelectorAll('tr'));
            const cols = rows.length ? rows[0].querySelectorAll('td').length : 1;
            const cells = rows.map(tr => Array.from(tr.querySelectorAll('td')).map(td => childrenToNodes(td)));
            return withId({ type: 'table', rows: rows.length, cols, cells });
        }
        if (el.tagName === 'DIV' && cls.contains('hk-box')) {
            return withId({ type: 'box', children: childrenToNodes(el) });
        }
        return null;
    }

    // Дочірні елементи: стиль-обгортка, позиція або звичайний елемент
    function childrenToNodes(container) {
        const out = [];
        Array.from(container.children).forEach(child => {
            const pos = child.classList.contains('hk-abs') ? readPos(child) : null;
            const target = child.classList.contains('hk-abs') ? child.firstElementChild : child;
            if (!target) { unknown += 1; return; }
            let style = null, inner = target;
            if (target.tagName === 'DIV' && !target.className && target.firstElementChild) {
                style = readStyle(target);
                if (style) inner = target.firstElementChild;
            }
            const n = elementToNode(inner);
            if (!n) { unknown += 1; return; }
            if (style) n.style = style;
            if (pos) n.pos = pos;
            if (child.id && child.id.indexOf('w-') === 0) n.id = child.id.slice(2);
            out.push(n);
        });
        return out;
    }

    // Розбір документа з коду. Повертає { ok, nodes, unknown }
    function parsePage(html, DOMParserCtor) {
        const P = DOMParserCtor || (typeof window !== 'undefined' ? window.DOMParser : null);
        if (!P) return { ok: false, nodes: [], unknown: 0, error: 'No DOMParser' };
        unknown = 0;
        const doc = new P().parseFromString(String(html || ''), 'text/html');
        const main = doc.querySelector('main.hk-canvas');
        if (!main) return { ok: false, nodes: [], unknown: 0, error: 'No <main class="hk-canvas">' };
        const nodes = childrenToNodes(main);
        const page = (doc.body && doc.body.getAttribute('data-page')) || main.getAttribute('data-page') || 'navy';
        return { ok: true, nodes, unknown, page };
    }

    const api = { parsePage, HK };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.HtmlParse = api;
})(typeof window !== 'undefined' ? window : globalThis);
