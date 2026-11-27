// =====================================================================
// js/extensions/wifi-blocks.js — блоки бібліотеки webserver (Wi-Fi, ESP32) і редактор index.htm (альфа).
// =====================================================================
// Блоки визначено одразу. Категорія «Wi-Fi» і кнопка «HTML» вмикаються галочкою плитки «Wi-Fi (веб-сервер)»
// в розділах бібліотек ESP32 і Raspberry Pi Pico (window.UPY_WIFI_ON, встановлює pico.js).
// =====================================================================
(function () {
    const COLOUR = '#0284c7';
    const PY = window.PY;
    const on = () => !!window.UPY_WIFI_ON;

    const PAGE_TEMPLATE = [
        '<!doctype html>',
        '<html lang="en">',
        '<head>',
        '<meta charset="utf-8">',
        '<title>My page</title>',
        '<link rel="stylesheet" href="style.css">',
        '</head>',
        '<body>',
        '<h1>Hello from the board!</h1>',
        '<p>This page is served by an ESP32.</p>',
        '</body>',
        '</html>',
        ''
    ].join('\n');

    // ----- блоки -----
    function defineBlocks() {
        Blockly.defineBlocksWithJsonArray([
            { type: 'wifi_import', message0: 'import webserver', previousStatement: null, nextStatement: null,
              colour: COLOUR, tooltip: t('blktip_wifi_import') },
            { type: 'wifi_connect', message0: t('blk_wifi_connect') + ' %1 ' + t('blk_wifi_pass') + ' %2',
              args0: [{ type: 'input_value', name: 'SSID' }, { type: 'input_value', name: 'PASS' }],
              previousStatement: null, nextStatement: null, colour: COLOUR, inputsInline: true,
              tooltip: 'webserver.connect(ssid, password)' },
            { type: 'wifi_static_ip', message0: t('blk_wifi_static') + ' IP %1 mask %2 gateway %3 DNS %4', args0: [
                { type: 'field_input', name: 'IP', text: '192.168.1.50' },
                { type: 'field_input', name: 'MASK', text: '255.255.255.0' },
                { type: 'field_input', name: 'GW', text: '192.168.1.1' },
                { type: 'field_input', name: 'DNS', text: '8.8.8.8' }
              ], previousStatement: null, nextStatement: null, colour: COLOUR, inputsInline: true,
              tooltip: 'webserver.static_ip(ip, mask, gateway, dns)' },
            { type: 'wifi_dynamic_ip', message0: t('blk_wifi_dynamic'), previousStatement: null, nextStatement: null,
              colour: COLOUR, tooltip: 'webserver.dynamic_ip()' },
            { type: 'wifi_create_ap', message0: t('blk_wifi_ap') + ' ' + t('blk_wifi_ssid') + ' %1 ' + t('blk_wifi_pass') + ' %2',
              args0: [{ type: 'input_value', name: 'SSID' }, { type: 'input_value', name: 'PASS' }],
              previousStatement: null, nextStatement: null, colour: COLOUR, inputsInline: true,
              tooltip: 'webserver.create_network(ssid, password)' },
            { type: 'wifi_ap_ip', message0: t('blk_wifi_ap_ip') + ' %1', args0: [
                { type: 'field_input', name: 'IP', text: '192.168.4.1' }
              ], previousStatement: null, nextStatement: null, colour: COLOUR,
              tooltip: 'webserver.ap_ip(ip)' },
            { type: 'wifi_route', message0: t('blk_wifi_route') + ' %1 ' + t('blk_wifi_arg') + ' %2', args0: [
                { type: 'field_input', name: 'ROUTE', text: 'led' }, { type: 'field_input', name: 'PARAM', text: 'v' } ],
              message1: '%1', args1: [{ type: 'input_statement', name: 'BODY' }],
              previousStatement: null, nextStatement: null, colour: COLOUR,
              tooltip: '@webserver.route("name") def route_name(arg):' },
            { type: 'wifi_route_add', message0: t('blk_wifi_route_add') + ' %1 ' + t('blk_wifi_route_fn') + ' %2', args0: [
                { type: 'field_input', name: 'ROUTE', text: 'data' }, { type: 'field_input', name: 'FUNC', text: 'handler' } ],
              previousStatement: null, nextStatement: null, colour: COLOUR,
              tooltip: 'webserver.route("name", handler)' },
            { type: 'wifi_start', message0: t('blk_wifi_start') + ' %1 ' + t('blk_wifi_port') + ' %2',
              args0: [{ type: 'input_value', name: 'PAGE' }, { type: 'input_value', name: 'PORT' }],
              previousStatement: null, nextStatement: null, colour: COLOUR, inputsInline: true,
              tooltip: 'webserver.start(page, port) — non-blocking, then call poll()' },
            { type: 'wifi_poll', message0: t('blk_wifi_poll'), previousStatement: null, nextStatement: null,
              colour: COLOUR, tooltip: 'webserver.poll() — handle pending requests and return' },
            { type: 'wifi_serve', message0: t('blk_wifi_serve') + ' %1 ' + t('blk_wifi_port') + ' %2',
              args0: [{ type: 'input_value', name: 'PAGE' }, { type: 'input_value', name: 'PORT' }],
              previousStatement: null, nextStatement: null, colour: COLOUR, inputsInline: true,
              tooltip: 'webserver.serve(page, port)' },
        ]);
        // Попередження: блоки, які мають стояти поза обробником маршруту, всередині нього не виконаються при запуску
        const NOT_IN_ROUTE = ['wifi_connect', 'wifi_start'];
        const warnIfInRoute = block => {
            let p = block.getSurroundParent();
            while (p) {
                if (p.type === 'wifi_route') {
                    block.setWarningText(t('warn_wifi_in_route'));
                    return;
                }
                p = p.getSurroundParent();
            }
            block.setWarningText(null);
        };
        NOT_IN_ROUTE.forEach(type => {
            if (Blockly.Blocks[type]) Blockly.Blocks[type].onchange = function () { warnIfInRoute(this); };
        });
    }
    defineBlocks();
    
    UpyHooks.on('blockRedefiner', defineBlocks);

    // ----- генератори коду -----
    PY['wifi_import'] = () => 'import webserver\n';
    PY['wifi_connect'] = b =>
        `webserver.connect(${window.valueToCode(b, 'SSID', "''")}, ${window.valueToCode(b, 'PASS', "''")})\n`;
    const q = v => String(v || '').replace(/"/g, '');
    PY['wifi_static_ip'] = b => `webserver.static_ip("${q(b.getFieldValue('IP'))}", "${q(b.getFieldValue('MASK'))}", "${q(b.getFieldValue('GW'))}", "${q(b.getFieldValue('DNS'))}")\n`;
    PY['wifi_dynamic_ip'] = () => 'webserver.dynamic_ip()\n';
    PY['wifi_create_ap'] = b => `webserver.create_network(${window.valueToCode(b, 'SSID', "''")}, ${window.valueToCode(b, 'PASS', "''")})\n`;
    PY['wifi_ap_ip'] = b => `webserver.ap_ip("${q(b.getFieldValue('IP'))}")\n`;
    // Обробник: маршрут — ім'я (лише літери, цифри, _), порожнє тіло — pass
    PY['wifi_route'] = b => {
        const name = (b.getFieldValue('ROUTE') || 'led').replace(/[^A-Za-z0-9_]/g, '_');
        const param = (b.getFieldValue('PARAM') || 'v').replace(/[^A-Za-z0-9_]/g, '_');
        const body = statementToCode(b, 'BODY');
        // Власне ім'я функції (data блоку) — якщо код писали вручну: @webserver.route("push") def push(v)
        const fn = /^[A-Za-z_]\w*$/.test(b.data || '') ? b.data : 'route_' + name;
        return '@webserver.route("' + name + '")\ndef ' + fn + '(' + param + '):\n' + (body.trim() ? body : '    pass\n');
    };
    PY['wifi_start'] = b =>
        `webserver.start(${window.valueToCode(b, 'PAGE', "'index.htm'")}, ${window.valueToCode(b, 'PORT', '80')})\n`;
    PY['wifi_route_add'] = b => {
        const name = (b.getFieldValue('ROUTE') || 'data').replace(/[^\w-]/g, '');
        const fn = (b.getFieldValue('FUNC') || 'handler').trim().replace(/[^\w]/g, '_') || 'handler';
        return 'webserver.route("' + name + '", ' + fn + ')\n';
    };
    PY['wifi_poll'] = () => 'webserver.poll()\n';
    PY['wifi_serve'] = b =>
        `webserver.serve(${window.valueToCode(b, 'PAGE', "'index.htm'")}, ${window.valueToCode(b, 'PORT', '80')})\n`;

    // ----- розпізнавачі рядків (двосторонній парсинг) -----
    UpyHooks.prepend('lineRecognizer', function (text, idx) {
        if (!on()) return null;
        if (text === 'import webserver') return { xml: '<block type="wifi_import"></block>', nextIdx: idx + 1 };
        let m;
        if ((m = text.match(/^webserver\.connect\((.*)\)$/))) {
            const a = splitTopLevelComma(m[1]).map(x => x.trim());
            if (a.length === 2) {
                return { xml: `<block type="wifi_connect"><value name="SSID">${parseExpr(a[0])}</value><value name="PASS">${parseExpr(a[1])}</value></block>`, nextIdx: idx + 1 };
            }
        }
        if ((m = text.match(/^webserver\.static_ip\((.*)\)$/))) {
            const a = splitTopLevelComma(m[1]).map(x => x.trim());
            const q = a.map(x => { const mm = x.match(/^"([^"]*)"$/); return mm ? mm[1] : null; });
            if (a.length === 4 && q.every(v => v !== null)) {
                return { xml: `<block type="wifi_static_ip"><field name="IP">${q[0]}</field><field name="MASK">${q[1]}</field><field name="GW">${q[2]}</field><field name="DNS">${q[3]}</field></block>`, nextIdx: idx + 1 };
            }
        }
        if (text === 'webserver.dynamic_ip()') return { xml: '<block type="wifi_dynamic_ip"></block>', nextIdx: idx + 1 };
        if ((m = text.match(/^webserver\.create_network\((.*)\)$/))) {
            const a = splitTopLevelComma(m[1]).map(x => x.trim());
            if (a.length === 2) {
                return { xml: `<block type="wifi_create_ap"><value name="SSID">${parseExpr(a[0])}</value><value name="PASS">${parseExpr(a[1])}</value></block>`, nextIdx: idx + 1 };
            }
        }
        if ((m = text.match(/^webserver\.ap_ip\("([^"]*)"\)$/))) {
            return { xml: `<block type="wifi_ap_ip"><field name="IP">${m[1]}</field></block>`, nextIdx: idx + 1 };
        }
        if ((m = text.match(/^webserver\.serve\((.*)\)$/))) {
            const a = splitTopLevelComma(m[1]).map(x => x.trim());
            if (a.length === 2) {
                return { xml: `<block type="wifi_serve"><value name="PAGE">${parseExpr(a[0])}</value><value name="PORT">${parseExpr(a[1])}</value></block>`, nextIdx: idx + 1 };
            }
        }
        if ((m = text.match(/^webserver\.route\("([\w-]*)"\s*,\s*([A-Za-z_]\w*)\)$/))) {
            return { xml: `<block type="wifi_route_add"><field name="ROUTE">${m[1]}</field><field name="FUNC">${m[2]}</field></block>`, nextIdx: idx + 1 };
        }
        if (text === 'webserver.poll()') return { xml: '<block type="wifi_poll"></block>', nextIdx: idx + 1 };
        if ((m = text.match(/^webserver\.start\((.*)\)$/))) {
            const a = splitTopLevelComma(m[1]).map(x => x.trim());
            if (a.length === 2) {
                return { xml: `<block type="wifi_start"><value name="PAGE">${parseExpr(a[0])}</value><value name="PORT">${parseExpr(a[1])}</value></block>`, nextIdx: idx + 1 };
            }
        }
        return null;
    });

    // ----- категорія (показується при виборі бібліотеки webserver для ESP32) -----
    window.WifiBlocks = {
        categoryXml: () => `<category name="Wi-Fi" colour="${COLOUR}" data-i18n-cat="cat_wifi">
    <block type="wifi_import"></block>
    <block type="wifi_route"></block>
    <block type="wifi_start"><value name="PAGE"><shadow type="text"><field name="TEXT">index.htm</field></shadow></value><value name="PORT"><shadow type="math_number"><field name="NUM">80</field></shadow></value></block>
    <block type="wifi_route_add"></block>
    <block type="wifi_poll"></block>
    <block type="wifi_create_ap"><value name="SSID"><shadow type="text"><field name="TEXT">MyPico</field></shadow></value><value name="PASS"><shadow type="text"><field name="TEXT">secret123</field></shadow></value></block><block type="wifi_ap_ip"><field name="IP">192.168.4.1</field></block><block type="wifi_static_ip"><field name="IP">192.168.1.50</field><field name="MASK">255.255.255.0</field><field name="GW">192.168.1.1</field><field name="DNS">8.8.8.8</field></block><block type="wifi_dynamic_ip"></block><block type="wifi_connect"><value name="SSID"><shadow type="text"><field name="TEXT">MyWiFi</field></shadow></value><value name="PASS"><shadow type="text"><field name="TEXT">password</field></shadow></value></block>
    <block type="wifi_serve"><value name="PAGE"><shadow type="text"><field name="TEXT">index.htm</field></shadow></value><value name="PORT"><shadow type="math_number"><field name="NUM">80</field></shadow></value></block>
</category>`,
    };

    // ----- кнопка «HTML» і редактор index.htm: HTML з підсвіткою (ліворуч) і перегляд (праворуч) -----
    let ui = null;
    let pendingPage = null;
    let pendingCss = null;      // сторінка з проєкту, якщо редактор ще не створено
    // Послідовне підвантаження скриптів (один раз на файл)
    const loaded = {};
    function loadSeq(files) {
        return files.reduce((p, f) => p.then(() => {
            if (loaded[f]) return loaded[f];
            loaded[f] = new Promise((resolve, reject) => {
                const sc = document.createElement('script');
                sc.src = f;
                sc.onload = resolve;
                sc.onerror = () => reject(new Error('Cannot load ' + f));
                document.head.appendChild(sc);
            });
            return loaded[f];
        }), Promise.resolve());
    }

    let cmReady = null;
    // CodeMirror 6 (MIT, js/vendor/codemirror): один файл, підвантажується при відкритті редактора
    function loadCM() {
        if (cmReady) return cmReady;
        cmReady = new Promise((resolve, reject) => {
            if (window.CM) { resolve(); return; }
            const sc = document.createElement('script');
            sc.src = 'js/vendor/codemirror/cm-bundle.js';
            sc.onload = resolve;
            sc.onerror = () => reject(new Error('Cannot load CodeMirror'));
            document.head.appendChild(sc);
        });
        return cmReady;
    }

    // Редактор потребує елементів конструктора (для перегляду з CSS) і CodeMirror
    const HTMLKIT_FILES = ['js/htmlkit/elements.js', 'js/htmlkit/parse.js'];
    function loadEditorDeps() { return Promise.all([loadCM(), loadSeq(HTMLKIT_FILES)]); }
    // Вузли сторінки з HTML (для CSS: позиції і стилі елементів)
    function nodesOf(html) {
        const HP = window.HtmlParse;
        if (!HP) return [];
        const r = HP.parsePage(html, window.DOMParser);
        return r.ok ? r.nodes : [];
    }
    const BUILDER_FILES = ['js/htmlkit/elements.js', 'js/htmlkit/model.js', 'js/htmlkit/parse.js', 'js/htmlkit/builder.js'];

    function ensureUi() {
        if (ui) return ui;
        const btn = document.createElement('button');
        btn.id = 'htmlEditorBtn';
        btn.className = 'hamburger-btn';
        btn.style.cssText = 'width:auto;padding:0 10px;font-size:13px';
        btn.textContent = '🌐 ' + t('html_btn');
        btn.hidden = true;

        // Фон-затемнення; саме вікно — 90% розміру робочої області
        const overlay = document.createElement('div');
        overlay.id = 'htmlEditorModal';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);align-items:center;justify-content:center;z-index:100000';
        overlay.style.display = 'none';

        const box = document.createElement('div');
        box.style.cssText = 'background:#1e293b;color:#e2e8f0;border-radius:10px;width:90vw;height:90vh;display:flex;flex-direction:column;gap:8px;padding:12px;box-sizing:border-box';

        const head = document.createElement('div');
        head.style.cssText = 'display:flex;align-items:center;gap:10px';
        const title = document.createElement('div');
        title.style.cssText = 'font-weight:600;font-size:16px;flex:1';
        title.textContent = t('html_title');
        const closeX = document.createElement('button');
        closeX.textContent = '✕';
        closeX.title = t('html_close');
        closeX.setAttribute('aria-label', t('html_close'));
        closeX.style.cssText = 'padding:4px 10px;font-size:14px;cursor:pointer';
        head.append(title, closeX);

        const hint = document.createElement('div');
        hint.style.cssText = 'font-size:12px;opacity:.8';
        hint.textContent = t('html_hint');

        // Три колонки: код ліворуч, полотно/перегляд посередині, палітра праворуч (лише в конструкторі)
        const panes = document.createElement('div');
        panes.style.cssText = 'display:grid;gap:0;flex:1;min-height:0;grid-template-columns:minmax(0,1fr) 10px minmax(0,1fr) 0px 0px';

        const left = document.createElement('div');
        left.style.cssText = 'display:flex;flex-direction:column;min-width:0;min-height:0';
        const editor = document.createElement('div');
        editor.style.cssText = 'position:relative;flex:1;min-height:0;border:1px solid #334155;border-radius:6px;overflow:hidden;background:#0f172a';
        // Без переносу рядків: обидва шари мають однакову геометрію (смуга прокрутки не зсуває символи)
        // Редактор коду: CodeMirror (один шар; підсвітка HTML/CSS/JS вбудована)
        let onEdit = () => {};
        const cmHost = document.createElement('div');
        cmHost.style.cssText = 'position:absolute;inset:0;overflow:hidden';
        editor.appendChild(cmHost);
        const cm = { view: null, ro: null, init: null, readOnly: false, silent: false };
        function ensureEditor() {
            if (cm.view) return;
            const C = window.CM;
            cm.ro = new C.Compartment();
            cm.view = new C.EditorView({
                doc: cm.init !== null ? cm.init : PAGE_TEMPLATE,
                parent: cmHost,
                extensions: [
                    C.basicSetup, C.html(), C.oneDark,
                    cm.ro.of(C.EditorState.readOnly.of(cm.readOnly)),
                    C.EditorView.updateListener.of(u => { if (u.docChanged && !cm.silent) onEdit(); }),
                    C.EditorView.theme({ '&': { height: '100%', fontSize: '14px' }, '.cm-scroller': { fontFamily: 'Consolas,Menlo,monospace' } }),
                ],
            });
        }
        // Вкладки: «HTML + JS» (index.htm) і «CSS» (style.css). Вміст неактивної вкладки зберігається в docs.
        const docs = { html: PAGE_TEMPLATE, css: '' };
        let currentTab = 'html';
        const getHtml = () => (currentTab === 'html' ? area.value : docs.html);
        const getCss = () => (currentTab === 'css' ? area.value : docs.css);
        // Повний style.css з поточною сторінкою (базова частина оновлюється, ручні правки лишаються)
        const fullCss = () => (window.HtmlKit ? window.HtmlKit.mergeCss(getCss(), nodesOf(getHtml())) : getCss());
        const previewHtml = () => {
            const HK = window.HtmlKit;
            return HK ? HK.inlineStyle(getHtml(), fullCss()) : getHtml();
        };
        const tabBtns = {};
        function switchTab(tab) {
            if (tab === currentTab) return;
            if (builderMode && tab === 'css') return;     // конструктор працює тільки з HTML
            docs[currentTab] = area.value;
            if (tab === 'css' && window.HtmlKit) docs.css = window.HtmlKit.mergeCss(docs.css, nodesOf(docs.html));
            currentTab = tab;
            area.value = docs[tab];
            Object.keys(tabBtns).forEach(k => { tabBtns[k].style.background = k === tab ? '#334155' : 'transparent'; });
            refresh();
        }

        // Адаптер з тими самими властивостями, що очікує решта редактора
        const area = {
            get value() { return cm.view ? cm.view.state.doc.toString() : (cm.init !== null ? cm.init : PAGE_TEMPLATE); },
            set value(v) {
                const text = String(v);
                if (!cm.view) { cm.init = text; return; }
                cm.silent = true;
                cm.view.dispatch({ changes: { from: 0, to: cm.view.state.doc.length, insert: text } });
                cm.silent = false;
            },
            get readOnly() { return cm.readOnly; },
            set readOnly(b) {
                cm.readOnly = !!b;
                if (cm.view && cm.ro) cm.view.dispatch({ effects: cm.ro.reconfigure(window.CM.EditorState.readOnly.of(cm.readOnly)) });
            },
            focus() { if (cm.view) cm.view.focus(); },
        };
        const tabBar = document.createElement('div');
        tabBar.style.cssText = 'display:flex;gap:6px;margin-bottom:6px';
        [['html', 'HTML + JS'], ['css', 'CSS']].forEach(([key, label]) => {
            const b = document.createElement('button');
            b.textContent = label;
            b.style.cssText = 'padding:5px 12px;cursor:pointer;border:1px solid #334155;border-radius:6px;color:#e2e8f0;background:transparent';
            b.addEventListener('click', () => switchTab(key));
            tabBtns[key] = b;
            tabBar.appendChild(b);
        });
        left.appendChild(tabBar);
        left.appendChild(editor);

        const mid = document.createElement('div');
        mid.style.cssText = 'display:flex;flex-direction:column;min-width:0;min-height:0';
        const preview = document.createElement('iframe');
        preview.setAttribute('sandbox', 'allow-scripts');
        preview.title = t('html_preview');
        preview.style.cssText = 'flex:1;min-height:0;width:100%;border:1px solid #334155;border-radius:6px;background:#fff';
        const builderHost = document.createElement('div');
        builderHost.style.cssText = 'display:none;flex-direction:column;flex:1;min-height:0';
        mid.append(preview, builderHost);

        const palHost = document.createElement('div');
        palHost.style.cssText = 'display:none;overflow:auto;min-height:0;background:#0f172a;border-radius:6px;padding:10px';
        // Розмежувач між кодом і переглядом/полотном: перетягується мишею або пальцем, подвійний клік — повернути 1:1 (за замовч.)
        const splitter = document.createElement('div');
        splitter.setAttribute('role', 'separator');
        splitter.setAttribute('aria-orientation', 'vertical');
        splitter.title = t('html_splitter');
        splitter.style.cssText = 'cursor:col-resize;touch-action:none;display:flex;align-items:center;justify-content:center';
        const grip = document.createElement('div');
        grip.style.cssText = 'width:4px;height:48px;border-radius:2px;background:#475569';
        splitter.appendChild(grip);
        let leftShare = null;       // частка лівої частини від (код + перегляд); null — типове співвідношення
        let palWidth = 0;
        function applyColumns() {
            const l = leftShare !== null ? leftShare : (builderMode ? 1 / 2.4 : 0.5);
            const pal = palWidth ? '10px ' + palWidth + 'px' : '0px 0px';
            panes.style.gridTemplateColumns = 'minmax(0,' + l + 'fr) 10px minmax(0,' + (1 - l) + 'fr) ' + pal;
        }
        splitter.addEventListener('pointerdown', e => {
            e.preventDefault();
            splitter.setPointerCapture(e.pointerId);
            grip.style.background = '#94a3b8';
        });
        splitter.addEventListener('pointermove', e => {
            if (!splitter.hasPointerCapture(e.pointerId)) return;
            const r = panes.getBoundingClientRect();
            const avail = r.width - 10 - (palWidth ? palWidth + 10 : 0);
            if (avail <= 0) return;
            leftShare = Math.min(0.85, Math.max(0.15, (e.clientX - r.left - 5) / avail));
            applyColumns();
        });
        const endDrag = e => {
            if (splitter.hasPointerCapture(e.pointerId)) splitter.releasePointerCapture(e.pointerId);
            grip.style.background = '#475569';
        };
        splitter.addEventListener('pointerup', endDrag);
        splitter.addEventListener('pointercancel', endDrag);
        splitter.addEventListener('dblclick', () => { leftShare = null; applyColumns(); });
        palHost.style.gridColumn = '5';   // колонка 4 — проміжок перед палітрою
        panes.append(left, splitter, mid, palHost);

        const foot = document.createElement('div');
        foot.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center';
        const builderBtn = document.createElement('button');
        builderBtn.textContent = '🧩 ' + t('bld_open');
        const saveBtn = document.createElement('button');
        saveBtn.textContent = t('html_save');
        const uploadBtn = document.createElement('button');
        uploadBtn.textContent = t('html_upload');
        const closeBtn = document.createElement('button');
        closeBtn.textContent = t('html_close');
        [builderBtn, saveBtn, uploadBtn, closeBtn, closeX].forEach(x => { x.style.cssText += ';padding:6px 12px;font-size:13px;cursor:pointer'; });
        const status = document.createElement('span');
        status.style.cssText = 'font-size:12px;opacity:.9';
        foot.append(builderBtn, saveBtn, uploadBtn, closeBtn, status);

        box.append(head, hint, panes, foot);
        overlay.appendChild(box);

        // ----- режими: перегляд (з ручним кодом) і конструктор -----
        let builderMode = false;
        let dirty = false;      // код змінено вручну після останньої генерації конструктора
        let mounted = false;
        let timer = null;

        function refreshHighlight() { /* CodeMirror підсвічує код сам */ }
        // Перегляд — data:-URL: дозволений у sandbox і не залежить від походження сторінки (file://)
        function showPreview(html) {
            preview.src = 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
        }
        function refresh() {
            refreshHighlight();
            // Перегляд — Blob-URL (надійно завантажується; ізоляція збережена через sandbox без allow-same-origin)
            try { showPreview(previewHtml()); }
            catch (e) { status.textContent = 'Preview error: ' + (e && e.message ? e.message : e); }
        }

        function applyMode(builder) {
            builderMode = builder;
            palWidth = builder ? 220 : 0;
            applyColumns();
            preview.style.display = builder ? 'none' : 'block';
            builderHost.style.display = builder ? 'flex' : 'none';
            palHost.style.display = builder ? 'block' : 'none';
            area.readOnly = false;          // код редагується і в режимі конструктора
            builderBtn.textContent = (builder ? '👁 ' : '🧩 ') + t(builder ? 'bld_back' : 'bld_open');
        }

        // Код → полотно: розбір поточного коду; якщо розмітка невідома — полотно блокується
        function syncCanvasFromCode() {
            const r = window.HtmlParse.parsePage(area.value, window.DOMParser);
            if (!r.ok) return { ok: false, error: r.error };
            if (r.unknown > 0) {
                window.HtmlBuilder.setLocked(true);
                status.textContent = 'Warning: ' + r.unknown + ' element(s) not recognized by the builder — canvas locked until fixed in code';
                return { ok: true, locked: true };
            }
            window.HtmlBuilder.setLocked(false);
            window.HtmlBuilder.syncFromCode(r.nodes, r.page);
            status.textContent = '';
            return { ok: true, locked: false };
        }

        function enterBuilder() {
            if (currentTab !== 'html') switchTab('html');
            loadSeq(BUILDER_FILES).then(() => {
                if (!mounted) {
                    window.HtmlBuilder.mount({
                        host: builderHost,
                        palette: palHost,
                        onCode: code => { area.value = code; refreshHighlight(); },
                    });
                    mounted = true;
                }
                const r = syncCanvasFromCode();
                if (!r.ok) {
                    // Код не розбирається: якщо його змінювали вручну, спершу питаємо
                    if (dirty && !window.confirm(t('bld_confirm_overwrite'))) return;
                    window.HtmlBuilder.setLocked(false);
                }
                dirty = false;
                applyMode(true);
                window.HtmlBuilder.activate();
            }).catch(e => { status.textContent = 'Builder error: ' + (e && e.message ? e.message : e); });
        }

        function leaveBuilder() {
            applyMode(false);
            refresh();
        }

        builderBtn.addEventListener('click', () => { if (builderMode) leaveBuilder(); else enterBuilder(); });

        // Оновлення підсвітки і перегляду при введенні (лише в режимі перегляду)
        docs.html = pendingPage !== null ? pendingPage : PAGE_TEMPLATE;
        docs.css = pendingCss !== null ? pendingCss : '';
        area.value = docs.html;
        let syncTimer = null;
        onEdit = () => {
            if (builderMode) {
                // У конструкторі код і полотно синхронізуються після паузи в друку
                clearTimeout(syncTimer);
                syncTimer = setTimeout(() => {
                    const r = syncCanvasFromCode();
                    if (r.ok) showPreview(previewHtml());
                }, 300);
                return;
            }
            dirty = true;
            clearTimeout(timer);
            timer = setTimeout(refresh, 150);
        };

        const close = () => { overlay.style.display = 'none'; };
        closeX.addEventListener('click', close);
        closeBtn.addEventListener('click', close);
        overlay.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
        overlay.addEventListener('click', e => { if (e.target === overlay) close(); });

        saveBtn.addEventListener('click', () => {
            const blob = new Blob([getHtml()], { type: 'text/html' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'index.htm';
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        });
        uploadBtn.addEventListener('click', async () => {
            if (!window.picoUploadFile) { status.textContent = t('html_no_board'); return; }
            try {
                await window.picoUploadFile('index.htm', getHtml());
                await window.picoUploadFile('style.css', fullCss());
                status.textContent = t('html_uploaded');
            } catch (e) {
                status.textContent = t('html_upload_err') + ': ' + (e && e.message ? e.message : e);
            }
        });
        btn.addEventListener('click', () => {
            status.textContent = '';
            overlay.style.display = 'flex';
            applyMode(builderMode);
            loadEditorDeps().then(() => { ensureEditor(); refresh(); area.focus(); }).catch(e => { status.textContent = 'Editor error: ' + (e && e.message ? e.message : e); });
        });

        // Кнопка HTML — поруч з «Сховати блоки / код / вивід» у верхній панелі
        const host = document.querySelector('.header-actions') || document.getElementById('runbar') || document.body;
        host.appendChild(btn);
        document.body.appendChild(overlay);
        // Сторінка з редактора записується на плату разом з програмою, коли вибрано плитку Wi-Fi
        UpyHooks.set('extraUploads', async () => {
            if (!window.UPY_WIFI_ON) return [];
            await loadSeq(HTMLKIT_FILES);
            return [
                { name: 'index.htm', content: ui ? ui.getPage() : (pendingPage !== null ? pendingPage : PAGE_TEMPLATE) },
                { name: 'style.css', content: ui ? ui.fullCss() : window.HtmlKit.mergeCss(pendingCss || '', nodesOf(pendingPage || PAGE_TEMPLATE)) },
            ];
        });
        // Відкриття сторінки з плати (подвійний клік на index.htm): текст у редакторі, режим перегляду
        function openPage(text) {
            if (builderMode) applyMode(false);
            if (currentTab !== 'html') switchTab('html');
            status.textContent = '';
            overlay.style.display = 'flex';
            docs.html = text; area.value = text;
            dirty = false;
            loadEditorDeps().then(() => { ensureEditor(); area.value = text; refresh(); area.focus(); })
                .catch(e => { status.textContent = 'Editor error: ' + (e && e.message ? e.message : e); });
        }
        UpyHooks.set('openPage', (name, text) => { openPage(text); status.textContent = name + ' (from board)'; });
        ui = { btn, overlay, refresh,
            getPage: () => getHtml(),
            getCss: () => getCss(),
            fullCss: () => fullCss(),
            setPage: text => { docs.html = text; if (currentTab === 'html') area.value = text; dirty = false; },
            setCss: text => { docs.css = text; if (currentTab === 'css') area.value = text; },
        };
        return ui;
    }

    // Збереження проєкту: якщо Wi-Fi увімкнено, сторінка записується в XML як <page name="index.htm"> (CDATA)
    UpyHooks.on('projectSave', dom => {
        if (!window.UPY_WIFI_ON) return;
        const text = ui ? ui.getPage() : pendingPage;
        if (text === null || text === undefined) return;
        // Елементи додаються в кореневий елемент XML (у XML-документі не можна два кореневі елементи)
        const doc = dom.ownerDocument || dom;
        const root = dom.documentElement || dom;
        // Текст як звичайний вузол: XML сам екранує < і &, а документ може бути HTML (CDATA там недоступний)
        const page = doc.createElementNS(null, 'page');
        page.setAttribute('name', 'index.htm');
        page.appendChild(doc.createTextNode(text));
        root.appendChild(page);
        const st = doc.createElementNS(null, 'style');
        st.setAttribute('name', 'style.css');
        st.appendChild(doc.createTextNode(ui ? ui.getCss() : (pendingCss || '')));
        root.appendChild(st);
    });
    // Відкриття проєкту: сторінка з XML стає сторінкою редактора
    UpyHooks.on('projectLoad', pageEl => {
        const text = pageEl.textContent;
        if (pageEl.tagName.toLowerCase() === 'style') {
            if (ui) ui.setCss(text); else pendingCss = text;
            return;
        }
        if (ui) ui.setPage(text); else pendingPage = text;
    });

    window.updateWifiButtonVisibility = function () {
        // Стан Wi-Fi перераховуємо тут, а не лише в syncLibraryCategories (порядок завантаження не важливий)
        if (typeof window.refreshWifiState === 'function') window.refreshWifiState();
        const u = ensureUi();
        u.btn.hidden = !on();
        if (!on()) u.overlay.style.display = 'none';
    };
})();
