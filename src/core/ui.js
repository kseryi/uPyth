// =====================================================================
// ui.js — панелі інтерфейсу, меню, кнопки, "розумне" редагування коду
// =====================================================================
// Четвертий (останній) з файлів колишнього app.js. Показ/приховування
// трьох панелей, спадне меню (☰), імпорт .py, блокування редактора,
// повноекранний режим, підключення обробників кнопок, довідка "?" та
// Enter/Tab/Backspace-логіка текстового редактора коду. Викликає функції
// з generator.js/blocks-turtle.js/workspace.js на верхньому рівні (при
// підключенні обробників кнопок) — тому МАЄ завантажуватись останнім.
// =====================================================================

function updatePanelLayout() {
    const wrap = document.querySelector('.wrap');
    const visibleIds = PANEL_IDS.filter(id => panelVisible[id]);
    PANEL_IDS.forEach(id => {
        const panel = document.querySelector(`.panel[data-panel="${id}"]`);
        if (panel) panel.style.display = panelVisible[id] ? '' : 'none';
    });
    // Роздільники між панелями показуємо лише коли ОБИДВІ сусідні панелі
    // видимі — тягнути межу між панеллю й "порожнечею" сенсу немає.
    document.querySelectorAll('.panel-resizer').forEach(res => {
        const [a, b] = (res.dataset.resizer || '').split('-');
        res.hidden = !(panelVisible[a] && panelVisible[b]);
    });
    // БАГФІКС: на вузьких екранах CSS (@media max-width:1200px) переводить
    // .wrap в один стовпець (flex-direction:column, ширина 100%) — інлайн
    // width/flex з JS мають нижчий пріоритет за "!important" у медіа-запиті,
    // але про всяк випадок явно скидаємо їх, щоб нічого не залишалось від
    // десктопного розкладу.
    if (window.matchMedia && window.matchMedia('(max-width: 1200px)').matches) {
        PANEL_IDS.forEach(id => {
            const panel = document.querySelector(`.panel[data-panel="${id}"]`);
            if (panel) { panel.style.width = ''; panel.style.flex = ''; }
        });
        return;
    }
    if (!visibleIds.length) return;
    // Якщо "Блоки" приховані — "Код" стає гнучким (flex:1) замість них.
    // Якщо і "Блоки", і "Код" приховані — гнучким стає "Виконання".
    let flexibleId = 'blocks';
    if (!panelVisible.blocks) flexibleId = panelVisible.code ? 'code' : 'output';
    PANEL_IDS.forEach(id => {
        const panel = document.querySelector(`.panel[data-panel="${id}"]`);
        if (!panel || !panelVisible[id]) return;
        if (id === flexibleId) {
            panel.style.flex = '1 1 0';
            panel.style.width = '';
        } else {
            panel.style.flex = '0 0 auto';
            panel.style.width = panelWidth[id] + 'px';
        }
    });
}
window.addEventListener('resize', debounce(updatePanelLayout, 150));

