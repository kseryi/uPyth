// =====================================================================
// workspace.js — синхронізація Blockly-workspace ↔ Python-код, запуск,
// збереження/завантаження, мультимовність, підсвітка синтаксису
// =====================================================================
// Третій з чотирьох файлів колишнього app.js. Містить: переклад
// вбудованих рядків Blockly, статус/тост-повідомлення, ініціалізацію
// workspace і тему оформлення, автозбереження, підсвітку синтаксису
// Python, парсер Python→Blockly-XML (applyCodeToBlocks), запуск коду
// через Skulpt (runCode), завантаження уроків, збереження/завантаження
// проєкту (.xml) та вивантаження .py. Залежить від generator.js і
// blocks-turtle.js — має завантажуватись ПІСЛЯ них.
// =====================================================================


// ================= МУЛЬТИМОВНІСТЬ: вбудовані блоки Blockly =================
// Вимога: категорії Виведення/Змінні/Масиви/Цикли/Логіка/Математика
// частково складаються зі СТАНДАРТНИХ блоків Blockly (repeat/if/математичні
// операції/списки/змінні) — їхній текст NOT задається через наші message0,
// а через власну систему Blockly.Msg, яку бібліотека blockly.min.js містить
// лише англійською (перевірено: жодного кириличного символу у файлі).
// Офіційний український пакет локалізації Blockly сюди не підключено (не
// було доступу завантажити його) — тому переклад цих КОНКРЕТНИХ ключів
// написано вручну нижче, але через ТУ Ж САМУ систему t()/uk.js/en.js, щоб
// усі переклади лишались в ОДНОМУ місці (вимога: "чітко розділити" мови).
const BLOCKLY_CORE_MSG_KEYS = [
    'CONTROLS_REPEAT_TITLE', 'CONTROLS_REPEAT_INPUT_DO',
    'CONTROLS_WHILEUNTIL_OPERATOR_WHILE', 'CONTROLS_WHILEUNTIL_OPERATOR_UNTIL',
    'CONTROLS_FOR_TITLE', 'CONTROLS_FOR_INPUT_DO',
    'CONTROLS_FLOW_STATEMENTS_OPERATOR_BREAK', 'CONTROLS_FLOW_STATEMENTS_OPERATOR_CONTINUE',
    'CONTROLS_IF_MSG_IF', 'CONTROLS_IF_MSG_THEN', 'CONTROLS_IF_MSG_ELSE', 'CONTROLS_IF_MSG_ELSEIF',
    'LOGIC_BOOLEAN_TRUE', 'LOGIC_BOOLEAN_FALSE',
    'MATH_CHANGE_TITLE', 'MATH_CHANGE_TITLE_ITEM',
    'MATH_SINGLE_OP_ROOT', 'MATH_SINGLE_OP_ABSOLUTE',
    'MATH_ROUND_OPERATOR_ROUND', 'MATH_ROUND_OPERATOR_ROUNDUP', 'MATH_ROUND_OPERATOR_ROUNDDOWN',
    'MATH_MODULO_TITLE', 'MATH_RANDOM_INT_TITLE',
    'LISTS_CREATE_WITH_INPUT_WITH', 'LISTS_CREATE_WITH_CONTAINER_TITLE_ADD',
    'LISTS_LENGTH_TITLE', 'LISTS_ISEMPTY_TITLE',
    'LISTS_INDEX_OF_FIRST', 'LISTS_INDEX_OF_LAST',
    'LISTS_GET_INDEX_GET', 'LISTS_GET_INDEX_FROM_START', 'LISTS_GET_INDEX_FROM_END',
    'LISTS_GET_INDEX_FIRST', 'LISTS_GET_INDEX_LAST', 'LISTS_GET_INDEX_RANDOM',
    'LISTS_SET_INDEX_SET', 'LISTS_SET_INDEX_INPUT_TO',
    'TEXT_JOIN_TITLE_CREATEWITH',
    'VARIABLES_SET', 'VARIABLES_DEFAULT_NAME', 'VARIABLES_SET_CREATE_GET',
    'NEW_VARIABLE', 'RENAME_VARIABLE', 'DELETE_VARIABLE'
];
function applyBlocklyCoreMsgTranslations() {
    if (typeof Blockly === 'undefined' || !Blockly.Msg) return;
    BLOCKLY_CORE_MSG_KEYS.forEach(key => {
        Blockly.Msg[key] = t('blockly_msg_' + key);
    });
}

