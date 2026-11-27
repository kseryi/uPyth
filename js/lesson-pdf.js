/* lesson-pdf.js — експорт теорії уроку в PDF (A4, поля 20 мм). Бібліотека: jsPDF (MIT), js/vendor/jspdf/.
 * Текст чорний на білому; заголовки темно-сині (#1F3A68): H1 16 pt жирний, H2 14 pt жирний; основний текст 12 pt.
 * Зображення — на всю ширину сторінки з пропорціями (за потреби — зменшуються по висоті). */
(function (root) {
    const PAGE_W = 210, PAGE_H = 297, MARGIN = 20;
    const CONTENT_W = PAGE_W - 2 * MARGIN;
    const MAX_IMG_H = PAGE_H - 2 * MARGIN;
    const HEADING_RGB = [31, 58, 104];   // #1F3A68
    const MM_PER_PT = 0.3528;

    // Розбір markdown теорії у блоки: h1, h2, p, ul, ol, img, code (огорожі ```)
    function parseTheoryMarkdown(md) {
        const blocks = [];
        const lines = String(md || '').split('\n');
        let para = [];
        let list = null;
        const flushPara = () => { if (para.length) { blocks.push({ type: 'p', text: para.join(' ') }); para = []; } };
        const flushList = () => { if (list) { blocks.push(list); list = null; } };
        for (let i = 0; i < lines.length; i++) {
            const raw = lines[i];
            const line = raw.trim();
            let m;
            // Блок коду: від ``` до закриваючого ``` — рядки як є, без злиття в абзац
            if ((m = line.match(/^```\s*([A-Za-z0-9_+-]*)\s*$/))) {
                flushPara(); flushList();
                const code = [];
                i++;
                while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) { code.push(lines[i]); i++; }
                blocks.push({ type: 'code', lang: m[1] || '', lines: code });
                continue;
            }
            if (line === '') { flushPara(); flushList(); continue; }
            if ((m = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/))) { flushPara(); flushList(); blocks.push({ type: 'img', alt: m[1], src: m[2] }); continue; }
            if (/^#\s+/.test(line)) { flushPara(); flushList(); blocks.push({ type: 'h1', text: stripInline(line.replace(/^#\s+/, '')) }); continue; }
            if (/^#{2,}\s+/.test(line)) { flushPara(); flushList(); blocks.push({ type: 'h2', text: stripInline(line.replace(/^#{2,}\s+/, '')) }); continue; }
            if ((m = line.match(/^[-*]\s+(.*)$/))) {
                flushPara(); if (!list || list.type !== 'ul') { flushList(); list = { type: 'ul', items: [] }; }
                list.items.push(stripInline(m[1])); continue;
            }
            if ((m = line.match(/^\d+[.)]\s+(.*)$/))) {
                flushPara(); if (!list || list.type !== 'ol') { flushList(); list = { type: 'ol', items: [] }; }
                list.items.push(stripInline(m[1])); continue;
            }
            flushList();
            para.push(stripInline(line));
        }
        flushPara(); flushList();
        return blocks;
    }
    // Прибирає markdown-розмітку, лишає текст: **жирний**, *курсив*, `код`, [текст](посилання)
    function stripInline(s) {
        return String(s)
            .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
            .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
            .replace(/(\*\*|__)(.+?)\1/g, '$2')
            .replace(/(\*|_)(.+?)\1/g, '$2')
            .replace(/`([^`]+)`/g, '$1')
            .trim();
    }

    function mimeToFormat(src) {
        if (/^data:image\/png/i.test(src)) return 'PNG';
        if (/^data:image\/(jpeg|jpg)/i.test(src)) return 'JPEG';
        return null;
    }
    // Зображення → {dataUrl, format, w, h} (SVG растеризується у PNG з великою роздільністю)
    function loadImage(src) {
        return new Promise(resolve => {
            const img = new Image();
            img.onload = () => {
                const w = img.naturalWidth || 800, h = img.naturalHeight || 600;
                const fmt = mimeToFormat(src);
                if (fmt) { resolve({ dataUrl: src, format: fmt, w, h }); return; }
                // Растеризація (SVG або зображення з мережі). Якщо canvas заблоковано (CORS) — пропускаємо зображення, не зависаємо
                try {
                    const scale = 3;
                    const c = document.createElement('canvas');
                    c.width = Math.round(w * scale); c.height = Math.round(h * scale);
                    const ctx = c.getContext('2d');
                    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
                    ctx.drawImage(img, 0, 0, c.width, c.height);
                    resolve({ dataUrl: c.toDataURL('image/png'), format: 'PNG', w, h });
                } catch (e) {
                    console.warn('Lesson PDF: image skipped', e && e.message);
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = src;
        });
    }

    async function buildLessonPdf(markdown, opts) {
        const JsPDF = (root.jspdf && root.jspdf.jsPDF) || root.jsPDF;
        if (!JsPDF) throw new Error('jsPDF is not loaded');
        const fonts = root.UPY_PDF_FONTS;
        const doc = new JsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
        if (fonts) {
            doc.addFileToVFS('LiberationSans-Regular.ttf', fonts.regular);
            doc.addFont('LiberationSans-Regular.ttf', 'LiberationSans', 'normal');
            doc.addFileToVFS('LiberationSans-Bold.ttf', fonts.bold);
            doc.addFont('LiberationSans-Bold.ttf', 'LiberationSans', 'bold');
            if (fonts.mono) { doc.addFileToVFS('LiberationMono-Regular.ttf', fonts.mono); doc.addFont('LiberationMono-Regular.ttf', 'LiberationMono', 'normal'); }
        }
        const family = fonts ? 'LiberationSans' : 'helvetica';
        let y = MARGIN;

        const newPage = () => { doc.addPage(); y = MARGIN; };
        const ensure = h => { if (y + h > PAGE_H - MARGIN) newPage(); };
        const text = (str, size, style, color) => {
            doc.setFont(family, style);
            doc.setFontSize(size);
            if (color) doc.setTextColor(color[0], color[1], color[2]); else doc.setTextColor(0, 0, 0);
            const lineH = size * MM_PER_PT * 1.45;
            const lines = doc.splitTextToSize(str, CONTENT_W);
            for (const ln of lines) { ensure(lineH); doc.text(ln, MARGIN, y + size * MM_PER_PT * 0.8); y += lineH; }
        };
        const gap = mm => { y += mm; };

        const blocks = parseTheoryMarkdown(markdown);
        for (const b of blocks) {
            if (b.type === 'h1') { gap(3); text(b.text, 16, 'bold', HEADING_RGB); gap(2); }
            else if (b.type === 'h2') { gap(2); text(b.text, 14, 'bold', HEADING_RGB); gap(1.5); }
            else if (b.type === 'p') { text(b.text, 12, 'normal'); gap(2.5); }
            else if (b.type === 'ul' || b.type === 'ol') {
                b.items.forEach((item, i) => {
                    const marker = b.type === 'ul' ? '•' : (i + 1) + '.';
                    const indent = 6;
                    doc.setFont(family, 'normal'); doc.setFontSize(12); doc.setTextColor(0, 0, 0);
                    const lines = doc.splitTextToSize(item, CONTENT_W - indent);
                    const lineH = 12 * MM_PER_PT * 1.45;
                    lines.forEach((ln, j) => {
                        ensure(lineH);
                        if (j === 0) doc.text(marker, MARGIN, y + 12 * MM_PER_PT * 0.8);
                        doc.text(ln, MARGIN + indent, y + 12 * MM_PER_PT * 0.8);
                        y += lineH;
                    });
                });
                gap(2.5);
            } else if (b.type === 'code') {
                // Блок коду: сірий фон, моноширинний шрифт, довгі рядки переносяться; фон іде за текстом і між сторінками
                const size = 10;
                const lineH = size * MM_PER_PT * 1.45;
                const pad = 3;
                const innerW = CONTENT_W - 2 * pad;
                const monoFamily = fonts && fonts.mono ? 'LiberationMono' : 'courier';
                gap(1.5);
                const visual = [];
                b.lines.forEach(ln => {
                    doc.setFont(monoFamily, 'normal'); doc.setFontSize(size);
                    const parts = doc.splitTextToSize(ln.length ? ln : ' ', innerW);
                    parts.forEach(p => visual.push(p));
                });
                const bg = () => { doc.setFillColor(243, 244, 246); doc.rect(MARGIN, y, CONTENT_W, lineH, 'F'); };
                ensure(lineH + 2 * pad);
                doc.setFillColor(243, 244, 246); doc.rect(MARGIN, y, CONTENT_W, pad, 'F'); y += pad;
                for (const vl of visual) {
                    ensure(lineH);
                    bg();
                    doc.setFont(monoFamily, 'normal'); doc.setFontSize(size); doc.setTextColor(0, 0, 0);
                    doc.text(vl, MARGIN + pad, y + size * MM_PER_PT * 0.8);
                    y += lineH;
                }
                ensure(pad);
                doc.setFillColor(243, 244, 246); doc.rect(MARGIN, y, CONTENT_W, pad, 'F'); y += pad;
                gap(2.5);
            } else if (b.type === 'img') {
                const img = await loadImage(b.src);
                if (!img) continue;
                let w = CONTENT_W;
                let h = w * (img.h / img.w);
                if (h > MAX_IMG_H) { h = MAX_IMG_H; w = h * (img.w / img.h); }
                ensure(h);
                doc.addImage(img.dataUrl, img.format, MARGIN, y, w, h);
                y += h + 3;
            }
        }
        // Номери сторінок (внизу справа)
        const total = doc.getNumberOfPages();
        for (let p = 1; p <= total; p++) {
            doc.setPage(p); doc.setFont(family, 'normal'); doc.setFontSize(9); doc.setTextColor(0, 0, 0);
            doc.text(String(p), PAGE_W - MARGIN, PAGE_H - 10, { align: 'right' });
        }
        return doc;
    }

    // Безпечна основа імені файлу за назвою уроку: зберігає літери (зокрема кирилицю),
    // прибирає лише символи, заборонені у назвах файлів. Порожня назва → "lesson".
    function safeFileBase(name) {
        const FORBIDDEN = '\\/:*?"<>|';
        let out = '';
        for (const ch of String(name || '')) {
            out += (FORBIDDEN.indexOf(ch) !== -1 || ch.charCodeAt(0) < 32) ? '-' : ch;
        }
        const base = out.replace(/\s+/g, ' ').replace(/^[\s.-]+|[\s.]+$/g, '').slice(0, 100);
        return base || 'lesson';
    }
    function fileNameFor(name) {
        return safeFileBase(name) + '.pdf';
    }

    root.LessonPdf = { parseTheoryMarkdown, stripInline, buildLessonPdf, fileNameFor, safeFileBase, PAGE_W, PAGE_H, MARGIN, CONTENT_W, HEADING_RGB };
})(typeof window !== 'undefined' ? window : globalThis);