// ================= РОЗДІЛЬНИКИ ПАНЕЛЕЙ: перетягування мишею =================
// Вимога: наводимо курсор на межу між панелями "Блоки"/"Код"/"Виконання" й
// перетягуємо — одна панель ширшає, сусідня звужується (і навпаки).
// "Гнучка" панель (зазвичай "Блоки" — flex:1, займає решту простору) не
// має власної px-ширини, тому для пари [гнучка+фіксована] рухаємо лише
// фіксовану (гнучка сама "доросте"/"стисне" робочу область). А коли ОБИДВІ
// сусідні панелі фіксовані (типово "Код"↔"Виконання", коли "Блоки" видимі
// й самі забирають решту простору) — передаємо ширину напряму одна одній,
// щоб зміна не залежала від гнучкої панелі десь збоку.
function currentFlexiblePanelId() {
    if (panelVisible.blocks) return 'blocks';
    if (panelVisible.code) return 'code';
    return 'output';
}
function setupPanelResizers() {
    document.querySelectorAll('.panel-resizer').forEach(resizer => {
        const [leftId, rightId] = (resizer.dataset.resizer || '').split('-');
        resizer.addEventListener('pointerdown', (e) => {
            if (resizer.hidden) return;
            e.preventDefault();
            const flexId = currentFlexiblePanelId();
            const leftPanel = document.querySelector(`.panel[data-panel="${leftId}"]`);
            const rightPanel = document.querySelector(`.panel[data-panel="${rightId}"]`);
            if (!leftPanel || !rightPanel) return;
            const leftFixed = leftId !== flexId;
            const rightFixed = rightId !== flexId;
            const startX = e.clientX;
            const startLeftWidth = leftPanel.getBoundingClientRect().width;
            const startRightWidth = rightPanel.getBoundingClientRect().width;
            const wrapWidth = document.querySelector('.wrap')?.getBoundingClientRect().width || window.innerWidth;
            const maxFixedWidth = Math.round(wrapWidth * 0.75);
            resizer.classList.add('is-dragging');
            document.body.style.userSelect = 'none';
            document.body.style.cursor = 'col-resize';
            resizer.setPointerCapture(e.pointerId);

            function onMove(ev) {
                const delta = ev.clientX - startX;
                if (leftFixed && rightFixed) {
                    // Обидві сусідні панелі фіксовані — трейд напряму:
                    // вправо росте ліва й на стільки ж звужується права.
                    const maxPositive = startRightWidth - PANEL_MIN_WIDTH;
                    const maxNegative = -(startLeftWidth - PANEL_MIN_WIDTH);
                    const clamped = Math.max(maxNegative, Math.min(maxPositive, delta));
                    panelWidth[leftId] = Math.round(startLeftWidth + clamped);
                    panelWidth[rightId] = Math.round(startRightWidth - clamped);
                    leftPanel.style.width = panelWidth[leftId] + 'px';
                    rightPanel.style.width = panelWidth[rightId] + 'px';
                } else {
                    // Один бік — гнучка панель ("Блоки"): рухаємо тільки
                    // фіксовану, гнучка сама займе решту простору сама.
                    const fixedId = leftFixed ? leftId : rightId;
                    const fixedPanel = leftFixed ? leftPanel : rightPanel;
                    const startWidth = leftFixed ? startLeftWidth : startRightWidth;
                    const signedDelta = leftFixed ? delta : -delta;
                    const next = Math.max(PANEL_MIN_WIDTH, Math.min(maxFixedWidth, Math.round(startWidth + signedDelta)));
                    panelWidth[fixedId] = next;
                    fixedPanel.style.width = next + 'px';
                }
                if (handleBlocklyResize) handleBlocklyResize();
            }
            function onUp(ev) {
                resizer.releasePointerCapture(ev.pointerId);
                resizer.classList.remove('is-dragging');
                document.body.style.userSelect = '';
                document.body.style.cursor = '';
                resizer.removeEventListener('pointermove', onMove);
                resizer.removeEventListener('pointerup', onUp);
                resizer.removeEventListener('pointercancel', onUp);
                savePanelWidths();
            }
            resizer.addEventListener('pointermove', onMove);
            resizer.addEventListener('pointerup', onUp);
            resizer.addEventListener('pointercancel', onUp);
        });
    });
}

