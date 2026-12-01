/* turtle-png.js — збереження малюнка черепашки в PNG.
 * Малюнок Skulpt — це <canvas> усередині #turtle-area. Зберігаємо його на білому фоні
 * (прозорі місця стають білими), щоб файл виглядав як на екрані. */
(function (root) {
    // Canvas з малюнком черепашки або null
    function turtleCanvasOf(doc) {
        const area = doc && doc.getElementById('turtle-area');
        return area ? area.querySelector('canvas') : null;
    }
    // Усі canvas малюнка в порядку шарів (Skulpt може малювати лінії на окремому canvas поверх фону)
    function turtleCanvasesOf(doc) {
        const area = doc && doc.getElementById('turtle-area');
        if (!area) return [];
        return Array.from(area.querySelectorAll('canvas')).filter(c => c.width > 0 && c.height > 0);
    }
    // Переносимо обчислені стилі з живих елементів SVG-осей в атрибути копії (CSS у зображенні не працює)
    function inlineSvgStyles(liveRoot, cloneRoot, win) {
        const live = Array.from(liveRoot.querySelectorAll('*'));
        const copy = Array.from(cloneRoot.querySelectorAll('*'));
        live.forEach((el, i) => {
            const c = copy[i];
            if (!c) return;
            const cs = win.getComputedStyle(el);
            ['stroke', 'stroke-width', 'fill', 'font-size', 'font-family', 'text-anchor'].forEach(p => {
                const v = cs.getPropertyValue(p);
                if (v && v !== 'none' && v !== 'normal' && v !== '') c.setAttribute(p, v);
            });
        });
    }

    // Новий canvas: білий фон + малюнок черепашки
    function compositeOnWhite(srcs, doc) {
        const list = Array.isArray(srcs) ? srcs : [srcs];
        const w = Math.max(...list.map(c => c.width));
        const h = Math.max(...list.map(c => c.height));
        const out = doc.createElement('canvas');
        out.width = w;
        out.height = h;
        const ctx = out.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        list.forEach(c => ctx.drawImage(c, 0, 0));
        return out;
    }

    // Осі XY (якщо ввімкнені) — окремий SVG-шар поверх полотна; робимо з нього зображення потрібного розміру
    function axesVisible(doc) {
        const overlay = doc && doc.getElementById('axesOverlay');
        return !!(overlay && !overlay.hidden && doc.getElementById('axesSvg'));
    }
    function axesImage(doc, w, h, win) {
        const svg = doc.getElementById('axesSvg');
        if (!svg || !axesVisible(doc)) return Promise.resolve(null);
        const clone = svg.cloneNode(true);
        inlineSvgStyles(svg, clone, win);
        clone.setAttribute('width', String(w));
        clone.setAttribute('height', String(h));
        const xml = new win.XMLSerializer().serializeToString(clone);
        return new Promise(resolve => {
            const img = new win.Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
        });
    }

    // Масштаб зображення: щільність пікселів екрана, але не менше 2 (чіткіше, ніж на екрані)
    function outputScale(win) {
        const dpr = (win && win.devicePixelRatio) || 1;
        return Math.max(2, dpr);
    }
    // Розмір файлу = видимий розмір вікна (у пікселях зображення)
    function frameSize(baseW, baseH, scale) {
        return { w: Math.max(1, Math.round(baseW * scale)), h: Math.max(1, Math.round(baseH * scale)) };
    }
    // Де і якого розміру малювати шар (canvas) всередині рамки: координати відносно рамки, у пікселях зображення
    function placement(rect, base, scale) {
        return { x: (rect.left - base.left) * scale, y: (rect.top - base.top) * scale,
                 w: rect.width * scale, h: rect.height * scale };
    }

    // Кнопка видима для Turtle або Tkinter (як XY)
    function pngAvailable(en) {
        return !!(en && (en.turtle || en.tkinter));
    }

    // Малює DOM-попередній перегляд Tkinter на canvas: фони, рамки і текст у координатах елементів.
    // Зображень і SVG не використовуємо, тому canvas лишається придатним для toBlob.
    function paintDomToCanvas(area, ctx, win, scale) {
        const base = area.getBoundingClientRect();
        const sc = scale || 1;
        const put = (rect) => ({ x: (rect.left - base.left) * sc, y: (rect.top - base.top) * sc,
                                 w: rect.width * sc, h: rect.height * sc });
        const all = [area, ...area.querySelectorAll('*')];
        all.forEach(el => {
            const cs = win.getComputedStyle(el);
            const r = put(el.getBoundingClientRect());
            const bg = cs.backgroundColor;
            if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') { ctx.fillStyle = bg; ctx.fillRect(r.x, r.y, r.w, r.h); }
            const bw = parseFloat(cs.borderTopWidth) || 0;
            if (bw > 0) { ctx.strokeStyle = cs.borderTopColor; ctx.lineWidth = bw * sc; ctx.strokeRect(r.x, r.y, r.w, r.h); }
            if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                ctx.fillStyle = cs.color; ctx.font = cs.fontWeight + ' ' + (parseFloat(cs.fontSize) * sc) + 'px ' + cs.fontFamily;
                ctx.textBaseline = 'middle';
                ctx.fillText(String(el.value || ''), r.x + 4 * sc, r.y + r.h / 2);
            }
            Array.from(el.childNodes).forEach(node => {
                if (node.nodeType !== 3 || !node.textContent.trim()) return;
                const range = area.ownerDocument.createRange();
                range.selectNodeContents(node);
                const tr = put(range.getBoundingClientRect());
                ctx.fillStyle = cs.color;
                ctx.font = cs.fontWeight + ' ' + (parseFloat(cs.fontSize) * sc) + 'px ' + cs.fontFamily;
                ctx.textBaseline = 'top';
                ctx.fillText(node.textContent.trim(), tr.x, tr.y);
            });
        });
    }

    function fileStamp(d) {
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    // Збереження: notify(key, kind) — повідомлення для користувача
    function saveTurtlePng(doc, notify) {
        const srcs = turtleCanvasesOf(doc);
        const win = doc.defaultView || globalThis;
        const area = doc.getElementById('turtle-area');
        if (srcs.length === 0 && area && area.querySelector('.tk-preview-window')) {
            // Tkinter: попередній перегляд — DOM; малюємо його на білому canvas у 2 рази більшому масштабі
            const rect = area.getBoundingClientRect();
            const scale = outputScale(win);
            const frame = frameSize(rect.width, rect.height, scale);
            const out = doc.createElement('canvas');
            out.width = frame.w;
            out.height = frame.h;
            const ctx = out.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, out.width, out.height);
            paintDomToCanvas(area, ctx, win, scale);
            writePng(out, doc, notify);
            return;
        }
        if (srcs.length === 0) { notify && notify('turtle_png_empty', 'error'); return; }
        const wrap = doc.getElementById('canvasWrap');
        const base = wrap ? wrap.getBoundingClientRect() : null;
        const scale = outputScale(win);
        const frame = base ? frameSize(base.width, base.height, scale)
            : frameSize(srcs[0].width, srcs[0].height, 1);
        const out = doc.createElement('canvas');
        out.width = frame.w;
        out.height = frame.h;
        const ctx = out.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, out.width, out.height);
        srcs.forEach(c => {
            if (!base) { ctx.drawImage(c, 0, 0); return; }
            const p = placement(c.getBoundingClientRect(), base, scale);
            ctx.drawImage(c, p.x, p.y, p.w, p.h);
        });
        axesImage(doc, out.width, out.height, win).then(img => {
            if (img) ctx.drawImage(img, 0, 0, out.width, out.height);
            writePng(out, doc, notify);
        });
    }
    function writePng(out, doc, notify) {
        out.toBlob(blob => {
            if (!blob) { notify && notify('turtle_png_empty', 'error'); return; }
            const url = URL.createObjectURL(blob);
            const a = doc.createElement('a');
            a.href = url;
            a.download = 'uPyth-turtle-' + fileStamp(new Date()) + '.png';
            doc.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }, 'image/png');
    }

    function bind() {
        const doc = root.document;
        const btn = doc && doc.getElementById('pngSaveBtn');
        if (!btn) return;
        btn.addEventListener('click', () => saveTurtlePng(doc, (key, kind) => {
            if (typeof root.setStatus === 'function') root.setStatus(root.t ? root.t(key) : key, kind || 'ready');
        }));
    }
    if (root.document && root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', bind);
    else bind();

    root.TurtlePng = { turtleCanvasOf, turtleCanvasesOf, compositeOnWhite, saveTurtlePng, fileStamp, axesVisible, inlineSvgStyles, pngAvailable, paintDomToCanvas, outputScale, frameSize, placement };
})(typeof window !== 'undefined' ? window : globalThis);
