// =====================================================================
// extensions/pico.js — модуль "Raspberry Pi Pico"
// =====================================================================
// Два незалежні шматки функціоналу:
//  1) Блоки GPIO (machine.Pin/ADC, time.sleep) — генерують звичайний
//     MicroPython-код (панель "2) Python Code").
//  2) АДАПТИВНА 3-тя панель: коли цей модуль увімкнено, зона виконання
//     (де зазвичай малює черепашка чи прев'ю Tkinter) показує SVG плати
//     Pico + керування підключенням через Web Serial API — підключення,
//     список файлів на платі, завантаження поточного коду, запуск
//     будь-якого файлу з плати.
//
// ⚠️ ЧЕСНО ПРО ОБМЕЖЕННЯ:
//  - Web Serial API підтримується лише в Chrome/Edge/Opera (не Firefox/
//    Safari) і вимагає "безпечного контексту" (https:// або localhost).
//    При відкритті index.htm напряму з диска (file://) деякі браузери
//    Web Serial теж дозволяють, але це залежить від конкретної збірки —
//    якщо кнопка "🔌 Підключити" не працює, спробуйте через локальний
//    сервер (напр. `python -m http.server`) і відкрийте http://localhost.
//  - Протокол зв'язку — стандартний "raw REPL" MicroPython (Ctrl-A/Ctrl-B/
//    Ctrl-D), той самий, яким користуються відомі інструменти mpremote/
//    ampy/rshell. Це не хак і не обхід чогось — офіційно документований
//    протокол самого MicroPython.

