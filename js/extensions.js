// =====================================================================
// extensions.js — система "модулів" (Turtle / Tkinter / Raspberry Pi
// Pico / ...) + кнопка "➕" для їх увімкнення.
// =====================================================================
// ІДЕЯ: середовище стартує з "голим" Python (Start/Output/Variables/
// Arrays/Loops/Logic/Math/Functions — завжди доступні, жодних модулів).
// Категорії Movement/Pen/Shapes (Turtle) і, за наявності, Tkinter/Pico —
// з'являються лише коли відповідний МОДУЛЬ увімкнено: вручну через "➕",
// або АВТОМАТИЧНО, якщо у завантаженому .xml/коді знайдено блоки цього
// модуля (щоб відкритий раніше збережений проєкт одразу показував
// потрібні категорії, без ручного вмикання).
//
// Модуль — об'єкт-дескриптор у window.UPY_MODULES[id]:
//   {
//     core: true|false,        // true = блоки вже визначені в app.js
//                               // (Turtle); false = потрібно довантажити
//                               // js/extensions/<id>.js (Tkinter/Pico)
//     colour: '#3b82f6',       // колір, який отримують "import"-блоки
//                               // цього модуля в категорії Start
//     categoryIds: [...],      // id вже існуючих у toolbox категорій
//                               // (data-cat-id), які показувати/ховати
//                               // разом з модулем (напр. Turtle:
//                               // movement/pen/shapes)
//     categoryXml: '<category>...' // НОВА категорія, якої немає в
//                               // статичному toolbox — додається/
//                               // прибирається цілком (Tkinter/Pico)
//     startBlocksXml: '<block .../><block .../>', // блоки, що зʼявляються
//                               // у категорії "Start" разом з модулем
//                               // (import_X, і "конструктори" на кшталт
//                               // create_turtle)
//     panel: { mount(container) } // опційно: адаптує вікно виконання
//                               // (3-я панель) під модуль, напр. Pico —
//                               // показує плату замість полотна
//   }
//
// ЯК ДОДАТИ ВЛАСНЕ РОЗШИРЕННЯ (новий модуль):
//   1. Створіть файл js/extensions/мій_модуль.js за зразком
//      js/extensions/pico.js (найпростіший) або tkinter.js (складніший).
//   2. У ньому викличте registerExtension(id, initFn) — initFn отримує
//      { PY, valueToCode, statementToCode, toIdentifier, indentBlock, t }
//      і повертає ОБ'ЄКТ-ДЕСКРИПТОР, як описано вище.
//   3. Додайте один запис у MODULE_CATALOG нижче: id, name/nameEn,
//      description/descriptionEn, script (шлях до файлу), detect
//      (функція, що за типом блоку визначає "цей блок — з мого модуля").

// Взаємовиключні MCU-плати: одна вибрана одночасно
const MCU_MODULES = ['pico', 'esp32', 'esp8266', 'esp01', 'microbit'];
// Поточна MCU-плата (вибрана плитка) або null — для розпізнавачів, що мають працювати лише під свою плату
window.UPY_CURRENT_MCU = () => MCU_MODULES.find(id => window.UPY_EXTENSIONS_ENABLED && window.UPY_EXTENSIONS_ENABLED[id]) || null;