// Ключі перекладу підписів кнопок «Сховати / Показати» для кожної панелі
const PANEL_BTN_KEYS = {
    blocks: { btn: 'toggleBlocksBtn', show: 'btn_show_blocks', hide: 'btn_hide_blocks' },
    code: { btn: 'toggleCodeBtn', show: 'btn_show_code', hide: 'btn_hide_code' },
    output: { btn: 'toggleOutputBtn', show: 'btn_show_output', hide: 'btn_hide_output' }
};
// Підпис кнопки за станом панелі. Ключ записуємо в data-i18n, тож applyTranslations()
// при зміні мови теж бере підпис, що відповідає стану (прихована панель → «Показати …»).
function refreshPanelButtons() {
    Object.keys(PANEL_BTN_KEYS).forEach(id => {
        const cfg = PANEL_BTN_KEYS[id];
        const btn = document.getElementById(cfg.btn);
        if (!btn) return;
        const key = panelVisible[id] ? cfg.hide : cfg.show;
        btn.setAttribute('data-i18n', key);
        btn.textContent = t(key);
    });
}
if (typeof window.registerI18nRefresh === 'function') window.registerI18nRefresh('panel-buttons', refreshPanelButtons);

function setPanelVisible(id, visible) {
    panelVisible[id] = visible;
    refreshPanelButtons();
    updatePanelLayout();
    // БАГФІКС: приховування/показ БУДЬ-ЯКОЇ панелі змінює доступну ширину
    // для панелі "Блоки" (через перерахунок flex-ширин панелей), а не
    // лише коли ховають/показують саму панель блоків. Blockly не стежить
    // за розміром свого контейнера сам — тому SVG-канва лишалась старого
    // розміру, а вільний простір навколо просто показував чорний фон
    // контейнера #blocklyArea замість розширеної робочої області.
    requestAnimationFrame(() => { if (panelVisible.blocks && handleBlocklyResize) handleBlocklyResize(); });
}

function toggleBlocksPanel() {
    setPanelVisible('blocks', !panelVisible.blocks);
}
function toggleCodePanel() {
    setPanelVisible('code', !panelVisible.code);
}
function toggleOutputPanel() {
    setPanelVisible('output', !panelVisible.output);
}

// ================= МЕНЮ (☰) =================
function initMenu() {
    const menuBtn = document.getElementById('menuBtn');
    const dropdown = document.getElementById('menuDropdown');
    if (!menuBtn || !dropdown) return;
    // БАГФІКС: раніше меню позиціонувалось жорстко (top:52px;left:12px)
    // відносно <header> — на екранах, де висота шапки/кнопок трохи інша
    // (напр. коли кнопки перенеслись на 2 рядки), це збігалося з
    // розташуванням панелі категорій Blockly (0,0 в блочній панелі), і,
    // оскільки власний SVG-тулбокс Blockly малюється у своєму окремому
    // stacking-контексті, він міг перекривати меню зверху. Тепер позиція
    // рахується від РЕАЛЬНИХ координат кнопки "☰" (як і в "➕ Модулі"),
    // а z-index підняли з запасом вище будь-якого внутрішнього UI Blockly.
    function positionDropdown() {
        const rect = menuBtn.getBoundingClientRect();
        dropdown.style.top = (rect.bottom + 6) + 'px';
        dropdown.style.left = rect.left + 'px';
    }
    menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const opening = dropdown.style.display === 'none';
        if (opening) positionDropdown();
        dropdown.style.display = opening ? 'flex' : 'none';
    });
    window.addEventListener('resize', () => { if (dropdown.style.display !== 'none') positionDropdown(); });
    // Клік по будь-якій кнопці всередині меню — закриваємо меню (крім
    // прихованих <input type="file">, які самі відкривають системний діалог).
    dropdown.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => { dropdown.style.display = 'none'; });
    });
    document.addEventListener('click', (e) => {
        if (dropdown.style.display !== 'none' && !dropdown.contains(e.target) && e.target !== menuBtn) {
            dropdown.style.display = 'none';
        }
    });
}

