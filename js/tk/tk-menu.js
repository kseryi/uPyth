// =====================================================================
// js/tk/tk-menu.js — Menu (рядок меню, випадаючі та контекстні меню) для симуляції tkinter
// Вигляд наближений до рідних меню Windows, на яких працює справжній Tk.
// =====================================================================
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.UpyTkMenu = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    function tclError(msg) { const e = new Error(msg); e.tclError = true; return e; }

    const ENTRY_OPTS = ['label', 'command', 'accelerator', 'state', 'underline', 'menu', 'variable', 'onvalue', 'offvalue', 'value', 'indicatoron',
        'background', 'foreground', 'activebackground', 'activeforeground', 'font', 'image', 'compound', 'columnbreak', 'hidemargin', 'selectcolor', 'bitmap'];
    const TYPES = ['command', 'cascade', 'checkbutton', 'radiobutton', 'separator', 'tearoff'];

    // Контролер усіх меню рушія: відкриті спливні вікна, рядки меню вікон
    function createController(env) {
        const doc = env.doc;
        const C = { open: [], eid: 1, bars: new Map() };

        function mk(cls, tag) { const d = doc.createElement(tag || 'div'); d.className = cls; return d; }

        function closeAll() {
            for (const p of C.open) if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
            C.open = [];
            for (const b of C.bars.values()) { b.active = null; paintBar(b); }
            doc.removeEventListener('mousedown', outside, true);
            doc.removeEventListener('keydown', keys, true);
        }
        function outside(e) {
            for (const p of C.open) if (p.el.contains(e.target)) return;
            for (const b of C.bars.values()) if (b.el.contains(e.target)) return;
            closeAll();
        }
        function closeFrom(level) {
            while (C.open.length > level) { const p = C.open.pop(); if (p.el.parentNode) p.el.parentNode.removeChild(p.el); }
        }
        function ensureListeners() { doc.addEventListener('mousedown', outside, true); doc.addEventListener('keydown', keys, true); }

        // ---------- модель
        function makeMenu(w) {
            const mn = { w, items: [], tearoffEntry: false };
            const o = () => w.opts;

            function resolve(spec, forInsert) {
                if (spec === undefined || spec === null) return -1;
                const s = String(spec);
                if (s === 'end' || s === 'last') return forInsert ? mn.items.length : mn.items.length - 1;
                if (s === 'none') return -1;
                if (/^-?\d+$/.test(s)) { const n = parseInt(s, 10); return forInsert ? Math.max(0, Math.min(mn.items.length, n)) : n; }
                if (s === 'active') return mn.active === undefined ? -1 : mn.active;
                for (let i = 0; i < mn.items.length; i++) if (mn.items[i].label === s) return i;
                if (/^@/.test(s)) return -1;
                throw tclError('bad menu entry index "' + s + '"');
            }
            function need(i) {
                if (i < 0 || i >= mn.items.length) throw tclError('bad menu entry index "' + i + '"');
                return mn.items[i];
            }
            function check(type, opts) {
                if (TYPES.indexOf(type) < 0) throw tclError('bad menu entry type "' + type + '": must be cascade, checkbutton, command, radiobutton, separator, or tearoff');
                for (const k of Object.keys(opts)) if (ENTRY_OPTS.indexOf(k) < 0) throw tclError('unknown option "-' + k + '"');
                if (opts.state !== undefined && ['normal', 'active', 'disabled'].indexOf(opts.state) < 0) throw tclError('bad state "' + opts.state + '": must be active, disabled, or normal');
                for (const k of ['foreground', 'background', 'activebackground', 'activeforeground']) if (opts[k] !== undefined && opts[k] !== '' && env.color(opts[k]) === null) throw tclError('unknown color name "' + opts[k] + '"');
            }
            function newEntry(type, opts) {
                check(type, opts || {});
                const e = Object.assign({ type, eid: C.eid++, state: 'normal', label: '' }, opts || {});
                if (type === 'checkbutton') { if (e.onvalue === undefined) e.onvalue = 1; if (e.offvalue === undefined) e.offvalue = 0; }
                if (type === 'radiobutton' && e.value === undefined) e.value = e.label;
                return e;
            }
            function changed() { env.menuChanged(mn); }
            const isOn = e => {
                if (e.type === 'checkbutton') return String(env.varGet(e.variable === undefined ? '' : e.variable)) === String(e.onvalue);
                if (e.type === 'radiobutton') return String(env.varGet(e.variable === undefined ? '' : e.variable)) === String(e.value);
                return false;
            };
            mn.isOn = isOn;

            function invoke(e, sync) {
                if (e.state === 'disabled') return null;
                if (e.type === 'checkbutton') { if (e.variable !== undefined) env.varSet(e.variable, isOn(e) ? e.offvalue : e.onvalue); }
                else if (e.type === 'radiobutton') { if (e.variable !== undefined) env.varSet(e.variable, e.value); }
                if (e.type !== 'cascade' && e.type !== 'separator' && e.type !== 'tearoff' && e.command) {
                    if (sync) return e.eid;
                    env.dispatch({ kind: 'menucmd', id: w.id, eid: e.eid });
                }
                return null;
            }
            mn.invoke = invoke;

            function ensureInit() {
                if (mn.inited) return; mn.inited = true;
                const t = o().tearoff; if (t !== false && t !== 0 && t !== '0' && mn.items.length === 0) mn.items.push(newEntry('tearoff', {}));
            }
            mn.exec = function (method, a) {
                if (method !== 'init') ensureInit();
                switch (method) {
                    case 'init': return null;
                    case 'add': { const e = newEntry(a[0], a[1]); mn.items.push(e); changed(); return e.eid; }
                    case 'insert': { const i = resolve(a[0], true); const e = newEntry(a[1], a[2]); mn.items.splice(i, 0, e); changed(); return e.eid; }
                    case 'delete': {
                        let i = resolve(a[0]); let j = a[1] === undefined || a[1] === null ? i : resolve(a[1]);
                        if (i < 0 && a[0] !== undefined) i = 0; if (j >= mn.items.length) j = mn.items.length - 1;
                        if (mn.items.length === 0 || j < i) return [];
                        const rm = mn.items.splice(Math.max(0, i), j - Math.max(0, i) + 1); changed(); return rm.map(e => e.eid);
                    }
                    case 'entryconfigure': {
                        const e = need(resolve(a[0])); const opts = a[1] || {}; check(e.type, opts);
                        Object.assign(e, opts); changed(); return null;
                    }
                    case 'entrycget': { const e = need(resolve(a[0])); const v = e[a[1]]; if (ENTRY_OPTS.indexOf(String(a[1])) < 0) throw tclError('unknown option "-' + a[1] + '"'); return v === undefined ? '' : v; }
                    case 'index': { const i = resolve(a[0]); return i < 0 ? null : i; }
                    case 'type': return need(resolve(a[0])).type;
                    case 'eid': return need(resolve(a[0])).eid;
                    case 'invoke': { const e = need(resolve(a[0])); return invoke(e, true); }
                    case 'post': case 'tk_popup': { popup(mn, Number(a[0]) || 0, Number(a[1]) || 0); return null; }
                    case 'unpost': closeAll(); return null;
                    case 'activate': mn.active = resolve(a[0]); return null;
                    case 'size': return mn.items.length;
                    case 'labels': return mn.items.map(e => e.label);
                    default: throw tclError('unsupported menu method "' + method + '"');
                }
            };
            return mn;
        }

        // ---------- вигляд
        function styleFor(mn) {
            const o = mn.w.opts;
            return {
                bg: env.color(o.bg || 'SystemMenu') || '#f0f0f0',
                fg: env.color(o.fg || 'SystemMenuText') || '#000',
                dis: env.color(o.disabledforeground || 'SystemDisabledText') || '#6d6d6d',
            };
        }
        function entryRow(mn, e, level, index) {
            const st = styleFor(mn);
            if (e.type === 'tearoff') return null;
            if (e.type === 'separator') { const s = mk('tk-menu-sep'); return s; }
            const row = mk('tk-menu-row'); row.dataset.i = String(index);
            const dis = e.state === 'disabled';
            row.style.color = dis ? st.dis : (env.color(e.foreground) || st.fg);
            if (e.background) row.style.background = env.color(e.background) || '';
            if (e.font) row.style.font = env.fontCss(e.font);
            const ind = mk('tk-menu-ind', 'span');
            if (e.type === 'checkbutton' && mn.isOn(e)) ind.textContent = '✓';
            if (e.type === 'radiobutton' && mn.isOn(e)) ind.textContent = '•';
            const lab = mk('tk-menu-label', 'span'); lab.textContent = e.label === undefined ? '' : String(e.label);
            if (e.underline !== undefined && e.underline !== '' && Number(e.underline) >= 0 && lab.textContent) {
                const u = Number(e.underline), t = lab.textContent; lab.textContent = '';
                lab.appendChild(doc.createTextNode(t.slice(0, u)));
                const sp = mk('', 'u'); sp.textContent = t.charAt(u); lab.appendChild(sp); lab.appendChild(doc.createTextNode(t.slice(u + 1)));
            }
            const acc = mk('tk-menu-acc', 'span'); acc.textContent = e.accelerator || '';
            const arrow = mk('tk-menu-arrow', 'span'); arrow.textContent = e.type === 'cascade' ? '▸' : '';
            row.appendChild(ind); row.appendChild(lab); row.appendChild(acc); row.appendChild(arrow);
            row.addEventListener('mouseenter', () => {
                if (dis) return;
                for (const r of row.parentNode.children) r.classList.remove('tk-menu-active');
                row.classList.add('tk-menu-active'); mn.active = index;
                closeFrom(level + 1);
                if (e.type === 'cascade') openCascade(mn, e, row, level);
            });
            row.addEventListener('mousedown', ev => ev.preventDefault());
            row.addEventListener('mouseup', ev => {
                ev.stopPropagation();
                if (dis) return;
                if (e.type === 'cascade') { closeFrom(level + 1); openCascade(mn, e, row, level); return; }
                closeAll(); mn.invoke(e);
            });
            return row;
        }
        function buildPopup(mn, level) {
            const st = styleFor(mn);
            const el = mk('tk-menu'); el.style.background = st.bg; el.style.color = st.fg;
            if (mn.w.opts.font) el.style.font = env.fontCss(mn.w.opts.font);
            let any = false;
            mn.items.forEach((e, i) => { const r = entryRow(mn, e, level, i); if (r) { el.appendChild(r); any = true; } });
            if (!any) el.style.minHeight = '4px';
            return el;
        }
        function place(el, x, y) {
            env.host.appendChild(el);
            const hr = env.host.getBoundingClientRect ? env.host.getBoundingClientRect() : { width: 0, height: 0 };
            el.style.left = x + 'px'; el.style.top = y + 'px';
            const w = el.offsetWidth, h = el.offsetHeight;
            if (hr.width && x + w > hr.width) el.style.left = Math.max(0, hr.width - w) + 'px';
            if (hr.height && y + h > hr.height) el.style.top = Math.max(0, hr.height - h) + 'px';
        }
        function popup(mn, x, y) {
            closeAll(); ensureListeners();
            const el = buildPopup(mn, 0); C.open.push({ el, mn }); place(el, x, y);
        }
        function openCascade(mn, e, row, level) {
            const sub = e.menu !== undefined ? env.menuOf(e.menu) : null; if (!sub) return;
            const el = buildPopup(sub, level + 1); C.open.push({ el, mn: sub });
            const rr = row.getBoundingClientRect(), hr = env.host.getBoundingClientRect();
            place(el, rr.right - hr.left - 2, rr.top - hr.top - 3);
        }

        // ---------- рядок меню вікна
        function paintBar(b) {
            for (const c of b.el.children) c.classList.toggle('tk-menubar-active', c === b.active);
        }
        function renderBar(win, mn) {
            let b = C.bars.get(win.id);
            if (!mn) { if (b) { if (b.el.parentNode) b.el.parentNode.removeChild(b.el); C.bars.delete(win.id); } return; }
            if (!b) { b = { el: mk('tk-menubar'), win, mn, active: null }; C.bars.set(win.id, b); win.el.insertBefore(b.el, win.body); }
            b.mn = mn; b.el.textContent = '';
            const st = styleFor(mn); b.el.style.background = '#fff'; b.el.style.color = st.fg;
            if (mn.w.opts.font) b.el.style.font = env.fontCss(mn.w.opts.font);
            mn.items.forEach((e, i) => {
                if (e.type === 'tearoff') return;
                const it = mk('tk-menubar-item', 'span'); it.textContent = e.label === undefined ? '' : String(e.label);
                if (e.state === 'disabled') it.style.color = st.dis;
                const show = () => {
                    if (e.state === 'disabled') return;
                    closeAll(); ensureListeners();
                    if (e.type === 'cascade') {
                        const sub = e.menu !== undefined ? env.menuOf(e.menu) : null; if (!sub) return;
                        const el = buildPopup(sub, 0); C.open.push({ el, mn: sub }); b.active = it; paintBar(b);
                        const rr = it.getBoundingClientRect(), hr = env.host.getBoundingClientRect();
                        place(el, rr.left - hr.left, rr.bottom - hr.top);
                    } else { b.active = it; paintBar(b); setTimeout(() => { closeAll(); mn.invoke(e); }, 0); }
                };
                it.addEventListener('mousedown', ev => { ev.preventDefault(); if (b.active === it && C.open.length) closeAll(); else show(); });
                it.addEventListener('mouseenter', () => { if (C.open.length && b.active && b.active !== it) show(); });
                b.el.appendChild(it); void i;
            });
        }

        // ---------- клавіатура
        function keys(e) {
            if (!C.open.length) return;
            const top = C.open[C.open.length - 1]; const rows = Array.from(top.el.querySelectorAll('.tk-menu-row'));
            const cur = rows.findIndex(r => r.classList.contains('tk-menu-active'));
            const setActive = k => { rows.forEach(r => r.classList.remove('tk-menu-active')); if (rows[k]) { rows[k].classList.add('tk-menu-active'); top.mn.active = Number(rows[k].dataset.i); } };
            if (e.key === 'Escape') { e.preventDefault(); if (C.open.length > 1) closeFrom(C.open.length - 1); else closeAll(); }
            else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(rows.length ? (cur + 1) % rows.length : -1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(rows.length ? (cur <= 0 ? rows.length - 1 : cur - 1) : -1); }
            else if (e.key === 'ArrowRight' && cur >= 0) { const en = top.mn.items[Number(rows[cur].dataset.i)]; if (en && en.type === 'cascade') { e.preventDefault(); openCascade(top.mn, en, rows[cur], C.open.length - 1); const sub = C.open[C.open.length - 1]; const r0 = sub.el.querySelector('.tk-menu-row'); if (r0) { r0.classList.add('tk-menu-active'); sub.mn.active = Number(r0.dataset.i); } } }
            else if (e.key === 'ArrowLeft' && C.open.length > 1) { e.preventDefault(); closeFrom(C.open.length - 1); }
            else if ((e.key === 'Enter' || e.key === ' ') && cur >= 0) { e.preventDefault(); const en = top.mn.items[Number(rows[cur].dataset.i)]; if (en && en.type !== 'cascade') { closeAll(); top.mn.invoke(en); } }
        }

        C.makeMenu = makeMenu; C.closeAll = closeAll; C.renderBar = renderBar; C.popup = popup;
        C.refreshBars = mn => { for (const b of C.bars.values()) if (b.mn === mn) renderBar(b.win, mn); };
        C.isOpen = () => C.open.length > 0;
        return C;
    }

    return { createController };
});