// Імпорт модуля → бібліотека каталогу (для автоматичного вмикання при вставці коду)
const IMPORT_LIBRARY_MAP = { ssd1306: 'ssd1306', dht: 'dht', hcsr04: 'hcsr04', servo: 'servo', neopixel: 'neopixel', machine_i2c_lcd: 'lcd1602', lcd_api: 'lcd1602', webserver: 'webserver', onewire: 'ds18b20', ds18x20: 'ds18b20' };
// Python-модуль → id бібліотеки каталогу: з IMPORT_LIBRARY_MAP + з імен файлів каталогу
// (stepper, bmp280, pca9685, st7789py, umqtt.simple, waveshareMD …). Будується один раз.
let _importModuleMap = null;
function importModuleMap() {
    if (_importModuleMap) return _importModuleMap;
    const map = Object.assign({}, IMPORT_LIBRARY_MAP);
    const cat = window.PicoLibraryCatalog && window.PicoLibraryCatalog.LIBRARY_CATALOG;
    if (cat) {
        cat.forEach(c => c.libs.forEach(lib => {
            map[lib.id] = map[lib.id] || lib.id;
            if (lib.filename && !lib.builtin) { const mod = lib.filename.replace(/\.py$/, '').replace(/\//g, '.'); map[mod] = map[mod] || lib.id; }
        }));
        _importModuleMap = map;
    }
    return map;
}
// Бібліотеки, потрібні коду: ОРІЄНТИР — рядки import / from … import у Python-коді (а також I2C-виклики machine)
function librariesFromImports(code) {
    const ids = new Set();
    const text = String(code || '');
    const MAP = importModuleMap();
    for (const m of text.matchAll(/^\s*import\s+([\w., ]+)/gm)) {
        m[1].split(',').forEach(n => {
            const k = n.trim().split(/\s+as\s+/)[0];
            if (MAP[k]) ids.add(MAP[k]);
        });
    }
    for (const m of text.matchAll(/^\s*from\s+([\w.]+)\s+import\s+([\w ,]+)/gm)) {
        if (m[1] === 'machine' && /I2C/.test(m[2])) ids.add('i2c');
        if (MAP[m[1]]) ids.add(MAP[m[1]]);
    }
    // import machine + machine.I2C(...) / SoftI2C(...) — окремого імпорту I2C немає
    if (/\b(?:machine\.)?(?:Soft)?I2C\s*\(/.test(text)) ids.add('i2c');
    return Array.from(ids);
}
// Стандарт — Raspberry Pi Pico, якщо плата ще не вибрана; бібліотеки — лише ті, що підтримують вибрану плату
// Спливаюче повідомлення (зникає самостійно), щоб користувач звернув увагу на код
const BOARD_LABELS = { pico: 'Raspberry Pi Pico', esp32: 'ESP32', esp8266: 'ESP8266 (NodeMCU)', esp01: 'ESP-01', microbit: 'BBC micro:bit' };
function showCodeToast(message) {
    const old = document.getElementById('codeToast');
    if (old) old.remove();
    const toast = document.createElement('div');
    toast.id = 'codeToast';
    toast.className = 'code-toast';
    toast.setAttribute('role', 'alert');
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 8000);
}
window.ensureLibrariesForCode = async function ensureLibrariesForCode(code) {
    let wanted = librariesFromImports(code);
    if (wanted.length === 0) return;
    let board = MCU_MODULES.find(id => window.UPY_EXTENSIONS_ENABLED[id]);
    if (!board) { if (window.enableModule) await window.enableModule('pico'); board = 'pico'; }
    if (typeof window.selectLibrariesForCode !== 'function') return;
    // Бібліотеки, яких немає для вибраної плати: повідомляємо, а не мовчимо
    const boardsOf = id => (typeof window.libraryBoards === 'function' ? window.libraryBoards(id) : []);
    // micro:bit: music, radio тощо вшиті в його MicroPython — для них бібліотек немає, мовчки пропускаємо
    // (neopixel тут — окрема бібліотека mb_neopixel зі своїми блоками)
    if (board === 'microbit') wanted = wanted.map(id => (id === 'neopixel' ? 'mb_neopixel' : id)).filter(id => boardsOf(id).indexOf('microbit') !== -1);
    if (wanted.length === 0) return;
    const unsupported = wanted.filter(id => boardsOf(id).length > 0 && boardsOf(id).indexOf(board) === -1);
    await window.selectLibrariesForCode(wanted, board);
    if (unsupported.length) {
        showCodeToast(tf('lib_unsupported_for_board', {
            lib: unsupported.join(', '),
            board: BOARD_LABELS[board] || board,
        }));
    }
};

const MODULE_CATALOG = [
    {
        id: 'turtle',
        nameKey: 'mod_turtle_name',
        descKey: 'mod_turtle_desc',
        icon: 'assets/icons/turtle.svg',
        detect: type => type === 'import_turtle' || type === 'create_turtle' || type === 'set_speed' || type === 'turtle_shape' || (typeof type === 'string' && type.indexOf('t_') === 0)
    },
    {
        id: 'tkinter',
        nameKey: 'mod_tkinter_name',
        descKey: 'mod_tkinter_desc',
        icon: 'assets/icons/tkinter.svg',
        script: 'js/extensions/tkinter.js',
        detect: type => typeof type === 'string' && (type.indexOf('tk_') === 0 || type === 'import_tkinter' || type === 'import_tkinter_messagebox')
    },
    {
        id: 'pico',
        name: 'Raspberry Pi Pico',
        nameEn: 'Raspberry Pi Pico',
        descKey: 'mod_pico_desc',
        icon: 'assets/icons/board_rpi_pico.svg', iconWide: true,
        script: 'js/extensions/pico.js',
        detect: type => typeof type === 'string' && (type.indexOf('pico_') === 0 || type === 'import_machine' || type === 'import_time')
    },
    {
        id: 'esp32',
        name: 'ESP32',
        nameEn: 'ESP32',
        descKey: 'mod_esp32_desc',
        icon: 'assets/icons/board_esp32.svg', iconWide: true,
        script: 'js/extensions/esp32.js',
        detect: type => typeof type === 'string' && type.indexOf('esp32_') === 0
    },
    {
        id: 'esp8266',
        name: 'ESP8266 (NodeMCU)',
        nameEn: 'ESP8266 (NodeMCU)',
        descKey: 'mod_esp8266_desc',
        icon: 'assets/icons/board_esp8266.svg', iconWide: true,
        script: 'js/extensions/esp8266.js',
        devBadge: true,
        detect: type => typeof type === 'string' && type.indexOf('esp8266_') === 0
    },
    {
        id: 'esp01',
        name: 'ESP-01',
        nameEn: 'ESP-01',
        descKey: 'mod_esp01_desc',
        icon: 'assets/icons/board_esp01s.svg', iconWide: true,
        script: 'js/extensions/esp01.js',
        devBadge: true,
        detect: type => typeof type === 'string' && type.indexOf('esp01_') === 0
    },
    {
        id: 'microbit',
        name: 'BBC micro:bit',
        nameEn: 'BBC micro:bit',
        descKey: 'mod_microbit_desc',
        icon: 'assets/icons/board_microbit.svg', iconWide: true,
        script: 'js/extensions/microbit.js',
        devBadge: true,
        detect: type => typeof type === 'string' && type.indexOf('microbit_') === 0
    },
    // ← сюди додавайте нові модулі
    {
        id: 'pico_motor',
        nameKey: 'mod_motor_name',
        descKey: 'mod_motor_desc',
        icon: 'assets/icons/mcu.svg',
        script: 'js/extensions/pico-motor.js',
        requires: 'pico',
        libraryId: 'waveshareMD',   // керується з вікна «📚 Бібліотеки для мікроконтролера»
        detect: type => type === 'import_waveshare_md' || (typeof type === 'string' && type.indexOf('motor_') === 0)
    },
];

window.UPY_MODULES = window.UPY_MODULES || {};             // id -> дескриптор (див. вище)
window.UPY_EXTENSIONS_LOADED = window.UPY_EXTENSIONS_LOADED || {}; // id -> true, коли скрипт вже підвантажено
window.UPY_EXTENSIONS_ENABLED = window.UPY_EXTENSIONS_ENABLED || {}; // id -> true, коли модуль увімкнено (категорії видно)
 // спец. обробники виконання (напр. прев'ю вікна Tkinter замість Skulpt)
window.UPY_PANEL_PROVIDERS = window.UPY_PANEL_PROVIDERS || {}; // id -> { mount(container) } — адаптація 3-ї панелі
 // (text, idx, indent, lines) => {xml|xmls, nextIdx}|null
// FIX (round-trip bug): дзеркальний хук для ВИРАЗІВ (parseExpr у
// workspace.js) — раніше розширення могли розпізнавати назад лише цілі
// ІНСТРУКЦІЇ (через UPY_LINE_RECOGNIZERS вище), але не значення
// (напр. entry1.get() усередині print(...)). (exprStr) => xmlString|null

// ↑ дозволяє розширенням (tkinter.js, pico.js, ...) розпізнавати "свої"
// рядки Python (напр. "root = tk.Tk()") у панелі коду й перетворювати їх
// на СПЕЦІАЛЬНІ блоки — замість того, щоб усе падало в загальний
// "set X to [сирий вираз]" (генерична категорія "Змінні"), що раніше
// призводило до конфліктів і навіть до розбитого коду при поверненні
// назад (див. CHANGELOG.md).

// ↑ дозволяє розширенням додати ВЛАСНИЙ розділ у ВЕЛИКЕ модальне вікно
// t('modules_title') (напр. pico.js додає сюди розділ "Бібліотеки для
// мікроконтролера" — видимий лише коли сам модуль Pico увімкнено).
// Кожен запис: { test: () => bool, render: (containerEl) => void }.
// test() перевіряється щоразу, коли модальне вікно (пере)малювується.

const HIDDEN_CATEGORIES = {};   // id -> detached <category> DOM-елемент (поки модуль вимкнено)
const CATEGORY_NEXT_ID = {};    // id -> id категорії, ПЕРЕД якою вона мала стояти (щоб зберегти порядок)

function recordCategoryOrder() {
    const toolboxEl = document.getElementById('toolbox');
    if (!toolboxEl) return;
    Array.from(toolboxEl.children).forEach(cat => {
        const id = cat.getAttribute('data-cat-id');
        if (!id) return;
        const next = cat.nextElementSibling;
        CATEGORY_NEXT_ID[id] = next ? next.getAttribute('data-cat-id') : null;
    });
}

function removeCategoryFromToolbox(catId) {
    const toolboxEl = document.getElementById('toolbox');
    const el = toolboxEl && toolboxEl.querySelector(`category[data-cat-id="${catId}"]`);
    if (el) { HIDDEN_CATEGORIES[catId] = el; el.remove(); }
}

function restoreCategoryToToolbox(catId, freshEl) {
    const toolboxEl = document.getElementById('toolbox');
    if (!toolboxEl) return;
    // якщо категорія вже в toolbox (напр. повторне увімкнення без перезавантаження) — нічого не робимо
    if (toolboxEl.querySelector(`category[data-cat-id="${catId}"]`)) return;
    const el = freshEl || HIDDEN_CATEGORIES[catId];
    if (!el) return;
    const nextId = CATEGORY_NEXT_ID[catId];
    const nextEl = nextId ? toolboxEl.querySelector(`category[data-cat-id="${nextId}"]`) : null;
    if (nextEl) toolboxEl.insertBefore(el, nextEl); else toolboxEl.appendChild(el);
    delete HIDDEN_CATEGORIES[catId];
}

function addStartBlocks(moduleId, xmlString) {
    const toolboxEl = document.getElementById('toolbox');
    const startCat = toolboxEl && toolboxEl.querySelector('category[data-cat-id="start"]');
    if (!startCat || !xmlString) return;
    removeStartBlocks(moduleId); // без дублювання при повторному увімкненні
    const tmp = document.createElement('div');
    tmp.innerHTML = xmlString;
    Array.from(tmp.children).forEach(node => {
        node.setAttribute('data-module', moduleId);
        startCat.appendChild(node);
    });
}
function removeStartBlocks(moduleId) {
    const toolboxEl = document.getElementById('toolbox');
    if (!toolboxEl) return;
    toolboxEl.querySelectorAll(`category[data-cat-id="start"] > [data-module="${moduleId}"]`).forEach(n => n.remove());
}

function updateToolboxNow() {
    const toolboxEl = document.getElementById('toolbox');
    // ПРИМІТКА: `workspace` — це bare-посилання на `let workspace` з app.js.
    // Класичні (не-module) <script>-теги в одному документі ділять один
    // глобальний лексичний простір для let/const, тому це працює, доки
    // виклик відбувається вже ПІСЛЯ виконання app.js (а не в момент
    // завантаження самого extensions.js).
    if (typeof workspace !== 'undefined' && workspace && typeof workspace.updateToolbox === 'function') {
        workspace.updateToolbox(toolboxEl);
    }
}

// Адаптує 3-ю панель (вікно виконання) під активний модуль, що має власний
// panel-provider (напр. Pico показує плату замість порожнього полотна).
// Якщо жоден такий модуль не увімкнено — повертає стандартний вигляд
// (порожня зона для Turtle/Tkinter-прев'ю, які самі малюють себе під час
// "▶ Run").
window.updateActivePanel = function updateActivePanel() {
    // Панель модуля (Pico) — окрема область #picoArea, не вікно черепашки:
    // її можна сховати разом із фото плати, а консоль лишається видимою.
    const area = document.getElementById('picoArea');
    if (!area) return;
    const activeId = Object.keys(window.UPY_PANEL_PROVIDERS)[0];
    if (activeId) {
        window.__activePanelId = activeId;
        area.hidden = false;
        window.UPY_PANEL_PROVIDERS[activeId].mount(area);
    } else if (window.__activePanelId) {
        window.__activePanelId = null;
        area.innerHTML = '';
        area.hidden = true;
    } else {
        area.hidden = true;
    }
    if (typeof window.refreshCanvasWindowVisibility === 'function') window.refreshCanvasWindowVisibility();
};

// Скрипт розширення завантажується один раз: повторні виклики отримують той самий Promise.
// Без цього кожне монтування панелі заново виконувало б файл (і дублювало його секції).
window.UPY_SCRIPT_PROMISES = window.UPY_SCRIPT_PROMISES || {};
function loadExtensionScript(src) {
    if (!window.UPY_SCRIPT_PROMISES[src]) {
        window.UPY_SCRIPT_PROMISES[src] = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = () => resolve();
            s.onerror = () => { delete window.UPY_SCRIPT_PROMISES[src]; reject(new Error(tf('ext_load_failed', { src: src }))); };
            document.head.appendChild(s);
        });
    }
    return window.UPY_SCRIPT_PROMISES[src];
}

