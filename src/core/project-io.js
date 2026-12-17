/* Частина ядра (класичний скрипт браузера). Порядок підключення — index.htm. */
// project-io.js — Уроки, збереження і відкриття проєкту (XML), файли, новий проєкт. Винесено з workspace.js.
// ================= EXAMPLE =================
// Приклад тепер живе в js/lessons.js (група "Приклади" у вікні "📖 Уроки")
// — раніше тут була вбудована константа EXAMPLE_XML і кнопка "💡 Приклад"
// у спадному меню; обидві прибрано на користь узагальненої системи уроків.

// Рядки "import X" за XML проєкту: поля MODULE блоків імпорту + блоки wifi_import (webserver) та import_<бібліотека> (без поля MODULE)
function importLinesFromXml(xmlText) {
    const text = String(xmlText);
    const lines = Array.from(text.matchAll(/<field name="MODULE">([\w.]+)</g)).map(m => 'import ' + m[1]);
    if (/<block type="wifi_import"/.test(text)) lines.push('import webserver');
    // Блоки імпорту бібліотек без поля MODULE: import_neopixel, import_dht, import_hcsr04 тощо
    for (const m of text.matchAll(/<block type="import_([a-z0-9_]+)"/g)) lines.push('import ' + m[1]);
    // Рядки коду у блоках raw_python_line (import … / I2C(...)) — теж орієнтир
    for (const m of text.matchAll(/<field name="CODE">([^<]*)</g)) {
        lines.push(m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
    }
    return lines.join('\n');
}

// Після завантаження блоків: бібліотеки за import у ЗГЕНЕРОВАНОМУ Python-коді (ловить і ті, що не мають
// окремого блока import), потім показуємо/ховаємо категорії блоків.
async function ensureLibrariesFromCurrentCode() {
    try {
        const el = document.getElementById('code');
        if (window.ensureLibrariesForCode && el && el.value) await window.ensureLibrariesForCode(el.value);
        if (window.syncLibraryCategories) window.syncLibraryCategories();
    } catch (e) { console.warn('ensureLibrariesFromCurrentCode:', e); }
}

// ================= УРОКИ: завантаження довільного .xml уроку =================
// Викликається з js/lessons.js при виборі плитки уроку в модальному вікні
// "📖 Уроки". Узагальнена версія колишньої loadExample() — приймає БУДЬ-ЯКИЙ
// XML-текст замість єдиної вбудованої константи, оскільки тепер уроків
// (потенційно) багато, а не один "Приклад" у спадному меню.
// Назви уроку різними мовами з <lesson><title lang="…">; null, якщо їх немає
function lessonTitlesFromXml(xmlText) {
    try {
        const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
        const node = doc.getElementsByTagName('lesson')[0];
        if (!node) return null;
        const titles = {};
        Array.from(node.getElementsByTagName('title')).forEach(n => { const v = n.textContent.trim(); if (v) titles[n.getAttribute('lang') || 'uk'] = v; });
        return Object.keys(titles).length ? titles : null;
    } catch (_) { return null; }
}
window.loadLessonXml = async function loadLessonXml(xmlText, lessonName) {
    if (!xmlText) return false;
    const UP = window.UpyProjects;
    // «Мої проєкти»: урок відкривається як окремий проєкт (або замінює порожній / ще не змінений), блоки не губляться
    if (UP && typeof UP.mode === 'function' && UP.mode() === 'ready') {
        const titles = lessonTitlesFromXml(xmlText);
        const cur = window.__currentLang || 'uk';
        return UP.importAsNewProject(titles && (titles[cur] || titles.uk) || lessonName, () => loadLessonXmlCore(xmlText), 'lesson', { titles });
    }
    if (workspaceHasBlocks() && !confirm(t('confirm_load_example'))) return false;
    await loadLessonXmlCore(xmlText);
    return true;
};
async function loadLessonXmlCore(xmlText) {
    await applyBoardFromXml(xmlText);
    if (window.ensureModulesForXmlText) await window.ensureModulesForXmlText(xmlText);
    // Бібліотеки за import у уроці — так само, як у завантаженні проєкту (lesson-load-fix)
    if (window.ensureLibrariesForCode) {
        try { await (window.UPY_SCRIPT_PROMISES && window.UPY_SCRIPT_PROMISES['js/extensions/pico.js']); } catch (e) { /* без бібліотек */ }
        await window.ensureLibrariesForCode(importLinesFromXml(xmlText));
        if (window.syncLibraryCategories) window.syncLibraryCategories();
    }
    suppressAutoRefresh = true;
    suppressFunctionFieldSync = true; // FIX: див. коментар біля registerFunctionBlockWatcher() у blocks-turtle.js
    try {
        workspace.clear();
        Blockly.Xml.domToWorkspace(xmlTextToDom(xmlText), workspace);
        applyProjectExtrasFromXml(xmlText);
    } finally {
        suppressAutoRefresh = false;
        suppressFunctionFieldSync = false;
    }
    if (window.__syncFunctionFields) window.__syncFunctionFields();
    refreshCode();
    await ensureLibrariesFromCurrentCode();
    setStatus(t('status_example_loaded'), 'ready');
}

// ================= SAVE / LOAD у файл .xml, DOWNLOAD .py =================
// IMPROVEMENT #2: реальне збереження/завантаження проєкту як XML-файлу
// (а не лише в localStorage), щоб проєкт можна було передати іншому
// пристрою чи людині.
function downloadTextFile(text, filename, mime) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
}
// Додаткові частини проєкту (наприклад, HTML-сторінка з Wi-Fi) зберігаються як окремі елементи XML
function applyProjectExtrasFromXml(xmlText) {
    try {
        const dom = xmlTextToDom(xmlText);
        ['page', 'style'].forEach(tag => Array.from(dom.getElementsByTagName(tag)).forEach(p => UpyHooks.emit('projectLoad', p)));
    } catch (e) { console.warn('Project extras failed:', e); }
}

