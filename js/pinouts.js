/* global t */
// js/pinouts.js — вікно «Розпіновка плати»: SVG-схеми виводів усіх підтримуваних плат (assets/pinouts/*.svg).
// Відкривається кліком по зображенню плати в панелі плати. Усередині: перемикач плат (для порівняння),
// кнопки «Друк» і «PDF», вибір фону (стандартний / світлий).
// Схеми — звичайні SVG без власного фону і заголовка: фон і назву додає вікно (на екрані) або полотно (друк, PDF).
(function (root) {
    const DIR = 'assets/pinouts/';
    const BG_KEY = 'uPyth.pinoutBg';
    const ZOOM_MIN = 25, ZOOM_MAX = 300, ZOOM_STEP = 25, ZOOM_FIT = 100;   // 100% — схема за розміром вікна
    // Групи в перемикачі: v1 / v2 для Pico, далі ESP. Назви плат — власні імена, не перекладаються.
    const GROUPS = [
        { id: 'pico1', label: 'Pico v1 · RP2040', boards: [
            { id: 'pico', short: 'Pico', name: 'Raspberry Pi Pico' },
            { id: 'pico-w', short: 'Pico W', name: 'Raspberry Pi Pico W' }] },
        { id: 'pico2', label: 'Pico v2 · RP2350', boards: [
            { id: 'pico2', short: 'Pico 2', name: 'Raspberry Pi Pico 2' },
            { id: 'pico2-w', short: 'Pico 2 W', name: 'Raspberry Pi Pico 2 W' }] },
        { id: 'esp32', label: 'ESP32', boards: [
            { id: 'esp32-38', short: '38 pin', name: 'ESP32 (38 pin)' },
            { id: 'esp32-30', short: '30 pin', name: 'ESP32 DevKit (30 pin)' }] },
        { id: 'esp8266', label: 'ESP8266', boards: [
            { id: 'esp8266', short: 'NodeMCU', name: 'ESP8266 NodeMCU' },
            { id: 'esp01', short: 'ESP-01', name: 'ESP-01 / ESP-01S' }] },
        { id: 'microbit', label: 'micro:bit', boards: [
            { id: 'microbit', short: 'V1 / V2', name: 'BBC micro:bit (V1 / V2)' }] }
    ];
    const BOARDS = GROUPS.reduce((a, g) => a.concat(g.boards), []);
    // Плати модуля: за замовчуванням вікно показує лише їх; кнопка «Усі плати» розкриває весь перелік
    const MODULE_BOARDS = {
        pico: ['pico', 'pico-w', 'pico2', 'pico2-w'],
        esp32: ['esp32-38', 'esp32-30'],
        esp8266: ['esp8266'],
        esp01: ['esp01'],
        microbit: ['microbit']
    };
    // id панелі плати (data-board) -> схема, яка відкривається першою
    const PANEL_DEFAULT = { pico: 'pico', esp32: 'esp32-38', esp8266: 'esp8266', esp01: 'esp01', microbit: 'microbit' };
    // Фон: екран (CSS задає data-bg); друк і PDF завжди на білому папері
    const BGS = {
        standard: { paper: '#ffffff', ink: '#1f2937' },
        light: { paper: '#ffffff', ink: '#1f2937' }
    };

    const byId = id => BOARDS.find(b => b.id === id) || null;
    const ALL_KEY = 'uPyth.pinoutAll';
    function moduleOfBoard(id) {
        return Object.keys(MODULE_BOARDS).find(m => MODULE_BOARDS[m].indexOf(id) >= 0) || null;
    }
    function boardForPanel(panelId, variant) {
        if (panelId === 'pico' && variant === 'picow') return 'pico-w';
        return PANEL_DEFAULT[panelId] || null;
    }
    // Орієнтація і розмір зображення на сторінці A4 (мм) із полями
    function pageFit(imgW, imgH, margin) {
        const landscape = imgW >= imgH;
        const pw = (landscape ? 297 : 210) - 2 * margin, ph = (landscape ? 210 : 297) - 2 * margin;
        const k = Math.min(pw / imgW, ph / imgH);
        return { landscape, w: imgW * k, h: imgH * k, x: margin + (pw - imgW * k) / 2, y: margin + (ph - imgH * k) / 2 };
    }

    let ui = null;          // { overlay, ... } — створюється при першому відкритті
    const state = { board: 'pico', module: 'pico', bg: 'standard', all: false, zoom: ZOOM_FIT };
    try { const b = localStorage.getItem(BG_KEY); if (BGS[b]) state.bg = b; } catch (_) { /* ignore */ }
    try { state.all = localStorage.getItem(ALL_KEY) === '1'; } catch (_) { /* ignore */ }
    // Плати, які зараз видно в перемикачі
    function visibleBoards() {
        const ids = state.all ? BOARDS.map(b => b.id) : (MODULE_BOARDS[state.module] || BOARDS.map(b => b.id));
        return BOARDS.filter(b => ids.indexOf(b.id) >= 0);
    }

    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }

    function build() {
        const overlay = el('div', 'big-modal-overlay pinout-overlay');
        overlay.style.display = 'none';
        const box = el('div', 'big-modal-box pinout-box');
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        const head = el('div', 'big-modal-header');
        const title = el('h3', 'pinout-title');
        const close = el('button', 'big-modal-close', '✕');
        close.type = 'button';
        head.append(title, close);

        const bar = el('div', 'pinout-bar');
        const groupsEl = el('div', 'pinout-groups');
        const boardBtns = {};
        const groupEls = {};
        GROUPS.forEach(g => {
            const wrap = el('div', 'pinout-group');
            wrap.appendChild(el('div', 'pinout-group-label', g.label));
            const seg = el('div', 'pinout-seg');
            g.boards.forEach(b => {
                const btn = el('button', 'pinout-seg-btn', b.short);
                btn.type = 'button';
                btn.dataset.board = b.id;
                btn.title = b.name;
                boardBtns[b.id] = btn;
                seg.appendChild(btn);
            });
            wrap.appendChild(seg);
            groupsEl.appendChild(wrap);
            groupEls[g.id] = wrap;
        });
        const allBtn = el('button', 'pinout-all-btn');
        allBtn.type = 'button';

        const actions = el('div', 'pinout-actions');
        const zoomWrap = el('div', 'pinout-group');
        const zoomLabelTop = el('div', 'pinout-group-label');
        const zoomSeg = el('div', 'pinout-seg pinout-zoom');
        const zoomOut = el('button', 'pinout-seg-btn pinout-zoom-btn', '−');
        const zoomVal = el('span', 'pinout-zoom-val', ZOOM_FIT + '%');
        const zoomIn = el('button', 'pinout-seg-btn pinout-zoom-btn', '+');
        zoomOut.type = 'button'; zoomIn.type = 'button';
        zoomSeg.append(zoomOut, zoomVal, zoomIn);
        zoomWrap.append(zoomLabelTop, zoomSeg);
        const bgWrap = el('div', 'pinout-group');
        const bgLabel = el('div', 'pinout-group-label');
        const bgSeg = el('div', 'pinout-seg');
        const bgBtns = {};
        Object.keys(BGS).forEach(k => {
            const b = el('button', 'pinout-seg-btn pinout-bg-btn');
            b.type = 'button';
            b.dataset.bg = k;
            const sw = el('span', 'pinout-swatch pinout-swatch--' + k);
            sw.setAttribute('aria-hidden', 'true');
            b.append(sw, el('span', 'pinout-bg-name'));
            bgBtns[k] = b;
            bgSeg.appendChild(b);
        });
        bgWrap.append(bgLabel, bgSeg);
        const printBtn = el('button', 'pinout-action');
        printBtn.type = 'button';
        const pdfBtn = el('button', 'pinout-action');
        pdfBtn.type = 'button';
        actions.append(zoomWrap, bgWrap, printBtn, pdfBtn);
        bar.append(groupsEl, allBtn, actions);

        const stage = el('div', 'pinout-stage');
        const img = el('img', 'pinout-img');
        const msg = el('div', 'pinout-msg');
        stage.append(img, msg);
        const hint = el('div', 'pinout-hint');
        box.append(head, bar, stage, hint);
        overlay.appendChild(box);
        document.body.appendChild(overlay);

        close.addEventListener('click', closeModal);
        overlay.addEventListener('mousedown', e => { if (e.target === overlay) closeModal(); });
        Object.keys(boardBtns).forEach(id => boardBtns[id].addEventListener('click', () => show(id)));
        Object.keys(bgBtns).forEach(k => bgBtns[k].addEventListener('click', () => setBg(k)));
        allBtn.addEventListener('click', () => setAll(!state.all));
        printBtn.addEventListener('click', () => { printCurrent().catch(fail); });
        pdfBtn.addEventListener('click', () => { savePdf().catch(fail); });
        img.addEventListener('load', () => { msg.textContent = ''; stage.classList.remove('is-loading'); applyZoom(); });
        zoomOut.addEventListener('click', () => setZoom(state.zoom - ZOOM_STEP));
        zoomIn.addEventListener('click', () => setZoom(state.zoom + ZOOM_STEP));
        // Перетягування схеми мишкою, коли вона більша за вікно
        let drag = null;
        stage.addEventListener('pointerdown', e => {
            if (state.zoom <= ZOOM_FIT || (e.button !== undefined && e.button !== 0)) return;
            drag = { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop };
            stage.classList.add('is-drag');
            if (stage.setPointerCapture && e.pointerId !== undefined) { try { stage.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } }
        });
        stage.addEventListener('pointermove', e => {
            if (!drag) return;
            stage.scrollLeft = drag.l - (e.clientX - drag.x);
            stage.scrollTop = drag.t - (e.clientY - drag.y);
        });
        const endDrag = () => { drag = null; stage.classList.remove('is-drag'); };
        stage.addEventListener('pointerup', endDrag);
        stage.addEventListener('pointercancel', endDrag);
        root.addEventListener('resize', () => { if (isOpen()) applyZoom(); });
        img.addEventListener('error', () => { stage.classList.remove('is-loading'); msg.textContent = t('pinout_load_failed'); });
        document.addEventListener('keydown', onKey);
        ui = { overlay, box, title, bgLabel, zoomLabelTop, zoomOut, zoomIn, zoomVal, groupsEl, groupEls, allBtn, boardBtns, bgBtns, printBtn, pdfBtn, stage, img, msg, hint, close };
        applyTexts();
    }

    function applyTexts() {
        if (!ui) return;
        ui.close.title = t('pinout_close');
        ui.bgLabel.textContent = t('pinout_bg');
        ui.zoomLabelTop.textContent = t('pinout_zoom');
        ui.zoomOut.title = t('pinout_zoom_out');
        ui.zoomIn.title = t('pinout_zoom_in');
        ui.printBtn.textContent = '🖨 ' + t('pinout_print');
        renderScope();
        ui.pdfBtn.textContent = '📄 PDF';
        ui.hint.textContent = t('pinout_hint');
        Object.keys(ui.bgBtns).forEach(k => {
            ui.bgBtns[k].querySelector('.pinout-bg-name').textContent = t('pinout_bg_' + k);
            ui.bgBtns[k].title = t('pinout_bg_' + k);
        });
        renderTitle();
    }
    // Показує в перемикачі лише потрібні плати; одиночну плату без перемикача не обрамляємо
    function renderScope() {
        if (!ui) return;
        const vis = visibleBoards().map(b => b.id);
        GROUPS.forEach(g => { ui.groupEls[g.id].hidden = !g.boards.some(b => vis.indexOf(b.id) >= 0); });
        Object.keys(ui.boardBtns).forEach(id => { ui.boardBtns[id].hidden = vis.indexOf(id) < 0; });
        ui.groupsEl.hidden = vis.length < 2;
        ui.allBtn.classList.toggle('is-active', state.all);
        ui.allBtn.setAttribute('aria-pressed', state.all ? 'true' : 'false');
        ui.allBtn.textContent = state.all ? t('pinout_module_only') : t('pinout_all');
        ui.allBtn.title = t('pinout_all_title');
    }
    function setAll(on) {
        state.all = !!on;
        try { localStorage.setItem(ALL_KEY, state.all ? '1' : '0'); } catch (_) { /* ignore */ }
        // якщо поточної плати немає серед видимих — переходимо до першої з модуля
        const vis = visibleBoards();
        if (!vis.some(b => b.id === state.board)) state.board = vis[0].id;
        renderScope();
        show(state.board);
    }
    function renderTitle() {
        const b = byId(state.board);
        ui.title.textContent = t('pinout_title') + ' · ' + (b ? b.name : '');
    }

    function show(id) {
        const b = byId(id);
        if (!b || !ui) return;
        state.board = id;
        Object.keys(ui.boardBtns).forEach(k => {
            const on = k === id;
            ui.boardBtns[k].classList.toggle('is-active', on);
            ui.boardBtns[k].setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        ui.stage.classList.add('is-loading');
        ui.msg.textContent = '';
        ui.img.alt = b.name;
        ui.img.src = DIR + b.id + '.svg';
        renderTitle();
    }
    // Масштаб: 100% — схема вміщується у вікно; «+» і «−» змінюють на 25% у межах 25–300%
    function applyZoom() {
        if (!ui) return;
        ui.zoomVal.textContent = state.zoom + '%';
        ui.zoomOut.disabled = state.zoom <= ZOOM_MIN;
        ui.zoomIn.disabled = state.zoom >= ZOOM_MAX;
        ui.stage.classList.toggle('is-zoomed', state.zoom > ZOOM_FIT);
        const im = ui.img, nw = im.naturalWidth, nh = im.naturalHeight;
        if (!nw || !nh) return;
        const cs = root.getComputedStyle(ui.stage);
        const availW = ui.stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const availH = ui.stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        const narrow = !!(root.matchMedia && root.matchMedia('(max-width: 720px)').matches);
        const base = narrow ? Math.min(nw, 900) : nw * Math.min(1, availW / nw, availH / nh);
        im.style.maxWidth = 'none';
        im.style.maxHeight = 'none';
        im.style.width = Math.max(40, Math.round(base * state.zoom / 100)) + 'px';
        im.style.height = 'auto';
    }
    function setZoom(z) {
        const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z / ZOOM_STEP) * ZOOM_STEP));
        if (!ui || next === state.zoom) return;
        const st = ui.stage;
        const cx = st.scrollWidth ? (st.scrollLeft + st.clientWidth / 2) / st.scrollWidth : 0.5;
        const cy = st.scrollHeight ? (st.scrollTop + st.clientHeight / 2) / st.scrollHeight : 0.5;
        state.zoom = next;
        applyZoom();
        st.scrollLeft = cx * st.scrollWidth - st.clientWidth / 2;
        st.scrollTop = cy * st.scrollHeight - st.clientHeight / 2;
    }
    function setBg(k) {
        if (!BGS[k]) return;
        state.bg = k;
        try { localStorage.setItem(BG_KEY, k); } catch (_) { /* ignore */ }
        ui.stage.dataset.bg = k;
        Object.keys(ui.bgBtns).forEach(x => {
            ui.bgBtns[x].classList.toggle('is-active', x === k);
            ui.bgBtns[x].setAttribute('aria-pressed', x === k ? 'true' : 'false');
        });
    }

    function isOpen() { return !!(ui && ui.overlay.style.display !== 'none'); }
    function open(boardId, moduleId) {
        if (!ui) build();
        const id = byId(boardId) ? boardId : state.board;
        state.module = MODULE_BOARDS[moduleId] ? moduleId : (moduleOfBoard(id) || state.module);
        renderScope();
        ui.overlay.style.display = 'flex';
        state.zoom = ZOOM_FIT;
        applyZoom();
        setBg(state.bg);
        show(id);
        ui.close.focus();
    }
    function closeModal() { if (ui) ui.overlay.style.display = 'none'; }
    function onKey(e) {
        if (!isOpen()) return;
        if (e.key === 'Escape') { e.stopPropagation(); closeModal(); return; }
        if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom(state.zoom + ZOOM_STEP); return; }
        if (e.key === '-' || e.key === '_') { e.preventDefault(); setZoom(state.zoom - ZOOM_STEP); return; }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            const list = visibleBoards();
            if (list.length < 2) return;
            const i = list.findIndex(b => b.id === state.board);
            const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
            e.preventDefault();
            show(list[n].id);
        }
    }
    function fail(e) {
        if (root.console) root.console.error('pinouts:', e);
        alert(t('pinout_export_failed'));
    }

    // ---- Друк і PDF: полотно з фоном, назвою плати і схемою (SVG малюється під потрібний розмір — чітко) ----
    function loadImage(url) {
        return new Promise((resolve, reject) => {
            const im = new Image();
            im.onload = () => resolve(im);
            im.onerror = () => reject(new Error('image load failed: ' + url));
            im.src = url;
        });
    }
    async function renderCanvas(id, bgKey) {
        const b = byId(id), bg = BGS[bgKey];
        const im = await loadImage(DIR + id + '.svg');
        const iw = im.naturalWidth || 1200, ih = im.naturalHeight || 900;
        const W = 2600, pad = 70, titleH = 120, footH = 60;
        const k = (W - 2 * pad) / iw;
        const H = Math.round(titleH + ih * k + footH + pad);
        const cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const c = cv.getContext('2d');
        c.fillStyle = bg.paper; c.fillRect(0, 0, W, H);
        c.fillStyle = bg.ink; c.textBaseline = 'middle';
        c.font = '700 54px Arial, Helvetica, sans-serif';
        c.fillText(b.name + ' · ' + t('pinout_title'), pad, titleH / 2 + 10);
        c.drawImage(im, pad, titleH, iw * k, ih * k);
        c.font = '400 28px Arial, Helvetica, sans-serif';
        c.globalAlpha = .6;
        c.textAlign = 'right';
        c.fillText('uPyth', W - pad, H - footH / 2 - 8);
        c.globalAlpha = 1;
        return cv;
    }
    async function savePdf() {
        const JsPDF = (root.jspdf && root.jspdf.jsPDF) || root.jsPDF;
        if (!JsPDF) throw new Error('jsPDF is not loaded');
        const cv = await renderCanvas(state.board, state.bg);
        const fit = pageFit(cv.width, cv.height, 8);
        const doc = new JsPDF({ orientation: fit.landscape ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
        const paper = BGS[state.bg].paper;
        if (paper !== '#ffffff') {
            doc.setFillColor(paper);
            doc.rect(0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight(), 'F');
        }
        doc.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', fit.x, fit.y, fit.w, fit.h);
        doc.save('uPyth-pinout-' + state.board + '.pdf');
    }
    async function printCurrent() {
        const cv = await renderCanvas(state.board, state.bg);
        const fit = pageFit(cv.width, cv.height, 8);
        const paper = BGS[state.bg].paper;
        const frame = document.createElement('iframe');
        frame.setAttribute('aria-hidden', 'true');
        frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
        document.body.appendChild(frame);
        const d = frame.contentDocument;
        d.open();
        d.write('<!doctype html><html><head><meta charset="utf-8"><title>' + (byId(state.board).name) + '</title><style>' +
            '@page{size:A4 ' + (fit.landscape ? 'landscape' : 'portrait') + ';margin:8mm}' +
            'html,body{margin:0;background:' + paper + ';-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
            'img{display:block;margin:0 auto;width:' + fit.w.toFixed(1) + 'mm;height:' + fit.h.toFixed(1) + 'mm}' +
            '</style></head><body></body></html>');
        d.close();
        const pic = d.createElement('img');
        pic.src = cv.toDataURL('image/jpeg', 0.92);
        await new Promise(r => { pic.onload = r; d.body.appendChild(pic); });
        frame.contentWindow.focus();
        frame.contentWindow.print();
        setTimeout(() => { if (frame.parentNode) frame.parentNode.removeChild(frame); }, 60000);
    }

    // Клік по зображенню плати в панелі плати відкриває її розпіновку
    document.addEventListener('click', e => {
        const img = e.target && e.target.closest ? e.target.closest('.pico-panel .board-img') : null;
        if (!img) return;
        const panel = img.closest('.pico-panel');
        const variant = root.PICO_VARIANT && root.PICO_VARIANT.variant;
        const id = boardForPanel(panel && panel.dataset.board, variant);
        if (id) open(id, panel && panel.dataset.board);
    });
    if (typeof root.registerI18nRefresh === 'function') root.registerI18nRefresh('pinouts', applyTexts);

    root.UpyPinouts = { open, close: closeModal, isOpen, show, setBg, setAll, setZoom, getZoom: () => state.zoom, visibleBoards, GROUPS, BOARDS, MODULE_BOARDS, boardForPanel, pageFit, renderCanvas };
})(window);