// Розширення (js/extensions/tkinter.js, pico.js, ...) викликає це один раз
// при завантаженні свого файлу. initFn(ctx) повертає ОБ'ЄКТ-дескриптор
// модуля (див. коментар зверху файлу).
window.registerExtension = function (id, initFn) {
    window.UPY_EXTENSIONS_LOADED[id] = true;
    const descriptor = initFn({
        PY: window.PY, valueToCode, statementToCode, toIdentifier, indentBlock,
        leaf, leafWithValue, parseExpr, escapeXml,
        registerLineRecognizer: fn => UpyHooks.on('lineRecognizer', fn),
        registerExprRecognizer: fn => UpyHooks.on('exprRecognizer', fn), // FIX: див. коментар про список розпізнавачів виразів вище
        t: (typeof t === 'function' ? t : (k => k))
    });
    window.registerModule(id, descriptor);
};

// Реєстрація дескриптора модуля (використовується і "вбудованими" (core)
// модулями напряму з app.js — напр. Turtle, — і динамічними розширеннями
// через registerExtension вище).
window.registerModule = function (id, descriptor) {
    window.UPY_MODULES[id] = Object.assign({ core: false }, descriptor);
    // якщо модуль вже мав бути увімкнений (збережено раніше, або щойно
    // довантажили скрипт у процесі enableModule) — застосовуємо стан UI
    if (window.UPY_EXTENSIONS_ENABLED[id]) {
        applyModuleUI(id, true);
    }
};

