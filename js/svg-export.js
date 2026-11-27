/* svg-export.js — збереження скрипту з полотна у SVG.
 * Пункт «Зберегти у SVG» з'являється в контекстному меню полотна і блоків.
 * Збирає блоки (без сітки і панелей), обрізає до їх області і вбудовує стилі Blockly. */
(function (root) {
    const PAD = 20;

    // Збирає правила CSS Blockly з документа, щоб SVG виглядав однаково скрізь
    function collectBlocklyCss(doc) {
        // Вбудований шрифт (data-URL) першим, щоб текст блоків не залежав від системних шрифтів
        const parts = [];
        if (root.UPY_FONT_CSS) parts.push(root.UPY_FONT_CSS);
        for (const sheet of Array.from(doc.styleSheets)) {
            let rules;
            try { rules = sheet.cssRules; } catch { continue; }   // зовнішні таблиці стилів недоступні
            for (const r of Array.from(rules)) {
                if (/blockly|zelos/i.test(r.cssText)) parts.push(r.cssText);
            }
        }
        return parts.join('\n');
    }

    // Чиста побудова документа SVG: canvas — група з блоками, bounds — межі в координатах полотна
    function buildSvgDocument(canvas, bounds, css, serialize, transformClone) {
        if (!bounds || !isFinite(bounds.left) || !isFinite(bounds.right)) return null;
        const x = bounds.left - PAD, y = bounds.top - PAD;
        const w = Math.max(1, bounds.right - bounds.left + 2 * PAD);
        const h = Math.max(1, bounds.bottom - bounds.top + 2 * PAD);
        const clone = canvas.cloneNode(true);
        clone.removeAttribute('transform');
        // Підсвітка виділеного блока: Blockly додає копію контуру (без id) з тими самими даними.
        // У файлі вона перекриває блок, тому прибираємо точні дублікати контурів у кожній групі.
        clone.querySelectorAll('g').forEach(g => {
            const seen = new Set();
            Array.from(g.children).forEach(ch => {
                if (ch.tagName !== 'path') return;
                const key = (ch.getAttribute('d') || '') + '|' + (ch.getAttribute('fill') || '') + '|' + (ch.getAttribute('stroke') || '');
                if (seen.has(key)) { g.removeChild(ch); return; }
                seen.add(key);
            });
        });
        // Класи стану (виділення, перетягування) — це підсвітка на екрані, а не вигляд скрипту
        clone.querySelectorAll('.blocklySelected, .blocklyDragging, .blocklyHighlighted').forEach(el =>
            el.classList.remove('blocklySelected', 'blocklyDragging', 'blocklyHighlighted'));
        clone.setAttribute('transform', `translate(${-x}, ${-y})`);
        if (transformClone) transformClone(clone);
        const body = serialize(clone);
        return '<?xml version="1.0" encoding="UTF-8"?>\n' +
            `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
            `<defs><style>${css}</style></defs>` +
            '<rect width="100%" height="100%" fill="#ffffff"/>' +
            body + '</svg>\n';
    }

    // Текст → криві: кожен <text> клону замінюється групою <path> з контурами гліфів.
    // Позиції, розміри і кольори беремо з живих елементів (live), клон — тільки для вивантаження.
    // Мітки текстів: щоб зіставити текст клону з оригіналом (а не за порядком, який може зсунутись)
    function tagTexts(canvas) {
        Array.from(canvas.querySelectorAll('text')).forEach((t, i) => t.setAttribute('data-upy-i', String(i)));
    }
    function untagTexts(canvas) {
        Array.from(canvas.querySelectorAll('text[data-upy-i]')).forEach(t => t.removeAttribute('data-upy-i'));
    }

    // Прямокутники полів (blocklyFieldRect) без атрибута fill у SVG стають чорними.
    // Переносимо обчислену заливку і обводку з живого полотна в копію.
    function tagRects(canvas) {
        Array.from(canvas.querySelectorAll('rect')).forEach((r, i) => r.setAttribute('data-upy-r', String(i)));
    }
    function untagRects(canvas) {
        Array.from(canvas.querySelectorAll('rect[data-upy-r]')).forEach(r => r.removeAttribute('data-upy-r'));
    }
    function inlineRectStyles(liveCanvas, cloneCanvas, win) {
        Array.from(cloneCanvas.querySelectorAll('rect[data-upy-r]')).forEach(cr => {
            const lr = liveCanvas.querySelector('rect[data-upy-r="' + cr.getAttribute('data-upy-r') + '"]');
            if (!lr) return;
            const cs = win.getComputedStyle(lr);
            if (!cr.hasAttribute('fill')) cr.setAttribute('fill', cs.fill && cs.fill !== '' ? cs.fill : 'none');
            if (!cr.hasAttribute('stroke') && cs.stroke && cs.stroke !== 'none') cr.setAttribute('stroke', cs.stroke);
        });
    }

    // Текст → криві. tables = {regular, bold}; позиції літер беруться з браузера (getStartPositionOfChar),
    // тож базова лінія, dy і кернінг збігаються з тим, що видно на полотні.
    function convertTextToPaths(liveCanvas, cloneCanvas, tables, win) {
        const SVG_NS = 'http://www.w3.org/2000/svg';
        const doc = cloneCanvas.ownerDocument;
        Array.from(cloneCanvas.querySelectorAll('text[data-upy-i]')).forEach(ct => {
            const lt = liveCanvas.querySelector('text[data-upy-i="' + ct.getAttribute('data-upy-i') + '"]');
            if (!lt) return;
            const cs = win.getComputedStyle(lt);
            const bold = parseInt(cs.fontWeight, 10) >= 600 || cs.fontWeight === 'bold';
            const glyphs = bold ? tables.bold : tables.regular;
            const size = parseFloat(cs.fontSize) || parseFloat(lt.getAttribute('font-size')) || 11;
            const k = size / glyphs.upm;
            const fill = (cs.fill && cs.fill !== 'none') ? cs.fill : (lt.getAttribute('fill') || '#000000');
            const entryOf = ch => glyphs.g[ch.codePointAt(0)];
            const advOf = ch => (entryOf(ch) ? entryOf(ch)[1] : glyphs.upm * 0.5);
            const chars = Array.from(lt.textContent || '');
            const hasPos = typeof lt.getStartPositionOfChar === 'function';
            const x0 = parseFloat(lt.getAttribute('x')) || 0;
            // Базова лінія: y атрибута — це точка прив'язки (dominant-baseline), а не низ літер
            const y0 = parseFloat(lt.getAttribute('y')) || 0;
            const base = lt.getAttribute('dominant-baseline') || cs.dominantBaseline || 'alphabetic';
            const shiftEm = base === 'central' ? (glyphs.asc + glyphs.desc) / 2 / glyphs.upm
                : (base === 'middle' ? glyphs.xh / 2 / glyphs.upm : 0);
            const baseY = y0 + shiftEm * size;
            let cx = x0;
            const positions = chars.map((ch, i) => {
                let px = cx;
                if (hasPos) {
                    try { px = lt.getStartPositionOfChar(i).x; } catch { /* немає позиції — беремо розрахункову */ }
                }
                const py = baseY;
                cx += advOf(ch) * k;
                return [px, py];
            });
            const g = doc.createElementNS(SVG_NS, 'g');
            g.setAttribute('fill', fill);
            if (ct.getAttribute('transform')) g.setAttribute('transform', ct.getAttribute('transform'));
            chars.forEach((ch, i) => {
                const entry = entryOf(ch);
                if (entry && entry[0]) {
                    const p = doc.createElementNS(SVG_NS, 'path');
                    p.setAttribute('d', entry[0]);
                    p.setAttribute('transform', `translate(${positions[i][0].toFixed(3)} ${positions[i][1].toFixed(3)}) scale(${k.toFixed(6)})`);
                    g.appendChild(p);
                }
            });
            ct.parentNode.replaceChild(g, ct);
        });
    }

    // Експорт скрипту: весь скрипт (усі верхньорівневі блоки) у файл SVG
    function exportWorkspaceSvg(ws, notify, opts) {
        const curves = !!(opts && opts.curves);
        const tops = ws.getTopBlocks(false);
        if (tops.length === 0) { notify && notify('empty'); return false; }
        const canvas = ws.getCanvas && ws.getCanvas();
        if (!canvas) { notify && notify('error'); return false; }
        const glyphs = root.UPY_GLYPHS;
        if (curves && !glyphs) { notify && notify('error'); return false; }
        // Знімаємо виділення на час експорту: Blockly переносить виділений блок наверх полотна
        const prevSelected = (root.Blockly && Blockly.common && Blockly.common.getSelected) ? Blockly.common.getSelected() : null;
        if (prevSelected) prevSelected.unselect();
        tagRects(canvas);
        if (curves) tagTexts(canvas);
        const svg = buildSvgDocument(canvas, ws.getBlocksBoundingBox(), collectBlocklyCss(document),
            el => new XMLSerializer().serializeToString(el),
            clone => {
                inlineRectStyles(canvas, clone, root);
                if (curves) convertTextToPaths(canvas, clone, { regular: glyphs, bold: root.UPY_GLYPHS_BOLD || glyphs }, root);
            });
        if (curves) untagTexts(canvas);
        untagRects(canvas);
        if (prevSelected && prevSelected.workspace) prevSelected.select();
        if (!svg) { notify && notify('error'); return false; }
        const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
        const a = document.createElement('a');
        const d = new Date();
        const stamp = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        a.href = url;
        a.download = (curves ? 'uPyth-script-curves-' : 'uPyth-script-') + stamp + '.svg';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return true;
    }

    // Реєстрація пункту меню для полотна і для блоків (один і той самий експорт скрипту)
    function registerSvgMenu(Blockly, labelFn, notify) {
        const reg = Blockly.ContextMenuRegistry.registry;
        const scopes = Blockly.ContextMenuRegistry.ScopeType;
        const make = (scopeType, idSuffix, key, curves) => ({
            id: 'uPythSaveSvg' + idSuffix,
            scopeType,
            weight: curves ? 201 : 200,
            displayText: () => labelFn(key),
            preconditionFn: () => 'enabled',
            callback: scope => {
                const ws = scope.workspace || (scope.block && scope.block.workspace);
                if (ws) exportWorkspaceSvg(ws, notify, { curves });
            },
        });
        const ids = ['uPythSaveSvgWorkspace', 'uPythSaveSvgBlock', 'uPythSaveSvgCurvesWorkspace', 'uPythSaveSvgCurvesBlock'];
        if (ids.some(id => reg.getItem(id))) return;
        reg.register(make(scopes.WORKSPACE, 'Workspace', 'ctx_save_svg', false));
        reg.register(make(scopes.BLOCK, 'Block', 'ctx_save_svg', false));
        reg.register(make(scopes.WORKSPACE, 'CurvesWorkspace', 'ctx_save_svg_curves', true));
        reg.register(make(scopes.BLOCK, 'CurvesBlock', 'ctx_save_svg_curves', true));
    }

    root.SvgExport = { buildSvgDocument, exportWorkspaceSvg, registerSvgMenu, collectBlocklyCss, convertTextToPaths, tagTexts, untagTexts, inlineRectStyles, PAD };
})(typeof window !== 'undefined' ? window : globalThis);
