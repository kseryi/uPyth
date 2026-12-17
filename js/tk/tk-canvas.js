// =====================================================================
// js/tk/tk-canvas.js — віджет Canvas для симуляції tkinter (SVG)
// Об'єкти: line, rectangle, oval, arc, polygon, text, image.
// Модуль працює з DOM через env.doc, тому тестується у jsdom.
// =====================================================================
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.UpyTkCanvas = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const SVGNS = 'http://www.w3.org/2000/svg';
    function tclError(msg) { const e = new Error(msg); e.tclError = true; return e; }

    // Допустимі опції кожного типу об'єкта (без дефіса)
    const COMMON = ['tags', 'state', 'activefill', 'disabledfill', 'activeoutline', 'disabledoutline', 'activewidth', 'disabledwidth',
        'activedash', 'disableddash', 'dash', 'dashoffset', 'stipple', 'activestipple', 'disabledstipple', 'offset', 'outlinestipple',
        'outlineoffset', 'activeoutlinestipple', 'disabledoutlinestipple'];
    const OPTS = {
        line: COMMON.concat(['fill', 'width', 'arrow', 'arrowshape', 'capstyle', 'joinstyle', 'smooth', 'splinesteps', 'activearrow']),
        rectangle: COMMON.concat(['fill', 'outline', 'width']),
        oval: COMMON.concat(['fill', 'outline', 'width']),
        arc: COMMON.concat(['fill', 'outline', 'width', 'start', 'extent', 'style']),
        polygon: COMMON.concat(['fill', 'outline', 'width', 'smooth', 'splinesteps', 'joinstyle']),
        text: ['tags', 'state', 'text', 'font', 'fill', 'anchor', 'justify', 'width', 'angle', 'activefill', 'disabledfill', 'stipple', 'underline'],
        image: ['tags', 'state', 'image', 'anchor', 'activeimage', 'disabledimage'],
    };
    const NCOORD = { line: 4, rectangle: 4, oval: 4, arc: 4, polygon: 6, text: 2, image: 2 };

    function num(v, d) { const n = Number(v); return isNaN(n) ? d : n; }
    function flat(c) {
        const out = [];
        (function f(a) { for (const x of a) { if (Array.isArray(x)) f(x); else out.push(Number(x)); } })(c || []);
        return out;
    }
    function tagList(v) {
        if (v === undefined || v === null || v === '') return [];
        if (Array.isArray(v)) return v.map(String);
        return String(v).split(/\s+/).filter(Boolean);
    }
    function dashArray(d, w) {
        if (d === undefined || d === null || d === '') return '';
        if (Array.isArray(d)) return d.map(Number).join(' ');
        if (typeof d === 'number') return String(d);
        const s = String(d); const k = Math.max(1, w);
        if (/^[\d\s,]+$/.test(s) && /\d/.test(s)) return s.split(/[\s,]+/).filter(Boolean).join(' ');
        const m = { '.': [2, 4], ',': [4, 4], '-': [6, 4], '_': [8, 4] };
        const out = [];
        for (const ch of s) { const p = m[ch]; if (p) { out.push(p[0] * k / 1, p[1] * k / 1); } }
        return out.join(' ');
    }

    // ---------------------------------------------- вирази тегів (&&, ||, !, ^, дужки)
    function tagMatcher(spec, cv) {
        const s = String(spec).trim();
        if (/^-?\d+$/.test(s)) { const id = Number(s); return it => it.id === id; }
        if (s === 'all') return () => true;
        if (s === 'current') return it => cv.current === it;
        if (!/[&|!^()]/.test(s)) return it => it.tags.has(s);
        const toks = s.match(/&&|\|\||[!^()]|[^\s&|!^()]+/g) || [];
        let p = 0;
        function atom() {
            const t = toks[p++];
            if (t === '!') { const a = atom(); return it => !a(it); }
            if (t === '(') { const e = orE(); p++; return e; }
            return tagMatcher(t, cv);
        }
        function xorE() { let a = atom(); while (toks[p] === '^') { p++; const b = atom(); const l = a; a = it => l(it) !== b(it); } return a; }
        function andE() { let a = xorE(); while (toks[p] === '&&') { p++; const b = xorE(); const l = a; a = it => l(it) && b(it); } return a; }
        function orE() { let a = andE(); while (toks[p] === '||') { p++; const b = andE(); const l = a; a = it => l(it) || b(it); } return a; }
        return orE();
    }

    // ---------------------------------------------- геометрія
    function distPointSeg(px, py, ax, ay, bx, by) {
        const dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy;
        let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
        const x = ax + t * dx, y = ay + t * dy; return Math.hypot(px - x, py - y);
    }
    function distRect(px, py, b) {
        const dx = Math.max(b[0] - px, 0, px - b[2]), dy = Math.max(b[1] - py, 0, py - b[3]); return Math.hypot(dx, dy);
    }

    function create(env) {
        const doc = env.doc;
        const svg = doc.createElementNS(SVGNS, 'svg');
        svg.setAttribute('class', 'tk-canvas-svg');
        svg.style.position = 'absolute'; svg.style.left = '0'; svg.style.top = '0'; svg.style.overflow = 'hidden';
        svg.style.display = 'block';
        const cv = { svg, items: [], nextId: 1, current: null, tagBinds: [], ox: 0, oy: 0, focusItem: null };

        // ---------------------------------------------- пошук об'єктів
        function select(spec) {
            if (spec === undefined || spec === null) return [];
            const m = tagMatcher(spec, cv);
            return cv.items.filter(m);
        }
        function one(spec) {
            const r = select(spec);
            return r;
        }
        function top(spec) { const r = select(spec); return r.length ? r[r.length - 1] : null; }
        function first(spec) { const r = select(spec); return r.length ? r[0] : null; }

        // ---------------------------------------------- bbox
        function lineWidth(it) { return num(it.opts.width, 1); }
        function bboxOf(it) {
            const c = it.coords;
            if (it.type === 'text') {
                const lines = String(it.opts.text === undefined ? '' : it.opts.text).split('\n');
                const f = it.opts.font;
                const wrap = num(it.opts.width, 0);
                let wMax = 0; for (const l of lines) wMax = Math.max(wMax, env.measure(l, f));
                if (wrap > 0) wMax = Math.min(wMax, wrap);
                const h = lines.length * env.lineHeight(f);
                const a = anchorOffset(it.opts.anchor || 'center', wMax, h);
                return [Math.round(c[0] + a[0]), Math.round(c[1] + a[1]), Math.round(c[0] + a[0] + wMax), Math.round(c[1] + a[1] + h)];
            }
            if (it.type === 'image') {
                const im = env.image && env.image(it.opts.image);
                const w = im ? im.width : 0, h = im ? im.height : 0;
                const a = anchorOffset(it.opts.anchor || 'center', w, h);
                return [c[0] + a[0], c[1] + a[1], c[0] + a[0] + w, c[1] + a[1] + h];
            }
            let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
            if (it.type === 'line' || it.type === 'polygon') {
                for (let i = 0; i + 1 < c.length; i += 2) { x0 = Math.min(x0, c[i]); x1 = Math.max(x1, c[i]); y0 = Math.min(y0, c[i + 1]); y1 = Math.max(y1, c[i + 1]); }
            } else {
                x0 = Math.min(c[0], c[2]); x1 = Math.max(c[0], c[2]); y0 = Math.min(c[1], c[3]); y1 = Math.max(c[1], c[3]);
            }
            if (!isFinite(x0)) return null;
            const pad = Math.ceil(lineWidth(it) / 2) + (it.type === 'line' ? 0 : 0);
            return [Math.floor(x0 - pad), Math.floor(y0 - pad), Math.ceil(x1 + pad), Math.ceil(y1 + pad)];
        }
        function anchorOffset(anchor, w, h) {
            const a = String(anchor) === 'center' ? '' : String(anchor); let dx = -w / 2, dy = -h / 2;
            if (/n/.test(a)) dy = 0; if (/s/.test(a)) dy = -h;
            if (/w/.test(a)) dx = 0; if (/e/.test(a)) dx = -w;
            return [dx, dy];
        }

        // ---------------------------------------------- відображення
        function mk(tag) { return doc.createElementNS(SVGNS, tag); }
        function setA(el, k, v) { if (v === undefined || v === null || v === '') el.removeAttribute(k); else el.setAttribute(k, String(v)); }
        function paint(c, fallback) {
            if (c === undefined || c === null) return fallback;
            if (c === '') return 'none';
            const r = env.color(c);
            return r === null ? fallback : (r === 'transparent' ? 'none' : r);
        }
        function effective(it, key) {
            // active*/disabled* → підміна опції
            const o = it.opts;
            if (o.state === 'disabled' && o['disabled' + key] !== undefined && o['disabled' + key] !== '') return o['disabled' + key];
            if (cv.current === it && it.hover && o['active' + key] !== undefined && o['active' + key] !== '') return o['active' + key];
            return o[key];
        }
        function smoothPath(pts, closed) {
            if (pts.length < 4) return '';
            const P = []; for (let i = 0; i + 1 < pts.length; i += 2) P.push([pts[i], pts[i + 1]]);
            const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            let d = '';
            if (closed) {
                const n = P.length; const m0 = mid(P[n - 1], P[0]);
                d = 'M' + m0[0] + ' ' + m0[1];
                for (let i = 0; i < n; i++) { const m = mid(P[i], P[(i + 1) % n]); d += ' Q' + P[i][0] + ' ' + P[i][1] + ' ' + m[0] + ' ' + m[1]; }
                return d + ' Z';
            }
            d = 'M' + P[0][0] + ' ' + P[0][1];
            if (P.length === 2) return d + ' L' + P[1][0] + ' ' + P[1][1];
            d += ' L' + mid(P[0], P[1]).join(' ');
            for (let i = 1; i < P.length - 1; i++) { const m = mid(P[i], P[i + 1]); d += ' Q' + P[i][0] + ' ' + P[i][1] + ' ' + m[0] + ' ' + m[1]; }
            return d + ' L' + P[P.length - 1][0] + ' ' + P[P.length - 1][1];
        }
        function arrowPoly(tip, from, shape) {
            const [a, b, c] = shape; const dx = tip[0] - from[0], dy = tip[1] - from[1]; const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len, uy = dy / len, px = -uy, py = ux;
            const neck = [tip[0] - ux * a, tip[1] - uy * a];
            const w1 = [tip[0] - ux * b + px * c, tip[1] - uy * b + py * c];
            const w2 = [tip[0] - ux * b - px * c, tip[1] - uy * b - py * c];
            return { poly: [tip, w1, neck, w2], neck };
        }
        function ensureEl(it) {
            if (it.el) return;
            const g = mk('g'); g.setAttribute('class', 'tk-item tk-item-' + it.type); g.dataset.item = String(it.id);
            it.el = g; svg.appendChild(g); wireItem(it);
        }
        function render(it) {
            ensureEl(it);
            const g = it.el; while (g.firstChild) g.removeChild(g.firstChild);
            const o = it.opts, c = it.coords;
            const st = o.state === undefined || o.state === '' ? 'normal' : o.state;
            g.style.display = st === 'hidden' ? 'none' : '';
            g.style.pointerEvents = st === 'disabled' ? 'none' : '';
            const wd = num(effective(it, 'width'), 1);
            const fill = paint(effective(it, 'fill'), it.type === 'line' || it.type === 'text' ? '#000' : 'none');
            const outline = paint(effective(it, 'outline'), '#000');
            const dash = dashArray(effective(it, 'dash'), wd);
            function stroke(el, col, w) {
                setA(el, 'stroke', col); if (col !== 'none') setA(el, 'stroke-width', w);
                if (dash) setA(el, 'stroke-dasharray', dash);
            }
            switch (it.type) {
                case 'line': {
                    const pts = c.slice();
                    const shape = (o.arrowshape ? flat([o.arrowshape]) : [8, 10, 3]).map(Number);
                    const arrow = o.arrow || 'none';
                    const polys = [];
                    if (pts.length >= 4) {
                        if (arrow === 'first' || arrow === 'both') {
                            const r = arrowPoly([pts[0], pts[1]], [pts[2], pts[3]], shape); polys.push(r.poly); pts[0] = r.neck[0]; pts[1] = r.neck[1];
                        }
                        if (arrow === 'last' || arrow === 'both') {
                            const n = pts.length; const r = arrowPoly([pts[n - 2], pts[n - 1]], [pts[n - 4], pts[n - 3]], shape); polys.push(r.poly); pts[n - 2] = r.neck[0]; pts[n - 1] = r.neck[1];
                        }
                    }
                    let el;
                    if (o.smooth && pts.length >= 4 && o.smooth !== 'false') { el = mk('path'); el.setAttribute('d', smoothPath(pts, false)); }
                    else { el = mk('polyline'); el.setAttribute('points', pts.join(' ')); }
                    setA(el, 'fill', 'none'); stroke(el, fill === 'none' ? 'none' : fill, wd);
                    const cap = o.capstyle || 'butt'; setA(el, 'stroke-linecap', cap === 'projecting' ? 'square' : cap);
                    setA(el, 'stroke-linejoin', o.joinstyle || 'round');
                    g.appendChild(el);
                    for (const pl of polys) { const p = mk('polygon'); p.setAttribute('points', pl.map(q => q.join(',')).join(' ')); setA(p, 'fill', fill); setA(p, 'stroke', fill); setA(p, 'stroke-width', 1); g.appendChild(p); }
                    break;
                }
                case 'rectangle': {
                    const el = mk('rect'); const x = Math.min(c[0], c[2]), y = Math.min(c[1], c[3]);
                    setA(el, 'x', x); setA(el, 'y', y); setA(el, 'width', Math.abs(c[2] - c[0])); setA(el, 'height', Math.abs(c[3] - c[1]));
                    setA(el, 'fill', fill); stroke(el, outline, wd); g.appendChild(el); break;
                }
                case 'oval': {
                    const el = mk('ellipse');
                    setA(el, 'cx', (c[0] + c[2]) / 2); setA(el, 'cy', (c[1] + c[3]) / 2); setA(el, 'rx', Math.abs(c[2] - c[0]) / 2); setA(el, 'ry', Math.abs(c[3] - c[1]) / 2);
                    setA(el, 'fill', fill); stroke(el, outline, wd); g.appendChild(el); break;
                }
                case 'polygon': {
                    let el;
                    if (o.smooth && c.length >= 6 && o.smooth !== 'false') { el = mk('path'); el.setAttribute('d', smoothPath(c, true)); }
                    else { el = mk('polygon'); el.setAttribute('points', c.join(' ')); }
                    // Tk: типова заливка полігона — чорна, як і контур відсутній
                    setA(el, 'fill', o.fill === undefined ? '#000' : fill); stroke(el, paint(effective(it, 'outline'), 'none'), wd);
                    setA(el, 'stroke-linejoin', o.joinstyle || 'round'); g.appendChild(el); break;
                }
                case 'arc': {
                    const cx = (c[0] + c[2]) / 2, cy = (c[1] + c[3]) / 2, rx = Math.abs(c[2] - c[0]) / 2, ry = Math.abs(c[3] - c[1]) / 2;
                    const start = num(o.start, 0), ext = num(o.extent, 90); const style = o.style || 'pieslice';
                    const pt = a => [cx + rx * Math.cos(a * Math.PI / 180), cy - ry * Math.sin(a * Math.PI / 180)];
                    let el;
                    if (Math.abs(ext) >= 360) { el = mk('ellipse'); setA(el, 'cx', cx); setA(el, 'cy', cy); setA(el, 'rx', rx); setA(el, 'ry', ry); }
                    else {
                        const p1 = pt(start), p2 = pt(start + ext); const large = Math.abs(ext) > 180 ? 1 : 0; const sweep = ext > 0 ? 0 : 1;
                        let d = 'M' + p1[0] + ' ' + p1[1] + ' A' + rx + ' ' + ry + ' 0 ' + large + ' ' + sweep + ' ' + p2[0] + ' ' + p2[1];
                        if (style === 'pieslice') d = 'M' + cx + ' ' + cy + ' L' + p1[0] + ' ' + p1[1] + d.slice(d.indexOf(' A')) + ' Z';
                        else if (style === 'chord') d += ' Z';
                        el = mk('path'); el.setAttribute('d', d);
                    }
                    setA(el, 'fill', style === 'arc' ? 'none' : fill); stroke(el, outline, wd); g.appendChild(el); break;
                }
                case 'text': {
                    const el = mk('text'); const f = o.font; const lh = env.lineHeight(f);
                    const raw = String(o.text === undefined ? '' : o.text); const wrap = num(o.width, 0);
                    const lines = [];
                    for (const para of raw.split('\n')) {
                        if (wrap > 0) {
                            let cur = '';
                            for (const word of para.split(' ')) {
                                const t = cur ? cur + ' ' + word : word;
                                if (cur && env.measure(t, f) > wrap) { lines.push(cur); cur = word; } else cur = t;
                            }
                            lines.push(cur);
                        } else lines.push(para);
                    }
                    let wMax = 0; for (const l of lines) wMax = Math.max(wMax, env.measure(l, f));
                    const h = lines.length * lh; const a = anchorOffset(o.anchor || 'center', wMax, h);
                    const just = o.justify || 'left';
                    el.setAttribute('style', 'font:' + env.fontCss(f) + ';white-space:pre;user-select:none');
                    setA(el, 'fill', fill === 'none' ? 'none' : fill);
                    lines.forEach((l, i) => {
                        const ts = mk('tspan'); const lw = env.measure(l, f);
                        const off = just === 'center' ? (wMax - lw) / 2 : just === 'right' ? wMax - lw : 0;
                        setA(ts, 'x', c[0] + a[0] + off); setA(ts, 'y', c[1] + a[1] + lh * (i + 0.8)); ts.textContent = l; el.appendChild(ts);
                    });
                    g.appendChild(el);
                    if (o.underline !== undefined && o.underline !== '' && Number(o.underline) >= 0) { /* підкреслення символу — не відтворюється */ }
                    break;
                }
                case 'image': {
                    const im = env.image && env.image(o.image);
                    if (im) {
                        const el = mk('image'); const a = anchorOffset(o.anchor || 'center', im.width, im.height);
                        setA(el, 'x', c[0] + a[0]); setA(el, 'y', c[1] + a[1]); setA(el, 'width', im.width); setA(el, 'height', im.height);
                        el.setAttribute('href', im.url); g.appendChild(el);
                    }
                    break;
                }
                default: break;
            }
        }
        function resort() {
            for (const it of cv.items) if (it.el) svg.appendChild(it.el);
        }

        // ---------------------------------------------- події об'єктів
        function wireItem(it) {
            const el = it.el;
            const fire = kind => e => {
                if (env.finished()) return;
                for (const tb of cv.tagBinds) {
                    if (!tagMatcher(tb.tag, cv)(it) && !(tb.tag === 'current' && cv.current === it)) continue;
                    if (env.matches(tb, kind, e)) env.dispatch({ kind: 'bind', id: env.id, seq: tb.key, ev: env.evData(kind, e), widget: env.id });
                }
            };
            el.addEventListener('mousedown', fire('ButtonPress'));
            el.addEventListener('mouseup', fire('ButtonRelease'));
            el.addEventListener('dblclick', fire('Double'));
            el.addEventListener('mousemove', fire('Motion'));
            el.addEventListener('mouseenter', e => { cv.current = it; it.hover = true; if (it.opts.activefill !== undefined || it.opts.activeoutline !== undefined || it.opts.activewidth !== undefined) render(it); fire('Enter')(e); });
            el.addEventListener('mouseleave', e => { fire('Leave')(e); it.hover = false; if (cv.current === it) cv.current = null; if (it.opts.activefill !== undefined || it.opts.activeoutline !== undefined || it.opts.activewidth !== undefined) render(it); });
        }

        // ---------------------------------------------- створення / налаштування
        function validateOpts(type, opts) {
            const ok = OPTS[type];
            for (const k of Object.keys(opts)) {
                if (ok.indexOf(k) < 0) throw tclError('unknown option "-' + k + '"');
            }
        }
        function applyOpts(it, opts) {
            validateOpts(it.type, opts);
            for (const k of Object.keys(opts)) {
                const v = opts[k];
                if (k === 'tags') { it.tags = new Set(tagList(v)); continue; }
                if (/(^|^active|^disabled)(fill|outline)$/.test(k) && v !== '' && v !== null && v !== undefined && env.color(v) === null) throw tclError('unknown color name "' + v + '"');
                if (k === 'state' && ['normal', 'hidden', 'disabled', ''].indexOf(v) < 0) throw tclError('bad state "' + v + '": must be disabled, hidden, or normal');
                if (k === 'width' && it.type !== 'text' && isNaN(Number(v))) throw tclError('bad screen distance "' + v + '"');
                if ((k === 'start' || k === 'extent') && isNaN(Number(v))) throw tclError('expected floating-point number but got "' + v + '"');
                if (k === 'style' && ['pieslice', 'chord', 'arc'].indexOf(v) < 0) throw tclError('bad -style option "' + v + '": must be arc, chord, or pieslice');
                if (k === 'arrow' && ['none', 'first', 'last', 'both'].indexOf(v) < 0) throw tclError('bad arrow spec "' + v + '": must be first, last, both, or none');
                it.opts[k] = v;
            }
        }
        function checkCoords(type, c) {
            if (c.some(isNaN)) throw tclError('bad screen distance');
            const need = NCOORD[type];
            if (type === 'polygon') { if (c.length < 6 || c.length % 2) throw tclError('wrong # coordinates: expected at least 6 and an even number, got ' + c.length); }
            else if (type === 'line') { if (c.length < 4 || c.length % 2) throw tclError('wrong # coordinates: expected at least 4 and an even number, got ' + c.length); }
            else if (c.length !== need) throw tclError('wrong # coordinates: expected ' + need + ', got ' + c.length);
        }
        function createItem(type, coords, opts) {
            const c = flat(coords); checkCoords(type, c);
            const it = { id: cv.nextId++, type, coords: c, opts: {}, tags: new Set(), el: null, hover: false };
            if (type === 'text') { it.opts.text = ''; it.opts.anchor = 'center'; }
            applyOpts(it, opts || {});
            cv.items.push(it); render(it);
            return it.id;
        }
        function typeOf(it) { return it.type; }

        function needItems(spec) { return select(spec); }
        function moveItems(spec, dx, dy) {
            for (const it of needItems(spec)) { for (let i = 0; i + 1 < it.coords.length; i += 2) { it.coords[i] += dx; it.coords[i + 1] += dy; } render(it); }
        }

        // ---------------------------------------------- команди Python → Canvas
        const M = {
            create_line: a => createItem('line', a[0], a[1]),
            create_rectangle: a => createItem('rectangle', a[0], a[1]),
            create_oval: a => createItem('oval', a[0], a[1]),
            create_arc: a => createItem('arc', a[0], a[1]),
            create_polygon: a => createItem('polygon', a[0], a[1]),
            create_text: a => createItem('text', a[0], a[1]),
            create_image: a => createItem('image', a[0], a[1]),
            create_window: () => { throw tclError('create_window is not supported in uPyth'); },
            delete: a => { for (const t of a) for (const it of select(t)) { if (it.el && it.el.parentNode) it.el.parentNode.removeChild(it.el); cv.items.splice(cv.items.indexOf(it), 1); if (cv.current === it) cv.current = null; } return null; },
            move: a => { moveItems(a[0], num(a[1], 0), num(a[2], 0)); return null; },
            moveto: a => {
                const its = select(a[0]); if (!its.length) return null;
                let x0 = Infinity, y0 = Infinity; for (const it of its) { const b = bboxOf(it); if (b) { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); } }
                const dx = a[1] === null || a[1] === '' ? 0 : num(a[1], 0) - x0, dy = a[2] === null || a[2] === '' ? 0 : num(a[2], 0) - y0;
                moveItems(a[0], dx, dy); return null;
            },
            coords: a => {
                const it = first(a[0]); if (!it) return a.length > 1 && a[1].length ? null : [];
                if (a[1] && a[1].length) { const c = flat(a[1]); checkCoords(it.type, c); it.coords = c; render(it); return null; }
                return it.coords.slice();
            },
            itemconfigure: a => {
                const its = select(a[0]);
                if (!a[1] || !Object.keys(a[1]).length) return null;
                for (const it of its) { applyOpts(it, a[1]); render(it); }
                return null;
            },
            itemcget: a => {
                const it = first(a[0]); if (!it) throw tclError('item "' + a[0] + '" doesn\'t exist');
                const k = String(a[1]);
                if (k === 'tags') return Array.from(it.tags);
                if (OPTS[it.type].indexOf(k) < 0) throw tclError('unknown option "-' + k + '"');
                const v = it.opts[k];
                if (v !== undefined) return v;
                const defs = { fill: it.type === 'line' || it.type === 'text' ? 'black' : '', outline: 'black', width: it.type === 'text' ? 0 : 1, state: '', text: '', anchor: 'center', start: 0, extent: 90, style: 'pieslice', arrow: 'none', smooth: 0, justify: 'left' };
                return defs[k] === undefined ? '' : defs[k];
            },
            type: a => { const it = first(a[0]); return it ? it.type : null; },
            find_all: () => cv.items.map(i => i.id),
            find_withtag: a => select(a[0]).map(i => i.id),
            find_above: a => { const it = top(a[0]); if (!it) return []; const i = cv.items.indexOf(it); return cv.items[i + 1] ? [cv.items[i + 1].id] : []; },
            find_below: a => { const it = first(a[0]); if (!it) return []; const i = cv.items.indexOf(it); return i > 0 ? [cv.items[i - 1].id] : []; },
            find_overlapping: a => {
                const x0 = Math.min(a[0], a[2]), x1 = Math.max(a[0], a[2]), y0 = Math.min(a[1], a[3]), y1 = Math.max(a[1], a[3]);
                return cv.items.filter(it => { if (it.opts.state === 'hidden') return false; const b = bboxOf(it); return b && !(b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1); }).map(i => i.id);
            },
            find_enclosed: a => {
                const x0 = Math.min(a[0], a[2]), x1 = Math.max(a[0], a[2]), y0 = Math.min(a[1], a[3]), y1 = Math.max(a[1], a[3]);
                return cv.items.filter(it => { const b = bboxOf(it); return b && b[0] >= x0 && b[2] <= x1 && b[1] >= y0 && b[3] <= y1; }).map(i => i.id);
            },
            find_closest: a => {
                const x = num(a[0], 0), y = num(a[1], 0); let best = null, bd = Infinity;
                for (const it of cv.items) {
                    if (it.opts.state === 'hidden') continue;
                    let d;
                    if (it.type === 'line') { d = Infinity; for (let i = 0; i + 3 < it.coords.length; i += 2) d = Math.min(d, distPointSeg(x, y, it.coords[i], it.coords[i + 1], it.coords[i + 2], it.coords[i + 3])); d = Math.max(0, d - lineWidth(it) / 2); }
                    else { const b = bboxOf(it); if (!b) continue; d = distRect(x, y, b); }
                    if (d <= bd) { bd = d; best = it; }
                }
                return best ? [best.id] : [];
            },
            bbox: a => {
                let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
                for (const t of a) for (const it of select(t)) { const b = bboxOf(it); if (!b) continue; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
                return isFinite(x0) ? [x0, y0, x1, y1] : null;
            },
            addtag: a => { for (const it of select(a[1])) it.tags.add(String(a[0])); return null; },
            dtag: a => { const tag = a[1] === undefined || a[1] === null ? String(a[0]) : String(a[1]); for (const it of select(a[0])) it.tags.delete(tag); return null; },
            gettags: a => { const it = first(a[0]); return it ? Array.from(it.tags) : []; },
            tag_raise: a => {
                const its = select(a[0]); if (!its.length) return null;
                const rest = cv.items.filter(i => its.indexOf(i) < 0);
                const ref = a[1] === undefined || a[1] === null ? null : top(a[1]);
                if (ref === null) cv.items = rest.concat(its);
                else { const k = rest.indexOf(ref); cv.items = rest.slice(0, k + 1).concat(its, rest.slice(k + 1)); }
                resort(); return null;
            },
            tag_lower: a => {
                const its = select(a[0]); if (!its.length) return null;
                const rest = cv.items.filter(i => its.indexOf(i) < 0);
                const ref = a[1] === undefined || a[1] === null ? null : first(a[1]);
                if (ref === null) cv.items = its.concat(rest);
                else { const k = rest.indexOf(ref); cv.items = rest.slice(0, k).concat(its, rest.slice(k)); }
                resort(); return null;
            },
            scale: a => {
                const ox = num(a[1], 0), oy = num(a[2], 0), sx = num(a[3], 1), sy = num(a[4], 1);
                for (const it of select(a[0])) { for (let i = 0; i + 1 < it.coords.length; i += 2) { it.coords[i] = ox + (it.coords[i] - ox) * sx; it.coords[i + 1] = oy + (it.coords[i + 1] - oy) * sy; } render(it); }
                return null;
            },
            tag_bind: a => {
                const seq = String(a[1]); const key = String(a[2]);
                cv.tagBinds = cv.tagBinds.filter(b => !(b.key === key));
                cv.tagBinds.push({ tag: String(a[0]), seqStr: seq, seq: env.parseSeq(seq), key });
                return null;
            },
            tag_unbind: a => { cv.tagBinds = cv.tagBinds.filter(b => !(b.tag === String(a[0]) && b.seqStr === String(a[1]))); return null; },
            canvasx: a => num(a[0], 0) + cv.ox,
            canvasy: a => num(a[0], 0) + cv.oy,
            focus: () => null,
            xview_moveto: () => null, yview_moveto: () => null, xview_scroll: () => null, yview_scroll: () => null,
            scan_mark: () => null, scan_dragto: () => null,
        };
        cv.exec = function (method, args) {
            const f = M[method];
            if (!f) throw tclError('unsupported canvas method "' + method + '"');
            return f(args || []);
        };
        cv.resize = function (wpx, hpx) {
            svg.setAttribute('width', String(wpx)); svg.setAttribute('height', String(hpx));
            svg.style.width = wpx + 'px'; svg.style.height = hpx + 'px';
        };
        cv.rerender = function () { for (const it of cv.items) render(it); };
        cv.count = () => cv.items.length;
        cv.typeOf = typeOf; cv.one = one;
        return cv;
    }

    return { create, tagMatcher, OPTS };
});