function applyModuleUI(id, enabled) {
    const mod = window.UPY_MODULES[id];
    if (!mod) return;
    if (enabled) {
        (mod.categoryIds || []).forEach(catId => restoreCategoryToToolbox(catId));
        if (mod.categoryXml) {
            const el = document.querySelector(`#toolbox category[data-cat-id="${id}"]`);
            if (!el) {
                // БАГФІКС: якщо цю категорію вже вимикали раніше (і вона
                // лежить відкріпленою в HIDDEN_CATEGORIES), ПОВЕРТАЄМО саме
                // її, а не створюємо нову з нуля — інакше стара DOM-нода
                // "губилась" (ніколи не поверталась і не видалялась),
                // а кожне повторне увімкнення плодило нову копію категорії.
                if (HIDDEN_CATEGORIES[id]) {
                    restoreCategoryToToolbox(id);
                } else {
                    const tmp = document.createElement('div');
                    tmp.innerHTML = mod.categoryXml;
                    const catEl = tmp.firstElementChild;
                    if (catEl) {
                        catEl.setAttribute('data-cat-id', id);
                        catEl.setAttribute('data-extension', id);
                        document.getElementById('toolbox').appendChild(catEl);
                    }
                }
            }
        }
        if (mod.startBlocksXml) addStartBlocks(id, mod.startBlocksXml);
        if (mod.panel) window.UPY_PANEL_PROVIDERS[id] = mod.panel;
    } else {
        (mod.categoryIds || []).forEach(catId => removeCategoryFromToolbox(catId));
        if (mod.categoryXml) removeCategoryFromToolbox(id);
        removeStartBlocks(id);
        delete window.UPY_PANEL_PROVIDERS[id];
    }
    window.UPY_EXTENSIONS_ENABLED[id] = enabled;
    // Кнопка XY видима лише коли підключено модуль Turtle
    if (typeof window.updateAxesButtonVisibility === 'function') window.updateAxesButtonVisibility();
    if (typeof window.updateWifiButtonVisibility === 'function') window.updateWifiButtonVisibility();
    // Вікно черепашки/tkinter — лише коли підключено відповідний модуль
    if (typeof window.refreshCanvasWindowVisibility === 'function') window.refreshCanvasWindowVisibility();
    // Категорії бібліотек МК — лише для активної плати
    if (typeof window.syncLibraryCategories === 'function') window.syncLibraryCategories();
}