// ================= ІМПОРТ .py (нове) =================
async function handlePyFileUpload(evt) {
    const file = evt.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
        try {
            if (workspaceHasBlocks() && !confirm(t('confirm_load_py'))) return;
            const pyText = reader.result;
            const generatedXml = pythonToBlocklyXml(pyText);
            if (window.ensureModulesForXmlText) await window.ensureModulesForXmlText(generatedXml);
            suppressAutoRefresh = true;
            suppressFunctionFieldSync = true; // FIX: див. коментар біля registerFunctionBlockWatcher() у blocks-turtle.js
            try {
                workspace.clear();
                Blockly.Xml.domToWorkspace(xmlTextToDom(generatedXml), workspace);
            } finally {
                suppressAutoRefresh = false;
                suppressFunctionFieldSync = false;
            }
            if (window.__syncFunctionFields) window.__syncFunctionFields();
            refreshCode();
            setStatus(t('status_project_loaded'), 'ready');
        } catch (e) {
            console.error(e);
            setStatus(t('status_invalid_xml'), 'error');
        }
    };
    reader.readAsText(file);
    evt.target.value = '';
}

// ================= БЛОКУВАННЯ РЕДАКТОРА (напр. під час передачі файлів на Pico) =================
// "Захист від дурня": поки триває довга операція (завантаження коду й
// бібліотек на плату по повільному serial-з'єднанню), користувач не
// повинен мати змогу редагувати блоки чи код — інакше синхронізація
// код↔блоки могла б втрутитися в те, що саме зараз читається/шлеться.
window.setEditorLocked = function setEditorLocked(locked) {
    const wrap = document.querySelector('.wrap');
    if (wrap) wrap.classList.toggle('editor-locked', locked);
    const codeEl = document.getElementById('code');
    if (codeEl) codeEl.readOnly = locked;
};

// ================= ПОВНОЕКРАННИЙ РЕЖИМ (панель "Виконання": черепаха/Tkinter/Pico) =================
function toggleFullscreenCanvas() {
    const el = document.getElementById('canvasWrap');
    if (!el) return;
    if (document.fullscreenElement === el) {
        document.exitFullscreen();
    } else if (el.requestFullscreen) {
        el.requestFullscreen().catch(err => console.warn('Full screen is unavailable:', err));
    }
}
document.addEventListener('fullscreenchange', () => {
    const el = document.getElementById('canvasWrap');
    if (el) el.classList.toggle('is-fullscreen', document.fullscreenElement === el);
});

// ================= КЕРУВАННЯ У ПОВНОМУ ЕКРАНІ =================
// Кнопки в кутку вікна черепашки лише викликають оригінальні кнопки панелі запуску.
// Стан (підпис, вимкненість, видимість XY, активність) копіюється з оригіналів,
// тож логіка лишається в одному місці.
function initFullscreenControls() {
    const pairs = [
        ['fsRunBtn', 'runBtn'],
        ['fsStopBtn', 'stopRunBtn'],
        ['fsResetBtn', 'stopBtn'],
        ['fsXYBtn', 'axesBtn'],
        ['fsPngBtn', 'pngSaveBtn'],
    ].map(([fsId, origId]) => [document.getElementById(fsId), document.getElementById(origId)]);
    if (pairs.some(([fsEl, origEl]) => !fsEl || !origEl)) return;
    pairs.forEach(([fsEl, origEl]) => {
        fsEl.addEventListener('click', () => { if (!origEl.disabled) origEl.click(); });
    });
    const sync = () => {
        pairs.forEach(([fsEl, origEl]) => {
            fsEl.textContent = origEl.textContent;
            fsEl.disabled = origEl.disabled;
            fsEl.hidden = origEl.hidden;
            fsEl.classList.toggle('is-active', origEl.classList.contains('is-active'));
        });
    };
    const observer = new MutationObserver(sync);
    pairs.forEach(([, origEl]) => {
        observer.observe(origEl, { attributes: true, childList: true, characterData: true, subtree: true });
    });
    sync();
}
initFullscreenControls();