// ================= МУЛЬТИМОВНІСТЬ: оновлення toolbox =================
// Викликається з languages.js (window.onLanguageChanged) при кожній
// зміні мови. Оновлює атрибут "name" кожної категорії toolbox з
// data-i18n-cat, і якщо workspace вже створено — перемальовує сам
// toolbox. На ПЕРШОМУ виклику (ще до створення workspace, при
// початковому завантаженні сторінки) просто оновлює XML-атрибути —
// цього достатньо, бо Blockly.inject() прочитає вже перекладений XML.
function applyToolboxTranslations() {
    const toolboxEl = document.getElementById('toolbox');
    if (!toolboxEl) return;
    toolboxEl.querySelectorAll('category[data-i18n-cat]').forEach(cat => {
        cat.setAttribute('name', t(cat.getAttribute('data-i18n-cat')));
    });
    toolboxEl.querySelectorAll('label[data-i18n-label]').forEach(l => {
        l.setAttribute('text', t(l.getAttribute('data-i18n-label')));
    });
    if (workspace && typeof workspace.updateToolbox === 'function') {
        workspace.updateToolbox(toolboxEl);
    }
}
window.onLanguageChanged = function (code) {
    applyToolboxTranslations(code);
    applyBlocklyCoreMsgTranslations();
    if (typeof window.redefineAllBlocksForLanguage === 'function') window.redefineAllBlocksForLanguage();
};

// ================= МУЛЬТИМОВНІСТЬ: перевизначення БЛОКІВ =================
// Вимога: підписи ПОЛІВ блоків (message0, підказки, підписи випадних
// списків) теж мають перемикатися з мовою — а не лише кнопки/меню/тексти.
// Blockly НЕ оновлює текст уже розміщених інстансів блоків автоматично,
// коли перевизначаєш їхній ТИП — тому робимо повний цикл: 1) перевизначити
// всі типи блоків (JSON-масиви message0 будуються заново з t()); 2)
// зберегти поточну робочу область в XML; 3) очистити й перезавантажити її
// з цього XML — щойно створені інстанси вже отримають нові підписи.
//
// Розширення (js/extensions/*.js) реєструють СВОЮ функцію перевизначення
// блоків через UpyHooks.on('blockRedefiner', fn) — так само, як core
// (app.js) реєструє тут defineBlocksAndGenerators.

UpyHooks.on('blockRedefiner', () => defineBlocksAndGenerators());

window.redefineAllBlocksForLanguage = function redefineAllBlocksForLanguage() {
    // FIX: раніше цей guard стояв ПІСЛЯ forEach(...) нижче — тобто цикл
    // перевизначення блоків (включно з defineBlocksAndGenerators()) все
    // одно виконувався на ПЕРШОМУ виклику, до створення workspace, хоча
    // initializeWorkspace() і так викликає defineBlocksAndGenerators()
    // сама одразу після. Наслідок: блоки визначались двічі при кожному
    // завантаженні сторінки, і Blockly сипав у консоль десятки
    // попереджень "overwrites previous definition" (шкоди немає, але
    // це створює хибне враження, що щось зламано, і просто зайва
    // робота при кожному завантаженні).
    if (typeof workspace === 'undefined' || !workspace) return; // ще немає робочої області (перший виклик при завантаженні сторінки) — initializeWorkspace() і так визначить блоки сама
    UpyHooks.list('blockRedefiner').forEach(fn => {
        try { fn(); } catch (e) { console.error('Block redefinition failed:', e); }
    });
    try {
        const xml = Blockly.Xml.workspaceToDom(workspace);
        suppressAutoRefresh = true;
        suppressFunctionFieldSync = true; // FIX: див. коментар біля registerFunctionBlockWatcher() у blocks-turtle.js
        try {
            workspace.clear();
            Blockly.Xml.domToWorkspace(xml, workspace);
        } finally {
            suppressAutoRefresh = false;
            suppressFunctionFieldSync = false;
        }
        if (window.__syncFunctionFields) window.__syncFunctionFields();
        refreshCode();
    } catch (e) { console.error('Failed to reload the workspace after the language change:', e); }
};