const EXT_STORAGE_KEY = 'uPy.enabledExtensions';
function getEnabledExtensionIds() {
    try { return JSON.parse(localStorage.getItem(EXT_STORAGE_KEY) || '[]'); } catch { return []; }
}
function saveEnabledExtensionIds(ids) {
    try { localStorage.setItem(EXT_STORAGE_KEY, JSON.stringify(ids)); } catch { /* ignore */ }
}

// Головна функція для увімкнення/вимкнення модуля. Довантажує скрипт
// розширення за потреби (тільки перший раз), оновлює toolbox, зберігає
// вибір користувача та адаптує 3-ю панель.
window.enableModule = async function enableModule(id, opts) {
    opts = opts || {};
    const cat = MODULE_CATALOG.find(m => m.id === id);
    // Модуль з requires спершу вмикає свою залежність (наприклад, мотори — Pico)
    if (cat && cat.requires && !window.UPY_EXTENSIONS_ENABLED[cat.requires]) {
        await window.enableModule(cat.requires, opts);
    }
    // Мікроконтролери (Pico, ESP32) — один одночасно: увімкнення одного вимикає інший
    if (MCU_MODULES.includes(id)) {
        MCU_MODULES.filter(other => other !== id && window.UPY_EXTENSIONS_ENABLED[other])
            .forEach(other => window.disableModule(other, opts));
    }
    window.UPY_EXTENSIONS_ENABLED[id] = true; // до довантаження — щоб registerModule одразу застосував UI
    if (typeof window.syncLibraryCategories === 'function') window.syncLibraryCategories();
    if (cat && cat.script && !window.UPY_EXTENSIONS_LOADED[id]) {
        await loadExtensionScript(cat.script); // сам файл викличе registerExtension → registerModule → applyModuleUI
        // Секція бібліотек (modalSection) живе в pico.js: платам ESP потрібно дочекатися його завантаження,
        // інакше вікно «Модулі» перемальовується без бібліотек, доки плату не вимкнути й не ввімкнути знову
        if (MCU_MODULES.includes(id)) {
            await loadExtensionScript('js/extensions/pico.js').catch(() => {});
            if (typeof window.syncLibraryCategories === 'function') window.syncLibraryCategories();
        }
    } else if (window.UPY_MODULES[id]) {
        applyModuleUI(id, true);
    }
    updateToolboxNow();
    window.updateActivePanel();
    if (opts.persist !== false) {
        const ids = getEnabledExtensionIds();
        if (!ids.includes(id)) { ids.push(id); saveEnabledExtensionIds(ids); }
    }
    // Зміна MCU-плати після запуску — повторний розбір коду з панелі під нову плату (блоки перефарбовуються)
    if (MCU_MODULES.indexOf(id) !== -1 && window.UPY_STARTUP_DONE && !window.UPY_SUPPRESS_REPARSE && typeof window.reparseCode === 'function') window.reparseCode();
};
window.disableModule = function disableModule(id, opts) {
    opts = opts || {};
    MODULE_CATALOG.filter(c => c.requires === id && window.UPY_EXTENSIONS_ENABLED[c.id])
        .forEach(c => window.disableModule(c.id, opts));
    applyModuleUI(id, false);
    updateToolboxNow();
    window.updateActivePanel();
    if (opts.persist !== false) {
        saveEnabledExtensionIds(getEnabledExtensionIds().filter(x => x !== id));
    }
};