registerExtension('pico', function (ctx) {
    if (window.MachineImport) window.MachineImport.define({ prefix: 'pico', colour: '#be185d', ctx,
        enabled: () => !!(window.UPY_EXTENSIONS_ENABLED && window.UPY_EXTENSIONS_ENABLED.pico),
        defaults: { pin: 25, scl: 1, sda: 0 } });
    // Зображення плат — окремі файли (assets/boards/*.svg), не вбудований код
    const PICO_BOARD = { id: 'pico', img: 'assets/boards/rpi_pico.svg', name: 'Raspberry Pi Pico', flash: true };

    const PY = ctx.PY;
    const valueToCode = ctx.valueToCode;
    const toIdentifier = ctx.toIdentifier;
    const escapeXml = ctx.escapeXml;
    const COLOUR = '#c2185b';

    // Реальний код бібліотек (ssd1306.py, umqtt/simple.py, umqtt/robust.py)
    // з папки /libraries проєкту — вантажиться як окремий JS-файл (той
    // самий трюк, що й для SVG плати вище, бо fetch() локальних файлів
    // блокується під file://). Функції нижче, яким потрібні ці дані
    // (модальне вікно бібліотек, синхронізація на плату), самі чекають
    // завантаження через ensurePicoLibrariesBundleLoaded().
    let picoLibrariesBundlePromise = null;
    function ensurePicoLibrariesBundleLoaded() {
        if (window.UPY_PICO_BUNDLED_LIBRARIES) return Promise.resolve();
        if (!picoLibrariesBundlePromise) picoLibrariesBundlePromise = loadExtensionScript('js/extensions/pico_libraries.js');
        return picoLibrariesBundlePromise;
    }
    ensurePicoLibrariesBundleLoaded();

    function ident(block, field, fallback) { return toIdentifier(block.getFieldValue(field), fallback); }

    // =====================================================================
    // Каталог бібліотек MicroPython для Raspberry Pi Pico
    // =====================================================================
    // builtin:true — модуль вже вшитий у стандартну прошивку MicroPython
    // для RP2040/Pico (перевірено: neopixel, dht, onewire, ds18x20,
    // asyncio, urequests, aioble) — жодного файлу копіювати не треба.
    // builtin:false — потрібен окремий .py-файл на платі; filename — шлях,
    // за яким бібліотека має лежати на пристрої (деякі, як umqtt, — у
    // підпапці).
    const LIBRARY_CATALOG = window.PicoLibraryCatalog.LIBRARY_CATALOG;
    const LIBRARY_BY_ID = {};
    LIBRARY_CATALOG.forEach(cat => cat.libs.forEach(lib => { LIBRARY_BY_ID[lib.id] = lib; }));

    // Вибір бібліотек окремо для кожної плати: uPy.<плата>.selectedLibs.
    // Для Pico ключ збігається зі старим (uPy.pico.selectedLibs), тож збережений вибір не губиться.
    const BOARD_NAMES = { pico: 'Raspberry Pi Pico', esp32: 'ESP32', esp8266: 'ESP8266 (NodeMCU)', esp01: 'ESP-01', microbit: 'BBC micro:bit' };
    function activeBoard() {
    const en = window.UPY_EXTENSIONS_ENABLED || {};
    if (en.microbit) return 'microbit';
    if (en.esp01) return 'esp01';
    if (en.esp8266) return 'esp8266';
    if (en.esp32) return 'esp32';
    return 'pico';
}
    function libBoards(lib) { return lib.boards || ['pico']; }
    function selectedKeyFor(board) { return 'uPy.' + board + '.selectedLibs'; }
    const LIB_SOURCE_KEY_PREFIX = 'uPy.pico.libSource.';

    // =====================================================================
    // РЕАЛЬНІ БЛОКИ КОМАНД для 6 бібліотек мікроконтролера (вимога:
    // "кожна бібліотека при виборі має активувати відображення відповідної
    // групи команд — команди створи так само, як і інші в проєкті").
    // =====================================================================
    // Кожен запис LIB_MODULES[id] — дескриптор У ТОМУ Ж ФОРМАТІ, що й
    // дескриптор "модуля" в extensions.js (colour/categoryXml/
    // startBlocksXml) — тому категорії/Start-блоки цих бібліотек
    // показуються/ховаються ЧЕРЕЗ ТІ САМІ функції (addStartBlocks,
    // restoreCategoryToToolbox, removeCategoryFromToolbox), що й основні
    // модулі (Turtle/Tkinter/Pico) — жодної окремої підсистеми.
    const LIB_MODULES = {};
    window.UPY_LIB_MODULES = LIB_MODULES;   // сюди ж реєструються бібліотеки micro:bit (js/extensions/microbit.js)
    if (typeof window.MicrobitLibModules === 'function') window.MicrobitLibModules(LIB_MODULES);

        function libDeps() { return { PY, valueToCode, escapeXml, ident, LIB_MODULES }; }
        function defineLibraryBlocks() { return window.PicoLibBlocks.defineLibraryBlocks(libDeps()); }
    defineLibraryBlocks();
    
    UpyHooks.on('blockRedefiner', defineLibraryBlocks);

    // Показує/ховає категорію та Start-блок конкретної бібліотеки — той
    // самий механізм (ті самі функції з extensions.js), що й для основних
    // модулів (Turtle/Tkinter/Pico), просто застосований до бібліотеки.
        function toggleLibraryBlocks(libId, enabled) { return window.PicoLibBlocks.toggleLibraryBlocks(libId, enabled, libDeps()); }

    // Приводить категорії бібліотек у тулбоксі до поточного стану: показано лише ті,
    // що обрані для АКТИВНОЇ плати і сумісні з нею. Викликається після кожної зміни модуля
    // (вмикання/вимикання Pico чи ESP32), тож категорії раніше обраної плати зникають одразу.
    // Бібліотека LCD (плитка lcd1602, для обох плат): категорія LCD з'являється лише коли бібліотеку вибрано
    if (window.MachineImport) LIB_MODULES['lcd1602'] = { categoryXml: window.MachineImport.lcdCategoryXml(), startBlocksXml: '' };

    // Бібліотека ssd1306 (OLED): категорія з'являється лише коли бібліотеку вибрано (блоки в machine-import.js)
    if (window.MachineImport) LIB_MODULES['ssd1306'] = { categoryXml: window.MachineImport.oledCategoryXml(), startBlocksXml: '' };
    // Бібліотека I2C: спільні команди шини (пристрої OLED і LCD вмикають її автоматично)
    LIB_MODULES['i2c'] = { startBlocksXml: '', categoryXml: '<category name="I2C" colour="#64748b">' +
        '<block type="py_i2c"></block>' +
        '<block type="py_method_call"><field name="OBJ">i2c</field><field name="METHOD">scan</field><field name="ARGS"></field></block>' +
        '<block type="py_method_call"><field name="OBJ">i2c</field><field name="METHOD">writeto</field><field name="ARGS">0x3C, b"\\x00"</field></block>' +
        '<block type="py_callv"><field name="FUNC">i2c.readfrom</field></block>' +
        '</category>' };


    // Wi-Fi (веб-сервер): категорія і кнопка HTML — за галочкою плитки в бібліотеках (обидві плати)
    if (window.WifiBlocks) LIB_MODULES['webserver'] = { categoryXml: window.WifiBlocks.categoryXml(), startBlocksXml: '' };

    // Стан Wi-Fi: плата увімкнена І бібліотеку webserver вибрано. Викликається з updateWifiButtonVisibility,
    // тож кнопка HTML не залежить від того, в якому порядку завантажились модулі.
    window.refreshWifiState = function refreshWifiState() {
        const mcuOn = !!(window.UPY_EXTENSIONS_ENABLED.pico || window.UPY_EXTENSIONS_ENABLED.esp32 || window.UPY_EXTENSIONS_ENABLED.esp8266 || window.UPY_EXTENSIONS_ENABLED.esp01);
        const selected = new Set(getSelectedLibraryIds());
        window.UPY_WIFI_ON = mcuOn && selected.has('webserver');
    };

    window.syncLibraryCategories = function syncLibraryCategories() {
        const mcuOn = !!(window.UPY_EXTENSIONS_ENABLED.pico || window.UPY_EXTENSIONS_ENABLED.esp32 || window.UPY_EXTENSIONS_ENABLED.esp8266 || window.UPY_EXTENSIONS_ENABLED.esp01 || window.UPY_EXTENSIONS_ENABLED.microbit);
        const board = activeBoard();
        const selected = new Set(getSelectedLibraryIds());
        window.refreshWifiState();
        if (typeof window.updateWifiButtonVisibility === 'function') window.updateWifiButtonVisibility();
        LIBRARY_CATALOG.forEach(cat => cat.libs.forEach(lib => {
            if (!lib.hasBlocks) return;
            const want = mcuOn && selected.has(lib.id) && libBoards(lib).includes(board);
            const has = !!document.querySelector(`#toolbox category[data-cat-id="${lib.id}"]`);
            if (want !== has) toggleLibraryBlocks(lib.id, want);
        }));
    };

    function getSelectedLibraryIds() {
        let ids;
        try { ids = JSON.parse(localStorage.getItem(selectedKeyFor(activeBoard())) || '[]'); } catch (e) { return []; }
        if (!Array.isArray(ids)) return [];
        // Бібліотеки з модулем (waveshareMD) керуються станом модуля, а не цим списком. Старі версії
        // могли залишити їх тут — тоді вони вічно копіювалися на плату. Такі id ігноруємо.
        return ids.filter(id => !(LIBRARY_BY_ID[id] && LIBRARY_BY_ID[id].moduleId));
    }
    // Бібліотеки з модулем потрібні на платі лише якщо програма реально їх імпортує
    function moduleLibsUsedInCode(code) {
        return LIBRARY_CATALOG.flatMap(c => c.libs)
            .filter(lib => lib.moduleId && libBoards(lib).includes(activeBoard()))
            .filter(lib => new RegExp('^\\s*(import|from)\\s+' + String(lib.filename || lib.name).replace(/\.py$/, '') + '\\b', 'm').test(code))
            .map(lib => lib.id);
    }
    // Стан плитки бібліотеки. Для бібліотеки з модулем (напр. мотори waveshareMD) єдине джерело —
    // модуль: інакше «вибрано» і «модуль увімкнено» розходяться, і галочку неможливо зняти.
    function libIsOn(lib, selected) {
        return lib.moduleId ? !!window.UPY_EXTENSIONS_ENABLED[lib.moduleId] : selected.has(lib.id);
    }
    // Повертає Promise (для бібліотек з модулем — після вмикання/вимикання модуля)
    function setLibrarySelected(id, selected) {
        const lib = LIBRARY_CATALOG.flatMap(c => c.libs).find(l => l.id === id);
        if (lib && lib.moduleId) {
            if (!window.enableModule || !window.disableModule) return Promise.resolve();
            return Promise.resolve(selected ? window.enableModule(lib.moduleId) : window.disableModule(lib.moduleId));
        }
        const ids = new Set(getSelectedLibraryIds());
        if (selected) ids.add(id); else ids.delete(id);
        localStorage.setItem(selectedKeyFor(activeBoard()), JSON.stringify(Array.from(ids)));
        toggleLibraryBlocks(id, selected); // вимога: вибір бібліотеки одразу показує/ховає її команди
        // Кнопка «HTML» залежить від вибору бібліотеки webserver: оновлюємо її одразу, а не лише при зміні модуля
        if (id === 'webserver' && typeof window.updateWifiButtonVisibility === 'function') window.updateWifiButtonVisibility();
        return Promise.resolve();
    }
    function getCachedLibrarySource(id) {
        // Пріоритет 1: реальний код із папки /libraries проєкту (вбудований
        // у pico_libraries.js) — саме про це просив користувач: "щоб мій
        // продукт брав бібліотеки зі своєї теки, а не з інтернету/localStorage".
        const bundled = window.UPY_PICO_BUNDLED_LIBRARIES && window.UPY_PICO_BUNDLED_LIBRARIES[id];
        if (bundled) return bundled;
        // Пріоритет 2: те, що користувач сам імпортував (.py без офіційного
        // канонічного джерела — див. /libraries/README.md).
        return localStorage.getItem(LIB_SOURCE_KEY_PREFIX + id);
    }
    function setCachedLibrarySource(id, source) {
        try { localStorage.setItem(LIB_SOURCE_KEY_PREFIX + id, source); return true; }
        catch (e) { console.warn('Failed to cache the library (localStorage may be full):', e); return false; }
    }
    function clearCachedLibrarySource(id) { localStorage.removeItem(LIB_SOURCE_KEY_PREFIX + id); }

    // Рендер секції "Бібліотеки для мікроконтролера" у СПІЛЬНОМУ великому
    // модальному вікні "Модулі" (extensions.js) — а не у власному вікні:
    // ця секція з'являється лише коли модуль Raspberry Pi Pico увімкнено
    // (умова задається при реєстрації нижче). Асинхронна — чекає, поки
    // довантажиться реальний код бібліотек із /libraries.
    async function renderLibrarySection(sectionEl, rebuildParent) {
        await ensurePicoLibrariesBundleLoaded();
        const selected = new Set(getSelectedLibraryIds());
        sectionEl.innerHTML = '<div class="ext-name pico-libraries-header">' + tf('libs_section_title', { board: BOARD_NAMES[activeBoard()] }) + '</div>';

        const grid = document.createElement('div');
        grid.className = 'tile-grid';
        sectionEl.appendChild(grid);

        LIBRARY_CATALOG.forEach(cat => {
            // Наразі показуємо лише бібліотеки, до яких реально
            // генеруються блоки команд (hasBlocks) — решта (urequests,
            // umqtt, aioble, sdcard тощо) поки не мають власної категорії
            // блоків, тож не показуємо їх тут, щоб не плутати.
            const libsWithBlocks = cat.libs.filter(lib => lib.hasBlocks && libBoards(lib).includes(activeBoard()));
            if (!libsWithBlocks.length) return;

            libsWithBlocks.forEach(lib => {
                const tile = document.createElement('label');
                tile.className = 'tile-card';
                const isOn = libIsOn(lib, selected);
                if (isOn) tile.classList.add('tile-active');

                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.className = 'tile-checkbox';
                // Вимога: бібліотеки НЕАКТИВНІ за замовчуванням — навіть
                // вбудовані (raw "builtin" впливає лише на бейдж/копіювання
                // файлу, а не на те, чи показані команди бібліотеки).
                checkbox.checked = isOn;
                checkbox.addEventListener('change', () => {
                    setLibrarySelected(lib.id, checkbox.checked).then(() => { if (rebuildParent) rebuildParent(); });
                });
                tile.appendChild(checkbox);

                const icon = document.createElement('img');
                icon.className = 'tile-icon';
                icon.src = lib.icon || cat.icon;
                icon.width = 48; icon.height = 48;
                icon.alt = '';
                tile.appendChild(icon);

                const title = document.createElement('div');
                title.className = 'tile-name';
                title.textContent = lib.nameKey ? t(lib.nameKey) : lib.name;
                tile.appendChild(title);

                const desc = document.createElement('div');
                desc.className = 'tile-desc';
                desc.textContent = lib.descKey ? t(lib.descKey) : lib.desc;
                tile.appendChild(desc);

                const badge = document.createElement('span');
                if (lib.builtin) {
                    badge.className = 'tile-badge builtin';
                    badge.textContent = t('lib_badge_builtin');
                } else if (lib.bundled) {
                    badge.className = 'tile-badge bundled';
                    badge.textContent = t('lib_badge_bundled');
                } else if (getCachedLibrarySource(lib.id)) {
                    badge.className = 'tile-badge ready';
                    badge.textContent = t('lib_badge_imported');
                } else {
                    badge.className = 'tile-badge missing';
                    badge.textContent = t('lib_badge_needs_py');
                }
                tile.appendChild(badge);

                // Для bundled/builtin бібліотек код уже реальний і
                // перевірений — кнопка імпорту не потрібна. Показуємо лише
                // для тих, де користувач сам відповідає за джерело коду.
                if (!lib.builtin && !lib.bundled) {
                    const importBtn = document.createElement('button');
                    importBtn.type = 'button';
                    importBtn.textContent = getCachedLibrarySource(lib.id) ? t('lib_btn_replace') : t('lib_btn_import');
                    importBtn.className = 'tile-import-btn';
                    importBtn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.accept = '.py';
                        input.addEventListener('change', () => {
                            const file = input.files[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                                if (setCachedLibrarySource(lib.id, reader.result)) {
                                    setLibrarySelected(lib.id, true);
                                    if (rebuildParent) rebuildParent();
                                }
                            };
                            reader.readAsText(file);
                        });
                        input.click();
                    });
                    tile.appendChild(importBtn);
                }

                grid.appendChild(tile);
            });
        });
    }
    // Одноразово: повторне виконання файлу не має дублювати секцію бібліотек
    if (!window.__picoLibSectionRegistered) {
        window.__picoLibSectionRegistered = true;
        UpyHooks.on('modalSection', {
            // Секція бібліотек — для будь-якої вибраної MCU-плати (Pico, ESP32, ESP8266, ESP-01)
            // micro:bit не користується бібліотеками Pico/ESP (music, radio, neopixel вшито в його MicroPython)
            test: () => !!(window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU()),
            render: renderLibrarySection
        });
    }

    // При перезавантаженні сторінки модуль Pico може бути автоувімкнений
    // (localStorage) — тоді категорії раніше обраних бібліотек теж треба
    // одразу відновити, а не лише при ручному відкритті модального вікна.
    // Для будь-якої вибраної MCU-плати (Pico, ESP32, ESP8266, ESP-01)
    if (window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU()) {
        getSelectedLibraryIds().forEach(id => toggleLibraryBlocks(id, true));
    }

    // Копіює на плату всі ОБРАНІ бібліотеки, для яких є код і яких ЩЕ
    // немає на пристрої (вимога: не копіювати повторно те, що вже є).
    // Вибрані бібліотеки + їхні залежності (requires), без дублів; залежності йдуть першими
    // Вибір бібліотек із коду (import): з залежностями, лише для плати, що їх підтримує
    window.libraryBoards = id => (LIBRARY_BY_ID[id] && LIBRARY_BY_ID[id].boards) || [];
    window.selectLibrariesForCode = async function selectLibrariesForCode(ids, board) {
        const libBoards = id => (LIBRARY_BY_ID[id] && LIBRARY_BY_ID[id].boards) || [];
        const withDeps = withDependencies(ids.filter(id => libBoards(id).includes(board)));
        for (const id of withDeps) {
            if (libBoards(id).includes(board)) await setLibrarySelected(id, true);
        }
    };
    function withDependencies(ids) {
        const out = [];
        const add = id => {
            if (out.includes(id)) return;
            const lib = LIBRARY_BY_ID[id];
            if (!lib) return;
            (lib.requires || []).forEach(add);
            out.push(id);
        };
        ids.forEach(add);
        return out;
    }

    // Бібліотеки, потрібні коду: лише ті, що програма справді імпортує (і їхні залежності) та які підтримує поточна плата
    function libraryIdsForCode(code) {
        const imported = (typeof window.librariesFromImports === 'function' ? window.librariesFromImports(code) : [])
            .filter(id => LIBRARY_BY_ID[id] && libBoards(LIBRARY_BY_ID[id]).includes(activeBoard()));
        return withDependencies(moduleLibsUsedInCode(code).concat(imported));
    }
    // Файли бібліотек для коду, без підключення до плати: micro:bit вкладає їх у .hex
    window.UPY_LIBRARY_FILES = async function (code) {
        await ensurePicoLibrariesBundleLoaded();
        const out = [];
        libraryIdsForCode(String(code || '')).forEach(id => {
            const lib = LIBRARY_BY_ID[id];
            const source = lib && !lib.builtin ? getCachedLibrarySource(id) : null;
            if (source) out.push({ filename: lib.filename, content: source });
        });
        return out;
    };

    async function syncLibrariesToDevice() {
        await ensurePicoLibrariesBundleLoaded();
        const codeEl = document.getElementById('code');
        const code = codeEl ? codeEl.value || '' : '';
        // Орієнтир — ЛИШЕ import у коді: копіюємо бібліотеки, які програма справді імпортує (і їхні залежності),
        // навіть якщо плитку не вибрано; вибрані раніше плитки, яких код не імпортує, на плату не потрапляють.
        const ids = libraryIdsForCode(code);
        for (const id of ids) {
            const lib = LIBRARY_BY_ID[id];
            if (!lib || lib.builtin) continue;
            const source = getCachedLibrarySource(id);
            if (!source) { outf(`${tfb('pico_lib_no_code', { name: lib.name })}`); continue; }
            // Файл на платі оновлюється, якщо його вміст відрізняється від версії в проєкті
            // (інакше плата лишається зі старою бібліотекою, навіть коли проєкт новіший)
            const norm = s => String(s || '').replace(/\r\n/g, '\n').replace(/\s+$/g, '');
            const already = await picoSerial.fileExists(lib.filename);
            if (already) {
                const onBoard = await picoSerial.readFile(lib.filename);
                if (norm(onBoard) === norm(source)) { outf(`${tfb('pico_lib_present', { name: lib.name, file: lib.filename })}`); continue; }
                outf(`${tfb('pico_lib_update', { name: lib.name, file: lib.filename })}`);
            } else {
                outf(`${tfb('pico_lib_copy', { name: lib.name, file: lib.filename })}`);
            }
            await picoSerial.writeFile(lib.filename, source);
            outf(t('pico_done_sp'));
        }
    }

    // ---------- Визначення блоків (обгорнуто у перевикликувану функцію) ----------
    function definePicoCoreBlocks() {
    Blockly.defineBlocksWithJsonArray([
        { type: "import_machine", message0: "import machine", previousStatement: null, nextStatement: null, colour: COLOUR, tooltip: t('blktip_import_machine') },
        { type: "import_time", message0: "import time", previousStatement: null, nextStatement: null, colour: COLOUR, tooltip: t('blktip_import_time') },

        { type: "pico_pin_setup", message0: t('blk_pico_pin_setup'), args0: [
            { type: "field_input", name: "VAR", text: "led" },
            { type: "field_number", name: "PIN", value: 25, min: 0, max: 28, precision: 1 },
            { type: "field_dropdown", name: "MODE", options: [[t('blkopt_pico_out'), "OUT"], [t('blkopt_pico_in'), "IN"]] },
            { type: "field_dropdown", name: "PULL", options: [[t("blkopt_pull_none"), "NONE"], [t("blkopt_pull_up"), "PULL_UP"], [t("blkopt_pull_down"), "PULL_DOWN"]] }
        ], previousStatement: null, nextStatement: null, colour: COLOUR, tooltip: "button = machine.Pin(14, machine.Pin.IN, machine.Pin.PULL_UP)" },
        // pico_pin_value_set / pico_pin_toggle / pico_pin_value_get —
        // визначені нижче ІМПЕРАТИВНО (не тут), з динамічним випадаючим
        // списком замість вільного тексту — той самий клас бага, що й у
        // tkinter.js (значення VAR за замовчуванням не збігалося з іменем
        // реально створеного піна з pico_pin_setup).

        { type: "pico_sleep", message0: t('blk_pico_sleep'), args0: [{ type: "input_value", name: "SECONDS", check: "Number" }], previousStatement: null, nextStatement: null, colour: COLOUR, tooltip: "time.sleep(...)" },

        { type: "pico_adc_read", message0: t('blk_pico_adc_read'), args0: [{ type: "field_number", name: "PIN", value: 26, min: 26, max: 28, precision: 1 }], output: "Number", colour: COLOUR, tooltip: "machine.ADC(machine.Pin(26)).read_u16()" }
    ]);

    // ---------- Генератори Python (1 оператор = 1 блок) ----------
    PY['import_machine'] = () => 'import machine\n';
    PY['import_time'] = () => 'import time\n';

    // БАГФІКС (той самий клас, що й у tkinter.js): "VAR" тут — випадаючий
    // список із реальними іменами пінів, створених блоком pico_pin_setup,
    // а не вільний текст із фіксованим дефолтом "led"/"button", який міг
    // не збігатися з тим, що користувач насправді назвав.
    function makePinDropdown(fallbackName) {
        return new Blockly.FieldDropdown(function () {
            const block = this.getSourceBlock ? this.getSourceBlock() : this.sourceBlock_;
            const ws = block && block.workspace;
            const names = [];
            if (ws && typeof ws.getAllBlocks === 'function') {
                ws.getAllBlocks(false).forEach(b => {
                    if (b.type === 'pico_pin_setup') {
                        const v = b.getFieldValue('VAR');
                        if (v && !names.includes(v)) names.push(v);
                    }
                });
            }
            if (!names.length) return [[fallbackName, fallbackName]];
            return names.map(n => [n, n]);
        });
    }
    Blockly.Blocks['pico_pin_value_set'] = {
        init: function () {
            this.appendDummyInput()
                .appendField(t('blk_pico_pin_prefix')).appendField(makePinDropdown('led'), 'VAR')
                .appendField(t('blk_pico_set_value')).appendField(new Blockly.FieldDropdown([[t('blkopt_pico_high'), "1"], [t('blkopt_pico_low'), "0"]]), 'VALUE');
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour(COLOUR);
            this.setTooltip('led.value(1)');
        }
    };
    Blockly.Blocks['pico_pin_toggle'] = {
        init: function () {
            this.appendDummyInput().appendField(t('blk_pico_pin_prefix')).appendField(makePinDropdown('led'), 'VAR').appendField(t('blk_pico_toggle'));
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour(COLOUR);
            this.setTooltip('led.toggle()');
        }
    };
    Blockly.Blocks['pico_pin_value_get'] = {
        init: function () {
            this.appendDummyInput().appendField(t('blk_pico_value_of_pin')).appendField(makePinDropdown('button'), 'VAR');
            this.setOutput(true, 'Number');
            this.setColour(COLOUR);
            this.setTooltip('button.value()');
        }
    };
    } // кінець definePicoCoreBlocks()
    definePicoCoreBlocks();
    UpyHooks.on('blockRedefiner', definePicoCoreBlocks);

    PY['pico_pin_setup'] = block => {
        const pin = block.getFieldValue('PIN') || 0;
        const mode = block.getFieldValue('MODE') || 'OUT';
        const pull = block.getFieldValue('PULL');
        const pullArg = pull && pull !== 'NONE' ? `, machine.Pin.${pull}` : '';
        return `${ident(block, 'VAR', 'pin1')} = machine.Pin(${pin}, machine.Pin.${mode}${pullArg})\n`;
    };
    PY['pico_pin_value_set'] = block => `${ident(block, 'VAR', 'led')}.value(${block.getFieldValue('VALUE')})\n`;
    PY['pico_pin_toggle'] = block => `${ident(block, 'VAR', 'led')}.toggle()\n`;
    PY['pico_pin_value_get'] = block => [`${ident(block, 'VAR', 'button')}.value()`, 0];
    PY['pico_sleep'] = block => `time.sleep(${valueToCode(block, 'SECONDS', '1')})\n`;
    PY['pico_adc_read'] = block => [`machine.ADC(machine.Pin(${block.getFieldValue('PIN') || 26})).read_u16()`, 0];

    // =====================================================================
    // Web Serial: клієнт "raw REPL" MicroPython
    // =====================================================================
    const PicoSerial = window.PicoSerialLib.PicoSerial;
    const picoSerial = new PicoSerial();

    // ---------- UI: адаптивна панель ("плата замість полотна") ----------
    function panelDeps() { return { PICO_BOARD, picoSerial, syncLibrariesToDevice }; }
    function renderPicoPanel(container, cfg, force) { return window.PicoPanelLib.render(container, cfg, force, panelDeps()); }

    // =====================================================================
    // Розпізнавання Pico-рядків у панелі коду (той самий фікс, що й для
    // tkinter.js — інакше "import machine", "X = machine.Pin(...)",
    // "X.value(...)", "X.toggle()", "time.sleep(...)" падають у загальний
    // "set X to [сирий вираз]" замість правильних спеціальних блоків, що й
    // виглядає як "конфлікт"/"злітання" відображення на скріншоті).
    if (!window.__picoCoreRecognizerRegistered) { window.__picoCoreRecognizerRegistered = true; UpyHooks.on('lineRecognizer', function (text, idx) {
        if (window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU() && window.UPY_CURRENT_MCU() !== 'pico') return null; // інша плата активна — її розпізнавачі
        if (text === 'import machine') return { xml: leaf('import_machine', {}, idx).xml, nextIdx: idx + 1 };
        if (text === 'import time') return { xml: leaf('import_time', {}, idx).xml, nextIdx: idx + 1 };

        let m;
        if ((m = text.match(/^(\w+)\s*=\s*machine\.Pin\(\s*(\d+)\s*,\s*machine\.Pin\.(OUT|IN)(?:\s*,\s*(?:pull\s*=\s*)?machine\.Pin\.(PULL_UP|PULL_DOWN))?\s*\)$/i)))
            return { xml: leaf('pico_pin_setup', { VAR: m[1], PIN: m[2], MODE: m[3].toUpperCase(), PULL: m[4] ? m[4].toUpperCase() : 'NONE' }, idx).xml, nextIdx: idx + 1 };
        if ((m = text.match(/^(\w+)\.value\(\s*(0|1)\s*\)$/)))
            return { xml: leaf('pico_pin_value_set', { VAR: m[1], VALUE: m[2] }, idx).xml, nextIdx: idx + 1 };
        if ((m = text.match(/^(\w+)\.toggle\(\)$/)))
            return { xml: leaf('pico_pin_toggle', { VAR: m[1] }, idx).xml, nextIdx: idx + 1 };
        if ((m = text.match(/^time\.sleep\((.+)\)$/)))
            return { xml: leafWithValue('pico_sleep', {}, { SECONDS: m[1] }, idx).xml, nextIdx: idx + 1 };

        return null;
    }); }

    // FIX (round-trip bug): pico_pin_value_get ("button.value()") і
    // pico_adc_read ("machine.ADC(machine.Pin(N)).read_u16()") — блоки-
    // ЗНАЧЕННЯ; window.UPY_LINE_RECOGNIZERS вище бачить лише ЦІЛІ
    // інструкції, тож вони ніколи не розпізнавались як аргумент іншого
    // виразу (напр. print(button.value())). Реєструємось у
    // window.UPY_EXPR_RECOGNIZERS (parseExpr(), workspace.js).
    if (!window.__picoCoreExprRecognizerRegistered) { window.__picoCoreExprRecognizerRegistered = true; UpyHooks.on('exprRecognizer', function (s) {
        if (window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU() && window.UPY_CURRENT_MCU() !== 'pico') return null; // інша плата активна — її розпізнавачі
        let m;
        if ((m = s.match(/^(\w+)\.value\(\)$/))) return `<block type="pico_pin_value_get"><field name="VAR">${escapeXml(m[1])}</field></block>`;
        if ((m = s.match(/^machine\.ADC\(machine\.Pin\((\d+)\)\)\.read_u16\(\)$/))) return `<block type="pico_adc_read"><field name="PIN">${escapeXml(m[1])}</field></block>`;
        return null;
    }); }

    // Панель монтується щоразу, коли її просить updateActivePanel() — це
    // або відразу після увімкнення модуля, або після "⏹ Reset" (щоб Reset
    // не "стирав" плату з екрана).
    const panelProvider = { mount: c => renderPicoPanel(c) };
    // Та сама панель для іншої плати (ESP32): вибір зображення, назви і кнопки Flash
    window.PicoBoardPanel = { make: cfg => ({ mount: c => renderPicoPanel(c, Object.assign({}, PICO_BOARD, cfg)) }) };
    // Записати файл на підключену плату (використовує HTML-редактор модуля Wi-Fi)
    window.picoUploadFile = async (filename, content) => {
        if (!picoSerial.connected) throw new Error('not connected');
        await picoSerial.writeFile(filename, content);
    };

    // "▶ Run" з коду, що використовує machine/GPIO — Skulpt не вміє
    // виконувати апаратний код, тож чесно направляємо до кнопок на панелі.
    UpyHooks.on('runHandler', {
        test: code => /import\s+machine/.test(code),
        run: async () => {
            outf(tfb('pico_log_gpio_note'));
            if (typeof window.updateActivePanel === 'function') window.updateActivePanel();
        }
    });

    // Спільний контекст модуля Pico (PicoCtx): імена, які використовують розділи файлу.
    // Публікується після всіх оголошень; розділи, винесені в окремі файли, беруть їх звідси,
    // а не з замикання. Список — у тесті tests/pico-context.test.js.
    window.PicoCtx = {
        PY,
        COLOUR,
        picoSerial,
        PICO_BOARD,
        valueToCode,
        escapeXml,
        ident,
        activeBoard,
        renderPicoPanel,
        ensurePicoLibrariesBundleLoaded,
        LIBRARY_CATALOG,
        LIBRARY_BY_ID,
        BOARD_NAMES,
        libBoards,
        selectedKeyFor,
        LIB_SOURCE_KEY_PREFIX,
        LIB_MODULES,
        defineLibraryBlocks,
        toggleLibraryBlocks,
        getSelectedLibraryIds,
        syncLibrariesToDevice,
        definePicoCoreBlocks,
    };

    // ---------- Дескриптор модуля ----------
    return {
        colour: COLOUR,
        categoryXml: `
<category name="Pico" colour="${COLOUR}" data-i18n-cat="cat_pico">
            ${window.MachineImport ? window.MachineImport.categoryBlocksXml('pico') : ''}
    <block type="pico_pin_setup"></block>
    <block type="pico_pin_value_set"></block>
    <block type="pico_pin_toggle"></block>
    <block type="pico_pin_value_get"></block>
    <block type="pico_sleep">
        <value name="SECONDS"><shadow type="math_number"><field name="NUM">0.5</field></shadow></value>
    </block>
    <block type="pico_adc_read"></block>
    ${window.PwmBlocks ? window.PwmBlocks.blocksXml() : ''}
</category>`,
        startBlocksXml:
            '<block type="import_machine"></block>' +
            '<block type="import_time"></block>',
        panel: panelProvider
    };
});
// Після реєстрації оновлюємо кнопку HTML (стан Wi-Fi могли вже змінити інші модулі при старті)
if (typeof window.updateWifiButtonVisibility === 'function') window.updateWifiButtonVisibility();
