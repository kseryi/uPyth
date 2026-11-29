// =====================================================================
// extensions/esp32.js — модуль «ESP32» (ALPHA).
// =====================================================================
// 1) Група команд «ESP32»: піни, затримка, АЦП, імпорти. Кожен блок має PY-генератор,
//    а кожен згенерований рядок розпізнається назад у блок (двосторонній парсинг).
//    Розпізнавачі активні лише коли ESP32 увімкнено (інакше ті самі рядки не розбирає Pico).
// 2) Панель — та сама, що й Pico (файли на платі, запуск, зупинка), з зображенням ESP32.
// 3) Кнопка «Flash» відкриває висувну панель: esptool-js (Web Serial), вибір .bin, адреса.
//
// Адреса прошивки: 0x1000 для ESP32 класичного, 0x0 для ESP32-S3/C3. Не перевірено на платі.
// =====================================================================

registerExtension('esp32', function (ctx) {
    const COLOUR = '#16a34a';
    const ESP_BOARD = { id: 'esp32', img: 'assets/boards/esp32.svg', name: 'ESP32', flash: true };
    const PICO_SRC = 'js/extensions/pico.js';
    // Спільні частини (панель, секція бібліотек) живуть у pico.js: завантажуємо одразу,
    // щоб секція бібліотек ESP32 з'явилась у вікні модулів без відкриття панелі.
    loadExtensionScript(PICO_SRC).catch(() => {});
    const ESPTOOL_SRC = 'js/vendor/esptool/esptool.js';
    const PY = ctx.PY;
    const valueToCode = ctx.valueToCode;
    const toIdentifier = ctx.toIdentifier;

    // ===================== БЛОКИ =====================
    function ident(b, name, fallback) {
        return toIdentifier(b.getFieldValue(name) || fallback);
    }
    function defineEsp32Blocks() {
        Blockly.defineBlocksWithJsonArray([
            { type: 'esp32_import_machine', message0: 'import machine', previousStatement: null, nextStatement: null, colour: COLOUR, tooltip: t('blktip_import_machine') },
            { type: 'esp32_import_time', message0: 'import time', previousStatement: null, nextStatement: null, colour: COLOUR, tooltip: t('blktip_import_time') },
            { type: 'esp32_pin_setup', message0: t('blk_esp32_pin_setup'), args0: [
                { type: 'field_input', name: 'VAR', text: 'led' },
                { type: 'field_number', name: 'PIN', value: 2, min: 0, max: 39, precision: 1 },
                { type: 'field_dropdown', name: 'MODE', options: [[t('blkopt_esp32_out'), 'OUT'], [t('blkopt_esp32_in'), 'IN']] },
                { type: 'field_dropdown', name: 'PULL', options: [[t('blkopt_pull_none'), 'NONE'], [t('blkopt_pull_up'), 'PULL_UP'], [t('blkopt_pull_down'), 'PULL_DOWN']] },
            ], previousStatement: null, nextStatement: null, colour: COLOUR, tooltip: 'button = machine.Pin(4, machine.Pin.IN, machine.Pin.PULL_UP)' },
            { type: 'esp32_pin_value_set', message0: t('blk_esp32_pin_prefix') + ' %1 ' + t('blk_esp32_set_value') + ' %2', args0: [
                { type: 'field_input', name: 'VAR', text: 'led' },
                { type: 'field_dropdown', name: 'VALUE', options: [[t('blkopt_esp32_high'), '1'], [t('blkopt_esp32_low'), '0']] },
            ], previousStatement: null, nextStatement: null, colour: COLOUR, tooltip: 'led.value(1)' },
            { type: 'esp32_pin_toggle', message0: t('blk_esp32_pin_prefix') + ' %1 ' + t('blk_esp32_toggle'), args0: [
                { type: 'field_input', name: 'VAR', text: 'led' },
            ], previousStatement: null, nextStatement: null, colour: COLOUR, tooltip: 'led.toggle()' },
            { type: 'esp32_pin_value_get', message0: t('blk_esp32_value_of_pin') + ' %1', args0: [
                { type: 'field_input', name: 'VAR', text: 'button' },
            ], output: 'Number', colour: COLOUR, tooltip: 'button.value()' },
            { type: 'esp32_sleep', message0: t('blk_esp32_sleep') + ' %1', args0: [{ type: 'input_value', name: 'SECONDS', check: 'Number' }], previousStatement: null, nextStatement: null, colour: COLOUR, tooltip: 'time.sleep(1)' },
            { type: 'esp32_adc_read', message0: t('blk_esp32_adc_read') + ' %1', args0: [{ type: 'field_number', name: 'PIN', value: 32, min: 32, max: 39, precision: 1 }], output: 'Number', colour: COLOUR, tooltip: 'machine.ADC(machine.Pin(32)).read_u16()' },
        ]);
    }
    defineEsp32Blocks();
    // «з machine імпортувати» + овальні Pin/I2C (спільний модуль)
    if (window.MachineImport) window.MachineImport.define({ prefix: 'esp32', colour: COLOUR, ctx,
        enabled: () => !!(window.UPY_EXTENSIONS_ENABLED && window.UPY_EXTENSIONS_ENABLED.esp32),
        defaults: { pin: 2, scl: 22, sda: 21 } });
    
    if (UpyHooks.list('blockRedefiner').indexOf(defineEsp32Blocks) === -1) UpyHooks.on('blockRedefiner', defineEsp32Blocks);

    // ===================== ГЕНЕРАТОРИ КОДУ =====================
    PY['esp32_import_machine'] = () => 'import machine\n';
    PY['esp32_import_time'] = () => 'import time\n';
    PY['esp32_pin_setup'] = b => `${ident(b, 'VAR', 'led')} = machine.Pin(${b.getFieldValue('PIN') || 0}, machine.Pin.${b.getFieldValue('MODE') || 'OUT'}${(b.getFieldValue('PULL') && b.getFieldValue('PULL') !== 'NONE' ? ', machine.Pin.' + b.getFieldValue('PULL') : '')})\n`;
    PY['esp32_pin_value_set'] = b => `${ident(b, 'VAR', 'led')}.value(${b.getFieldValue('VALUE')})\n`;
    PY['esp32_pin_toggle'] = b => `${ident(b, 'VAR', 'led')}.toggle()\n`;
    PY['esp32_pin_value_get'] = b => [`${ident(b, 'VAR', 'button')}.value()`, 0];
    PY['esp32_sleep'] = b => `time.sleep(${valueToCode(b, 'SECONDS', '1')})\n`;
    PY['esp32_adc_read'] = b => [`machine.ADC(machine.Pin(${b.getFieldValue('PIN') || 32})).read_u16()`, 0];

    // ===================== РОЗПІЗНАВАЧІ (двосторонній парсинг) =====================
    // Активні тільки коли ESP32 увімкнено; Pico при цьому свої рядки не розбирає (див. pico.js).
    const on = () => !!(window.UPY_EXTENSIONS_ENABLED && window.UPY_EXTENSIONS_ENABLED.esp32);
    if (!window.__esp32Recognizers) {
        window.__esp32Recognizers = true;
        UpyHooks.on('lineRecognizer', function (text, idx) {
            if (!on()) return null;
            let m;
            if (text === 'import machine') return { xml: '<block type="esp32_import_machine"></block>', nextIdx: idx + 1 };
            if (text === 'import time') return { xml: '<block type="esp32_import_time"></block>', nextIdx: idx + 1 };
            m = text.match(/^([A-Za-z_]\w*) = machine\.Pin\((\d+), machine\.Pin\.(OUT|IN)(?:, (?:pull=)?machine\.Pin\.(PULL_UP|PULL_DOWN))?\)$/);
            if (m) return { xml: `<block type="esp32_pin_setup"><field name="VAR">${m[1]}</field><field name="PIN">${m[2]}</field><field name="MODE">${m[3]}</field><field name="PULL">${m[4] || 'NONE'}</field></block>`, nextIdx: idx + 1 };
            m = text.match(/^([A-Za-z_]\w*)\.value\((0|1)\)$/);
            if (m) return { xml: `<block type="esp32_pin_value_set"><field name="VAR">${m[1]}</field><field name="VALUE">${m[2]}</field></block>`, nextIdx: idx + 1 };
            m = text.match(/^([A-Za-z_]\w*)\.toggle\(\)$/);
            if (m) return { xml: `<block type="esp32_pin_toggle"><field name="VAR">${m[1]}</field></block>`, nextIdx: idx + 1 };
            m = text.match(/^time\.sleep\((.+)\)$/);
            if (m) return { xml: `<block type="esp32_sleep"><value name="SECONDS">${parseExpr(m[1])}</value></block>`, nextIdx: idx + 1 };
            return null;
        });
        UpyHooks.on('exprRecognizer', function (s) {
            if (!on()) return null;
            let m;
            if ((m = s.match(/^([A-Za-z_]\w*)\.value\(\)$/))) return `<block type="esp32_pin_value_get"><field name="VAR">${m[1]}</field></block>`;
            if ((m = s.match(/^machine\.ADC\(machine\.Pin\((\d+)\)\)\.read_u16\(\)$/))) return `<block type="esp32_adc_read"><field name="PIN">${m[1]}</field></block>`;
            return null;
        });
    }

    // ===================== ПАНЕЛЬ (спільна з Pico) =====================
    let base = null;
    async function ensureBase() {
        if (!window.PicoBoardPanel) await loadExtensionScript(PICO_SRC);
        if (!base) base = window.PicoBoardPanel.make(ESP_BOARD);
        return base;
    }
    async function ensureEsptool() {
        if (!window.EsptoolJS) await loadExtensionScript(ESPTOOL_SRC);
        return window.EsptoolJS;
    }
    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined && text !== null) e.textContent = text;
        return e;
    }
    const log = s => { if (typeof outf === 'function') outf(s); };

    // ----- висувна панель Flash -----
    let drawer = null;
    let drawerBoard = null;   // профіль плати, для якої відкрито drawer (null — ESP32)
    function bootHintKey() {
        return drawerBoard ? (drawerBoard.id === 'esp01' ? 'esp32_boot_esp01' : 'esp32_boot_esp8266') : 'esp32_boot_esp32';
    }
    // Кроки прошивання: нумерований список (три пункти)
    function fillSteps(ol) {
        ol.textContent = '';
        ['esp32_step1', 'esp32_step2', 'esp32_step3'].forEach(k => ol.appendChild(el('li', '', t(k))));
    }
    let loader = null;
    let transport = null;
    let lastChip = null;
    let refs = null;

    function buildDrawer() {
        if (drawer) return drawer;
        drawer = el('aside', 'esp32-drawer');
        drawer.id = 'esp32Drawer';
        const head = el('div', 'esp32-drawer-head');
        const title = el('div', 'ext-name esp32-drawer-title', t('esp32_drawer_title'));
        const closeBtn = el('button', 'lp-btn esp32-close', '✕');
        closeBtn.title = t('esp32_drawer_close');
        closeBtn.setAttribute('aria-label', t('esp32_drawer_close'));
        closeBtn.addEventListener('click', () => drawer.classList.remove('open'));
        head.append(title, closeBtn);
        const hint = el('ol', 'esp32-steps');
        fillSteps(hint);
        const note = el('div', 'esp32-note', t('esp32_browser_note'));
        const warn = el('div', 'esp32-hint', t('esp32_disconnect_first'));
        // Підказка про кнопки режиму прошивки: залежить від плати (ESP32 — BOOT, NodeMCU — FLASH, ESP-01 — GPIO0)
        const bootHint = el('div', 'esp32-hint', t(bootHintKey()));
        const status = el('div', 'esp32-status', t('esp32_not_connected'));
        // Позначка чіпа в журналі: ESP8266 або ESP32 (а не жорстко ESP32)
    // Позначка журналу: профіль вибраної плати (ESP-01 / ESP8266), інакше за чіпом (ESP32)
    function boardTag(chip) {
        return drawerBoard ? drawerBoard.tag : chipTag(chip);
    }
    function chipTag(chip) {
        // Чіп ще не визначено (наприклад, помилка до підключення) — за замовчуванням ESP32
        return /ESP8266/i.test(String(chip || '')) ? 'ESP8266' : 'ESP32';
    }

    const connectBtn = el('button', 'lp-btn', '🔌 ' + t('esp32_connect'));
        const pickLabel = el('div', 'esp32-row', t('esp32_pick_bin'));
        const offsetLabel = el('div', 'esp32-row', t('esp32_offset'));
        const fileInput = el('input');
        fileInput.type = 'file';
        fileInput.accept = '.bin';
        const offsetInput = el('input', 'esp32-offset');
        offsetInput.type = 'text';
        offsetInput.value = '0x1000';   // за замовчуванням ESP32; для профілів — див. applyDrawerBoard
        // Режим flash і стирання (як у Thonny): частина клонів ESP8266 прошивається лише в режимі dout зі стиранням
        const modeLabel = el('div', 'esp32-row', t('esp32_flash_mode'));
        const modeSel = el('select', 'esp32-offset');
        [['keep', 'esp32_mode_keep'], ['dio', 'esp32_mode_dio'], ['dout', 'esp32_mode_dout'], ['qio', 'esp32_mode_qio']].forEach(([v, k]) => {
            const o = el('option', null, t(k)); o.value = v; o.dataset.i18n = k; modeSel.appendChild(o);
        });
        const eraseWrap = el('label', 'esp32-row');
        const eraseChk = el('input'); eraseChk.type = 'checkbox';
        const eraseText = el('span', null, ' ' + t('esp32_erase_before'));
        eraseWrap.append(eraseChk, eraseText);
        const flashBtn = el('button', 'lp-btn', '⚡ ' + t('esp32_flash'));
        refs = { title, closeBtn, hint, note, warn, bootHint, status, connectBtn, flashBtn, pickLabel, offsetLabel, offsetInput, modeLabel, modeSel, eraseChk, eraseText };
        const terminal = {
            clean() {},
            writeLine(s) { log(s + '\n'); },
            write(s) { log(s); },
        };

        connectBtn.addEventListener('click', async () => {
            connectBtn.disabled = true;
            try {
                if (!('serial' in navigator)) throw new Error(t('esp32_err_no_serial'));
                const E = await ensureEsptool();
                const port = await navigator.serial.requestPort();
                transport = new E.Transport(port, false);
                loader = new E.ESPLoader({ transport, baudrate: 115200, romBaudrate: 115200, terminal });
                const chip = await loader.main();
                lastChip = chip;
                // NodeMCU / ESP8266 прошивається з адреси 0x0 (повний образ); ESP32 — 0x1000
                if (/ESP8266/i.test(chip)) offsetInput.value = '0x0';
                status.textContent = t('esp32_connected') + ': ' + chip;
                log('[' + boardTag(chip) + '] ' + t('esp32_connected') + ': ' + chip + '\n');
            } catch (e) {
                loader = null;
                status.textContent = t('esp32_not_connected');
                log('\n' + t('err_esp32_prefix') + ' ' + (e && e.message ? e.message : e) + '\n');
            } finally {
                connectBtn.disabled = false;
            }
        });

        flashBtn.addEventListener('click', async () => {
            const file = fileInput.files && fileInput.files[0];
            const address = window.Esp32Utils.parseFlashOffset(offsetInput.value);
            const check = window.Esp32Utils.checkFirmwareFile(file && file.name, file && file.size);
            if (!check.ok) { log('\n[' + boardTag(lastChip) + '] ' + t('esp32_err_' + check.error) + '\n'); return; }
            if (address === null) { log('\n[' + boardTag(lastChip) + '] ' + t('esp32_err_offset') + '\n'); return; }
            if (!loader) { log('\n[' + boardTag(lastChip) + '] ' + t('esp32_err_not_connected') + '\n'); return; }
            flashBtn.disabled = true;
            try {
                const data = new Uint8Array(await file.arrayBuffer());
                log('[' + boardTag(lastChip) + '] ' + t('esp32_flashing') + ' ' + file.name + ' @ 0x' + address.toString(16) + '\n');
                await loader.writeFlash({
                    fileArray: [{ data, address }],
                    flashMode: modeSel.value || 'keep', flashFreq: 'keep', flashSize: (drawerBoard && drawerBoard.flashSize) || 'keep',
                    eraseAll: !!eraseChk.checked, compress: true,
                    reportProgress: (i, written, total) => {
                        status.textContent = t('esp32_flashing') + ' ' + Math.round(100 * written / total) + '%';
                    },
                });
                await loader.after('hard_reset');
                // Після прошивки звільняємо порт, інакше панель плати не зможе його відкрити («The port is already open»)
                try { if (transport && transport.disconnect) await transport.disconnect(); } catch (_) { /* порт міг уже закритися */ }
                loader = null; transport = null;
                status.textContent = t('esp32_not_connected');
                log('[' + boardTag(lastChip) + '] ' + t('esp32_done') + '\n');
                if (eraseChk.checked) log('[' + boardTag(lastChip) + '] ' + t('esp32_wait_fs') + '\n');
            } catch (e) {
                log('\n' + t('err_esp32_prefix') + ' ' + (e && e.message ? e.message : e) + '\n');
            } finally {
                flashBtn.disabled = false;
            }
        });

        drawer.append(head, hint, note, warn, bootHint, status, connectBtn, pickLabel, fileInput,
            offsetLabel, offsetInput, modeLabel, modeSel, eraseWrap, flashBtn);
        document.body.appendChild(drawer);
        window.registerI18nRefresh('esp32-drawer', refreshDrawerTexts);
        return drawer;
    }

    // Тексти вікна Flash за поточною мовою (без перебудови: вибраний файл і адреса зберігаються)
    function refreshDrawerTexts() {
        if (!refs) return;
        refs.title.textContent = drawerBoard ? drawerBoard.name : t('esp32_drawer_title');
        refs.closeBtn.title = t('esp32_drawer_close');
        refs.closeBtn.setAttribute('aria-label', t('esp32_drawer_close'));
        fillSteps(refs.hint);
        refs.note.textContent = t('esp32_browser_note');
        refs.warn.textContent = t('esp32_disconnect_first');
        refs.bootHint.textContent = t(bootHintKey());
        refs.connectBtn.textContent = '🔌 ' + t('esp32_connect');
        refs.flashBtn.textContent = '⚡ ' + t('esp32_flash');
        refs.pickLabel.textContent = t('esp32_pick_bin');
        refs.offsetLabel.textContent = t('esp32_offset');
        refs.modeLabel.textContent = t('esp32_flash_mode');
        refs.modeSel.querySelectorAll('option').forEach(o => { o.textContent = t(o.dataset.i18n); });
        refs.eraseText.textContent = ' ' + t('esp32_erase_before');
        refs.status.textContent = loader ? t('esp32_connected') + ': ' + lastChip : t('esp32_not_connected');
    }

    // Експорт для плиток ESP8266 / ESP-01: спільна кнопка Flash і drawer esptool
    window.Esp32FlashWire = function (container, board) { wireFlashButton(container, board); };

    // Застосувати профіль плати до drawer: назва, адреса за замовчуванням
    function applyDrawerBoard() {
        refs.title.textContent = drawerBoard ? drawerBoard.name : t('esp32_drawer_title');
        refs.offsetInput.value = drawerBoard ? drawerBoard.flashOffset : '0x1000';
        refs.bootHint.textContent = t(bootHintKey());
        refs.modeSel.value = (drawerBoard && drawerBoard.flashMode) || 'keep';
        refs.eraseChk.checked = !!(drawerBoard && drawerBoard.eraseAll);
    }
    function wireFlashButton(container, board) {
        const btn = container.querySelector('#picoFlashBtn');
        if (!btn || btn.dataset.wired === '1') return;
        btn.dataset.wired = '1';
        btn.addEventListener('click', () => {
            drawerBoard = board || null;
            buildDrawer().classList.add('open');
            applyDrawerBoard();
        });
    }

    const panel = {
        mount(container) {
            ensureBase().then(b => {
                b.mount(container);
                wireFlashButton(container);
            }).catch(e => log('\n' + t('err_esp32_prefix') + ' ' + (e && e.message ? e.message : e) + '\n'));
        },
    };

    return {
        colour: COLOUR,
        categoryXml: `
<category name="ESP32" colour="${COLOUR}" data-i18n-cat="cat_esp32">
    ${window.MachineImport ? window.MachineImport.categoryBlocksXml('esp32') : ''}
    <block type="esp32_pin_setup"></block>
    <block type="esp32_pin_value_set"></block>
    <block type="esp32_pin_toggle"></block>
    <block type="esp32_pin_value_get"></block>
    <block type="esp32_sleep">
        <value name="SECONDS"><shadow type="math_number"><field name="NUM">0.5</field></shadow></value>
    </block>
    <block type="esp32_adc_read"></block>
    ${window.PwmBlocks ? window.PwmBlocks.blocksXml() : ''}
</category>`,
        startBlocksXml: '<block type="esp32_import_machine"></block><block type="esp32_import_time"></block>',
        panel,
    };
});