// ===== Вимога #7: автоматичне підключення модулів при завантаженні =====
// Скануємо XML-текст (проєкт .xml, приклад, автозбереження) або текст
// коду Python на предмет типів блоків/патернів, що належать модулю
// (MODULE_CATALOG[].detect), і автоматично вмикаємо знайдені модулі —
// ще ДО того, як блоки завантажаться в робочу область (інакше Blockly не
// знайде визначення типу блоку, якщо модуль ще не підключено).
function extractBlockTypesFromXml(xmlText) {
    const types = new Set();
    const re = /<block[^>]*\stype="([^"]+)"/g;
    let m;
    while ((m = re.exec(xmlText))) types.add(m[1]);
    return types;
}
window.ensureModulesForXmlText = async function ensureModulesForXmlText(xmlText) {
    const types = Array.from(extractBlockTypesFromXml(xmlText || ''));
    // Якщо вже вибрана MCU-плата (взаємовиключні плати), інші MCU не вмикаємо: код ESP-01 не має перемикати на Pico
    const mcuChosen = MCU_MODULES.some(id => window.UPY_EXTENSIONS_ENABLED[id]);
    for (const cat of MODULE_CATALOG) {
        if (window.UPY_EXTENSIONS_ENABLED[cat.id]) continue;
        if (mcuChosen && MCU_MODULES.indexOf(cat.id) !== -1) continue;
        // Запис каталогу без detect (наприклад, модуль без автовизначення) просто пропускаємо
        if (typeof cat.detect === 'function' && types.some(ty => cat.detect(ty))) {
            await window.enableModule(cat.id);
        }
    }
};