// ================= BUTTON EVENTS =================
document.getElementById('runBtn').addEventListener('click', runCode);
document.getElementById('stopBtn').addEventListener('click', clearTurtle);
document.getElementById('stopRunBtn').addEventListener('click', stopRun);
document.getElementById('newProjectBtn').addEventListener('click', newProject);
// "💡 Приклад" видалено з меню — тепер приклади й уроки живуть у
// модальному вікні "📖 Уроки" (js/lessons.js), яке саме керує своїми
// обробниками кліків на плитках.
document.getElementById('saveBtn').addEventListener('click', saveProjectXml);
// Архів уроку (ZIP) у меню проєкту: функції в js/lesson-panel.js
document.getElementById('saveLessonZipBtn').addEventListener('click', () => { if (window.saveLessonZip) window.saveLessonZip(); });
document.getElementById('openLessonZipBtn').addEventListener('click', () => document.getElementById('openLessonZipInput').click());
document.getElementById('openLessonZipInput').addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f && window.openLessonZip) window.openLessonZip(f);
});
document.getElementById('loadFileInput').addEventListener('change', handleProjectFileUpload);
document.getElementById('loadBtn').addEventListener('click', () => document.getElementById('loadFileInput').click());
document.getElementById('downloadBtn').addEventListener('click', downloadPy);
document.getElementById('importPyBtn').addEventListener('click', () => document.getElementById('importPyFileInput').click());
document.getElementById('importPyFileInput').addEventListener('change', handlePyFileUpload);
document.getElementById('toggleBlocksBtn').addEventListener('click', toggleBlocksPanel);
document.getElementById('toggleCodeBtn').addEventListener('click', toggleCodePanel);
document.getElementById('toggleOutputBtn').addEventListener('click', toggleOutputPanel);
document.getElementById('fullscreenBtn').addEventListener('click', toggleFullscreenCanvas);

// ================= КООРДИНАТНІ ОСІ XY (панель виконання) =================
// Кнопка «XY» — перемикач: натиснули — осі з'явились, знову — зникли.
// Шар з осями лежить поверх полотна і перемальовується при зміні розміру.
const AXES_NS = 'http://www.w3.org/2000/svg';
function renderAxes() {
    const wrap = document.getElementById('canvasWrap');
    const overlay = document.getElementById('axesOverlay');
    const svg = document.getElementById('axesSvg');
    if (!wrap || !overlay || !svg || overlay.hidden || !window.TurtleAxes) return;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    const g = window.TurtleAxes.axisGeometry(w, h, 50);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.innerHTML = '';
    const mk = (tag, attrs, text) => {
        const e = document.createElementNS(AXES_NS, tag);
        for (const k in attrs) e.setAttribute(k, String(attrs[k]));
        if (text !== undefined && text !== null) e.textContent = text;
        svg.appendChild(e);
    };
    mk('line', g.xAxis);
    mk('line', g.yAxis);
    g.ticks.forEach(tk => {
        if (tk.axis === 'x') {
            mk('line', { x1: tk.px, y1: g.cy - 4, x2: tk.px, y2: g.cy + 4 });
            mk('text', { x: tk.px + 2, y: g.cy - 6 }, String(tk.value));
        } else {
            mk('line', { x1: g.cx - 4, y1: tk.py, x2: g.cx + 4, y2: tk.py });
            mk('text', { x: g.cx + 6, y: tk.py + 4 }, String(tk.value));
        }
    });
    mk('text', { x: w - 14, y: g.cy - 6 }, 'X');
    mk('text', { x: g.cx + 6, y: 12 }, 'Y');
}
function toggleAxes() {
    const overlay = document.getElementById('axesOverlay');
    const btn = document.getElementById('axesBtn');
    if (!overlay || !btn) return;
    const show = overlay.hidden;
    overlay.hidden = !show;
    btn.classList.toggle('is-active', show);
    btn.setAttribute('aria-pressed', String(show));
    if (show) renderAxes();
}
document.getElementById('axesBtn').addEventListener('click', toggleAxes);