// output area
const outEl = document.getElementById('output');
function outf(text) { outEl.textContent += text; }

// Skulpt read helper
function builtinRead(x) {
    if (Sk.builtinFiles === undefined || Sk.builtinFiles['files'][x] === undefined)
        throw new Error("File not found: " + x);
    return Sk.builtinFiles['files'][x];
}

// Введення для input("..."): текст запитання показуємо у системному вікні.
// Типово Skulpt (inputfunTakesPrompt=false) пише запитання в панель виводу, а
// вікно відкриває без тексту. З inputfunTakesPrompt=true текст приходить сюди.
// Запит і введене значення дублюються в панелі виконання (внизу праворуч),
// як у звичайній консолі: "Введіть значення: 5".
function skulptInputFun(prompt) {
    const text = (prompt === null || prompt === undefined) ? '' : String(prompt);
    outf(text);
    const answer = window.prompt(text);
    const value = answer === null ? '' : answer;
    outf(value + '\n');
    return value;
}

// ================= STATUS HELPER =================
function setStatus(text, kind) {
    const el = document.getElementById('status');
    el.textContent = text;
    el.className = 'status status-' + (kind || 'ready');
}

// ================= ТОСТ-СПОВІЩЕННЯ (правий нижній кут) =================
// Вимога: коли парсер коду автоматично виправляє дрібні неточності
// (перенесена дужка, зайві/недостатні пробіли, розірваний рядок) —
// показати спливаюче повідомлення про це, а не тихо змінювати код без
// пояснення.
// ================= ТОСТ-СПОВІЩЕННЯ (правий нижній кут) =================
// Вимога: коли парсер коду автоматично виправляє дрібні неточності
// (перенесена дужка, зайві/недостатні пробіли, розірваний рядок) —
// показати спливаюче повідомлення про це, а не тихо змінювати код без
// пояснення. Ключі "autofix_*" перекладені в js/locales/*.js (uk.js/en.js).
function reportCodeAutoFixes(fixes) {
    if (!fixes || !fixes.length) return;
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    const title = document.createElement('div');
    title.className = 'toast-title';
    title.textContent = '🛠 ' + t('autofix_toast_title');
    toast.appendChild(title);
    const list = document.createElement('ul');
    fixes.forEach(f => {
        const li = document.createElement('li');
        li.textContent = t('autofix_' + f);
        list.appendChild(li);
    });
    toast.appendChild(list);
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('toast-visible'));
    setTimeout(() => {
        toast.classList.remove('toast-visible');
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}
window.reportCodeAutoFixes = reportCodeAutoFixes;

// Clear output and turtle area
function clearTurtle() {
    outEl.textContent = '';
    const ta = document.getElementById('turtle-area');
    // Skulpt кешує екземпляр turtle (разом із розміром полотна) на самому DOM-елементі.
    // Без скидання кешу після зміни розміру вікна/панелі малювання йшло б на «старе»
    // полотно: фігура обрізалась, а осі XY (які беруть поточний розмір) не збігались.
    if (ta.turtleInstance) {
        try { ta.turtleInstance.reset(); } catch { /* стара сесія вже недійсна */ }
        ta.turtleInstance = undefined;
    }
    ta.innerHTML = '';
    currentTurtleName = 't';
    if (typeof Sk !== 'undefined' && Sk && Sk.TurtleGraphics && typeof Sk.TurtleGraphics.reset === 'function') {
        try { Sk.TurtleGraphics.reset(); } catch {}
    }
    // Якщо активний модуль має власну "адаптовану" 3-тю панель (напр. Pico
    // — плата замість полотна), "Reset" не повинен її прибирати назавжди —
    // одразу відновлюємо цей вигляд.
    if (typeof window.updateActivePanel === 'function') window.updateActivePanel();
    setStatus(t('status_ready'), 'ready');
}

function debounce(fn, delay) {
    let t;
    return function (...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), delay);
    };
}

