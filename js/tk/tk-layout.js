// =====================================================================
// js/tk/tk-layout.js — геометричні менеджери Tk (pack / grid / place)
// =====================================================================
// Чисті функції без DOM: на вхід — запитані розміри віджетів і опції,
// на вихід — прямокутники. Алгоритм pack повторює tkPack.c
// (ArrangePacking, XExpansion, YExpansion), grid — спрощений, але
// сумісний за результатом tkGrid.c (вага, minsize, pad, span, sticky),
// place — tkPlace.c. Усі відступи — вже у пікселях.
//
// Слейв (slave):  { rw, rh, o: опції менеджера }
//   pack : o = { side, fill, expand, anchor, padx:[l,r], pady:[t,b], ipadx, ipady }
//   grid : o = { row, column, rowspan, columnspan, sticky, padx:[l,r], pady:[t,b], ipadx, ipady }
//   place: o = { x, y, relx, rely, width, height, relwidth, relheight, anchor }
// =====================================================================
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.UpyTkLayout = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const trunc = Math.trunc;
    const sum2 = p => (p ? (p[0] || 0) + (p[1] || 0) : 0);

    // ------------------------------------------------------------ pack
    function packTotals(s) {
        const o = s.o;
        return {
            padX: sum2(o.padx), padY: sum2(o.pady),
            iPadX: 2 * (o.ipadx || 0), iPadY: 2 * (o.ipady || 0),
        };
    }

    // Запитаний розмір контейнера (без внутрішньої рамки).
    function packRequirements(slaves) {
        let width = 0, height = 0, maxWidth = 0, maxHeight = 0;
        for (const s of slaves) {
            const t = packTotals(s);
            const side = s.o.side || 'top';
            if (side === 'top' || side === 'bottom') {
                const tmp = s.rw + t.padX + t.iPadX + width;
                if (tmp > maxWidth) maxWidth = tmp;
                height += s.rh + t.padY + t.iPadY;
            } else {
                const tmp = s.rh + t.padY + t.iPadY + height;
                if (tmp > maxHeight) maxHeight = tmp;
                width += s.rw + t.padX + t.iPadX;
            }
        }
        if (width > maxWidth) maxWidth = width;
        if (height > maxHeight) maxHeight = height;
        return { w: maxWidth, h: maxHeight };
    }

    function xExpansion(slaves, from, cavityWidth) {
        let numExpand = 0, minExpand = cavityWidth;
        for (let i = from; i < slaves.length; i++) {
            const s = slaves[i], t = packTotals(s);
            const childWidth = s.rw + t.padX + t.iPadX;
            const side = s.o.side || 'top';
            if (side === 'top' || side === 'bottom') {
                const cur = trunc((cavityWidth - childWidth) / numExpand);
                if (cur < minExpand) minExpand = cur;
            } else {
                cavityWidth -= childWidth;
                if (s.o.expand) numExpand++;
            }
        }
        const cur = trunc(cavityWidth / numExpand);
        if (cur < minExpand) minExpand = cur;
        return minExpand < 0 ? 0 : minExpand;
    }

    function yExpansion(slaves, from, cavityHeight) {
        let numExpand = 0, minExpand = cavityHeight;
        for (let i = from; i < slaves.length; i++) {
            const s = slaves[i], t = packTotals(s);
            const childHeight = s.rh + t.padY + t.iPadY;
            const side = s.o.side || 'top';
            if (side === 'left' || side === 'right') {
                const cur = trunc((cavityHeight - childHeight) / numExpand);
                if (cur < minExpand) minExpand = cur;
            } else {
                cavityHeight -= childHeight;
                if (s.o.expand) numExpand++;
            }
        }
        const cur = trunc(cavityHeight / numExpand);
        if (cur < minExpand) minExpand = cur;
        return minExpand < 0 ? 0 : minExpand;
    }

    function anchorPlace(anchor, fx, fy, fw, fh, w, h) {
        let a = String(anchor || 'center').toLowerCase();
        if (a === 'center') a = '';   // «center» містить літери n та e — це не сторони світу
        let x = fx + trunc((fw - w) / 2), y = fy + trunc((fh - h) / 2);
        if (a.includes('n')) y = fy;
        if (a.includes('s')) y = fy + fh - h;
        if (a.includes('w')) x = fx;
        if (a.includes('e')) x = fx + fw - w;
        return { x, y };
    }

    // Розкладка pack у вікні W×H. Повертає масив {x,y,w,h} у порядку slaves.
    function packArrange(slaves, W, H) {
        const out = [];
        let cavityX = 0, cavityY = 0, cavityW = W, cavityH = H;
        for (let i = 0; i < slaves.length; i++) {
            const s = slaves[i], o = s.o, t = packTotals(s);
            const side = o.side || 'top';
            let frameX, frameY, frameW, frameH;
            if (side === 'top' || side === 'bottom') {
                frameW = cavityW;
                frameH = s.rh + t.padY + t.iPadY;
                if (o.expand) frameH += yExpansion(slaves, i, cavityH);
                cavityH -= frameH;
                if (cavityH < 0) { frameH += cavityH; cavityH = 0; }
                frameX = cavityX;
                if (side === 'top') { frameY = cavityY; cavityY += frameH; }
                else frameY = cavityY + cavityH;
            } else {
                frameH = cavityH;
                frameW = s.rw + t.padX + t.iPadX;
                if (o.expand) frameW += xExpansion(slaves, i, cavityW);
                cavityW -= frameW;
                if (cavityW < 0) { frameW += cavityW; cavityW = 0; }
                frameY = cavityY;
                if (side === 'left') { frameX = cavityX; cavityX += frameW; }
                else frameX = cavityX + cavityW;
            }
            const pl = (o.padx && o.padx[0]) || 0, pt = (o.pady && o.pady[0]) || 0;
            frameX += pl; frameY += pt;
            frameW -= t.padX; frameH -= t.padY;
            let w = s.rw + t.iPadX, h = s.rh + t.iPadY;
            const fill = String(o.fill || 'none');
            if (fill === 'x' || fill === 'both' || w > frameW) w = frameW;
            if (fill === 'y' || fill === 'both' || h > frameH) h = frameH;
            if (w < 0) w = 0; if (h < 0) h = 0;
            const p = anchorPlace(o.anchor || 'center', frameX, frameY, frameW, frameH, w, h);
            out.push({ x: p.x, y: p.y, w, h });
        }
        return out;
    }

    // ------------------------------------------------------------ grid
    // cfg: { rows:{i:{weight,minsize,pad,uniform}}, cols:{...} }
    function gridInfo(slaves) {
        let nr = 0, nc = 0;
        for (const s of slaves) {
            const o = s.o;
            nr = Math.max(nr, (o.row || 0) + (o.rowspan || 1));
            nc = Math.max(nc, (o.column || 0) + (o.columnspan || 1));
        }
        return { nr, nc };
    }

    // Мінімальні розміри рядків/стовпців за запитами слейвів.
    function gridMinSizes(slaves, cfg, nr, nc) {
        cfg = cfg || {};
        const cols = new Array(nc).fill(0), rows = new Array(nr).fill(0);
        const cc = cfg.cols || {}, rc = cfg.rows || {};
        const need = (s, dim) => {
            const t = packTotals(s);
            return dim === 'w' ? s.rw + t.padX + t.iPadX : s.rh + t.padY + t.iPadY;
        };
        const spread = (arr, cfgMap, start, span, want) => {
            let cur = 0;
            for (let k = start; k < start + span; k++) cur += arr[k];
            if (want <= cur) return;
            let extra = want - cur;
            let totalW = 0;
            for (let k = start; k < start + span; k++) totalW += (cfgMap[k] && cfgMap[k].weight) || 0;
            if (totalW > 0) {
                let given = 0;
                for (let k = start; k < start + span; k++) {
                    const wgt = (cfgMap[k] && cfgMap[k].weight) || 0;
                    const add = k === start + span - 1 ? extra - given : trunc(extra * wgt / totalW);
                    arr[k] += add; given += add;
                }
            } else {
                for (let k = 0; k < span; k++) {
                    const add = trunc(extra / (span - k));
                    arr[start + k] += add; extra -= add;
                }
            }
        };
        const bySpan = (dim) => slaves.slice().sort((a, b) =>
            (dim === 'w' ? (a.o.columnspan || 1) - (b.o.columnspan || 1) : (a.o.rowspan || 1) - (b.o.rowspan || 1)));
        for (const s of bySpan('w')) spread(cols, cc, s.o.column || 0, s.o.columnspan || 1, need(s, 'w'));
        for (const s of bySpan('h')) spread(rows, rc, s.o.row || 0, s.o.rowspan || 1, need(s, 'h'));
        for (let k = 0; k < nc; k++) {
            const c = cc[k] || {};
            cols[k] = Math.max(cols[k] + 0, c.minsize || 0) + (c.pad ? 2 * c.pad : 0);
            // pad додається до самого стовпця
            if (c.pad) cols[k] = Math.max(cols[k], (c.minsize || 0));
        }
        for (let k = 0; k < nr; k++) {
            const c = rc[k] || {};
            rows[k] = Math.max(rows[k] + 0, c.minsize || 0) + (c.pad ? 2 * c.pad : 0);
            if (c.pad) rows[k] = Math.max(rows[k], (c.minsize || 0));
        }
        return { cols, rows };
    }

    function gridRequirements(slaves, cfg) {
        const { nr, nc } = gridInfo(slaves);
        // Tk враховує і порожні рядки/стовпці, що мають minsize/weight у конфігурації
        const cfgNc = Math.max(nc, ...Object.keys((cfg && cfg.cols) || {}).map(k => +k + 1), 0);
        const cfgNr = Math.max(nr, ...Object.keys((cfg && cfg.rows) || {}).map(k => +k + 1), 0);
        const m = gridMinSizes(slaves, cfg, cfgNr, cfgNc);
        return { w: m.cols.reduce((a, b) => a + b, 0), h: m.rows.reduce((a, b) => a + b, 0) };
    }

    function distribute(sizes, cfgMap, avail) {
        const n = sizes.length;
        const total = sizes.reduce((a, b) => a + b, 0);
        const diff = avail - total;
        if (!n || diff === 0) return sizes.slice();
        const out = sizes.slice();
        const weights = sizes.map((_, k) => (cfgMap[k] && cfgMap[k].weight) || 0);
        const wsum = weights.reduce((a, b) => a + b, 0);
        if (diff > 0) {
            if (wsum <= 0) return out;
            let given = 0, lastIdx = -1;
            for (let k = 0; k < n; k++) if (weights[k] > 0) lastIdx = k;
            for (let k = 0; k < n; k++) {
                if (weights[k] <= 0) continue;
                const add = k === lastIdx ? diff - given : trunc(diff * weights[k] / wsum);
                out[k] += add; given += add;
            }
        } else {
            // менше місця, ніж треба: стискаємо стовпці з вагою пропорційно (не нижче minsize)
            let need = -diff;
            let guard = 0;
            while (need > 0 && guard++ < 20) {
                let ws = 0;
                const act = [];
                for (let k = 0; k < n; k++) {
                    const min = (cfgMap[k] && cfgMap[k].minsize) || 0;
                    if (weights[k] > 0 && out[k] > min) { act.push(k); ws += weights[k]; }
                }
                if (!act.length) break;
                let used = 0;
                for (const k of act) {
                    const min = (cfgMap[k] && cfgMap[k].minsize) || 0;
                    const cut = Math.min(out[k] - min, Math.ceil(need * weights[k] / ws));
                    out[k] -= cut; used += cut;
                }
                if (!used) break;
                need -= used;
            }
        }
        return out;
    }

    function gridArrange(slaves, cfg, W, H) {
        cfg = cfg || {};
        const { nr, nc } = gridInfo(slaves);
        const cfgNc = Math.max(nc, ...Object.keys(cfg.cols || {}).map(k => +k + 1), 0);
        const cfgNr = Math.max(nr, ...Object.keys(cfg.rows || {}).map(k => +k + 1), 0);
        const m = gridMinSizes(slaves, cfg, cfgNr, cfgNc);
        const cols = distribute(m.cols, cfg.cols || {}, W);
        const rows = distribute(m.rows, cfg.rows || {}, H);
        const cx = [0], ry = [0];
        for (let k = 0; k < cols.length; k++) cx.push(cx[k] + cols[k]);
        for (let k = 0; k < rows.length; k++) ry.push(ry[k] + rows[k]);
        return slaves.map(s => {
            const o = s.o, t = packTotals(s);
            const c0 = o.column || 0, r0 = o.row || 0;
            const c1 = c0 + (o.columnspan || 1), r1 = r0 + (o.rowspan || 1);
            const pcx = (cfg.cols && cfg.cols[c0] && cfg.cols[c0].pad) || 0;
            const pry = (cfg.rows && cfg.rows[r0] && cfg.rows[r0].pad) || 0;
            let cellX = cx[c0], cellY = ry[r0];
            let cellW = cx[Math.min(c1, cx.length - 1)] - cx[c0];
            let cellH = ry[Math.min(r1, ry.length - 1)] - ry[r0];
            void pcx; void pry;
            cellX += (o.padx && o.padx[0]) || 0; cellY += (o.pady && o.pady[0]) || 0;
            cellW -= t.padX; cellH -= t.padY;
            let w = s.rw + t.iPadX, h = s.rh + t.iPadY;
            const st = String(o.sticky || '').toLowerCase();
            const sw = st.includes('w'), se = st.includes('e'), sn = st.includes('n'), ss = st.includes('s');
            if (sw && se) w = cellW;
            if (sn && ss) h = cellH;
            if (w > cellW) w = cellW;
            if (h > cellH) h = cellH;
            if (w < 0) w = 0; if (h < 0) h = 0;
            let x = cellX + trunc((cellW - w) / 2), y = cellY + trunc((cellH - h) / 2);
            if (sw && !se) x = cellX;
            if (se && !sw) x = cellX + cellW - w;
            if (sn && !ss) y = cellY;
            if (ss && !sn) y = cellY + cellH - h;
            return { x, y, w, h };
        });
    }

    // ------------------------------------------------------------ place
    function placeArrange(slaves, W, H) {
        return slaves.map(s => {
            const o = s.o;
            const num = v => (v === undefined || v === null || v === '' ? null : Number(v));
            let x = (num(o.x) || 0) + (num(o.relx) || 0) * W;
            let y = (num(o.y) || 0) + (num(o.rely) || 0) * H;
            let w = s.rw, h = s.rh;
            if (num(o.width) !== null) w = num(o.width);
            if (num(o.relwidth) !== null) w = (num(o.width) !== null ? num(o.width) : 0) + num(o.relwidth) * W;
            if (num(o.height) !== null) h = num(o.height);
            if (num(o.relheight) !== null) h = (num(o.height) !== null ? num(o.height) : 0) + num(o.relheight) * H;
            x = Math.round(x); y = Math.round(y);
            w = Math.round(w); h = Math.round(h);
            const a = String(o.anchor || 'nw').toLowerCase();
            if (a === 'center') { x -= trunc(w / 2); y -= trunc(h / 2); }
            else {
                if (a.includes('e')) x -= w; else if (!a.includes('w')) x -= trunc(w / 2);
                if (a.includes('s')) y -= h; else if (!a.includes('n')) y -= trunc(h / 2);
            }
            return { x, y, w, h };
        });
    }

    return { packRequirements, packArrange, gridRequirements, gridArrange, placeArrange, gridInfo };
});