// ================= ВІКНО ЧЕРЕПАШКИ / TKINTER: видимість =================
// Вікно (канвас черепашки і вікна tkinter) показується лише коли підключено
// модуль Turtle або Tkinter. В інших випадках — лише консоль виводу.
function refreshCanvasWindowVisibility() {
    const wrap = document.getElementById('canvasWrap');
    if (!wrap) return;
    const en = window.UPY_EXTENSIONS_ENABLED || {};
    // Вікно черепашки — лише для Turtle і Tkinter. Панель Pico має окрему область (#picoArea).
    const on = !!(en.turtle || en.tkinter);
    wrap.hidden = !on;
    const picoArea = document.getElementById('picoArea');
    const picoOn = !!(picoArea && !picoArea.hidden);
    const top = on || picoOn;                 // чи є верхня частина над консоллю
    const panel3 = document.querySelector('.panel[data-panel="output"]');
    if (panel3) panel3.classList.toggle('no-canvas-window', !top);
    const splitter = document.getElementById('consoleSplitter');
    if (splitter) splitter.hidden = !top;
}
window.refreshCanvasWindowVisibility = refreshCanvasWindowVisibility;

// ================= ВИСОТА КОНСОЛІ (роздільник з верхньою частиною) =================
// Роздільник між верхньою частиною панелі (вікно черепашки / Pico) і консоллю виводу.
// Висота консолі задається роздільником; верхня частина займає решту. Ширина вікна
// черепашки визначається правою панеллю (змінюється перетягуванням панелі).
const CONSOLE_H_KEY = 'upy_console_height';
const CONSOLE_MIN_H = 80;
const TOP_MIN_H = 120;
function clampConsoleHeight(h) {
    const panel3 = document.querySelector('.panel[data-panel="output"]');
    const splitter = document.getElementById('consoleSplitter');
    if (!panel3 || !splitter) return Math.max(CONSOLE_MIN_H, Math.round(h));
    const avail = panel3.clientHeight - splitter.offsetHeight - TOP_MIN_H;
    return Math.max(CONSOLE_MIN_H, Math.min(Math.max(CONSOLE_MIN_H, avail), Math.round(h)));
}
function applyConsoleHeight(h) {
    const out = document.getElementById('output');
    if (!out) return;
    out.style.height = clampConsoleHeight(h) + 'px';
}
function restoreConsoleHeight() {
    try {
        const saved = parseInt(localStorage.getItem(CONSOLE_H_KEY), 10);
        if (saved) applyConsoleHeight(saved);
    } catch (_) { /* ignore */ }
}
function initConsoleSplitter() {
    const splitter = document.getElementById('consoleSplitter');
    const out = document.getElementById('output');
    if (!splitter || !out) return;
    splitter.addEventListener('pointerdown', e => {
        e.preventDefault();
        const startY = e.clientY;
        const startH = out.offsetHeight;
        splitter.setPointerCapture(e.pointerId);
        const move = ev => applyConsoleHeight(startH - (ev.clientY - startY));
        const up = () => {
            splitter.removeEventListener('pointermove', move);
            splitter.removeEventListener('pointerup', up);
            try { localStorage.setItem(CONSOLE_H_KEY, String(out.offsetHeight)); } catch (_) { /* ignore */ }
        };
        splitter.addEventListener('pointermove', move);
        splitter.addEventListener('pointerup', up);
    });
}
initConsoleSplitter();
restoreConsoleHeight();
refreshCanvasWindowVisibility();

// Кнопка XY видима лише тоді, коли підключено модуль Turtle. Якщо Turtle вимкнули,
// осі ховаються разом з кнопкою. Викликається з applyModuleUI (extensions.js).
function updateAxesButtonVisibility() {
    // Кнопка «Зберегти PNG»: та сама логіка, що для XY, але для Turtle і Tkinter
    const pngBtn = document.getElementById('pngSaveBtn');
    const enAll = window.UPY_EXTENSIONS_ENABLED || {};
    if (pngBtn) pngBtn.hidden = !(enAll.turtle || enAll.tkinter);
    const btn = document.getElementById('axesBtn');
    const overlay = document.getElementById('axesOverlay');
    if (!btn || !overlay) return;
    const turtleOn = !!(window.UPY_EXTENSIONS_ENABLED && window.UPY_EXTENSIONS_ENABLED.turtle);
    if (!turtleOn) overlay.hidden = true;
    btn.hidden = !turtleOn;
    const on = turtleOn && !overlay.hidden;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
    if (on) renderAxes();
}
window.updateAxesButtonVisibility = updateAxesButtonVisibility;
updateAxesButtonVisibility();
window.addEventListener('resize', debounce(renderAxes, 150));
document.addEventListener('fullscreenchange', () => setTimeout(renderAxes, 60));
document.getElementById('syncBtn').addEventListener('click', () => applyCodeToBlocks(document.getElementById('code').value));
initMenu();

