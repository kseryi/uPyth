// =====================================================================
// js/tk/tk-engine.js — рушій віджетів Tk у DOM (без залежності від Skulpt)
// =====================================================================
// Рушій тримає дерево віджетів, малює їх у DOM, обчислює розкладку
// (tk-layout.js), обробляє події та змінні. Із Python (Skulpt) він
// з'єднується тонкою обгорткою tk-skulpt.js: усе, що має виконатися в
// Python (command=, bind, after, trace), повертається через hooks.dispatch.
// =====================================================================
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./tk-layout.js'), require('./tk-colors.js'), require('./tk-canvas.js'), require('./tk-text.js'), require('./tk-menu.js'));
    else root.UpyTkEngine = factory(root.UpyTkLayout, root.UpyTkColors, root.UpyTkCanvas, root.UpyTkText, root.UpyTkMenu);
})(typeof self !== 'undefined' ? self : this, function (Layout, Colors, CanvasMod, TextMod, MenuMod) {
    'use strict';

    const CONTAINERS = new Set(['tk', 'toplevel', 'frame', 'labelframe']);
    const TEXTUAL = new Set(['label', 'button', 'checkbutton', 'radiobutton']);

    // Типові параметри (Tk 8.6, Windows).
    const DEFAULTS = {
        tk: { bg: 'SystemButtonFace' },
        toplevel: { bg: 'SystemButtonFace' },
        frame: { bg: 'SystemButtonFace', bd: 0, relief: 'flat', width: 0, height: 0, padx: 0, pady: 0, highlightthickness: 0 },
        labelframe: { bg: 'SystemButtonFace', bd: 2, relief: 'groove', width: 0, height: 0, padx: 0, pady: 0, highlightthickness: 0, text: '', labelanchor: 'nw' },
        label: { bg: 'SystemButtonFace', fg: 'SystemButtonText', bd: 1, relief: 'flat', padx: 1, pady: 1, highlightthickness: 0, anchor: 'center', justify: 'center', text: '', state: 'normal', wraplength: 0 },
        button: { bg: 'SystemButtonFace', fg: 'SystemButtonText', bd: 2, relief: 'raised', padx: 11, pady: 1, highlightthickness: 1, anchor: 'center', justify: 'center', text: '', state: 'normal', wraplength: 0, activebackground: 'SystemButtonFace', activeforeground: 'SystemButtonText', disabledforeground: 'SystemDisabledText', overrelief: '' },
        checkbutton: { bg: 'SystemButtonFace', fg: 'SystemButtonText', bd: 2, relief: 'flat', padx: 1, pady: 1, highlightthickness: 1, anchor: 'w', justify: 'center', text: '', state: 'normal', wraplength: 0, selectcolor: 'SystemWindow', indicatoron: true, onvalue: 1, offvalue: 0, disabledforeground: 'SystemDisabledText' },
        radiobutton: { bg: 'SystemButtonFace', fg: 'SystemButtonText', bd: 2, relief: 'flat', padx: 1, pady: 1, highlightthickness: 1, anchor: 'w', justify: 'center', text: '', state: 'normal', wraplength: 0, selectcolor: 'SystemWindow', indicatoron: true, value: '', disabledforeground: 'SystemDisabledText' },
        entry: { bg: 'SystemWindow', fg: 'SystemWindowText', bd: 2, relief: 'sunken', padx: 1, pady: 1, highlightthickness: 1, width: 20, justify: 'left', state: 'normal', show: '', insertbackground: 'SystemWindowText', readonlybackground: 'SystemButtonFace', disabledbackground: 'SystemButtonFace', disabledforeground: 'SystemDisabledText' },
        spinbox: { bg: 'SystemWindow', fg: 'SystemWindowText', bd: 2, relief: 'sunken', padx: 1, pady: 1, highlightthickness: 1, width: 20, justify: 'left', state: 'normal', from: 0, to: 0, increment: 1, wrap: false, values: null, readonlybackground: 'SystemButtonFace' },
        scale: { bg: 'SystemButtonFace', fg: 'SystemWindowText', bd: 2, relief: 'flat', padx: 0, pady: 0, highlightthickness: 1, orient: 'vertical', from: 0, to: 100, resolution: 1, length: 100, width: 15, sliderlength: 30, showvalue: true, tickinterval: 0, state: 'normal', label: '', troughcolor: 'SystemScrollbar', digits: 0 },
        listbox: { bg: 'SystemWindow', fg: 'SystemWindowText', bd: 2, relief: 'sunken', padx: 0, pady: 0, highlightthickness: 1, width: 20, height: 10, selectmode: 'browse', state: 'normal', selectbackground: 'SystemHighlight', selectforeground: 'SystemHighlightText', exportselection: true, activestyle: 'dotbox' },
        text: { bg: 'SystemWindow', fg: 'SystemWindowText', bd: 2, relief: 'sunken', padx: 1, pady: 1, highlightthickness: 1, width: 80, height: 24, state: 'normal', wrap: 'char', undo: false, insertbackground: 'SystemWindowText', selectbackground: 'SystemHighlight', selectforeground: 'SystemHighlightText' },
        canvas: { bg: 'SystemButtonFace', bd: 0, relief: 'flat', highlightthickness: 1, width: 378, height: 265, state: 'normal' },
        combobox: { bg: 'SystemWindow', fg: 'SystemWindowText', bd: 2, relief: 'sunken', padx: 1, pady: 1, highlightthickness: 0, width: 20, justify: 'left', state: 'normal', values: [], height: 10 },
        menu: { bg: 'SystemMenu', fg: 'SystemMenuText', bd: 1, relief: 'flat', tearoff: true, highlightthickness: 0, activebackground: 'SystemHighlight', activeforeground: 'SystemHighlightText', disabledforeground: 'SystemDisabledText' },
        scrollbar: { bg: 'SystemButtonFace', bd: 1, relief: 'sunken', highlightthickness: 0, orient: 'vertical', width: 16 },
    };

    // ttk: сучасніший вигляд (тема vista) — інші відступи й рамки
    const TTK = {
        label: { bd: 0, padx: 0, pady: 0 },
        button: { bd: 1, relief: 'flat', padx: 6, pady: 3, highlightthickness: 0, bg: '#e1e1e1' },
        checkbutton: { bd: 0, padx: 0, pady: 1, highlightthickness: 0 },
        radiobutton: { bd: 0, padx: 0, pady: 1, highlightthickness: 0 },
        entry: { bd: 1, relief: 'flat', padx: 2, pady: 3, highlightthickness: 0 },
        combobox: { bd: 1, relief: 'flat', padx: 2, pady: 3, highlightthickness: 0 },
        spinbox: { bd: 1, relief: 'flat', padx: 2, pady: 3, highlightthickness: 0 },
        frame: {}, labelframe: { bd: 1, relief: 'solid' },
        scale: { bd: 0, highlightthickness: 0, length: 100, showvalue: false, width: 14, sliderlength: 16 },
    };

    const DEFAULT_FONT = { family: 'TkDefaultFont', size: 9, weight: 'normal', slant: 'roman', underline: false, overstrike: false };

    function tclError(msg) { const e = new Error(msg); e.tclError = true; return e; }

    function create(opts0) {
        const doc = opts0.doc || (typeof document !== 'undefined' ? document : null);
        const host = opts0.host;
        const hooks = opts0.hooks || {};
        const E = { widgets: new Map(), vars: new Map(), timers: new Map(), fonts: {}, images: {}, nextImg: 1, wins: [], nextId: 1, quit: false, finished: false };
        let ctx2d = null;
        const dispatch = ev => { if (hooks.dispatch) return hooks.dispatch(ev); };
        const menuCtl = MenuMod.createController({
            doc, host,
            color: c => Colors.resolve(c),
            fontCss: f => Colors.fontCss(Colors.parseFont(f, E.fonts)),
            varGet: n => varGet(n), varSet: (n, v) => varSet(n, v, null),
            dispatch: ev => dispatch(ev),
            menuOf: id => { const m = E.widgets.get(Number(id)); return m && !m.destroyed ? m.mn : null; },
            menuChanged: mn => menuCtl.refreshBars(mn),
        });

        // ------------------------------------------------ вимірювання тексту
        function textCtx() {
            if (ctx2d !== null) return ctx2d;
            try { const c = doc.createElement('canvas'); ctx2d = c.getContext && c.getContext('2d'); } catch (e) { ctx2d = false; }
            if (!ctx2d) ctx2d = false;
            return ctx2d;
        }
        function measure(text, font) {
            const f = Colors.parseFont(font || DEFAULT_FONT, E.fonts);
            const px = Colors.fontPx(f);
            const c = textCtx();
            if (c) { c.font = Colors.fontCss(f); return c.measureText(String(text)).width; }
            return String(text).length * px * 0.56;
        }
        function lineHeight(font) {
            const f = Colors.parseFont(font || DEFAULT_FONT, E.fonts);
            return Math.round(Colors.fontPx(f) * 1.25);
        }
        const charW = font => Math.max(1, Math.round(measure('0', font)));

        // ------------------------------------------------ допоміжне
        function get(id) {
            const w = E.widgets.get(id);
            if (!w) throw tclError('bad window path name');
            return w;
        }
        function color(w, key) {
            const v = w.opts[key];
            const c = Colors.resolve(v);
            if (c === null) throw tclError('unknown color name "' + v + '"');
            return c;
        }
        function winOf(w) { while (w && w.kind !== 'tk' && w.kind !== 'toplevel') w = w.parent; return w; }
        function fontOf(w) { return Colors.parseFont(w.opts.font !== undefined && w.opts.font !== null ? w.opts.font : DEFAULT_FONT, E.fonts); }
        const num = (v, d) => { const n = Number(v); return isFinite(n) ? n : d; };
        const px = v => {
            if (typeof v === 'number') return Math.round(v);
            const m = String(v).trim().match(/^(-?[\d.]+)([cmip]?)$/);
            if (!m) throw tclError('bad screen distance "' + v + '"');
            const k = { '': 1, c: 37.8, m: 3.78, i: 96, p: 96 / 72 }[m[2]];
            return Math.round(parseFloat(m[1]) * k);
        };

        // ------------------------------------------------ змінні
        function varGet(name) { const v = E.vars.get(name); return v ? v.value : ''; }
        function varSet(name, value, fromWidget) {
            let v = E.vars.get(name);
            if (!v) { v = { value: '', subs: new Set() }; E.vars.set(name, v); }
            v.value = value;
            for (const id of Array.from(v.subs)) {
                const w = E.widgets.get(id);
                if (w && !(fromWidget && w.id === fromWidget)) { refresh(w); if (TEXTUAL.has(w.kind) && w.opts.textvariable === name) requestLayoutFor(w); }
            }
            dispatch({ kind: 'trace', name, mode: 'write' });
        }
        function varSub(name, id) {
            let v = E.vars.get(name);
            if (!v) { v = { value: '', subs: new Set() }; E.vars.set(name, v); }
            v.subs.add(id);
        }

        // ------------------------------------------------ створення
        function createWidget(kind, parentId, opts) {
            const parent = parentId == null ? null : get(parentId);
            if (!DEFAULTS[kind]) throw tclError('unknown widget class "' + kind + '"');
            if (parent && kind !== 'menu' && !CONTAINERS.has(parent.kind)) throw tclError('bad window path name');
            const id = E.nextId++;
            const isTtk = !!(opts && opts._ttk);
            if (opts && '_ttk' in opts) { opts = Object.assign({}, opts); delete opts._ttk; }
            const w = { id, kind, ttk: isTtk, parent, children: [], opts: Object.assign({}, DEFAULTS[kind], isTtk ? (TTK[kind] || {}) : {}), mgr: null, mo: {}, gridCfg: { rows: {}, cols: {} },
                propagate: true, geom: { x: 0, y: 0, w: 0, h: 0 }, mapped: false, destroyed: false, binds: [], state: {} };
            if (kind === 'tk' || kind === 'toplevel') { w.title = 'tk'; w.userSize = null; w.resizable = [true, true]; w.protocols = {}; }
            // Tk: Entry/Combobox/Spinbox мають власні режими розмірів
            buildDom(w);
            if (parent) parent.children.push(w);
            E.widgets.set(id, w);
            configureWidget(id, opts || {}, true);
            if (kind === 'menu') w.mn.exec('init', []);
            if (kind === 'tk' || kind === 'toplevel') openWindow(w);
            return id;
        }

        function buildDom(w) {
            const el = doc.createElement('div');
            el.className = 'tkw tkw-' + w.kind + (w.ttk ? ' tk-ttk' : '');
            el.dataset.tkid = String(w.id);
            el.style.position = 'absolute';
            el.style.boxSizing = 'border-box';
            w.el = el;
            const inner = doc.createElement('div');
            inner.className = 'tk-in';
            inner.style.boxSizing = 'border-box';
            el.appendChild(inner);
            w.inner = inner;
            switch (w.kind) {
                case 'tk': case 'toplevel': buildWindow(w); break;
                case 'entry': case 'spinbox': case 'combobox': {
                    const inp = doc.createElement('input'); inp.type = 'text'; inp.className = 'tk-input';
                    inner.appendChild(inp); w.input = inp;
                    inp.addEventListener('input', () => {
                        if (w.opts.state === 'readonly' || w.opts.state === 'disabled') return;
                        const tv = w.opts.textvariable;
                        if (tv) varSet(tv, inp.value, w.id);
                        else w.state.text = inp.value;
                    });
                    if (w.kind === 'combobox') buildCombo(w);
                    if (w.kind === 'spinbox') buildSpin(w);
                    break;
                }
                case 'checkbutton': case 'radiobutton': {
                    const ind = doc.createElement('span'); ind.className = 'tk-ind';
                    const txt = doc.createElement('span'); txt.className = 'tk-txt';
                    inner.appendChild(ind); inner.appendChild(txt); w.ind = ind; w.txt = txt;
                    break;
                }
                case 'label': case 'button': {
                    const txt = doc.createElement('span'); txt.className = 'tk-txt'; inner.appendChild(txt); w.txt = txt;
                    break;
                }
                case 'labelframe': {
                    const cap = doc.createElement('span'); cap.className = 'tk-cap'; el.appendChild(cap); w.cap = cap;
                    break;
                }
                case 'scale': buildScale(w); break;
                case 'listbox': buildListbox(w); break;
                case 'canvas': buildCanvas(w); break;
                case 'text': buildText(w); break;
                case 'scrollbar': buildScrollbar(w); break;
                case 'menu': w.mn = menuCtl.makeMenu(w); break;
                default: break;
            }
            attachEvents(w);
        }

        function buildScrollbar(w) {
            const mk = cls => { const d = doc.createElement('div'); d.className = cls; return d; };
            const a1 = mk('tk-sb-arrow tk-sb-a1'), tr = mk('tk-sb-trough'), th = mk('tk-sb-thumb'), a2 = mk('tk-sb-arrow tk-sb-a2');
            tr.appendChild(th); w.inner.appendChild(a1); w.inner.appendChild(tr); w.inner.appendChild(a2);
            w.sb = { a1, a2, tr, th, first: 0, last: 1, timer: null };
            const horiz = () => w.opts.orient === 'horizontal';
            const send = args => { if (!E.finished && !w.destroyed) dispatch({ kind: 'sbcmd', id: w.id, args }); };
            const stopRep = () => { if (w.sb.timer) { clearTimeout(w.sb.timer); w.sb.timer = null; } };
            const hold = (args) => ev => {
                ev.preventDefault(); send(args); stopRep();
                const loop = () => { w.sb.timer = setTimeout(() => { send(args); loop(); }, 60); };
                w.sb.timer = setTimeout(loop, 300);
                const up = () => { stopRep(); doc.removeEventListener('mouseup', up); };
                doc.addEventListener('mouseup', up);
            };
            a1.addEventListener('mousedown', hold(['scroll', -1, 'units']));
            a2.addEventListener('mousedown', hold(['scroll', 1, 'units']));
            tr.addEventListener('mousedown', ev => {
                if (ev.target === th) return;
                const r = tr.getBoundingClientRect(); const pos = horiz() ? ev.clientX - r.left : ev.clientY - r.top; const tot = horiz() ? r.width : r.height;
                const f = tot ? pos / tot : 0; hold(['scroll', f < w.sb.first ? -1 : 1, 'pages'])(ev);
            });
            th.addEventListener('mousedown', ev => {
                ev.preventDefault(); ev.stopPropagation();
                const r = tr.getBoundingClientRect(); const tot = horiz() ? r.width : r.height; const start = horiz() ? ev.clientX : ev.clientY; const f0 = w.sb.first; const size = w.sb.last - w.sb.first;
                const move = e => { const d = ((horiz() ? e.clientX : e.clientY) - start) / (tot || 1); send(['moveto', Math.max(0, Math.min(1 - size, f0 + d))]); };
                const up = () => { doc.removeEventListener('mousemove', move); doc.removeEventListener('mouseup', up); };
                doc.addEventListener('mousemove', move); doc.addEventListener('mouseup', up);
            });
        }
        function refreshScrollbar(w) {
            const o = w.opts, S = w.sb; const horiz = o.orient === 'horizontal'; const th = num(o.width, 16);
            w.inner.style.display = 'flex'; w.inner.style.flexDirection = horiz ? 'row' : 'column';
            const trough = Colors.resolve(o.troughcolor || 'SystemScrollbar') || '#c8c8c8', face = Colors.resolve(o.bg) || '#f0f0f0';
            S.a1.textContent = horiz ? '\u25C0' : '\u25B2'; S.a2.textContent = horiz ? '\u25B6' : '\u25BC';
            for (const a of [S.a1, S.a2]) { a.style.cssText = 'flex:none;display:flex;align-items:center;justify-content:center;font-size:7px;color:#000;background:' + face + ';border:1px solid #a0a0a0;box-sizing:border-box;width:' + th + 'px;height:' + th + 'px;cursor:default;user-select:none;'; }
            S.tr.style.cssText = 'flex:1 1 auto;position:relative;background:' + trough + ';min-width:0;min-height:0;';
            const size = Math.max(0, Math.min(1, S.last - S.first)); const first = Math.max(0, Math.min(1, S.first));
            const mn = th;
            S.th.style.cssText = 'position:absolute;box-sizing:border-box;background:' + face + ';border:1px solid #a0a0a0;border-top-color:#fff;border-left-color:#fff;' + (size >= 1 && first === 0 ? 'display:none;' : '')
                + (horiz ? 'top:0;bottom:0;left:' + (first * 100) + '%;width:max(' + mn + 'px,' + (size * 100) + '%);' : 'left:0;right:0;top:' + (first * 100) + '%;height:max(' + mn + 'px,' + (size * 100) + '%);');
        }
        function buildText(w) {
            w.tx = TextMod.create({
                doc, id: w.id,
                opts: () => w.opts,
                color: c => Colors.resolve(c),
                fontCss: f => Colors.fontCss(Colors.parseFont(f || DEFAULT_FONT, E.fonts)),
                lineHeight: () => lineHeight(fontOf(w)),
                finished: () => E.finished || w.destroyed,
                parseSeq: seq => parseSeq(seq),
                matches: (b, kind, e) => matches(b, kind, e),
                evData: (kind, e) => evData(w, kind, e),
                dispatch: ev => dispatch(ev),
                changed: () => { dispatch({ kind: 'textchanged', id: w.id }); },
                scrollReport: (which, first, last) => { if (w.opts[which + 'scrollcommand']) dispatch({ kind: 'scrollview', id: w.id, which, first, last }); },
            });
            w.input = w.tx.view; w.inner.appendChild(w.tx.view);
        }
        function buildCanvas(w) {
            w.el.tabIndex = 0;
            w.cv = CanvasMod.create({
                doc, id: w.id,
                color: c => Colors.resolve(c),
                measure: (t, f) => measure(t, f),
                lineHeight: f => lineHeight(f),
                fontCss: f => Colors.fontCss(Colors.parseFont(f || DEFAULT_FONT, E.fonts)),
                finished: () => E.finished || w.destroyed,
                parseSeq: seq => parseSeq(seq),
                matches: (b, kind, e) => matches(b, kind, e),
                evData: (kind, e) => canvasEvData(w, kind, e),
                dispatch: ev => dispatch(ev),
                image: id => (E.images && E.images[id]) || null,
            });
            w.inner.appendChild(w.cv.svg);
            w.el.addEventListener('mousedown', () => { if (w.el.focus) w.el.focus(); });
        }
        function canvasEvData(w, kind, e) {
            const d = evData(w, kind, e);
            const r = w.cv.svg.getBoundingClientRect ? w.cv.svg.getBoundingClientRect() : null;
            if (r) { d.x = Math.round((e.clientX || 0) - r.left); d.y = Math.round((e.clientY || 0) - r.top); }
            return d;
        }

        // ---------- вікно (Tk / Toplevel)
        function buildWindow(w) {
            const el = w.el;
            el.className += ' tk-win';
            const bar = doc.createElement('div'); bar.className = 'tk-titlebar';
            const t = doc.createElement('span'); t.className = 'tk-title'; t.textContent = 'tk';
            const close = doc.createElement('button'); close.className = 'tk-close'; close.type = 'button'; close.textContent = '✕'; close.title = 'Close';
            bar.appendChild(t); bar.appendChild(close);
            const body = doc.createElement('div'); body.className = 'tk-body';
            body.style.position = 'relative';
            el.appendChild(bar); el.appendChild(body);
            w.bar = bar; w.titleEl = t; w.body = body; w.inner.style.display = 'none';
            const grip = doc.createElement('div'); grip.className = 'tk-grip'; el.appendChild(grip); w.grip = grip;
            close.addEventListener('click', () => requestClose(w));
            let drag = null;
            grip.addEventListener('mousedown', ev => {
                if (!w.resizable[0] && !w.resizable[1]) return;
                ev.preventDefault();
                drag = { x: ev.clientX, y: ev.clientY, w: w.geom.w, h: w.geom.h };
                const mm = e => { w.userSize = [w.resizable[0] ? Math.max(40, drag.w + e.clientX - drag.x) : drag.w, w.resizable[1] ? Math.max(20, drag.h + e.clientY - drag.y) : drag.h]; layoutWindow(w); };
                const mu = () => { doc.removeEventListener('mousemove', mm); doc.removeEventListener('mouseup', mu); drag = null; };
                doc.addEventListener('mousemove', mm); doc.addEventListener('mouseup', mu);
            });
            // перетягування вікна за заголовок
            bar.addEventListener('mousedown', ev => {
                if (ev.target === close) return;
                const sx = ev.clientX, sy = ev.clientY, ox = parseInt(el.style.left || '0', 10), oy = parseInt(el.style.top || '0', 10);
                const mm = e => { el.style.left = (ox + e.clientX - sx) + 'px'; el.style.top = (oy + e.clientY - sy) + 'px'; };
                const mu = () => { doc.removeEventListener('mousemove', mm); doc.removeEventListener('mouseup', mu); };
                doc.addEventListener('mousemove', mm); doc.addEventListener('mouseup', mu);
            });
        }

        function openWindow(w) {
            const n = E.wins.length;
            w.el.style.left = (12 + n * 24) + 'px'; w.el.style.top = (12 + n * 24) + 'px';
            host.appendChild(w.el);
            E.wins.push(w);
            w.mapped = true;
            scheduleLayout(w);
        }

        function requestClose(w) {
            if (w.protocols && w.protocols.WM_DELETE_WINDOW) { dispatch({ kind: 'protocol', id: w.id, name: 'WM_DELETE_WINDOW' }); return; }
            destroyWidget(w.id);
        }

        function buildCombo(w) {
            const arrow = doc.createElement('span'); arrow.className = 'tk-arrow'; arrow.textContent = '▾';
            w.inner.appendChild(arrow); w.arrow = arrow;
            const toggle = ev => {
                ev.preventDefault();
                if (w.opts.state === 'disabled') return;
                if (w.drop) { closeDrop(w); return; }
                openDrop(w);
            };
            arrow.addEventListener('mousedown', toggle);
            w.input.addEventListener('mousedown', ev => { if (w.opts.state === 'readonly') toggle(ev); });
        }
        function openDrop(w) {
            closeDrop(w);
            const vals = (w.opts.values || []).map(String);
            const d = doc.createElement('div'); d.className = 'tk-drop';
            const r = w.geom;
            const win = winOf(w);
            vals.forEach((v, i) => {
                const row = doc.createElement('div'); row.className = 'tk-drop-row'; row.textContent = v; row.dataset.i = String(i);
                row.addEventListener('mousedown', ev => { ev.preventDefault(); setEntryText(w, v); closeDrop(w); dispatchVirtual(w, '<<ComboboxSelected>>'); });
                d.appendChild(row);
            });
            const abs = absPos(w);
            d.style.left = abs.x + 'px'; d.style.top = (abs.y + r.h) + 'px'; d.style.minWidth = r.w + 'px';
            d.style.maxHeight = (num(w.opts.height, 10) * (lineHeight(fontOf(w)) + 2)) + 'px';
            d.style.font = Colors.fontCss(fontOf(w));
            win.body.appendChild(d); w.drop = d;
            const off = e => { if (!d.contains(e.target) && e.target !== w.arrow) { closeDrop(w); doc.removeEventListener('mousedown', off, true); } };
            doc.addEventListener('mousedown', off, true);
        }
        function closeDrop(w) { if (w.drop) { if (w.drop.parentNode) w.drop.parentNode.removeChild(w.drop); w.drop = null; } }
        function absPos(w) { let x = 0, y = 0, c = w; while (c && c.kind !== 'tk' && c.kind !== 'toplevel') { x += c.geom.x; y += c.geom.y; c = c.parent; } return { x, y }; }
        function buildSpin(w) {
            const col = doc.createElement('span'); col.className = 'tk-spin';
            const up = doc.createElement('span'); up.textContent = '▴'; const dn = doc.createElement('span'); dn.textContent = '▾';
            col.appendChild(up); col.appendChild(dn); w.inner.appendChild(col);
            const step = dir => {
                if (w.opts.state === 'disabled' || w.opts.state === 'readonly' && false) return;
                const vals = w.opts.values;
                if (vals && vals.length) {
                    const list = vals.map(String); let i = list.indexOf(entryText(w)); i = i < 0 ? (dir > 0 ? 0 : list.length - 1) : i + dir;
                    if (i >= list.length) i = w.opts.wrap ? 0 : list.length - 1; if (i < 0) i = w.opts.wrap ? list.length - 1 : 0;
                    setEntryText(w, list[i]);
                } else {
                    const from = num(w.opts.from, 0), to = num(w.opts.to, 0), inc = num(w.opts.increment, 1);
                    let cur = parseFloat(entryText(w)); if (isNaN(cur)) cur = from;
                    let nv = cur + dir * inc;
                    if (to !== from) { if (nv > to) nv = w.opts.wrap ? from : to; if (nv < from) nv = w.opts.wrap ? to : from; }
                    const dec = Math.max((String(inc).split('.')[1] || '').length, (String(from).split('.')[1] || '').length);
                    setEntryText(w, dec ? nv.toFixed(dec) : String(Math.round(nv)));
                }
                dispatch({ kind: 'command', id: w.id });
            };
            up.addEventListener('mousedown', ev => { ev.preventDefault(); step(1); });
            dn.addEventListener('mousedown', ev => { ev.preventDefault(); step(-1); });
        }

        // ---------- Scale / Listbox (власна розмітка)
        function buildScale(w) {
            const lab = doc.createElement('span'); lab.className = 'tk-scale-label';
            const body = doc.createElement('div'); body.className = 'tk-scale-body';
            const vwrap = doc.createElement('div'); vwrap.className = 'tk-scale-vwrap';
            const val = doc.createElement('span'); val.className = 'tk-scale-val'; vwrap.appendChild(val);
            const trough = doc.createElement('div'); trough.className = 'tk-trough';
            const slider = doc.createElement('div'); slider.className = 'tk-slider';
            trough.appendChild(slider);
            body.appendChild(vwrap); body.appendChild(trough);
            w.inner.appendChild(lab); w.inner.appendChild(body);
            w.lab = lab; w.sbody = body; w.vwrap = vwrap; w.trough = trough; w.slider = slider; w.valEl = val;
            w.state.value = 0;
            const setFromEvent = ev => {
                if (w.opts.state === 'disabled') return;
                const r = trough.getBoundingClientRect();
                const horiz = w.opts.orient === 'horizontal';
                const sl = num(w.opts.sliderlength, 30);
                const len = (horiz ? r.width : r.height) - sl;
                if (len <= 0) return;
                const pos = (horiz ? ev.clientX - r.left : ev.clientY - r.top) - sl / 2;
                const f = Math.max(0, Math.min(1, pos / len));
                scaleSet(w, num(w.opts.from, 0) + f * (num(w.opts.to, 100) - num(w.opts.from, 0)), true);
            };
            trough.addEventListener('mousedown', ev => {
                ev.preventDefault(); setFromEvent(ev);
                const mm = e => setFromEvent(e);
                const mu = () => { doc.removeEventListener('mousemove', mm); doc.removeEventListener('mouseup', mu); };
                doc.addEventListener('mousemove', mm); doc.addEventListener('mouseup', mu);
            });
        }
        function scaleRound(w, v) {
            const res = num(w.opts.resolution, 1);
            const from = num(w.opts.from, 0), to = num(w.opts.to, 100);
            let r = v;
            if (res > 0) r = Math.round((v - from) / res) * res + from;
            const lo = Math.min(from, to), hi = Math.max(from, to);
            r = Math.max(lo, Math.min(hi, r));
            const dec = (String(res).split('.')[1] || '').length;
            return Number(r.toFixed(Math.min(10, dec)));
        }
        function scaleSet(w, v, byUser) {
            const r = scaleRound(w, Number(v));
            const changed = r !== w.state.value;
            w.state.value = r;
            if (w.opts.variable) varSet(w.opts.variable, r, w.id);
            refresh(w);
            if (changed && byUser !== undefined) dispatch({ kind: 'command', id: w.id, value: r });
        }
        function listScroll(w) {
            const L = w.list; const h = L.scrollHeight || 0; if (!h || !w.opts.yscrollcommand) return;
            dispatch({ kind: 'scrollview', id: w.id, which: 'y', first: Math.max(0, L.scrollTop / h), last: Math.min(1, (L.scrollTop + L.clientHeight) / h) });
        }
        function buildListbox(w) {
            const list = doc.createElement('div'); list.className = 'tk-list'; w.inner.appendChild(list); w.list = list;
            w.state.items = []; w.state.sel = new Set(); w.state.active = 0; w.state.anchor = null;
            list.addEventListener('scroll', () => listScroll(w));
            list.addEventListener('mousedown', ev => {
                const row = ev.target.closest && ev.target.closest('.tk-row'); if (!row) return;
                if (w.opts.state === 'disabled') return;
                const i = Number(row.dataset.i); listboxClick(w, i, ev);
            });
        }
        function listboxClick(w, i, ev) {
            const mode = w.opts.selectmode;
            const sel = w.state.sel;
            const before = Array.from(sel).sort().join(',');
            if (mode === 'multiple') { sel.has(i) ? sel.delete(i) : sel.add(i); }
            else if (mode === 'extended') {
                if (ev.shiftKey && w.state.anchor !== null) { sel.clear(); const a = Math.min(w.state.anchor, i), b = Math.max(w.state.anchor, i); for (let k = a; k <= b; k++) sel.add(k); }
                else if (ev.ctrlKey || ev.metaKey) { sel.has(i) ? sel.delete(i) : sel.add(i); w.state.anchor = i; }
                else { sel.clear(); sel.add(i); w.state.anchor = i; }
            } else { sel.clear(); sel.add(i); w.state.anchor = i; }
            w.state.active = i;
            refresh(w);
            if (Array.from(sel).sort().join(',') !== before) dispatchVirtual(w, '<<ListboxSelect>>');
        }

        // ------------------------------------------------ конфігурація
        function configureWidget(id, opts, initial) {
            const w = get(id);
            for (const k of Object.keys(opts)) {
                const v = opts[k];
                const key = ALIASES[k] || k;
                w.opts[key] = v;
            }
            if (w.opts.textvariable) { varSub(w.opts.textvariable, id); }
            if (w.opts.variable) { varSub(w.opts.variable, id); }
            validate(w);
            if (w.kind === 'scale') {
                if (opts.variable && E.vars.has(opts.variable) && varGet(opts.variable) !== '') w.state.value = scaleRound(w, Number(varGet(opts.variable)));
                else if (initial) { w.state.value = scaleRound(w, num(w.opts.from, 0)); }
                else w.state.value = scaleRound(w, w.state.value);
                if (w.opts.variable) varSet(w.opts.variable, w.state.value, w.id);
            }
            if (w.kind === 'entry' || w.kind === 'spinbox' || w.kind === 'combobox') {
                if (opts.textvariable !== undefined) {
                    if (E.vars.has(opts.textvariable)) { /* значення вже в змінній */ } else varSet(opts.textvariable, '', w.id);
                } else if (initial && opts.text !== undefined) { w.state.text = String(opts.text); }
            }
            if (w.kind === 'listbox' && opts.listvariable) { /* список із змінної не підтримуємо окремо */ }
            if (w.kind === 'checkbutton' && opts.variable !== undefined && !E.vars.has(opts.variable)) varSet(opts.variable, w.opts.offvalue, w.id);
            if (w.kind === 'radiobutton' && opts.variable !== undefined && !E.vars.has(opts.variable)) varSet(opts.variable, '', w.id);
            refresh(w);
            requestLayoutFor(w);
        }
        const ALIASES = { background: 'bg', foreground: 'fg', borderwidth: 'bd' };

        function validate(w) {
            const o = w.opts;
            for (const key of ['bg', 'fg', 'activebackground', 'activeforeground', 'selectcolor', 'insertbackground', 'troughcolor', 'readonlybackground', 'selectbackground', 'selectforeground', 'disabledforeground', 'highlightbackground', 'highlightcolor']) {
                if (o[key] !== undefined && o[key] !== null && o[key] !== '' && Colors.resolve(o[key]) === null) throw tclError('unknown color name "' + o[key] + '"');
            }
            const states = { label: ['normal', 'active', 'disabled'], button: ['normal', 'active', 'disabled'], checkbutton: ['normal', 'active', 'disabled'], radiobutton: ['normal', 'active', 'disabled'], entry: ['normal', 'disabled', 'readonly'], combobox: ['normal', 'disabled', 'readonly'], spinbox: ['normal', 'disabled', 'readonly'], scale: ['normal', 'active', 'disabled'], listbox: ['normal', 'disabled'], text: ['normal', 'disabled'] };
            if (states[w.kind] && o.state !== undefined && states[w.kind].indexOf(o.state) < 0) {
                throw tclError('bad state "' + o.state + '": must be ' + states[w.kind].slice(0, -1).join(', ') + ', or ' + states[w.kind].slice(-1));
            }
            const reliefs = ['flat', 'groove', 'raised', 'ridge', 'solid', 'sunken'];
            if (o.relief !== undefined && o.relief !== '' && reliefs.indexOf(o.relief) < 0) {
                throw tclError('bad relief "' + o.relief + '": must be ' + reliefs.slice(0, -1).join(', ') + ', or sunken');
            }
            for (const k of ['bd', 'padx', 'pady', 'highlightthickness']) if (o[k] !== undefined) o[k] = px(o[k]);
            if (o.width !== undefined && o.width !== '' && w.kind !== 'canvas') { if (isNaN(Number(o.width))) throw tclError('expected integer but got "' + o.width + '"'); }
        }

        // ------------------------------------------------ відображення
        function refresh(w) {
            if (w.destroyed) return;
            const o = w.opts, el = w.el, inner = w.inner;
            const f = fontOf(w);
            const disabled = o.state === 'disabled';
            const bgCol = o.bg ? Colors.resolve(o.bg) : null;
            el.style.font = Colors.fontCss(f);
            el.style.cursor = o.cursor ? cursorCss(o.cursor) : '';
            const hl = num(o.highlightthickness, 0);
            el.style.padding = hl + 'px';
            if (w.kind === 'tk' || w.kind === 'toplevel') { w.body.style.background = bgCol || '#f0f0f0'; menuCtl.renderBar(w, o.menu ? (E.widgets.get(Number(o.menu)) || {}).mn || null : null); return; }
            inner.style.background = bgCol || '';
            applyRelief(w, inner, o.relief || 'flat', num(o.bd, 0), bgCol);
            inner.style.width = '100%'; inner.style.height = '100%';
            inner.style.color = Colors.resolve(disabled ? (o.disabledforeground || 'SystemDisabledText') : o.fg) || '';
            el.style.display = w.mapped ? '' : 'none';
            if (w.cv) { w.cv.resize(num(o.width, 378), num(o.height, 265)); w.cv.svg.style.background = ''; }
            switch (w.kind) {
                case 'label': case 'button': {
                    const txt = textOf(w);
                    const im = o.image !== undefined && o.image !== '' ? E.images[o.image] : null;
                    if (w.imgEl && !im) { if (w.imgEl.parentNode) w.imgEl.parentNode.removeChild(w.imgEl); w.imgEl = null; }
                    if (im) {
                        if (!w.imgEl) { w.imgEl = doc.createElement('img'); w.imgEl.draggable = false; w.imgEl.style.display = 'block'; inner.insertBefore(w.imgEl, w.txt); }
                        w.imgEl.src = im.url || ''; w.imgEl.style.width = im.width + 'px'; w.imgEl.style.height = im.height + 'px';
                        inner.style.flexDirection = o.compound === 'top' ? 'column' : o.compound === 'bottom' ? 'column-reverse' : o.compound === 'right' ? 'row-reverse' : 'row';
                        w.txt.style.display = o.compound && o.compound !== 'none' ? '' : 'none';
                    } else { w.txt.style.display = ''; inner.style.flexDirection = ''; }
                    w.txt.textContent = txt;
                    w.txt.style.whiteSpace = num(o.wraplength, 0) > 0 ? 'pre-wrap' : 'pre';
                    if (num(o.wraplength, 0) > 0) w.txt.style.maxWidth = px(o.wraplength) + 'px';
                    w.txt.style.textAlign = o.justify || 'center';
                    w.txt.style.textDecoration = (f.underline ? 'underline ' : '') + (f.overstrike ? 'line-through' : '');
                    flexAnchor(inner, o.anchor || 'center');
                    inner.style.padding = num(o.pady, 0) + 'px ' + num(o.padx, 0) + 'px';
                    if (w.kind === 'button') {
                        if (disabled) { inner.style.textShadow = '1px 1px 0 #fff'; } else inner.style.textShadow = '';
                        inner.style.cursor = disabled ? 'default' : 'pointer';
                    }
                    break;
                }
                case 'checkbutton': case 'radiobutton': {
                    w.txt.textContent = textOf(w);
                    w.txt.style.whiteSpace = 'pre';
                    flexAnchor(inner, o.anchor || 'w');
                    inner.style.padding = num(o.pady, 0) + 'px ' + num(o.padx, 0) + 'px';
                    inner.style.gap = '4px';
                    w.ind.style.display = o.indicatoron === false ? 'none' : 'inline-block';
                    const on = isOn(w);
                    w.ind.className = 'tk-ind ' + (w.kind === 'radiobutton' ? 'tk-ind-radio' : 'tk-ind-check') + (on ? ' on' : '') + (disabled ? ' dis' : '');
                    w.ind.style.background = Colors.resolve(o.selectcolor) || '#fff';
                    w.ind.textContent = on ? (w.kind === 'radiobutton' ? '●' : '✓') : '';
                    break;
                }
                case 'entry': case 'spinbox': case 'combobox': {
                    const inp = w.input;
                    const tv = o.textvariable;
                    const cur = tv ? String(varGet(tv)) : (w.state.text || '');
                    if (inp.value !== cur) inp.value = cur;
                    inp.readOnly = o.state === 'readonly'; inp.disabled = disabled;
                    inp.type = o.show ? 'password' : 'text';
                    if (o.show && o.show !== '*' && o.show !== '•') inp.type = 'password';
                    inp.style.textAlign = o.justify || 'left';
                    inp.style.color = inner.style.color;
                    inp.style.font = 'inherit';
                    inner.style.padding = num(o.pady, 0) + 'px ' + num(o.padx, 0) + 'px';
                    if (o.state === 'readonly' || disabled) inner.style.background = Colors.resolve(o.readonlybackground || 'SystemButtonFace');
                    break;
                }
                case 'frame': break;
                case 'labelframe': {
                    w.cap.textContent = o.text || '';
                    w.cap.style.display = o.text ? '' : 'none';
                    w.cap.style.background = bgCol || '';
                    w.cap.style.color = Colors.resolve(o.fg || 'SystemButtonText') || '';
                    inner.style.background = bgCol || '';
                    break;
                }
                case 'scale': refreshScale(w); break;
                case 'listbox': refreshListbox(w); break;
                case 'scrollbar': refreshScrollbar(w); break;
                case 'text': {
                    const v = w.tx.view;
                    v.style.font = 'inherit'; v.style.color = inner.style.color;
                    v.style.whiteSpace = o.wrap === 'none' ? 'pre' : 'pre-wrap';
                    v.style.overflowWrap = o.wrap === 'word' ? 'break-word' : (o.wrap === 'none' ? 'normal' : 'anywhere');
                    v.style.padding = num(o.pady, 0) + 'px ' + num(o.padx, 0) + 'px';
                    v.style.caretColor = Colors.resolve(o.insertbackground) || '#000';
                    w.tx.setUndo(!!o.undo && o.undo !== 'false' && o.undo !== 0);
                    w.tx.render();
                    break;
                }
                default: break;
            }
        }
        function cursorCss(c) { const m = { hand2: 'pointer', hand1: 'pointer', xterm: 'text', watch: 'wait', arrow: 'default', cross: 'crosshair', fleur: 'move', plus: 'cell', question_arrow: 'help' }; return m[c] || 'default'; }
        function flexAnchor(inner, anchor) {
            let a = String(anchor).toLowerCase();
            if (a === 'center') a = '';   // див. anchorPlace у tk-layout.js
            inner.style.display = 'flex';
            inner.style.alignItems = a.includes('n') ? 'flex-start' : a.includes('s') ? 'flex-end' : 'center';
            inner.style.justifyContent = a.includes('w') ? 'flex-start' : a.includes('e') ? 'flex-end' : 'center';
        }
        function textOf(w) {
            const tv = w.opts.textvariable;
            return tv ? String(varGet(tv)) : String(w.opts.text === undefined || w.opts.text === null ? '' : w.opts.text);
        }
        function isOn(w) {
            if (w.kind === 'checkbutton') return String(varGet(w.opts.variable)) === String(w.opts.onvalue);
            if (w.kind === 'radiobutton') return String(varGet(w.opts.variable)) === String(w.opts.value);
            return false;
        }
        function applyRelief(w, el, relief, bd, bg) {
            el.style.border = '0'; el.style.boxShadow = '';
            if (!bd) return;
            const b = bd + 'px solid ';
            if (relief === 'raised' || relief === 'sunken') {
                const raised = relief === 'raised';
                el.style.borderStyle = 'solid'; el.style.borderWidth = Math.min(bd, 2) + 'px';
                el.style.borderColor = raised ? '#ffffff #696969 #696969 #ffffff' : '#a0a0a0 #ffffff #ffffff #a0a0a0';
                el.style.boxShadow = bd >= 2 ? (raised ? 'inset -1px -1px 0 #a0a0a0, inset 1px 1px 0 #e3e3e3' : 'inset 1px 1px 0 #696969, inset -1px -1px 0 #e3e3e3') : '';
                if (bd > 2) el.style.borderWidth = bd + 'px';
            } else if (relief === 'groove' || relief === 'ridge') {
                el.style.border = bd + 'px ' + relief + ' #a0a0a0';
            } else if (relief === 'solid') {
                el.style.border = b + '#000';
            } else { el.style.border = b + 'transparent'; }
        }
        function refreshScale(w) {
            const o = w.opts, horiz = o.orient === 'horizontal';
            const v = w.state.value;
            const sl = num(o.sliderlength, 30);
            const lh = lineHeight(fontOf(w));
            const frac = (num(o.to, 100) === num(o.from, 0)) ? 0 : (v - num(o.from, 0)) / (num(o.to, 100) - num(o.from, 0));
            w.inner.style.display = 'flex'; w.inner.style.flexDirection = 'column'; w.inner.style.alignItems = 'stretch';
            w.lab.textContent = o.label || '';
            w.lab.style.display = o.label ? '' : 'none';
            w.lab.style.alignSelf = 'flex-start';
            w.valEl.textContent = formatScale(w, v);
            w.valEl.style.display = o.showvalue === false ? 'none' : '';
            w.sbody.style.display = 'flex'; w.sbody.style.flex = '1 1 auto'; w.sbody.style.minHeight = '0';
            w.sbody.style.flexDirection = horiz ? 'column' : 'row';
            w.trough.style.background = Colors.resolve(o.troughcolor) || '#c8c8c8';
            w.trough.style.position = 'relative';
            w.slider.style.position = 'absolute';
            const pct = (frac * 100).toFixed(4);
            if (horiz) {
                w.vwrap.style.cssText = 'position:relative;flex:none;height:' + (o.showvalue === false ? 0 : lh) + 'px;';
                w.valEl.style.cssText = 'position:absolute;top:0;left:calc((100% - ' + sl + 'px) * ' + (frac) + ' + ' + (sl / 2) + 'px);transform:translateX(-50%);' + (o.showvalue === false ? 'display:none;' : '');
                w.trough.style.cssText = 'flex:none;width:100%;min-width:' + num(o.length, 100) + 'px;height:' + num(o.width, 15) + 'px;background:' + (Colors.resolve(o.troughcolor) || '#c8c8c8') + ';position:relative;';
                w.slider.style.cssText = 'position:absolute;top:0;height:100%;width:' + sl + 'px;left:calc((100% - ' + sl + 'px) * ' + frac + ');';
            } else {
                w.vwrap.style.cssText = 'position:relative;flex:none;width:' + (o.showvalue === false ? 0 : Math.round(measure(formatScale(w, num(o.to, 100)), fontOf(w))) + 6) + 'px;';
                w.valEl.style.cssText = 'position:absolute;left:0;top:calc((100% - ' + sl + 'px) * ' + frac + ' + ' + (sl / 2) + 'px);transform:translateY(-50%);' + (o.showvalue === false ? 'display:none;' : '');
                w.trough.style.cssText = 'flex:1 1 auto;height:auto;min-height:' + num(o.length, 100) + 'px;width:' + num(o.width, 15) + 'px;background:' + (Colors.resolve(o.troughcolor) || '#c8c8c8') + ';position:relative;';
                w.slider.style.cssText = 'position:absolute;left:0;width:100%;height:' + sl + 'px;top:calc((100% - ' + sl + 'px) * ' + frac + ');';
            }
            void pct;
        }
        function formatScale(w, v) {
            const dig = num(w.opts.digits, 0);
            const res = num(w.opts.resolution, 1);
            const dec = Math.max((String(res).split('.')[1] || '').length, 0);
            return dig > 0 ? Number(v).toPrecision(dig) : Number(v).toFixed(dec);
        }
        function refreshListbox(w) {
            const o = w.opts;
            w.list.style.height = '100%'; w.list.style.overflow = 'auto';
            w.list.textContent = '';
            const sb = Colors.resolve(o.selectbackground) || '#0078d7', sf = Colors.resolve(o.selectforeground) || '#fff';
            w.state.items.forEach((it, i) => {
                const row = doc.createElement('div'); row.className = 'tk-row'; row.dataset.i = String(i);
                row.textContent = it; row.style.whiteSpace = 'pre';
                if (w.state.sel.has(i)) { row.style.background = sb; row.style.color = sf; }
                w.list.appendChild(row);
            });
            listScroll(w);
        }

        // ------------------------------------------------ розміри та розкладка
        function reqSize(w) {
            const o = w.opts;
            const hl = num(o.highlightthickness, 0), bd = num(o.bd, 0);
            const f = fontOf(w);
            const lh = lineHeight(f), cw = charW(f);
            const edge = 2 * (hl + bd);
            switch (w.kind) {
                case 'label': case 'button': {
                    const txt = textOf(w).split('\n');
                    let tw = Math.max(0, ...txt.map(s => measure(s, f)));
                    let th = lh * txt.length;
                    const wl = num(o.wraplength, 0);
                    if (wl > 0 && tw > wl) { const lines = Math.ceil(tw / wl); tw = wl; th = lh * lines; }
                    const wc = num(o.width, 0), hc = num(o.height, 0);
                    let iw = wc > 0 ? wc * cw : tw, ih = hc > 0 ? hc * lh : th;
                    const im = o.image !== undefined && o.image !== '' ? E.images[o.image] : null;
                    if (im) {
                        const comp = o.compound && o.compound !== 'none' ? o.compound : '';
                        if (!comp) { iw = wc > 0 ? wc : im.width; ih = hc > 0 ? hc : im.height; }
                        else if (comp === 'top' || comp === 'bottom') { iw = Math.max(im.width, tw); ih = im.height + th; }
                        else if (comp === 'center') { iw = Math.max(im.width, tw); ih = Math.max(im.height, th); }
                        else { iw = im.width + tw; ih = Math.max(im.height, th); }
                    }
                    return { w: Math.round(iw + 2 * num(o.padx, 0) + edge), h: Math.round(ih + 2 * num(o.pady, 0) + edge) };
                }
                case 'checkbutton': case 'radiobutton': {
                    const tw = Math.max(0, ...textOf(w).split('\n').map(s => measure(s, f)));
                    const th = lh * textOf(w).split('\n').length;
                    const wc = num(o.width, 0);
                    const ind = o.indicatoron === false ? 0 : 13 + 4;
                    return { w: Math.round((wc > 0 ? wc * cw : tw + ind) + 2 * num(o.padx, 0) + edge), h: Math.round(Math.max(th, o.indicatoron === false ? 0 : 13) + 2 * num(o.pady, 0) + edge) };
                }
                case 'entry': case 'spinbox': case 'combobox': {
                    const wc = num(o.width, 20) || 20;
                    const extra = w.kind === 'entry' ? 0 : 16;
                    return { w: Math.round(wc * cw + 2 * num(o.padx, 0) + edge + 2 + extra), h: Math.round(lh + 2 * num(o.pady, 0) + edge + 2 + (w.kind === 'combobox' ? 2 : 0)) };
                }
                case 'listbox': {
                    const wc = num(o.width, 20) || 20, hc = num(o.height, 10) || 10;
                    return { w: wc * cw + edge + 2, h: hc * lh + edge + 2 };
                }
                case 'text': {
                    const wc = num(o.width, 80) || 80, hc = num(o.height, 24) || 24;
                    return { w: wc * cw + 2 * num(o.padx, 0) + edge + 2, h: hc * lh + 2 * num(o.pady, 0) + edge + 2 };
                }
                case 'canvas': return { w: px(o.width) + 2 * (hl + bd), h: px(o.height) + 2 * (hl + bd) };
                case 'scrollbar': { const th = num(o.width, 16), len = th * 4; return o.orient === 'horizontal' ? { w: len, h: th } : { w: th, h: len }; }
                case 'scale': {
                    const horiz = o.orient === 'horizontal';
                    const extraLabel = (o.label ? lh : 0), val = o.showvalue === false ? 0 : lh;
                    const len = num(o.length, 100), th = num(o.width, 15);
                    if (horiz) return { w: len + edge, h: th + extraLabel + val + edge + 4 };
                    return { w: th + (o.showvalue === false ? 0 : Math.round(measure(formatScale(w, num(o.to, 100)), f)) + 6) + edge + 4, h: len + extraLabel + edge };
                }
                case 'frame': case 'labelframe': case 'tk': case 'toplevel': return containerReq(w);
                default: return { w: 0, h: 0 };
            }
        }
        function containerReq(w) {
            const o = w.opts, bd = num(o.bd, 0), hl = num(o.highlightthickness, 0);
            const own = { w: px(o.width || 0), h: px(o.height || 0) };
            const slaves = managed(w);
            let rw = own.w, rh = own.h;
            if (slaves.length && (w.propagate !== false)) {
                let r = { w: 0, h: 0 };
                if (w.slaveMgr === 'pack') r = Layout.packRequirements(slaves.map(toSlave));
                else if (w.slaveMgr === 'grid') r = Layout.gridRequirements(slaves.map(toSlave), w.gridCfg);
                else if (w.slaveMgr === 'place') r = { w: 0, h: 0 };
                rw = r.w; rh = r.h;
            }
            const inner = 2 * (bd + hl);
            let labelH = 0;
            if (w.kind === 'labelframe' && o.text) labelH = Math.round(lineHeight(fontOf(w)) / 2);
            return { w: rw + inner, h: rh + inner + labelH };
        }
        function managed(w) { return w.children.filter(c => c.mgr && c.mapped && !c.destroyed); }
        function toSlave(c) {
            const r = reqSize(c);
            return { w: c, rw: r.w, rh: r.h, o: c.mo };
        }

        let pending = new Set(), flushQueued = false;
        function scheduleLayout(win) { if (win) pending.add(win); if (!flushQueued) { flushQueued = true; const run = () => { flushQueued = false; flushLayout(); }; (typeof requestAnimationFrame === 'function' && !opts0.syncLayout) ? requestAnimationFrame(run) : setTimeout(run, 0); } }
        function requestLayoutFor(w) { const win = winOf(w); if (win) scheduleLayout(win); }
        function flushLayout() { const list = Array.from(pending); pending = new Set(); for (const w of list) if (!w.destroyed) layoutWindow(w); }

        function layoutWindow(win) {
            const req = containerReq(win);
            const user = win.userSize;
            let W = user ? user[0] : (win.geomSize ? win.geomSize[0] : req.w);
            let H = user ? user[1] : (win.geomSize ? win.geomSize[1] : req.h);
            if (!win.geomSize && !user) { W = Math.max(W, 1); H = Math.max(H, 1); }
            win.geom = { x: 0, y: 0, w: W, h: H };
            win.body.style.width = W + 'px'; win.body.style.height = H + 'px';
            win.el.style.padding = '0';
            win.titleEl.textContent = win.title;
            win.grip.style.display = (win.resizable[0] || win.resizable[1]) ? '' : 'none';
            win.el.style.width = (W + 2) + 'px';
            win.bar.style.display = '';
            arrange(win, W, H, win.body);
            dispatchConfigure(win);
        }
        function arrange(c, W, H, domParent) {
            const slaves = managed(c);
            const mgr = c.slaveMgr;
            const bdW = c.kind === 'tk' || c.kind === 'toplevel' ? 0 : num(c.opts.bd, 0) + num(c.opts.highlightthickness, 0);
            let capOff = 0;
            if (c.kind === 'labelframe' && c.opts.text) capOff = Math.round(lineHeight(fontOf(c)) / 2);
            const iw = W - 2 * bdW, ih = H - 2 * bdW - capOff;
            let rects = [];
            const sl = slaves.map(toSlave);
            if (mgr === 'pack') rects = Layout.packArrange(sl, iw, ih);
            else if (mgr === 'grid') rects = Layout.gridArrange(sl, c.gridCfg, iw, ih);
            else if (mgr === 'place') rects = Layout.placeArrange(sl, iw, ih);
            slaves.forEach((s, i) => {
                const r = rects[i];
                place(s, r.x + bdW, r.y + bdW + capOff, r.w, r.h, c, domParent);
            });
            for (const ch of c.children) if (!ch.mgr || ch.destroyed || !ch.mapped) { if (ch.el.parentNode) ch.el.style.display = 'none'; }
        }
        function place(s, x, y, w, h, parent, domParent) {
            const el = s.el;
            const host2 = parent.kind === 'tk' || parent.kind === 'toplevel' ? parent.body : parent.inner;
            if (el.parentNode !== host2) host2.appendChild(el);
            el.style.display = '';
            const moved = s.geom.x !== x || s.geom.y !== y || s.geom.w !== w || s.geom.h !== h;
            el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px';
            s.geom = { x, y, w, h };
            if (s.kind === 'labelframe' && s.cap) { s.cap.style.position = 'absolute'; s.cap.style.left = '8px'; s.cap.style.top = '0'; s.cap.style.padding = '0 3px'; s.cap.style.transform = 'translateY(' + (num(s.opts.highlightthickness, 0)) + 'px)'; }
            refresh(s);
            if (CONTAINERS.has(s.kind)) {
                s.inner.style.position = 'relative';
                arrange(s, w, h, s.inner);
            }
            if (moved) dispatchConfigure(s);
        }
        function dispatchConfigure(w) {
            if (!w.binds.some(b => b.seq.type === 'Configure')) return;
            dispatch({ kind: 'bind', id: w.id, seq: '<Configure>', ev: { type: 'Configure', width: w.geom.w, height: w.geom.h, x: w.geom.x, y: w.geom.y } });
        }

        // ------------------------------------------------ менеджери геометрії
        function managerSet(id, mgr, opts) {
            const w = get(id), p = w.parent;
            if (!p) throw tclError("can't manage a top-level window");
            if (p.slaveMgr && p.slaveMgr !== mgr && managed(p).some(c => c !== w && c.mgr === p.slaveMgr)) {
                throw tclError('cannot use geometry manager ' + mgr + ' inside ' + pathOf(p) + ' which already has slaves managed by ' + p.slaveMgr);
            }
            if (w.mgr && w.mgr !== mgr) { w.mo = {}; }
            if (mgr === 'grid' && !w.mgr && w.savedGrid) { w.mo = w.savedGrid; w.savedGrid = null; }
            p.slaveMgr = mgr;
            w.mgr = mgr; w.mapped = true;
            const o = Object.assign({}, w.mo, normMgrOpts(mgr, opts));
            w.mo = o;
            if (mgr === 'pack') { if (opts.before || opts.after) reorder(w, opts); else if (!w.packed) { w.packed = true; } }
            requestLayoutFor(w);
            return true;
        }
        function reorder(w, opts) {
            const p = w.parent; const ref = opts.before != null ? E.widgets.get(opts.before) : E.widgets.get(opts.after);
            if (!ref) return;
            p.children = p.children.filter(c => c !== w);
            let i = p.children.indexOf(ref); if (i < 0) i = p.children.length; if (opts.after != null) i++;
            p.children.splice(i, 0, w);
        }
        function pair(v) {
            if (v === undefined || v === null) return undefined;
            if (Array.isArray(v)) return [px(v[0]), px(v.length > 1 ? v[1] : v[0])];
            return [px(v), px(v)];
        }
        function normMgrOpts(mgr, o) {
            const r = {};
            const set = (k, v) => { if (v !== undefined) r[k] = v; };
            if (mgr === 'pack') {
                if (o.side !== undefined) { if (['top', 'bottom', 'left', 'right'].indexOf(o.side) < 0) throw tclError('bad side "' + o.side + '": must be top, bottom, left, or right'); set('side', o.side); }
                if (o.fill !== undefined) { const f = o.fill === true ? 'both' : String(o.fill); if (['none', 'x', 'y', 'both'].indexOf(f) < 0) throw tclError('bad fill style "' + o.fill + '": must be none, x, y, or both'); set('fill', f); }
                if (o.expand !== undefined) set('expand', o.expand === true || o.expand === 1 || o.expand === 'yes' || o.expand === '1' || o.expand === 'true');
                set('anchor', o.anchor);
                set('padx', pair(o.padx)); set('pady', pair(o.pady));
                if (o.ipadx !== undefined) set('ipadx', px(o.ipadx)); if (o.ipady !== undefined) set('ipady', px(o.ipady));
            } else if (mgr === 'grid') {
                if (o.row !== undefined) set('row', Number(o.row)); if (o.column !== undefined) set('column', Number(o.column));
                if (o.rowspan !== undefined) set('rowspan', Number(o.rowspan)); if (o.columnspan !== undefined) set('columnspan', Number(o.columnspan));
                set('sticky', o.sticky);
                set('padx', pair(o.padx)); set('pady', pair(o.pady));
                if (o.ipadx !== undefined) set('ipadx', px(o.ipadx)); if (o.ipady !== undefined) set('ipady', px(o.ipady));
            } else if (mgr === 'place') {
                for (const k of ['x', 'y', 'relx', 'rely', 'width', 'height', 'relwidth', 'relheight', 'anchor']) set(k, o[k]);
            }
            return r;
        }
        function pathOf(w) { return w.kind === 'tk' ? '.' : '.w' + w.id; }
        function managerForget(id) {
            const w = get(id); w.mapped = false; w.el.style.display = 'none';
            const keepMgr = w.mgr;
            w.mgr = null; w.mapped = false; w.keepMgr = keepMgr;
            // Tk: pack_forget/grid_forget забуває параметри
            w.mo = {};
            const p = w.parent;
            if (p && !managed(p).length) p.slaveMgr = null;
            requestLayoutFor(w);
        }
        function gridRemove(id) { const w = get(id); const saved = Object.assign({}, w.mo); managerForget(id); w.savedGrid = saved; }
        function gridRestore(id) { const w = get(id); if (w.savedGrid) { w.mgr = 'grid'; w.mo = w.savedGrid; w.mapped = true; w.parent.slaveMgr = 'grid'; requestLayoutFor(w); } }
        function gridConf(id, kind, index, opts) {
            const w = get(id); const map = kind === 'row' ? w.gridCfg.rows : w.gridCfg.cols;
            const list = Array.isArray(index) ? index : [index];
            for (const i of list) {
                const c = map[i] || (map[i] = {});
                for (const k of Object.keys(opts)) c[k] = k === 'uniform' ? opts[k] : Number(opts[k]);
            }
            requestLayoutFor(w); return true;
        }
        function propagate(id, flag) { const w = get(id); w.propagate = !!flag; requestLayoutFor(w); }

        // ------------------------------------------------ події
        function attachEvents(w) {
            const el = w.el;
            const ev = type => e => domEvent(w, type, e);
            if (w.kind !== 'tk' && w.kind !== 'toplevel') el.addEventListener('mousedown', ev('ButtonPress'));
            el.addEventListener('mouseup', ev('ButtonRelease'));
            el.addEventListener('dblclick', ev('Double'));
            el.addEventListener('mouseenter', ev('Enter'));
            el.addEventListener('mouseleave', ev('Leave'));
            el.addEventListener('mousemove', ev('Motion'));
            el.addEventListener('wheel', ev('MouseWheel'), { passive: true });
            el.addEventListener('keydown', ev('KeyPress'));
            el.addEventListener('keyup', ev('KeyRelease'));
            el.addEventListener('focusin', ev('FocusIn'));
            el.addEventListener('focusout', ev('FocusOut'));
            el.addEventListener('click', e => { if (e.target.closest && e.target.closest('.tkw') === el || w.kind === 'button') widgetClick(w, e); });
        }

        const KEYSYM = { Enter: 'Return', ' ': 'space', Backspace: 'BackSpace', ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down', PageUp: 'Prior', PageDown: 'Next', Esc: 'Escape' };
        function keysymOf(k) { return KEYSYM[k] || k; }

        function parseSeq(s) {
            const m = String(s).match(/^<(?:<(.+)>|(.+))>$/);
            if (!m) throw tclError('bad event type or keysym "' + s + '"');
            if (m[1]) return { virtual: m[1], type: 'Virtual', mods: [], detail: null };
            const parts = m[2].split('-');
            const mods = []; let type = null, detail = null, count = 1;
            const MODS = ['Control', 'Shift', 'Alt', 'Lock', 'Double', 'Triple', 'Any', 'Button1', 'B1', 'B2', 'B3', 'Mod1', 'Command', 'Meta'];
            const TYPES = ['Button', 'ButtonPress', 'ButtonRelease', 'Key', 'KeyPress', 'KeyRelease', 'Motion', 'MouseWheel', 'Enter', 'Leave', 'FocusIn', 'FocusOut', 'Configure', 'Destroy', 'Map', 'Unmap', 'Activate', 'Deactivate'];
            for (let i = 0; i < parts.length; i++) {
                const p = parts[i];
                if (MODS.indexOf(p) >= 0 && i < parts.length - 1) { if (p === 'Double') count = 2; else if (p === 'Triple') count = 3; else mods.push(p); }
                else if (!type && TYPES.indexOf(p) >= 0) type = p;
                else detail = (detail === null ? p : detail + '-' + p);
            }
            if (!type) {
                if (detail && /^[1-5]$/.test(detail)) { type = 'Button'; }
                else if (detail) { type = 'Key'; }
                else throw tclError('bad event type or keysym "' + s + '"');
            }
            if (type === 'Button') type = 'ButtonPress';
            if (type === 'Key') type = 'KeyPress';
            return { type, mods, detail, count };
        }
        function bind(id, seq) {
            const w = get(id);
            const p = parseSeq(seq);
            w.binds = w.binds.filter(b => b.seqStr !== seq);
            w.binds.push({ seqStr: seq, seq: p });
            return true;
        }
        function unbind(id, seq) { const w = get(id); w.binds = w.binds.filter(b => b.seqStr !== seq); return true; }
        function bindAll(seq, on) {
            E.allBinds = (E.allBinds || []).filter(b => b.seqStr !== seq);
            if (on) E.allBinds.push({ seqStr: seq, seq: parseSeq(seq) });
        }

        function hostLeft() { return host.getBoundingClientRect ? host.getBoundingClientRect().left : 0; }
        function hostTop() { return host.getBoundingClientRect ? host.getBoundingClientRect().top : 0; }
        function evData(w, kind, e) {
            const r = w.el.getBoundingClientRect ? w.el.getBoundingClientRect() : { left: 0, top: 0 };
            const d = { type: kind, x: Math.round((e.clientX || 0) - r.left), y: Math.round((e.clientY || 0) - r.top), x_root: Math.round((e.clientX || 0) - hostLeft()), y_root: Math.round((e.clientY || 0) - hostTop()), widget: w.id };
            if (kind === 'ButtonPress' || kind === 'ButtonRelease' || kind === 'Double') d.num = (e.button || 0) + 1;
            if (kind === 'KeyPress' || kind === 'KeyRelease') {
                d.keysym = keysymOf(e.key); d.char = e.key && e.key.length === 1 ? e.key : (e.key === 'Enter' ? '\r' : e.key === 'Tab' ? '\t' : ''); d.keycode = e.keyCode || 0;
            }
            if (kind === 'MouseWheel') d.delta = e.deltaY < 0 ? 120 : -120;
            d.state = (e.shiftKey ? 1 : 0) | (e.ctrlKey ? 4 : 0) | (e.altKey ? 8 : 0);
            return d;
        }
        function matches(b, kind, e) {
            const s = b.seq;
            const type = kind === 'Double' ? 'ButtonPress' : kind;
            if (s.type !== type) return false;
            if (kind === 'Double' && s.count !== 2) return false;
            if (kind === 'ButtonPress' && s.count > 1) return false;
            if (s.detail !== null && s.detail !== undefined) {
                if (type === 'KeyPress' || type === 'KeyRelease') { if (keysymOf(e.key) !== s.detail && e.key !== s.detail) return false; }
                else if (type === 'ButtonPress' || type === 'ButtonRelease') { if (String((e.button || 0) + 1) !== s.detail) return false; }
            }
            for (const m of s.mods) {
                if (m === 'Control' && !e.ctrlKey) return false;
                if (m === 'Shift' && !e.shiftKey) return false;
                if (m === 'Alt' && !e.altKey) return false;
                if ((m === 'B1' || m === 'Button1') && !((e.buttons || 0) & 1)) return false;
            }
            return true;
        }
        function domEvent(w, kind, e) {
            if (E.finished || w.destroyed) return;
            if (e.__tkHandled && e.__tkHandled.has(w.id)) return;
            const chain = [w];
            const win = winOf(w); if (win && win !== w) chain.push(win);
            for (const t of chain) {
                for (const b of t.binds) if (matches(b, kind, e)) dispatch({ kind: 'bind', id: t.id, seq: b.seqStr, ev: evData(w, kind, e), widget: w.id });
            }
            for (const b of (E.allBinds || [])) if (matches(b, kind, e)) dispatch({ kind: 'bind', id: -1, seq: b.seqStr, ev: evData(w, kind, e), widget: w.id });
            if (kind === 'MouseWheel' && w.kind === 'listbox' && w.list) { /* прокрутка вбудована */ }
        }
        function dispatchVirtual(w, name) {
            const chain = [w]; const win = winOf(w); if (win && win !== w) chain.push(win);
            for (const t of chain) for (const b of t.binds) if (b.seq.virtual === name.replace(/^<<|>>$/g, '')) dispatch({ kind: 'bind', id: t.id, seq: b.seqStr, ev: { type: 'Virtual', widget: w.id }, widget: w.id });
        }
        function eventGenerate(id, seq, data) {
            const w = get(id); const name = String(seq);
            if (/^<<.+>>$/.test(name)) { dispatchVirtual(w, name); return; }
            const p = parseSeq(name);
            const fake = { clientX: 0, clientY: 0, key: p.detail || '', button: p.detail ? Number(p.detail) - 1 : 0 };
            const chain = [w]; const win = winOf(w); if (win && win !== w) chain.push(win);
            for (const t of chain) for (const b of t.binds) if (b.seq.type === p.type && (b.seq.detail === null || b.seq.detail === p.detail)) dispatch({ kind: 'bind', id: t.id, seq: b.seqStr, ev: Object.assign(evData(w, p.type, fake), data || {}), widget: w.id });
        }

        // клік по віджету → command / перемикання
        function widgetClick(w, e) {
            if (E.finished || w.destroyed) return;
            const dis = w.opts.state === 'disabled';
            if (dis) return;
            if (w.kind === 'button') { dispatch({ kind: 'command', id: w.id }); }
            else if (w.kind === 'checkbutton') {
                const on = isOn(w);
                varSet(w.opts.variable, on ? w.opts.offvalue : w.opts.onvalue, null);
                refresh(w); dispatch({ kind: 'command', id: w.id });
            } else if (w.kind === 'radiobutton') {
                varSet(w.opts.variable, w.opts.value, null);
                refresh(w); dispatch({ kind: 'command', id: w.id });
            }
        }

        function invoke(id) { const w = get(id); if (w.opts.state === 'disabled') return; widgetClick(w, {}); }
        // ------------------------------------------------ Entry / Text / Listbox / Scale API
        function entryText(w) { return w.opts.textvariable ? String(varGet(w.opts.textvariable)) : (w.state.text || ''); }
        function setEntryText(w, s) {
            if (w.opts.textvariable) varSet(w.opts.textvariable, s, null); else w.state.text = s;
            refresh(w);
        }
        function idx(w, v, len, forInsert) {
            if (v === 'end') return len;
            if (v === 'insert') return forInsert ? len : len;
            const n = parseInt(v, 10);
            if (isNaN(n)) throw tclError('bad entry index "' + v + '"');
            return Math.max(0, Math.min(len, n));
        }
        function call(id, method, args) {
            if (method === '__mgrinfo') { const w0 = get(id); return { mgr: w0.mgr || '', mo: Object.assign({}, w0.mo || {}), parent: w0.parent ? w0.parent.id : null }; }
            if (method === '__slaves') { const w0 = get(id); return w0.children.filter(c => !c.destroyed && c.mgr).map(c => ({ id: c.id, mgr: c.mgr, row: c.mo && c.mo.row, column: c.mo && c.mo.column })); }
            const w = get(id); args = args || [];
            const k = w.kind;
            if (k === 'entry' || k === 'spinbox' || k === 'combobox') {
                const t = entryText(w);
                switch (method) {
                    case 'get': return t;
                    case 'insert': { if (w.opts.state !== 'normal') return null; const i = idx(w, args[0], t.length, true); setEntryText(w, t.slice(0, i) + String(args[1]) + t.slice(i)); return null; }
                    case 'delete': { if (w.opts.state !== 'normal') return null; const a = idx(w, args[0], t.length); const b = args.length > 1 && args[1] !== null ? idx(w, args[1], t.length) : a + 1; setEntryText(w, t.slice(0, a) + t.slice(Math.max(a, b))); return null; }
                    case 'focus': w.input.focus && w.input.focus(); return null;
                    case 'select_range': w.input.setSelectionRange && w.input.setSelectionRange(idx(w, args[0], t.length), idx(w, args[1], t.length)); return null;
                    case 'icursor': return null;
                    case 'current': { if (args.length && args[0] !== null) { const vals = w.opts.values || []; const i = Number(args[0]); if (vals[i] !== undefined) setEntryText(w, String(vals[i])); return null; } const vals = w.opts.values || []; return vals.map(String).indexOf(t); }
                    default: break;
                }
            }
            if (k === 'canvas') {
                if (method === 'focus') { w.el.focus && w.el.focus(); return null; }
                return w.cv.exec(method, args);
            }
            if (k === 'scale') {
                if (method === 'get') return w.state.value;
                if (method === 'set') { scaleSet(w, Number(args[0]), undefined); return null; }
            }
            if (k === 'listbox') {
                const s = w.state;
                switch (method) {
                    case 'insert': { const i = args[0] === 'end' ? s.items.length : Math.max(0, Math.min(s.items.length, parseInt(args[0], 10))); s.items.splice(i, 0, ...args.slice(1).map(String)); refresh(w); return null; }
                    case 'delete': { const a = args[0] === 'end' ? s.items.length - 1 : parseInt(args[0], 10); const b = args.length > 1 && args[1] !== null ? (args[1] === 'end' ? s.items.length - 1 : parseInt(args[1], 10)) : a; s.items.splice(a, b - a + 1); s.sel = new Set(Array.from(s.sel).filter(i => i < s.items.length)); refresh(w); return null; }
                    case 'get': { const a = args[0] === 'end' ? s.items.length - 1 : parseInt(args[0], 10); if (args.length < 2 || args[1] === null) return s.items[a] === undefined ? '' : s.items[a]; const b = args[1] === 'end' ? s.items.length - 1 : parseInt(args[1], 10); return s.items.slice(a, b + 1); }
                    case 'size': return s.items.length;
                    case 'curselection': return Array.from(s.sel).sort((a, b) => a - b);
                    case 'selection_set': { const a = args[0] === 'end' ? s.items.length - 1 : parseInt(args[0], 10); const b = args.length > 1 && args[1] !== null ? (args[1] === 'end' ? s.items.length - 1 : parseInt(args[1], 10)) : a; if (w.opts.selectmode === 'single' || w.opts.selectmode === 'browse') s.sel.clear(); for (let i = a; i <= b; i++) s.sel.add(i); refresh(w); return null; }
                    case 'selection_clear': { s.sel.clear(); refresh(w); return null; }
                    case 'see': { const i = args[0] === 'end' ? s.items.length - 1 : parseInt(args[0], 10); const row = w.list.children[i]; const lh = lineHeight(fontOf(w)); const top = i * lh; if (top < w.list.scrollTop) w.list.scrollTop = top; else if (top + lh > w.list.scrollTop + w.list.clientHeight) w.list.scrollTop = top + lh - w.list.clientHeight; void row; listScroll(w); return null; }
                    case 'activate': return null;
                    case 'yview': {
                        const L = w.list, h = L.scrollHeight || 1;
                        if (!args.length) return [L.scrollTop / h, (L.scrollTop + L.clientHeight) / h];
                        if (args[0] === 'moveto') L.scrollTop = Number(args[1]) * h;
                        else if (args[0] === 'scroll') L.scrollTop += Number(args[1]) * (args[2] === 'pages' ? L.clientHeight * 0.9 : lineHeight(fontOf(w)));
                        listScroll(w); return null;
                    }
                    default: break;
                }
            }
            if (k === 'menu') return w.mn.exec(method, args);
            if (k === 'text') return w.tx.exec(method, args);
            if (k === 'scrollbar') {
                if (method === 'set') { w.sb.first = Number(args[0]); w.sb.last = Number(args[1]); refreshScrollbar(w); return null; }
                if (method === 'get') return [w.sb.first, w.sb.last];
            }
            if (method === 'focus') { (w.input || w.el).focus && (w.input || w.el).focus(); return null; }
            throw tclError('unsupported method "' + method + '" for ' + k);
        }
        // ------------------------------------------------ вікно: title / geometry / тощо
        function win(id, what, arg) {
            const w = get(id);
            switch (what) {
                case 'title': if (arg === undefined || arg === null) return w.title; w.title = String(arg); if (w.titleEl) w.titleEl.textContent = w.title; return w.title;
                case 'geometry': {
                    if (arg === undefined || arg === null) return w.geom.w + 'x' + w.geom.h;
                    const m = String(arg).match(/^(?:(\d+)x(\d+))?(?:([+-]\d+)([+-]\d+))?$/);
                    if (!m) throw tclError('bad geometry specifier "' + arg + '"');
                    if (m[1]) { w.geomSize = [parseInt(m[1], 10), parseInt(m[2], 10)]; w.userSize = null; }
                    else if (arg === '') { w.geomSize = null; }
                    if (m[3] !== undefined) { w.el.style.left = Math.max(0, parseInt(m[3], 10)) + 'px'; w.el.style.top = Math.max(0, parseInt(m[4], 10)) + 'px'; }
                    scheduleLayout(w); return null;
                }
                case 'resizable': w.resizable = [!!arg[0], !!arg[1]]; scheduleLayout(w); return null;
                case 'protocol': w.protocols[arg[0]] = arg[1] ? true : false; return null;
                case 'size': return [w.geom.w, w.geom.h];
                case 'winfo': return winfo(w, arg);
                default: throw tclError('bad option "' + what + '"');
            }
        }
        function winfo(w, what) {
            flushLayout();
            switch (what) {
                case 'width': return w.geom.w; case 'height': return w.geom.h;
                case 'reqwidth': return reqSize(w).w; case 'reqheight': return reqSize(w).h;
                case 'x': return w.geom.x; case 'y': return w.geom.y;
                case 'rootx': case 'rooty': { const r = w.el.getBoundingClientRect ? w.el.getBoundingClientRect() : { left: 0, top: 0 }; const hr = host.getBoundingClientRect ? host.getBoundingClientRect() : { left: 0, top: 0 }; return Math.round(what === 'rootx' ? r.left - hr.left : r.top - hr.top); }
                case 'children': return w.children.filter(c => !c.destroyed).map(c => c.id);
                case 'exists': return !w.destroyed;
                case 'screenwidth': return 1920; case 'screenheight': return 1080;
                case 'ismapped': return !!w.mapped;
                case 'class': return w.kind;
                default: return null;
            }
        }

        // ------------------------------------------------ after / destroy / quit
        function afterStart(ms, token) {
            const h = setTimeout(() => { E.timers.delete(token); if (!E.finished) dispatch({ kind: 'after', token }); }, Math.max(0, ms));
            E.timers.set(token, h);
        }
        function afterCancel(token) { const h = E.timers.get(token); if (h !== undefined) { clearTimeout(h); E.timers.delete(token); } }
        function destroyWidget(id) {
            const w = E.widgets.get(id); if (!w || w.destroyed) return;
            for (const c of w.children.slice()) destroyWidget(c.id);
            w.destroyed = true;
            if (w.el.parentNode) w.el.parentNode.removeChild(w.el);
            if (w.parent) { w.parent.children = w.parent.children.filter(c => c !== w); if (!managed(w.parent).length) w.parent.slaveMgr = null; requestLayoutFor(w.parent); }
            if (w.kind === 'tk' || w.kind === 'toplevel') E.wins = E.wins.filter(x => x !== w);
            dispatch({ kind: 'destroyed', id });
            if (w.kind === 'tk') { E.rootDestroyed = true; finish(); }
        }
        function finish() {
            if (E.finished) return;
            E.finished = true;
            menuCtl.closeAll();
            for (const h of E.timers.values()) clearTimeout(h);
            E.timers.clear();
            if (hooks.finished) hooks.finished();
        }
        function quit() { finish(); }
        function endScript(hadMainloop) {
            // Скрипт завершився: у справжньому Python вікно б закрилося
            if (!hadMainloop && !E.rootDestroyed && E.wins.length) {
                E.finished = true;
                for (const h of E.timers.values()) clearTimeout(h);
                E.timers.clear();
                const first = E.wins[0];
                if (first && first.el.parentNode) {
                    first.el.classList.add('tk-dead');
                    const note = doc.createElement('div'); note.className = 'tk-note'; note.dataset.note = 'no-mainloop';
                    note.textContent = hooks.noMainloopText || 'No mainloop(): the window closes right away in real Python.';
                    first.el.appendChild(note);
                }
            }
        }
        function destroyAll() { for (const w of E.wins.slice()) destroyWidget(w.id); finish(); }
        function focusOf() { return null; }

        // ------------------------------------------------ діалоги
        function dialog(kind, title, message, opts) {
            const answer = hooks.dialogAnswer ? hooks.dialogAnswer(kind, title, message, opts || {}) : undefined;
            if (answer !== undefined) return Promise.resolve(answer);
            return new Promise(resolve => {
                const ov = doc.createElement('div'); ov.className = 'tk-dialog-overlay';
                const box = doc.createElement('div'); box.className = 'tk-dialog';
                const bar = doc.createElement('div'); bar.className = 'tk-dialog-title'; bar.textContent = title || '';
                const body = doc.createElement('div'); body.className = 'tk-dialog-body';
                const icon = doc.createElement('span'); icon.className = 'tk-dialog-icon tk-icon-' + (DIALOGS[kind] ? DIALOGS[kind].icon : 'info');
                icon.textContent = { info: 'i', warning: '!', error: '✕', question: '?' }[DIALOGS[kind] ? DIALOGS[kind].icon : 'info'];
                const msg = doc.createElement('span'); msg.className = 'tk-dialog-msg'; msg.textContent = String(message == null ? '' : message);
                body.appendChild(icon); body.appendChild(msg);
                let input = null;
                if (/^ask(string|integer|float|openfilename|openfilenames|saveasfilename|directory|color)$/.test(kind)) {
                    input = doc.createElement('input'); input.type = kind === 'askcolor' ? 'color' : 'text'; input.className = 'tk-dialog-input'; input.value = opts && opts.initial ? String(opts.initial) : '';
                    icon.style.display = 'none';
                    const wrap = doc.createElement('div'); wrap.appendChild(msg); wrap.appendChild(input); body.appendChild(wrap);
                    setTimeout(() => input.focus && input.focus(), 0);
                }
                const row = doc.createElement('div'); row.className = 'tk-dialog-btns';
                const spec = DIALOGS[kind] || DIALOGS.showinfo;
                const finishDialog = v0 => { const v = input && v0 === 'ok' ? input.value : (input ? null : v0); fin(v); };
                const fin = v => { if (ov.parentNode) ov.parentNode.removeChild(ov); resolve(v); };
                spec.buttons.forEach(([label, val], i) => {
                    const b = doc.createElement('button'); b.type = 'button'; b.className = 'tk-dialog-btn'; b.textContent = label;
                    b.addEventListener('click', () => finishDialog(val)); row.appendChild(b); if (i === 0) setTimeout(() => b.focus && b.focus(), 0);
                });
                box.appendChild(bar); box.appendChild(body); box.appendChild(row); ov.appendChild(box);
                const anchor = (E.wins[0] && E.wins[0].el) || host;
                anchor.appendChild(ov);
                E.openDialog = { resolve: finishDialog, spec };
            });
        }
        const DIALOGS = {
            showinfo: { icon: 'info', buttons: [['OK', 'ok']] }, showwarning: { icon: 'warning', buttons: [['OK', 'ok']] }, showerror: { icon: 'error', buttons: [['OK', 'ok']] },
            askquestion: { icon: 'question', buttons: [['Yes', 'yes'], ['No', 'no']] }, askyesno: { icon: 'question', buttons: [['Yes', true], ['No', false]] },
            askokcancel: { icon: 'question', buttons: [['OK', true], ['Cancel', false]] }, askretrycancel: { icon: 'warning', buttons: [['Retry', true], ['Cancel', false]] },
            askyesnocancel: { icon: 'question', buttons: [['Yes', true], ['No', false], ['Cancel', null]] },
            askopenfilename: { icon: 'question', buttons: [['Open', 'ok'], ['Cancel', 'cancel']] }, askopenfilenames: { icon: 'question', buttons: [['Open', 'ok'], ['Cancel', 'cancel']] },
            asksaveasfilename: { icon: 'question', buttons: [['Save', 'ok'], ['Cancel', 'cancel']] }, askdirectory: { icon: 'question', buttons: [['Select', 'ok'], ['Cancel', 'cancel']] },
            askcolor: { icon: 'question', buttons: [['OK', 'ok'], ['Cancel', 'cancel']] },
            askstring: { icon: 'question', buttons: [['OK', 'ok'], ['Cancel', 'cancel']] }, askinteger: { icon: 'question', buttons: [['OK', 'ok'], ['Cancel', 'cancel']] }, askfloat: { icon: 'question', buttons: [['OK', 'ok'], ['Cancel', 'cancel']] },
        };

        // ------------------------------------------------ зображення (PhotoImage)
        function pngGifSize(b64) {
            try {
                const bin = (typeof atob === 'function' ? atob : s => Buffer.from(s, 'base64').toString('binary'))(b64.replace(/\s+/g, '').slice(0, 64));
                const u = i => bin.charCodeAt(i);
                if (bin.slice(1, 4) === 'PNG') return [(u(16) << 24 | u(17) << 16 | u(18) << 8 | u(19)) >>> 0, (u(20) << 24 | u(21) << 16 | u(22) << 8 | u(23)) >>> 0];
                if (bin.slice(0, 3) === 'GIF') return [u(6) | u(7) << 8, u(8) | u(9) << 8];
            } catch (e) { /* ignore */ }
            return null;
        }
        function imageOp(op, id, a) {
            a = a || {};
            if (op === 'new') {
                id = E.nextImg++; const im = { id, width: 0, height: 0, url: '', cv: null, ctx: null };
                if (a.data) {
                    const sz = pngGifSize(String(a.data)); if (!sz) throw tclError('couldn\'t recognize image data');
                    im.width = sz[0]; im.height = sz[1];
                    const mime = /^R0lG/.test(String(a.data)) ? 'image/gif' : 'image/png'; im.url = 'data:' + mime + ';base64,' + String(a.data).replace(/\s+/g, '');
                } else { im.width = Math.round(num(a.width, 0)); im.height = Math.round(num(a.height, 0)); }
                if (doc.createElement && im.width > 0 && !a.data) { try { im.cv = doc.createElement('canvas'); im.cv.width = im.width; im.cv.height = im.height; im.ctx = im.cv.getContext ? im.cv.getContext('2d') : null; } catch (e) { im.ctx = null; } }
                E.images[id] = im; return { id, width: im.width, height: im.height };
            }
            const im = E.images[id]; if (!im) throw tclError('image "pyimage' + id + '" doesn\'t exist');
            const sync = () => { if (im.cv && im.cv.toDataURL) { try { im.url = im.cv.toDataURL(); } catch (e) { /* ignore */ } } for (const w of E.widgets.values()) { if (w.destroyed) continue; if (String(w.opts.image) === String(id)) { refresh(w); requestLayoutFor(w); } if (w.cv) w.cv.rerender(); } };
            switch (op) {
                case 'put': {
                    if (im.ctx) { const col = Colors.resolve(a.color); if (col === null) throw tclError('unknown color name "' + a.color + '"'); im.ctx.fillStyle = col; im.ctx.fillRect(a.x1, a.y1, Math.max(1, a.x2 - a.x1), Math.max(1, a.y2 - a.y1)); }
                    im.width = Math.max(im.width, a.x2); im.height = Math.max(im.height, a.y2); sync(); return null;
                }
                case 'blank': if (im.ctx) im.ctx.clearRect(0, 0, im.width, im.height); sync(); return null;
                case 'get': { if (im.ctx) { const d = im.ctx.getImageData(a.x, a.y, 1, 1).data; return [d[0], d[1], d[2]]; } return [0, 0, 0]; }
                case 'size': return [im.width, im.height];
                case 'delete': delete E.images[id]; return null;
                case 'copy': { const r = imageOp('new', 0, { width: im.width, height: im.height }); const n = E.images[r.id]; if (im.url) { n.url = im.url; } if (n.ctx && im.cv) n.ctx.drawImage(im.cv, 0, 0); return r; }
                case 'scale': { // zoom / subsample
                    const zx = a.zx, zy = a.zy, r = imageOp('new', 0, { width: Math.max(1, Math.round(im.width * zx)), height: Math.max(1, Math.round(im.height * zy)) }); const n = E.images[r.id];
                    if (n.ctx && im.cv) { n.ctx.imageSmoothingEnabled = false; n.ctx.drawImage(im.cv, 0, 0, n.width, n.height); }
                    if (n.cv && n.cv.toDataURL) { try { n.url = n.cv.toDataURL(); } catch (e) { /* ignore */ } } return r;
                }
                default: throw tclError('bad image option "' + op + '"');
            }
        }

        // ------------------------------------------------ шрифти
        function fontDefine(name, spec) { E.fonts[name] = Colors.parseFont(spec, E.fonts); }
        function fontMeasure(spec, text) { return Math.round(measure(text, spec)); }
        function fontMetrics(spec) { const f = Colors.parseFont(spec, E.fonts); const lh = lineHeight(f); return { ascent: Math.round(lh * 0.8), descent: Math.round(lh * 0.2), linespace: lh, fixed: /courier|consolas|mono/i.test(f.family) ? 1 : 0 }; }

        Object.assign(E, { imageOp, createWidget, configureWidget, destroyWidget, destroyAll, managerSet, managerForget, gridRemove, gridRestore, gridConf, propagate, call, win,
            varGet, varSet, bind, unbind, bindAll, eventGenerate, afterStart, afterCancel, dialog, fontDefine, fontMeasure, fontMetrics, flushLayout, quit, endScript, get, invoke,
            optsOf: id => Object.assign({}, get(id).opts), reqSize: id => reqSize(get(id)), geomOf: id => Object.assign({}, get(id).geom), widgetClick, scaleSet, listboxClick, focusOf, finish });
        return E;
    }

    return { create, DEFAULTS, CONTAINERS, TEXTUAL };
});