// ================= THEME =================
// FIX #1: у попередній версії кольори панелі команд (toolbox) виставлялись
// вручну через JS (setTimeout + querySelector('.blocklyTreeLabel')). Ця
// версія Blockly (12.x) вже давно не використовує клас .blocklyTreeLabel —
// він належить старому "дерев'яному" toolbox з Blockly ≤7. У сучасному
// toolbox класи інші (.blocklyToolboxCategoryLabel, .blocklyToolbox), тому
// хак нічого не робив і назви категорій лишались стандартного (світлого)
// кольору на світлому фоні toolbox. Правильний спосіб — задати кольори
// через componentStyles теми, як показано нижче.
const MyTheme = Blockly.Theme.defineTheme('mytheme', {
    fontStyle: { family: "'UPY Liberation Sans', 'Liberation Sans', Arial, sans-serif" },
  base: Blockly.Themes.Classic,
  componentStyles: {
    toolboxBackgroundColour: '#0b1220',
    toolboxForegroundColour: '#e5e7eb',
    flyoutBackgroundColour: '#111827',
    flyoutForegroundColour: '#e5e7eb',
    flyoutOpacity: 1,
    scrollbarColour: '#334155',
    scrollbarOpacity: 0.8,
    insertionMarkerColour: '#60a5fa',
    insertionMarkerOpacity: 0.35,
    cursorColour: '#60a5fa',
  },
  blockStyles: {
    loop_blocks: { colourPrimary: "#FFAA00", colourSecondary: '#cf8b04', colourTertiary: '#cf8b04' },
    math_blocks: { colourPrimary: "#10b981", colourSecondary: "#039c69", colourTertiary: '#039c69' },
    logic_blocks: { colourPrimary: "#FFAA00", colourSecondary: "#cf8b04", colourTertiary: "#cf8b04" },
    variable_blocks: { colourPrimary: "#0ea5e9", colourSecondary: "#0284c7", colourTertiary: "#0369a1" },
    text_blocks: { colourPrimary: "#8059ff", colourSecondary: "#6d43e0", colourTertiary: "#5433c2" },
    procedure_blocks: { colourPrimary: "#a855f7", colourSecondary: "#7c3aed", colourTertiary: "#6d28d9", hat: false }
  }
});