// ================= Довідка "?" =================
(function initHelpModal() {
    const btn = document.getElementById('helpBtn');
    const modal = document.getElementById('helpModal');
    const closeBtn = document.getElementById('helpModalClose');
    if (!btn || !modal) return;
    btn.addEventListener('click', () => { modal.style.display = 'flex'; });
    closeBtn.addEventListener('click', () => { modal.style.display = 'none'; });
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
})();
// ================= Версія і «Що нового» =================
(function initWhatsNew() {
    const modal = document.getElementById('whatsNewModal');
    const body = document.getElementById('whatsNewBody');
    const chip = document.getElementById('versionBtn');
    const helpModal = document.getElementById('helpModal');
    if (!modal || !body) return;
    const version = window.UPYTH_VERSION || '';
    if (chip) chip.textContent = 'v' + version;
    const hv = document.getElementById('helpVersion');
    if (hv) hv.textContent = version;
    function render() {
        const lang = (typeof currentLang === 'function' && currentLang()) || 'uk';
        body.textContent = '';
        (window.UPYTH_WHATS_NEW || []).forEach(rel => {
            const h = document.createElement('h4');
            h.textContent = rel.version + (rel.date ? ' — ' + rel.date : '');
            body.appendChild(h);
            const ul = document.createElement('ul');
            ul.className = 'help-list';
            (rel[lang] || rel.uk || rel.en || []).forEach(line => {
                const li = document.createElement('li');
                li.textContent = line;
                ul.appendChild(li);
            });
            body.appendChild(ul);
        });
    }
    function open() { render(); if (helpModal) helpModal.style.display = 'none'; modal.style.display = 'flex'; }
    if (chip) chip.addEventListener('click', open);
    const link = document.getElementById('helpWhatsNew');
    if (link) link.addEventListener('click', (e) => { e.preventDefault(); open(); });
    document.getElementById('whatsNewClose').addEventListener('click', () => { modal.style.display = 'none'; });
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
})();
setupPanelResizers();
updatePanelLayout();

const codeEl = document.getElementById('code');
// FIX за запитом користувача: раніше блоки перебудовувались АВТОМАТИЧНО
// через ~0.9с паузи в наборі тексту ("по часу"), що виглядало як
// самовільний "перехід на новий рядок"/переформатування під час набору.
// Тепер синхронізація код→блоки відбувається лише по натисканню Enter
// (тобто коли рядок команди завершено) — це і є момент, коли з'являється
// відповідний блок у зоні скриптів. Просто набір тексту без Enter нічого
// не перебудовує.
// ================= РОЗУМНЕ РЕДАГУВАННЯ: Enter/Tab/Backspace =================
// Вимога: Enter після ":" переходить у тіло циклу/умови з відступом; Tab
// вставляє відступ замість переходу фокуса; Backspace на початку відступу
// знімає ОДИН РІВЕНЬ відступу за раз (як у звичайних редакторах коду), а
// не по одному символу, і лише коли відступу вже немає — зливає з
// попереднім рядком (стандартна поведінка браузера).
//
// БАГФІКС: пряме присвоєння `textarea.value = ...` НЕ потрапляє в
// нативний стек скасувань браузера — тому Ctrl+Z переставав працювати
// одразу після першого Enter/Tab. document.execCommand('insertText'/
// 'delete') — хоч і застарілий API, але й досі єдиний надійний спосіб
// у Chrome/Edge/Firefox програмно змінити textarea ТА зберегти Ctrl+Z.
function insertTextAtCursor(ta, text) {
    ta.focus();
    if (document.execCommand && document.execCommand('insertText', false, text)) return;
    // резервний варіант (якщо execCommand недоступний у браузері) —
    // працює, але дійсно не зберігає Ctrl+Z для цієї конкретної дії.
    const start = ta.selectionStart, end = ta.selectionEnd;
    ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
    ta.selectionStart = ta.selectionEnd = start + text.length;
}
function deleteRangeAtCursor(ta, from, to) {
    ta.focus();
    ta.setSelectionRange(from, to);
    if (document.execCommand && document.execCommand('delete', false)) return;
    const value = ta.value;
    ta.value = value.slice(0, from) + value.slice(to);
    ta.selectionStart = ta.selectionEnd = from;
}