// ================= UI: кнопка "➕" і спливаюча панель =================
function currentLang() { return (window.__currentLang === 'en') ? 'en' : 'uk'; }

function buildExtensionsPopover() {
    const overlay = document.createElement('div');
    overlay.id = 'extensionsPopover';
    overlay.className = 'big-modal-overlay';
    overlay.style.display = 'none';

    const box = document.createElement('div');
    box.className = 'big-modal-box';
    overlay.appendChild(box);

    const header = document.createElement('div');
    header.className = 'big-modal-header';
    const title = document.createElement('h3');
    title.textContent = t('modules_title');
    const closeBtn = document.createElement('button');
    closeBtn.className = 'big-modal-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => { overlay.style.display = 'none'; });
    header.appendChild(title);
    header.appendChild(closeBtn);
    box.appendChild(header);

    const body = document.createElement('div');
    body.className = 'big-modal-body';
    box.appendChild(body);

    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.style.display = 'none'; });

    // Зміна мови: заголовок і, якщо вікно відкрите, його вміст перебудовуються
    window.registerI18nRefresh('modules-modal', () => {
        title.textContent = t('modules_title');
        if (overlay.style.display !== 'none') rebuildBody();
    });
    function rebuildBody() {
        body.innerHTML = '';

        const grid = document.createElement('div');
        grid.className = 'tile-grid';
        body.appendChild(grid);

        MODULE_CATALOG.forEach(cat => {
            // Модулі, якими керує бібліотека, у переліку модулів не показуємо
            if (cat.libraryId) return;
            // Плитка модуля з requires видима тільки коли його залежність увімкнена
            if (cat.requires && !window.UPY_EXTENSIONS_ENABLED[cat.requires]) return;
            const tile = document.createElement('label');
            tile.className = 'tile-card';
            if (window.UPY_EXTENSIONS_ENABLED[cat.id]) tile.classList.add('tile-active');

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'tile-checkbox';
            checkbox.checked = !!window.UPY_EXTENSIONS_ENABLED[cat.id];
            checkbox.addEventListener('change', async () => {
                checkbox.disabled = true;
                try {
                    if (checkbox.checked) await window.enableModule(cat.id);
                    else window.disableModule(cat.id);
                } catch (e) {
                    console.error(e);
                    checkbox.checked = false;
                } finally {
                    checkbox.disabled = false;
                    rebuildBody(); // оновлюємо — можуть з'явитись/зникнути додаткові секції (напр. бібліотеки Pico)
                }
            });
            tile.appendChild(checkbox);

            if (cat.icon) {
                const icon = document.createElement('img');
                icon.className = 'tile-icon' + (cat.iconWide ? ' tile-icon-board' : '');
                icon.src = cat.icon;
                icon.width = cat.iconWide ? 84 : 48; icon.height = 48;
                icon.alt = '';
                tile.appendChild(icon);
            }

            const nameEl = document.createElement('div');
            nameEl.className = 'tile-name';
            nameEl.textContent = cat.nameKey ? t(cat.nameKey) : (currentLang() === 'en' ? cat.nameEn : cat.name);
            const descEl = document.createElement('div');
            descEl.className = 'tile-desc';
            descEl.textContent = cat.descKey ? t(cat.descKey) : (currentLang() === 'en' ? cat.descriptionEn : cat.description);
            tile.appendChild(nameEl);
            tile.appendChild(descEl);
            if (cat.devBadge) {
                const badge = document.createElement('span');
                badge.className = 'tile-dev-badge';
                badge.textContent = t('mod_dev_badge');
                tile.appendChild(badge);
            }

            grid.appendChild(tile);
        });

        // Додаткові секції від розширень (напр. "Бібліотеки для
        // мікроконтролера" від pico.js) — показуються лише коли їхня
        // умова виконана (напр. модуль Pico увімкнено).
        UpyHooks.list('modalSection').forEach(section => {
            try {
                if (section.test && !section.test()) return;
                const sectionEl = document.createElement('div');
                sectionEl.className = 'big-modal-extra-section';
                body.appendChild(sectionEl);
                section.render(sectionEl, rebuildBody);
            } catch (e) { console.error('Failed to render an extra section of the modal window:', e); }
        });
    }
    rebuildBody();
    overlay.__rebuildBody = rebuildBody;

    document.body.appendChild(overlay);
    return overlay;
}