// Плата, для якої зроблено проєкт/урок: тег <board id="…"/> у XML (і поле board у маніфесті ZIP)
const KNOWN_BOARDS = ['pico', 'esp32', 'esp8266', 'esp01', 'microbit'];
function addBoardToDom(dom) {
    const id = (window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU()) || 'pico';
    // createElementNS є у документа, а не у елемента <xml>
    const doc = dom.ownerDocument || dom;
    const el = doc.createElementNS(dom.namespaceURI, 'board');
    el.setAttribute('id', id);
    dom.appendChild(el);
    return id;
}
// Вмикає плату з XML (якщо вона вказана і відрізняється від поточної) ДО розбору блоків.
// Повторний розбір коду з панелі тимчасово вимкнено, щоб не перезаписати завантажений файл.
async function applyBoardFromXml(xmlText) {
    const m = String(xmlText || '').match(/<board\s+id="([a-z0-9]+)"/);
    if (!m || KNOWN_BOARDS.indexOf(m[1]) === -1) return null;
    const board = m[1];
    if (window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU() === board) return board;
    if (!window.enableModule) return null;
    window.UPY_SUPPRESS_REPARSE = true;
    try { await window.enableModule(board); }
    finally { window.UPY_SUPPRESS_REPARSE = false; }
    return board;
}
// Ім'я файлу «Зберегти .xml»: за назвою активного проєкту (без символів, заборонених у іменах файлів)
let currentProjectFileBase = 'project';
window.setProjectFileBase = function (name) {
    // eslint-disable-next-line no-control-regex
    const clean = String(name || '').replace(/[\\/:*?"<>|\x00-\x1f]+/g, '_').replace(/\s+/g, ' ').trim();
    currentProjectFileBase = clean || 'project';
};
function projectFileName() { return currentProjectFileBase + '.xml'; }
// Назва проєкту з XML: назва уроку (<lesson><title lang>) у поточній мові або, за браком, будь-яка
function projectNameFromXml(xmlText) {
    try {
        const doc = new DOMParser().parseFromString(String(xmlText), 'text/xml');
        const lesson = doc.getElementsByTagName('lesson')[0];
        if (!lesson) return '';
        const titles = Array.from(lesson.getElementsByTagName('title'));
        const code = (typeof currentLang === 'function' && currentLang()) || 'uk';
        const hit = titles.find(n => n.getAttribute('lang') === code) || titles[0];
        return hit ? hit.textContent.trim() : '';
    } catch (e) { return ''; }
}
function saveProjectXml() {
    try {
        const dom = Blockly.Xml.workspaceToDom(workspace);
        // Теорія і назва уроку (js/lesson-panel.js) зберігаються разом з блоками.
        if (typeof window.augmentProjectDom === 'function') window.augmentProjectDom(dom);
        addBoardToDom(dom);
        UpyHooks.emit('projectSave', dom);
        const xml = Blockly.Xml.domToPrettyText(dom);
        downloadTextFile(xml, projectFileName(), 'application/xml');
        setStatus(t('status_project_saved'), 'done');
        // «Мої проєкти»: позначаємо, що актуальний стан збережено у файл
        if (window.UpyProjects && typeof window.UpyProjects.markExported === 'function') window.UpyProjects.markExported();
    } catch (e) {
        console.error(e);
        setStatus(t('status_save_failed'), 'error');
    }
}
// Завантажує повний XML проєкту в полотно: плата → модулі → бібліотеки → блоки → теорія.
// opts.quiet — без статусу й без відкриття панелі теорії (відкат після помилки). Кидає виняток при помилці.
async function loadProjectXmlText(xmlText, opts) {
    const quiet = !!(opts && opts.quiet);
    // Забуваємо урок і теорію попереднього проєкту, щоб вони не потрапили у збереження цього
    if (typeof window.resetLessonPanel === 'function') window.resetLessonPanel();
    // Вимога #7: модулі, чиї блоки є у файлі, вмикаються автоматично.
    await applyBoardFromXml(xmlText);
    if (window.ensureModulesForXmlText) await window.ensureModulesForXmlText(xmlText);
    // Бібліотеки (hcsr04, neopixel, webserver …) вмикаємо за блоками import — так само, як при вставці коду.
    // Спершу чекаємо на pico.js (esp32.js довантажує його без очікування), інакше вибір бібліотек мовчки пропускається.
    if (window.ensureLibrariesForCode) {
        try { await (window.UPY_SCRIPT_PROMISES && window.UPY_SCRIPT_PROMISES['js/extensions/pico.js']); } catch (e) { /* без бібліотек */ }
        await window.ensureLibrariesForCode(importLinesFromXml(xmlText));
        if (window.syncLibraryCategories) window.syncLibraryCategories();
    }
    suppressAutoRefresh = true;
    suppressFunctionFieldSync = true; // FIX (round-trip bug): найважливіше місце — саме тут раніше "губились" call_function.FUNC / function_parameter.PARAM_NAME / tk_create_button.ONCLICK при звичайному завантаженні збереженого .xml. Див. коментар біля registerFunctionBlockWatcher() у blocks-turtle.js.
    try {
        workspace.clear();
        Blockly.Xml.domToWorkspace(xmlTextToDom(xmlText), workspace);
        applyProjectExtrasFromXml(xmlText);
    } finally {
        suppressAutoRefresh = false;
        suppressFunctionFieldSync = false;
    }
    if (window.__syncFunctionFields) window.__syncFunctionFields();
    refreshCode();
    await ensureLibrariesFromCurrentCode();
    if (quiet) {
        if (typeof window.restoreLessonState === 'function') window.restoreLessonState(xmlText);
        return;
    }
    setStatus(t('status_project_loaded'), 'ready');
    // Якщо у файлі є вбудована теорія — показуємо панель (js/lesson-panel.js).
    if (typeof window.onProjectXmlLoaded === 'function') window.onProjectXmlLoaded(xmlText);
}
function handleProjectFileUpload(evt) {
    const file = evt.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
        try {
            const UP = window.UpyProjects;
            if (UP && typeof UP.mode === 'function' && UP.mode() === 'ready') {
                // «Мої проєкти»: файл відкривається як новий проєкт, поточна робота лишається у списку
                let name = projectNameFromXml(reader.result) || file.name.replace(/\.[^.]+$/, '').trim();
                if (!name || name.toLowerCase() === 'project') name = await UP.autoName();
                await UP.importAsNewProject(name, () => loadProjectXmlText(reader.result), 'file');
                return;
            }
            if (workspaceHasBlocks() && !confirm(t('confirm_load_xml'))) return;
            await loadProjectXmlText(reader.result);
        } catch (e) {
            console.error(e);
            setStatus(t('status_invalid_xml'), 'error');
        }
    };
    reader.readAsText(file);
    evt.target.value = '';
}
function downloadPy() {
    downloadTextFile(document.getElementById('code').value || '', 'program.py', 'text/x-python');
}

// ================= NEW PROJECT =================
// Повністю очищає робочу область, вивід, Turtle-полотно, автозбереження
// та внутрішній стан (ім'я поточної черепашки), і "перезапускає" редактор
// так, ніби сторінку щойно відкрили.
// Новий проєкт: повна порожнеча — без уроку/теорії, без вибраних бібліотек і без увімкнених модулів.
// Перезавантаження сторінки цього не чіпає (стан проєкту відновлюється з автозбереження).
function resetAllProjectState() {
    if (typeof window.resetLessonPanel === 'function') window.resetLessonPanel();
    ['pico', 'esp32', 'esp8266', 'esp01', 'microbit'].forEach(b => {
        try { localStorage.removeItem('uPy.' + b + '.selectedLibs'); } catch { /* ignore */ }
    });
    const enabled = Object.keys(window.UPY_EXTENSIONS_ENABLED || {}).filter(k => window.UPY_EXTENSIONS_ENABLED[k]);
    enabled.forEach(id => {
        if (typeof window.disableModule === 'function') window.disableModule(id, { persist: false });
    });
    try { localStorage.setItem('uPy.enabledExtensions', '[]'); } catch { /* ignore */ }
}
// Скидає полотно і весь стан проєкту до порожнього (без запитів); викликається з newProject() і «Мої проєкти»
function resetProjectRuntime() {
    try { clearTurtle(); } catch (e) { /* ignore */ }
    currentTurtleName = 't';
    lastSyncedCode = null;
}
function clearProjectWorkspace() {
    workspace.clear();
    try { localStorage.removeItem(AUTOSAVE_KEY); } catch {}
    resetAllProjectState();
    resetProjectRuntime();
    refreshCode();
}
async function newProject() {
    const UP = window.UpyProjects;
    // «Мої проєкти»: попередній проєкт уже збережено автоматично, тож підтвердження не потрібне
    if (UP && typeof UP.mode === 'function' && UP.mode() === 'ready') {
        await UP.newProject();
        return;
    }
    if (workspaceHasBlocks() && !confirm(t('confirm_new_project'))) {
        return;
    }
    clearProjectWorkspace();
    setStatus(t('status_new_project'), 'ready');
}