const CODE_INDENT_UNIT = '    '; // 4 пробіли — той самий крок, що й у решті проєкту
codeEl.addEventListener('keydown', (e) => {
    const ta = codeEl;
    const value = ta.value;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;

    if (e.key === 'Tab') {
        e.preventDefault();
        insertTextAtCursor(ta, CODE_INDENT_UNIT);
        syncHighlightOverlay();
        return;
    }

    if (e.key === 'Enter') {
        e.preventDefault();
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        const currentLine = value.slice(lineStart, start);
        const indentMatch = currentLine.match(/^[ \t]*/);
        let indent = indentMatch ? indentMatch[0] : '';
        // Рядок (до курсора) закінчується на ":" — це початок тіла
        // циклу/умови/функції — переходимо в тіло з додатковим відступом.
        if (/:\s*$/.test(currentLine)) indent += CODE_INDENT_UNIT;
        insertTextAtCursor(ta, '\n' + indent);
        syncHighlightOverlay();
        // синхронізація код→блоки, як і раніше, відбувається по Enter
        // (нижче лишається keyup-обробник, що й викличе applyCodeToBlocks
        // із уже оновленим значенням textarea)
        return;
    }

    if (e.key === 'Backspace' && start === end) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        const beforeCursor = value.slice(lineStart, start);
        if (beforeCursor.length > 0 && /^[ \t]+$/.test(beforeCursor)) {
            e.preventDefault();
            const remainder = beforeCursor.length % CODE_INDENT_UNIT.length;
            const toRemove = remainder === 0 ? CODE_INDENT_UNIT.length : remainder;
            deleteRangeAtCursor(ta, start - toRemove, start);
            syncHighlightOverlay();
        }
        // інакше — стандартна поведінка (видалення символу, або злиття з
        // попереднім рядком, якщо курсор на самому початку рядка)
    }
});

codeEl.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') {
        applyCodeToBlocks(codeEl.value);
    }
});
// Підсвітка оновлюється на КОЖНЕ введення (на відміну від синхронізації
// з блоками, яка спрацьовує лише по Enter) — це суто візуальний ефект,
// що не чіпає позицію курсора чи блоки.
codeEl.addEventListener('input', syncHighlightOverlay);
codeEl.addEventListener('scroll', () => {
    const pre = document.getElementById('codeHighlight');
    if (pre) { pre.scrollTop = codeEl.scrollTop; pre.scrollLeft = codeEl.scrollLeft; }
});

// ================= DOM READY =================
document.addEventListener('DOMContentLoaded', () => {
    if (!window.Blockly) {
        console.error('Blockly is not loaded. Check script include order.');
        setStatus(t('status_blockly_not_loaded'), 'error');
        return;
    }
    initializeWorkspace();
    // Запуск завершено: зміна MCU-плати відтепер перебудовує полотно (reparseCode)
    window.UPY_STARTUP_DONE = true;
});