function initExtensionsUI() {
    recordCategoryOrder();

    // ВАЖЛИВО (вимога "від початку голий Python без модулів"): категорії,
    // що належать core-модулю (напр. Turtle: Movement/Pen/Shapes), стоять
    // у статичному toolbox HTML одразу — тут ми їх ховаємо, якщо модуль
    // не був явно увімкнений раніше (localStorage) чи не буде за мить
    // автоматично виявлений у відновленому проєкті (restoreAutoSavedWorkspace
    // в app.js викликає ensureModulesForXmlText і сам покаже потрібне).
    const savedIdsEarly = getEnabledExtensionIds();
    MODULE_CATALOG.forEach(cat => {
        if (savedIdsEarly.includes(cat.id)) return;
        const mod = window.UPY_MODULES[cat.id];
        if (mod && (mod.categoryIds || []).length) {
            mod.categoryIds.forEach(catId => removeCategoryFromToolbox(catId));
        }
    });

    const btn = document.getElementById('extensionsBtn');
    if (!btn) return;
    let popover = buildExtensionsPopover();

    function rebuildPopover() {
        const wasOpen = popover.style.display !== 'none';
        popover.remove();
        popover = buildExtensionsPopover();
        popover.style.display = wasOpen ? 'flex' : 'none';
    }
    // app.js вже призначає власний window.onLanguageChanged (оновлює назви
    // категорій toolbox) — тут ОБГОРТАЄМО його (не перезаписуємо), щоб і
    // модальне вікно t('modules_title') теж перемальовувалось іншою мовою.
    const previousOnLanguageChanged = window.onLanguageChanged;
    window.onLanguageChanged = function (code) {
        if (typeof previousOnLanguageChanged === 'function') previousOnLanguageChanged(code);
        rebuildPopover();
        // Панель плати micro:bit (кнопки, підказки, статус) — перемалювати іншою мовою
        const mbArea = document.getElementById('picoArea');
        if (mbArea && mbArea.querySelector('.pico-panel[data-board="microbit"]') && typeof window.updateActivePanel === 'function') {
            mbArea.innerHTML = '';
            window.updateActivePanel();
        }
    };

    // Модальне вікно — на весь екран по центру (не прив'язане до кнопки),
    // тож просто перемальовуємо його вміст (щоб відображати актуальний
    // стан) і показуємо/ховаємо через flex.
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const opening = popover.style.display === 'none';
        if (opening && popover.__rebuildBody) popover.__rebuildBody();
        popover.style.display = opening ? 'flex' : 'none';
    });
    document.addEventListener('click', (e) => {
        if (popover.style.display !== 'none' && !popover.contains(e.target) && e.target !== btn) {
            popover.style.display = 'none';
        }
    });

    // Автоматично вмикаємо модулі, які користувач вмикав раніше (збережено
    // в localStorage) — щоб не доводилось вмикати щоразу.
    const savedIds = getEnabledExtensionIds();
    const enablePromises = savedIds
        .filter(id => MODULE_CATALOG.some(m => m.id === id))
        .map(id => window.enableModule(id, { persist: false }).catch(err => console.warn('Failed to auto-enable module', id, err)));
    // Прапорці у попапі будувались ДО того, як ці модулі встигли
    // увімкнутись (асинхронно) — перемальовуємо попап, коли всі готові,
    // щоб чекбокси показували правильний стан одразу при першому відкритті.
    if (enablePromises.length) Promise.all(enablePromises).then(rebuildPopover);
    // Страховка: після відновлення всіх збережених модулів синхронізуємо категорії бібліотек і кнопку Wi-Fi
    Promise.all(enablePromises).then(() => {
        if (typeof window.syncLibraryCategories === 'function') window.syncLibraryCategories();
        if (typeof window.updateWifiButtonVisibility === 'function') window.updateWifiButtonVisibility();
    });
}

document.addEventListener('DOMContentLoaded', initExtensionsUI);