// ================= INITIALIZE BLOCKLY =================
function initializeWorkspace() {
    workspace = Blockly.inject('blocklyDiv', {
        toolbox: document.getElementById('toolbox'),
        renderer: 'zelos',
        scrollbars: true,
        trashcan: true,
        collapse: true,
        sounds: false,
        grid: { spacing: 20, length: 3, colour: '#1f2937', snap: true },
        zoom: { controls: true, wheel: true },
        theme: MyTheme,
    });

    // Палітра «Змінні»: вбудований список змінних Blockly + блок кількох змінних (var_assign3)
    {
        const baseVarCb = workspace.getToolboxCategoryCallback('VARIABLE');
        workspace.registerToolboxCategoryCallback('VARIABLE', ws => {
            const items = baseVarCb ? baseVarCb(ws) : [];
            return items.concat([{ kind: 'block', type: 'var_assign_n' }]);
        });
    }

    // Пункт «Зберегти у SVG» у контекстному меню полотна і блоків (js/svg-export.js)
    if (window.SvgExport) {
        window.SvgExport.registerSvgMenu(Blockly, key => t(key), kind => {
            if (typeof setStatus === 'function') setStatus(t(kind === 'empty' ? 'svg_export_empty' : 'svg_export_error'), kind === 'empty' ? 'ready' : 'error');
        });
    }

    const blocklyArea = document.getElementById('blocklyArea');
    const blocklyDiv = document.getElementById('blocklyDiv');

    function onResize() {
        const r = blocklyArea.getBoundingClientRect();
        blocklyDiv.style.left = '0px';
        blocklyDiv.style.top = '0px';
        blocklyDiv.style.width = r.width + 'px';
        blocklyDiv.style.height = r.height + 'px';
        Blockly.svgResize(workspace);
    }
    handleBlocklyResize = onResize;

    window.addEventListener('resize', onResize);
    // Розмір області блоків змінюється і без зміни вікна (роздільники, перемикання панелей,
    // поява панелі плати). Перераховуємо полотно при кожній такій зміні, інакше воно лишається
    // зі старим розміром і його перекриває порожній фон.
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => onResize()).observe(blocklyArea);
    }
    onResize();

    defineBlocksAndGenerators();
    registerFunctionBlockWatcher();

    // FIX: під час applyCodeToBlocks() workspace.clear() + domToWorkspace()
    // спричиняють ПРОМІЖНІ change-події (у т.ч. на ПОРОЖНІЙ робочій
    // області, до того як нові блоки встигли завантажитись). Якщо їм
    // дозволити викликати refreshCode() автоматично, це псує позицію
    // курсора в textarea (курсор "стрибав" всередину тимчасового
    // "# add blocks"), і символи, набрані одразу після Enter, потрапляли
    // не в те місце — виглядало як мимовільний "саморух" тексту.
    // suppressAutoRefresh вимикає ці проміжні виклики; фінальний
    // refreshCode() викликається один раз, явно, у applyCodeToBlocks().
    workspace.addChangeListener((e) => { if (!e.isUiEvent && !suppressAutoRefresh) refreshCode(); });
    workspace.addChangeListener(debounce(autoSaveWorkspace, 500));

    restoreAutoSavedWorkspace().then(refreshCode);
}

// ================= XML HELPER (FIX) =================
// БАГ: у цій версії Blockly НЕМАЄ методу Blockly.Xml.textToDom (він
// перенесений у Blockly.utils.xml.textToDom). Через це раніше ламались
// Example/Save/Load/автозбереження/синхронізація код→блоки — усі кидали
// "TypeError: Blockly.Xml.textToDom is not a function". Це підтверджено
// прямим тестом у реальному браузері.
function xmlTextToDom(text) {
    if (Blockly.utils && Blockly.utils.xml && typeof Blockly.utils.xml.textToDom === 'function') return Blockly.utils.xml.textToDom(text);
    if (Blockly.Xml && typeof Blockly.Xml.textToDom === 'function') return Blockly.Xml.textToDom(text);
    return new DOMParser().parseFromString(text, 'text/xml').documentElement;
}

// ================= AUTOSAVE (крашрекавері у фоні) =================
const AUTOSAVE_KEY = 'uPy.autosave.xml';

// Повний текст проєкту (блоки + теорія + плата + додаткові частини): так само, як у «Save .xml».
// Єдине джерело для «Мої проєкти» (js/my-projects.js) і для відбитків «збережено у файл».
function buildProjectXmlText() {
    const dom = Blockly.Xml.workspaceToDom(workspace);
    if (typeof window.augmentProjectDom === 'function') window.augmentProjectDom(dom);
    if (typeof addBoardToDom === 'function') addBoardToDom(dom);
    UpyHooks.emit('projectSave', dom);
    return Blockly.Xml.domToText(dom);
}

