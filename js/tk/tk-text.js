// =====================================================================
// js/tk/tk-text.js — віджет Text для симуляції tkinter
// Модель (рядок + теги + позначки + undo) повністю керує вмістом, а DOM-вигляд
// (contenteditable) лише показує його й перехоплює введення (beforeinput).
// =====================================================================
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.UpyTkText = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    function tclError(msg) { const e = new Error(msg); e.tclError = true; return e; }

    // ------------------------------------------------------------ модель
    function createModel() {
        const m = { s: '\n', tags: new Map(), marks: new Map([['insert', 0], ['current', 0]]), gravity: new Map(), undo: [], redo: [], undoOn: false, modified: false, seq: 0 };
        m.tagOrder = [];
        m.group = null;

        m.tags.set('sel', { ranges: [], cfg: {} }); m.tagOrder.push('sel');
        const len = () => m.s.length;            // end == len()
        const maxEdit = () => m.s.length - 1;    // end-1c
        function lineStarts() { const r = [0]; for (let i = 0; i < m.s.length; i++) if (m.s[i] === '\n') r.push(i + 1); return r; }
        function lineOf(off) { const ls = lineStarts(); let l = 0; for (let i = 0; i < ls.length; i++) { if (ls[i] <= off) l = i; else break; } return l; }
        function fmt(off) { off = Math.max(0, Math.min(len(), off)); const ls = lineStarts(); const l = lineOf(off); return (l + 1) + '.' + (off - ls[l]); }
        function lineEnd(l, ls) { const next = ls[l + 1]; return next === undefined ? m.s.length : next - 1; }

        function markOff(name) { return m.marks.has(name) ? m.marks.get(name) : undefined; }
        function tagRanges(name) { const t = m.tags.get(name); return t ? t.ranges : []; }

        // ---- розбір індексу
        function index(spec) {
            let str = String(spec).trim();
            if (str === '') throw tclError('bad text index ""');
            let off;
            let mt;
            if ((mt = str.match(/^(\d+)\.(\d+|end)/))) {
                const ls = lineStarts(); const line = parseInt(mt[1], 10) - 1;
                if (line >= ls.length) off = len();
                else if (line < 0) off = 0;
                else { const le = lineEnd(line, ls); off = mt[2] === 'end' ? le : Math.min(ls[line] + parseInt(mt[2], 10), le); }
                str = str.slice(mt[0].length);
            } else if ((mt = str.match(/^end/))) { off = len(); str = str.slice(3); }
            else if ((mt = str.match(/^([A-Za-z_][\w]*)\.(first|last)/)) && m.tags.has(mt[1])) {
                const r = tagRanges(mt[1]); if (!r.length) throw tclError('text doesn\'t contain any characters tagged with "' + mt[1] + '"');
                off = mt[2] === 'first' ? r[0][0] : r[r.length - 1][1]; str = str.slice(mt[0].length);
            } else if ((mt = str.match(/^[A-Za-z_][\w.]*/)) && m.marks.has(mt[0].replace(/[+-].*$/, ''))) {
                const nm = mt[0]; off = m.marks.get(nm); str = str.slice(nm.length);
            } else if ((mt = str.match(/^@(\d+),(\d+)/))) {
                throw tclError('index "' + spec + '" with coordinates is not supported in uPyth');
            } else throw tclError('bad text index "' + spec + '"');
            // модифікатори
            const re = /^\s*(?:([+-])\s*(\d+)\s*(c|ch|chars?|i|indices?|l|li|lines?)\b|(linestart|lineend|wordstart|wordend))/;
            let mm;
            while (str.trim() !== '' && (mm = str.match(re))) {
                if (mm[4]) {
                    const ls = lineStarts(); const l = lineOf(off);
                    if (mm[4] === 'linestart') off = ls[l];
                    else if (mm[4] === 'lineend') off = lineEnd(l, ls);
                    else {
                        const isW = c => /\w/.test(c || '');
                        if (mm[4] === 'wordstart') { const c = m.s[off]; if (isW(c)) while (off > 0 && isW(m.s[off - 1])) off--; else if (c !== undefined && !/\s/.test(c)) { /* одиночний символ */ } }
                        else { const c = m.s[off]; if (isW(c)) while (off < len() && isW(m.s[off])) off++; else if (c !== undefined) off = Math.min(len(), off + 1); }
                    }
                } else {
                    const n = parseInt(mm[2], 10) * (mm[1] === '-' ? -1 : 1);
                    if (/^l/.test(mm[3])) {
                        const ls = lineStarts(); const l = lineOf(off); const col = off - ls[l];
                        const nl = Math.max(0, Math.min(ls.length - 1, l + n));
                        off = Math.min(ls[nl] + col, lineEnd(nl, ls));
                        if (l + n >= ls.length) off = len();
                    } else off = Math.max(0, Math.min(len(), off + n));
                }
                str = str.slice(mm[0].length);
            }
            if (str.trim() !== '') throw tclError('bad text index "' + spec + '"');
            return Math.max(0, Math.min(len(), off));
        }
        const clampEdit = off => Math.min(off, maxEdit());

        // ---- діапазони тегів
        function normalize(r) {
            r.sort((a, b) => a[0] - b[0]); const out = [];
            for (const x of r) { if (x[1] <= x[0]) continue; const l = out[out.length - 1]; if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else out.push([x[0], x[1]]); }
            return out;
        }
        function ensureTag(name) {
            if (!m.tags.has(name)) { m.tags.set(name, { ranges: [], cfg: {} }); m.tagOrder.push(name); }
            return m.tags.get(name);
        }
        function tagAdd(name, a, b) { const t = ensureTag(name); if (b > a) t.ranges = normalize(t.ranges.concat([[a, b]])); }
        function tagRemove(name, a, b) {
            const t = m.tags.get(name); if (!t) return; const out = [];
            for (const [s, e] of t.ranges) { if (e <= a || s >= b) out.push([s, e]); else { if (s < a) out.push([s, a]); if (e > b) out.push([b, e]); } }
            t.ranges = out;
        }
        function tagsAt(off) { const out = []; for (const n of m.tagOrder) if (m.tags.get(n).ranges.some(r => r[0] <= off && off < r[1])) out.push(n); return out; }

        // ---- редагування
        function record(op) {
            if (!m.undoOn) return;
            const last = m.undo[m.undo.length - 1];
            op.g = m.group;
            if (m.group === null && op.kind === 'ins' && op.text.length === 1 && last && last.kind === 'ins' && last.pos + last.text.length === op.pos && !last.sealed && last.text.indexOf('\n') < 0) { last.text += op.text; }
            else m.undo.push(op);
            m.redo = [];
        }
        function rawInsert(p, text, tags) {
            const n = text.length; if (!n) return;
            m.s = m.s.slice(0, p) + text + m.s.slice(p);
            for (const t of m.tags.values()) {
                const out = [];
                for (const [s, e] of t.ranges) {
                    if (e <= p) out.push([s, e]);
                    else if (s >= p) out.push([s + n, e + n]);
                    else out.push([s, e + n]);
                }
                t.ranges = out;
            }
            for (const [k, v] of m.marks) if (v > p || (v === p && m.gravity.get(k) !== 'left')) m.marks.set(k, v + n);
            if (tags && tags.length) for (const g of tags) tagAdd(g, p, p + n);
            m.modified = true;
        }
        function rawDelete(a, b) {
            const n = b - a; if (n <= 0) return;
            m.s = m.s.slice(0, a) + m.s.slice(b);
            for (const t of m.tags.values()) {
                const out = [];
                for (const [s, e] of t.ranges) {
                    const ns = s >= b ? s - n : Math.min(s, a), ne = e >= b ? e - n : Math.min(e, a);
                    if (ne > ns) out.push([ns, ne]);
                }
                t.ranges = out;
            }
            for (const [k, v] of m.marks) m.marks.set(k, v >= b ? v - n : Math.min(v, a));
            m.modified = true;
        }
        function insert(off, text, tags) {
            const p = clampEdit(off); text = String(text); if (!text) return p;
            record({ kind: 'ins', pos: p, text });
            rawInsert(p, text, tags); return p;
        }
        function del(a, b) {
            a = clampEdit(a); b = Math.min(b, maxEdit() + (b > maxEdit() ? 0 : 0)); b = Math.min(b, maxEdit());
            if (b <= a) return;
            record({ kind: 'del', pos: a, text: m.s.slice(a, b) });
            rawDelete(a, b);
        }
        function undo() {
            if (!m.undo.length) throw tclError('nothing to undo');
            const g = m.undo[m.undo.length - 1].g;
            do {
                const op = m.undo.pop();
                if (op.kind === 'ins') rawDelete(op.pos, op.pos + op.text.length); else rawInsert(op.pos, op.text);
                m.redo.push(op); m.marks.set('insert', op.kind === 'ins' ? op.pos : op.pos + op.text.length);
            } while (g !== null && g !== undefined && m.undo.length && m.undo[m.undo.length - 1].g === g);
        }
        function redo() {
            if (!m.redo.length) throw tclError('nothing to redo');
            const g = m.redo[m.redo.length - 1].g;
            do {
                const op = m.redo.pop();
                if (op.kind === 'ins') rawInsert(op.pos, op.text); else rawDelete(op.pos, op.pos + op.text.length);
                m.undo.push(op); m.marks.set('insert', op.kind === 'ins' ? op.pos + op.text.length : op.pos);
            } while (g !== null && g !== undefined && m.redo.length && m.redo[m.redo.length - 1].g === g);
        }
        function group(fn) { m.group = ++m.seq; try { fn(); } finally { m.group = null; } }
        function get(a, b) { return m.s.slice(a, b); }

        // ---- пошук
        function search(pattern, startOff, stopOff, o) {
            const forwards = !o.backwards;
            const flags = o.nocase ? 'i' : '';
            let re;
            try { re = new RegExp(o.regexp ? pattern : String(pattern).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags + 'g'); } catch (e) { throw tclError('couldn\'t compile regular expression pattern: ' + e.message); }
            if (pattern === '') return null;
            const lo = forwards ? startOff : (stopOff === null ? 0 : stopOff);
            const hi = forwards ? (stopOff === null ? len() : stopOff) : startOff;
            const hay = m.s.slice(0, hi); let found = null; re.lastIndex = lo; let r;
            if (forwards) { r = re.exec(hay); if (r) found = r; else if (stopOff === null && !o.nowrap && startOff > 0) { re.lastIndex = 0; r = re.exec(m.s.slice(0, startOff + String(pattern).length)); if (r) found = r; } }
            else { while ((r = re.exec(hay))) { if (r.index >= lo && r.index < hi) found = r; if (r[0] === '') re.lastIndex++; if (r.index >= hi) break; } if (found && found.index + found[0].length > hi) found = null; }
            return found ? { off: found.index, len: found[0].length } : null;
        }

        return { m, group, len, index, fmt, lineStarts, lineOf, insert, del, get, undo, redo, tagAdd, tagRemove, tagsAt, ensureTag, tagRanges, markOff, search, maxEdit, clampEdit, normalize };
    }

    // ------------------------------------------------------------ вигляд + команди
    const TAG_OPTS = ['background', 'bgstipple', 'borderwidth', 'elide', 'fgstipple', 'font', 'foreground', 'justify', 'lmargin1', 'lmargin2', 'offset', 'overstrike',
        'relief', 'rmargin', 'selectbackground', 'selectforeground', 'spacing1', 'spacing2', 'spacing3', 'tabs', 'tabstyle', 'underline', 'underlinefg', 'wrap', 'bg', 'fg'];

    function create(env) {
        const doc = env.doc;
        const mod = createModel();
        const m = mod.m;
        const view = doc.createElement('div');
        view.className = 'tk-textview';
        view.contentEditable = 'true'; view.spellcheck = false;
        view.style.cssText = 'width:100%;height:100%;box-sizing:border-box;overflow:auto;outline:none;user-select:text;-webkit-user-select:text;cursor:text;';
        const tx = { view, mod, opts: {}, tagBinds: [] };
        let rendering = false;

        function opts() { return env.opts(); }

        // ---- відображення
        function styleOf(names) {
            let css = '';
            const o = opts();
            for (const n of names) {
                const t = m.tags.get(n); if (!t) continue; const c = t.cfg;
                const bg = c.background !== undefined ? c.background : c.bg; const fg = c.foreground !== undefined ? c.foreground : c.fg;
                if (n === 'sel') {
                    const sb = bg !== undefined ? bg : (o.selectbackground || 'SystemHighlight'), sf = fg !== undefined ? fg : (o.selectforeground || 'SystemHighlightText');
                    css += 'background:' + (env.color(sb) || '#0078d7') + ';color:' + (env.color(sf) || '#fff') + ';'; continue;
                }
                if (bg !== undefined && bg !== '') css += 'background:' + (env.color(bg) || 'transparent') + ';';
                if (fg !== undefined && fg !== '') css += 'color:' + (env.color(fg) || 'inherit') + ';';
                if (c.font !== undefined && c.font !== '') css += 'font:' + env.fontCss(c.font) + ';';
                const deco = []; if (c.underline && c.underline !== '0' && c.underline !== 'false') deco.push('underline'); if (c.overstrike && c.overstrike !== '0' && c.overstrike !== 'false') deco.push('line-through');
                if (deco.length) css += 'text-decoration:' + deco.join(' ') + ';';
                if (c.elide && c.elide !== '0' && c.elide !== 'false') css += 'display:none;';
                if (c.offset) css += 'position:relative;top:' + (-Number(c.offset)) + 'px;';
                if (c.relief === 'raised' || c.relief === 'sunken' || c.relief === 'solid' || c.relief === 'groove' || c.relief === 'ridge') css += 'outline:' + (Number(c.borderwidth) || 1) + 'px solid #888;';
            }
            return css;
        }
        function render() {
            rendering = true;
            const text = m.s.slice(0, -1);
            while (view.firstChild) view.removeChild(view.firstChild);
            const cuts = new Set([0, text.length]);
            for (const t of m.tags.values()) for (const r of t.ranges) { cuts.add(Math.min(r[0], text.length)); cuts.add(Math.min(r[1], text.length)); }
            const pts = Array.from(cuts).sort((a, b) => a - b);
            for (let i = 0; i + 1 < pts.length; i++) {
                const a = pts[i], b = pts[i + 1]; if (b <= a) continue;
                const names = mod.tagsAt(a); const sp = doc.createElement('span');
                sp.textContent = text.slice(a, b);
                if (names.length) { sp.dataset.tags = names.join(' '); const css = styleOf(names); if (css) sp.style.cssText = css; }
                view.appendChild(sp);
            }
            if (text === '' || text[text.length - 1] === '\n') view.appendChild(doc.createElement('br'));
            rendering = false;
            reportScroll();
        }
        function textNodes() { const out = []; (function walk(n) { for (const c of Array.from(n.childNodes)) { if (c.nodeType === 3) out.push(c); else walk(c); } })(view); return out; }
        function domToOff(node, o) {
            if (!view.contains(node)) return null;
            try { const r = doc.createRange(); r.selectNodeContents(view); r.setEnd(node, o); return Math.min(r.toString().length, m.s.length - 1); } catch (e) { return null; }
        }
        function offToDom(off) {
            let acc = 0; const nodes = textNodes();
            for (const n of nodes) { const l = n.nodeValue.length; if (off <= acc + l) return [n, off - acc]; acc += l; }
            return [view, view.childNodes.length];
        }
        function setCaret(off, endOff) {
            const sel = doc.defaultView && doc.defaultView.getSelection ? doc.defaultView.getSelection() : null; if (!sel) return;
            try { const r = doc.createRange(); const a = offToDom(off); r.setStart(a[0], a[1]); if (endOff !== undefined) { const b = offToDom(endOff); r.setEnd(b[0], b[1]); } else r.collapse(true); sel.removeAllRanges(); sel.addRange(r); } catch (e) { /* ignore */ }
        }
        function domSel() {
            const sel = doc.defaultView && doc.defaultView.getSelection ? doc.defaultView.getSelection() : null;
            if (!sel || !sel.rangeCount || !view.contains(sel.anchorNode)) return null;
            const a = domToOff(sel.anchorNode, sel.anchorOffset), b = domToOff(sel.focusNode, sel.focusOffset);
            if (a === null || b === null) return null; return { a, b, lo: Math.min(a, b), hi: Math.max(a, b), collapsed: a === b };
        }
        function syncInsertFromDom() {
            const s = domSel(); if (!s) return;
            m.marks.set('insert', s.b);
            // виділення → тег sel
            const t = mod.ensureTag('sel'); const before = JSON.stringify(t.ranges);
            t.ranges = s.collapsed ? [] : [[s.lo, s.hi]];
            if (JSON.stringify(t.ranges) !== before && !rendering) { /* виділення показує сам браузер */ }
        }

        // ---- виконання редагування користувачем
        function userEdit(fn) {
            if (opts().state === 'disabled') return;
            const s = domSel(); if (s) m.marks.set('insert', s.b);
            const ins = m.marks.get('insert');
            fn(s, ins);
            render(); setCaret(m.marks.get('insert'));
            env.changed();
        }
        function onBeforeInput(e) {
            const t = e.inputType || '';
            e.preventDefault();
            if (opts().state === 'disabled') return;
            if (t === 'historyUndo') { try { if (m.undoOn) { mod.undo(); render(); setCaret(m.marks.get('insert')); env.changed(); } } catch (x) { /* nothing */ } return; }
            if (t === 'historyRedo') { try { if (m.undoOn) { mod.redo(); render(); setCaret(m.marks.get('insert')); env.changed(); } } catch (x) { /* nothing */ } return; }
            userEdit((s, ins) => {
                const delSel = () => { if (s && !s.collapsed) { mod.del(s.lo, s.hi); m.marks.set('insert', s.lo); return true; } return false; };
                if (t === 'insertText' || t === 'insertReplacementText' || t === 'insertFromPaste' || t === 'insertFromDrop' || t === 'insertCompositionText') {
                    let data = e.data; if (data === null || data === undefined) data = e.dataTransfer ? e.dataTransfer.getData('text/plain') : '';
                    delSel(); const p = m.marks.get('insert'); mod.insert(p, data); m.marks.set('insert', p + data.length);
                } else if (t === 'insertParagraph' || t === 'insertLineBreak') {
                    delSel(); const p = m.marks.get('insert'); mod.insert(p, '\n'); m.marks.set('insert', p + 1);
                } else if (t === 'deleteContentBackward' || t === 'deleteWordBackward' || t === 'deleteSoftLineBackward' || t === 'deleteHardLineBackward') {
                    if (!delSel()) { const p = m.marks.get('insert'); if (p > 0) { let a = p - 1; if (t === 'deleteWordBackward') { a = p; while (a > 0 && /\s/.test(m.s[a - 1])) a--; while (a > 0 && /\w/.test(m.s[a - 1])) a--; if (a === p) a = p - 1; } mod.del(a, p); m.marks.set('insert', a); } }
                } else if (t === 'deleteContentForward' || t === 'deleteWordForward') {
                    if (!delSel()) { const p = m.marks.get('insert'); let b = p + 1; if (t === 'deleteWordForward') { b = p; while (b < mod.maxEdit() && /\w/.test(m.s[b])) b++; while (b < mod.maxEdit() && /\s/.test(m.s[b])) b++; if (b === p) b = p + 1; } mod.del(p, b); }
                } else if (t === 'deleteByCut' || t === 'deleteByDrag') { delSel(); }
            });
        }
        function onKeyDown(e) {
            if (opts().state === 'disabled') return;
            if (e.key === 'Tab' && !e.ctrlKey && !e.altKey) { e.preventDefault(); userEdit((s) => { if (s && !s.collapsed) { mod.del(s.lo, s.hi); m.marks.set('insert', s.lo); } const p = m.marks.get('insert'); mod.insert(p, '\t'); m.marks.set('insert', p + 1); }); }
            else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z') && m.undoOn) { e.preventDefault(); try { mod.undo(); render(); setCaret(m.marks.get('insert')); env.changed(); } catch (x) { /* nothing */ } }
            else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y' || (e.shiftKey && (e.key === 'z' || e.key === 'Z'))) && m.undoOn) { e.preventDefault(); try { mod.redo(); render(); setCaret(m.marks.get('insert')); env.changed(); } catch (x) { /* nothing */ } }
        }
        view.addEventListener('beforeinput', onBeforeInput);
        view.addEventListener('keydown', onKeyDown);
        const syncSel = () => { if (!rendering) syncInsertFromDom(); };
        view.addEventListener('keyup', syncSel); view.addEventListener('mouseup', syncSel);
        view.addEventListener('scroll', () => reportScroll());

        // ---- події тегів (tag_bind)
        function tagEvent(kind) {
            return e => {
                if (env.finished()) return;
                const sp = e.target && e.target.closest ? e.target.closest('[data-tags]') : null; if (!sp) return;
                const names = sp.dataset.tags.split(' ');
                for (const tb of tx.tagBinds) { if (names.indexOf(tb.tag) < 0) continue; if (env.matches(tb, kind, e)) env.dispatch({ kind: 'bind', id: env.id, seq: tb.key, ev: env.evData(kind, e), widget: env.id }); }
            };
        }
        view.addEventListener('mousedown', tagEvent('ButtonPress'));
        view.addEventListener('mouseup', tagEvent('ButtonRelease'));
        view.addEventListener('dblclick', tagEvent('Double'));
        view.addEventListener('mouseover', tagEvent('Enter'));
        view.addEventListener('mouseout', tagEvent('Leave'));

        // ---- прокрутка
        let lastScroll = '';
        function reportScroll() {
            const h = view.scrollHeight || 0, ch = view.clientHeight || 0;
            if (!h) return;
            const first = Math.max(0, Math.min(1, view.scrollTop / h)), last = Math.max(0, Math.min(1, (view.scrollTop + ch) / h));
            const key = first + ':' + last; if (key === lastScroll) return; lastScroll = key;
            env.scrollReport('y', first, last);
        }
        function yview(a) {
            if (!a.length) { const h = view.scrollHeight || 1; return [view.scrollTop / h, (view.scrollTop + view.clientHeight) / h]; }
            if (a[0] === 'moveto') view.scrollTop = Number(a[1]) * (view.scrollHeight || 0);
            else if (a[0] === 'scroll') { const n = Number(a[1]); const unit = a[2] === 'pages' ? view.clientHeight * 0.9 : env.lineHeight(); view.scrollTop += n * unit; }
            reportScroll(); return null;
        }

        // ---- допоміжне для команд
        function pair(a, b) { const i = mod.index(a); const j = b === undefined || b === null ? null : mod.index(b); return [i, j]; }
        function after() { render(); env.changed(); }
        function tagArgs(v) { if (v === undefined || v === null || v === '') return []; return Array.isArray(v) ? v.map(String) : String(v).split(/\s+/).filter(Boolean); }

        const C = {
            get: a => { const i = mod.index(a[0]); const j = a[1] === undefined || a[1] === null ? Math.min(i + 1, mod.len()) : mod.index(a[1]); return mod.get(i, Math.max(i, j)); },
            insert: a => {
                if (opts().state === 'disabled') return null;
                let p = mod.clampEdit(mod.index(a[0])); const parts = a.slice(1);
                for (let k = 0; k < parts.length; k += 2) { const txt = String(parts[k]); const tags = tagArgs(parts[k + 1]); mod.insert(p, txt, tags); p += txt.length; }
                after(); return null;
            },
            delete: a => {
                if (opts().state === 'disabled') return null;
                const i = mod.index(a[0]); const j = a[1] === undefined || a[1] === null ? i + 1 : mod.index(a[1]);
                mod.del(i, j); after(); return null;
            },
            replace: a => {
                if (opts().state === 'disabled') return null;
                const i = mod.index(a[0]), j = mod.index(a[1]); if (j < i) throw tclError('Index "' + a[1] + '" before "' + a[0] + '" in the text');
                mod.group(() => { mod.del(i, j); mod.insert(i, String(a[2]), tagArgs(a[3])); }); after(); return null;
            },
            index: a => mod.fmt(mod.index(a[0])),
            see: a => {
                const off = mod.index(a[0]); const ls = mod.lineStarts(); const l = mod.lineOf(off); const lh = env.lineHeight();
                const top = l * lh, bot = top + lh;
                if (top < view.scrollTop) view.scrollTop = top; else if (bot > view.scrollTop + view.clientHeight) view.scrollTop = bot - view.clientHeight;
                void ls; reportScroll(); return null;
            },
            compare: a => {
                const x = mod.index(a[0]), y = mod.index(a[2]);
                switch (a[1]) { case '<': return x < y; case '<=': return x <= y; case '>': return x > y; case '>=': return x >= y; case '==': return x === y; case '!=': return x !== y; default: throw tclError('bad comparison operator "' + a[1] + '": must be <, <=, ==, >=, >, or !='); }
            },
            search: a => {
                const o = a[3] || {}; const startOff = mod.index(a[1]); const stop = a[2] === null || a[2] === undefined || a[2] === '' ? null : mod.index(a[2]);
                const r = mod.search(String(a[0]), startOff, stop, o);
                if (!r) return ''; if (o.count_out) o.count_out.v = r.len;
                return { index: mod.fmt(r.off), count: r.len };
            },
            tag_add: a => { const n = String(a[0]); for (let k = 1; k < a.length; k += 2) { const i = mod.index(a[k]); const j = a[k + 1] === undefined || a[k + 1] === null ? i + 1 : mod.index(a[k + 1]); mod.tagAdd(n, i, j); } after(); return null; },
            tag_remove: a => { const n = String(a[0]); for (let k = 1; k < a.length; k += 2) { const i = mod.index(a[k]); const j = a[k + 1] === undefined || a[k + 1] === null ? i + 1 : mod.index(a[k + 1]); mod.tagRemove(n, i, j); } after(); return null; },
            tag_delete: a => { for (const n of a) { m.tags.delete(String(n)); const k = m.tagOrder.indexOf(String(n)); if (k >= 0) m.tagOrder.splice(k, 1); } tx.tagBinds = tx.tagBinds.filter(b => a.map(String).indexOf(b.tag) < 0); after(); return null; },
            tag_configure: a => {
                const t = mod.ensureTag(String(a[0])); const o = a[1] || {};
                for (const k of Object.keys(o)) {
                    if (TAG_OPTS.indexOf(k) < 0) throw tclError('unknown option "-' + k + '"');
                    if ((k === 'foreground' || k === 'background' || k === 'fg' || k === 'bg') && o[k] !== '' && env.color(o[k]) === null) throw tclError('unknown color name "' + o[k] + '"');
                    t.cfg[k] = o[k];
                }
                after(); return null;
            },
            tag_cget: a => { const t = m.tags.get(String(a[0])); if (!t) throw tclError('tag "' + a[0] + '" isn\'t defined in text widget'); const v = t.cfg[String(a[1])]; return v === undefined ? '' : v; },
            tag_ranges: a => { const r = mod.tagRanges(String(a[0])); const out = []; for (const x of r) out.push(mod.fmt(x[0]), mod.fmt(x[1])); return out; },
            tag_names: a => { if (a[0] !== undefined && a[0] !== null) return mod.tagsAt(mod.index(a[0])); return m.tagOrder.slice(); },
            tag_nextrange: a => { const from = mod.index(a[1]); for (const r of mod.tagRanges(String(a[0]))) if (r[1] > from) return [mod.fmt(Math.max(r[0], from)), mod.fmt(r[1])]; return []; },
            tag_prevrange: a => { const from = mod.index(a[1]); const rs = mod.tagRanges(String(a[0])); for (let k = rs.length - 1; k >= 0; k--) if (rs[k][0] < from) return [mod.fmt(rs[k][0]), mod.fmt(Math.min(rs[k][1], from))]; return []; },
            tag_raise: a => { const n = String(a[0]); const k = m.tagOrder.indexOf(n); if (k < 0) return null; m.tagOrder.splice(k, 1); const ref = a[1] === undefined || a[1] === null ? -1 : m.tagOrder.indexOf(String(a[1])); if (ref < 0) m.tagOrder.push(n); else m.tagOrder.splice(ref + 1, 0, n); after(); return null; },
            tag_lower: a => { const n = String(a[0]); const k = m.tagOrder.indexOf(n); if (k < 0) return null; m.tagOrder.splice(k, 1); const ref = a[1] === undefined || a[1] === null ? -1 : m.tagOrder.indexOf(String(a[1])); if (ref < 0) m.tagOrder.unshift(n); else m.tagOrder.splice(ref, 0, n); after(); return null; },
            tag_bind: a => { const key = String(a[2]); tx.tagBinds = tx.tagBinds.filter(b => b.key !== key); tx.tagBinds.push({ tag: String(a[0]), seqStr: String(a[1]), seq: env.parseSeq(String(a[1])), key }); return null; },
            tag_unbind: a => { tx.tagBinds = tx.tagBinds.filter(b => !(b.tag === String(a[0]) && b.seqStr === String(a[1]))); return null; },
            mark_set: a => { m.marks.set(String(a[0]), mod.index(a[1])); if (a[0] === 'insert') setCaret(m.marks.get('insert')); return null; },
            mark_unset: a => { for (const n of a) if (n !== 'insert' && n !== 'current') m.marks.delete(String(n)); return null; },
            mark_names: () => Array.from(m.marks.keys()),
            mark_gravity: a => { if (a[1] === undefined || a[1] === null) return m.gravity.get(String(a[0])) || 'right'; m.gravity.set(String(a[0]), String(a[1])); return null; },
            mark_next: a => { const from = mod.index(a[0]); let best = null; for (const [k, v] of m.marks) if (v >= from && (best === null || v < best[1])) best = [k, v]; return best ? best[0] : ''; },
            edit_undo: () => { if (!m.undoOn) throw tclError('nothing to undo'); mod.undo(); after(); return null; },
            edit_redo: () => { if (!m.undoOn) throw tclError('nothing to redo'); mod.redo(); after(); return null; },
            edit_reset: () => { m.undo = []; m.redo = []; return null; },
            edit_separator: () => { const l = m.undo[m.undo.length - 1]; if (l) l.sealed = true; return null; },
            edit_modified: a => { if (a[0] === undefined || a[0] === null) return m.modified; m.modified = !!a[0]; return null; },
            count: a => {
                const i = mod.index(a[0]), j = mod.index(a[1]); const lo = Math.min(i, j), hi = Math.max(i, j); const flags = a.slice(2).map(String);
                const sub = m.s.slice(lo, hi); const res = [];
                for (const f of (flags.length ? flags : ['-indices'])) { if (f === '-lines') res.push((sub.match(/\n/g) || []).length); else res.push(hi - lo); }
                return res;
            },
            yview: a => yview(a || []),
            xview: () => [0, 1],
            focus: () => { view.focus && view.focus(); return null; },
            window_create: () => { throw tclError('embedded windows are not supported in uPyth'); },
            image_create: () => { throw tclError('embedded images are not supported in uPyth'); },
            dump: () => [],
            scan_mark: () => null, scan_dragto: () => null,
        };
        tx.exec = function (method, args) {
            const f = C[method]; if (!f) throw tclError('unsupported text method "' + method + '"');
            return f(args || []);
        };
        tx.setUndo = on => { m.undoOn = !!on; };
        tx.render = render;
        tx.text = () => m.s.slice(0, -1);
        render();
        return tx;
    }

    return { create, createModel };
});