function autoSaveWorkspace() {
    // Є сховище «Мої проєкти» (IndexedDB) — пишемо в активний проєкт; localStorage лишається запасним варіантом
    const UP = window.UpyProjects;
    if (UP && typeof UP.mode === 'function' && UP.mode() !== 'unavailable') { UP.autosave(); return; }
    try {
        const dom = Blockly.Xml.workspaceToDom(workspace);
        // Теорія і назва уроку (js/lesson-panel.js) — так само, як у «Save .xml»,
        // щоб після збою браузера вони теж відновлювалися.
        if (typeof window.augmentProjectDom === 'function') window.augmentProjectDom(dom);
        UpyHooks.emit('projectSave', dom);
        localStorage.setItem(AUTOSAVE_KEY, Blockly.Xml.domToText(dom));
    } catch (e) { console.warn('Auto-save failed:', e); }
}
// Відкладене автозбереження для змін, які не є змінами блоків (наприклад, теорія).
let autosaveTimer = null;
window.scheduleAutosave = function () {
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(autoSaveWorkspace, 500);
};
async function restoreAutoSavedWorkspace() {
    const UP = window.UpyProjects;
    let fromProjects = false;
    try {
        let xml = null;
        // «Мої проєкти»: відновлюємо активний проєкт; якщо сховище недоступне — старе автозбереження
        if (UP && typeof UP.init === 'function') {
            await UP.init();
            if (UP.mode() === 'ready') { xml = await UP.loadActiveXml(); fromProjects = true; }
        }
        if (!fromProjects) xml = localStorage.getItem(AUTOSAVE_KEY);
        if (!xml) return;
        // Вимога #7: якщо збережений проєкт містить блоки якогось модуля
        // (Turtle/Tkinter/Pico), спершу вмикаємо цей модуль — інакше
        // Blockly не знайде визначення типу блоку.
        if (window.ensureModulesForXmlText) await window.ensureModulesForXmlText(xml);
        // Модулі, що вже позначені як увімкнені, вантажать свої скрипти асинхронно: чекаємо, інакше блоки ще не зареєстровані
        if (window.UPY_SCRIPT_PROMISES) await Promise.allSettled(Object.values(window.UPY_SCRIPT_PROMISES));
        suppressFunctionFieldSync = true; // FIX: див. коментар біля registerFunctionBlockWatcher() у blocks-turtle.js
        try {
            // Збережений проєкт — джерело істини: усе, що з'явилось на полотні раніше (наприклад, браузер сам відновив текст у полі коду
            // і він розібрався в блоки), прибираємо, інакше програма задвоюється при кожному відкритті сторінки
            workspace.clear();
            Blockly.Xml.domToWorkspace(xmlTextToDom(xml), workspace);
        applyProjectExtrasFromXml(xml);
        } finally {
            suppressFunctionFieldSync = false;
        }
        if (window.__syncFunctionFields) window.__syncFunctionFields();
        // Відновлюємо урок і теорію, але панель не відкриваємо: вчитель її не просив.
        if (typeof window.restoreLessonState === 'function') window.restoreLessonState(xml);
        if (fromProjects) await UP.rebaseAfterLoad();
    } catch (e) { console.warn('Auto-restore failed:', e); }
    finally { if (UP && typeof UP.endRestore === 'function') UP.endRestore(); }
}
function workspaceHasBlocks() {
    return workspace && workspace.getAllBlocks(false).length > 0;
}

// ================= REFRESH CODE (Blocks → Python) =================
function refreshCode() {
    if (!window.__workspaceToPython) return;
    try {
        const code = window.__workspaceToPython(workspace) || '';
        const codeEl = document.getElementById('code');
        const isFocused = document.activeElement === codeEl;
        const selStart = codeEl.selectionStart;
        const selEnd = codeEl.selectionEnd;
        codeEl.value = code || "# add blocks";
        // FIX: якщо textarea в фокусі (людина щойно друкувала), зберігаємо
        // позицію курсора — інакше після кожного оновлення .value курсор
        // стрибав на початок, і продовжувати друкувати було незручно.
        if (isFocused) {
            const pos = Math.min(selStart, codeEl.value.length);
            const pos2 = Math.min(selEnd, codeEl.value.length);
            codeEl.setSelectionRange(pos, pos2);
        }
        lastSyncedCode = codeEl.value;
        syncHighlightOverlay();
    } catch (e) {
        document.getElementById('code').value = "# " + t('gen_error_comment') + " " + e;
        console.error(e);
        syncHighlightOverlay();
    }
}

