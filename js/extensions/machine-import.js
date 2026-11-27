// =====================================================================
// extensions/machine-import.js — спільні блоки для ESP32 і Pico.
// =====================================================================
// 1) «from machine import (…)» — для кожної плати окремо (дефолти пінів різні):
//    слоти з випадаючими списками класів, кнопка «+» додає слот.
//    Овальні Pin(...) і I2C(...) — для кожної плати окремо.
// 2) LCD — ОДИН спільний набір блоків для обох плат (категорія «LCD»):
//    lcd_import, lcd_obj (I2cLcd), lcd_clear, lcd_putstr. Категорія видима,
//    коли увімкнено будь-яку плату (Pico або ESP32).
// Двосторонній парсинг: код → блоки (розпізнавачі з контекстом імпорту) → код (генератори).
// =====================================================================
(function (root) {
    const NAMES = ['Pin', 'Signal', 'Timer', 'RTC', 'WDT', 'ADC', 'DAC', 'PWM', 'UART', 'SPI', 'I2C', 'SoftI2C'];
    const IMPORT_RE = /^from machine import ([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)$/;
    const LCD_SIZES = [['16×2', '2,16'], ['16×4', '4,16'], ['20×2', '2,20'], ['20×4', '4,20']];
    const LCD_ADDRS = ['0x27', '0x3F'];
    const LCD_CMDS = ['backlight_on', 'backlight_off', 'display_on', 'display_off', 'show_cursor', 'hide_cursor', 'blink_cursor_on', 'blink_cursor_off'];
    const LCD_COLOUR = '#15803d';

    // Контекст розбору (скидається при кожному розборі, хук у workspace.js)
    root.__machineImported = {};
    root.__machineLcdNames = new Set();
    root.__machineOledNames = new Set();
    UpyHooks.on('parseStart', function (code) {
        root.__machineImported = {};
        if (/^\s*from machine_i2c_lcd import I2cLcd\s*$/m.test(String(code || ''))) root.__machineImported.lcd = true;
        // Змінні, які в усьому тексті присвоєно лише I2cLcd(...) (для блоків LCD clear/putstr)
        const lcdState = {};
        String(code || '').split('\n').forEach(line => {
            const m = line.match(/^\s*([A-Za-z_]\w*)\s*=\s*(.*)$/);
            if (!m) return;
            const isLcd = /^I2cLcd\(/.test(m[2].trim());
            lcdState[m[1]] = (m[1] in lcdState ? lcdState[m[1]] : true) && isLcd;
        });
        root.__machineLcdNames = new Set(Object.keys(lcdState).filter(n => lcdState[n]));
        if (/^\s*import ssd1306\s*$/m.test(String(code || ''))) root.__machineImported.oled = true;
        const oledState = {};
        String(code || '').split('\n').forEach(line => {
            const m = line.match(/^\s*([A-Za-z_]\w*)\s*=\s*(.*)$/);
            if (!m) return;
            const isOled = /^ssd1306\.SSD1306_I2C\(/.test(m[2].trim());
            oledState[m[1]] = (m[1] in oledState ? oledState[m[1]] : true) && isOled;
        });
        root.__machineOledNames = new Set(Object.keys(oledState).filter(n => oledState[n]));
    });

    // Увімкнено будь-яку з плат (спільний LCD доступний для обох)
    const mcuOn = () => !!(root.UPY_EXTENSIONS_ENABLED && (root.UPY_EXTENSIONS_ENABLED.pico || root.UPY_EXTENSIONS_ENABLED.esp32 || root.UPY_EXTENSIONS_ENABLED.esp8266));
    const imported = key => root.__machineImported[key] || (root.__machineImported[key] = new Set());

    // ----- спільний LCD: визначається один раз -----
    let sharedDefined = false;
    function defineShared(ctxPY, t) {
        if (sharedDefined) return;
        sharedDefined = true;
        const PY = ctxPY;

        function defineBlocks() {
            Blockly.defineBlocksWithJsonArray([
                { type: 'lcd_import', message0: 'from machine_i2c_lcd import I2cLcd', previousStatement: null, nextStatement: null,
                  colour: LCD_COLOUR, tooltip: t('blktip_import_lcd') },
                { type: 'lcd_obj', message0: t('blk_lcd_obj'), args0: [
                    { type: 'input_value', name: 'I2C' },
                    { type: 'field_dropdown', name: 'ADDR', options: LCD_ADDRS.map(a => [a, a]) },
                    { type: 'field_dropdown', name: 'SIZE', options: LCD_SIZES } ],
                  output: 'I2cLcd', colour: LCD_COLOUR, tooltip: 'I2cLcd(i2c, 0x3F, 2, 16)' },
                { type: 'lcd_clear', message0: '%1 ' + t('blk_mlcd_clear'), args0: [{ type: 'input_value', name: 'LCD' }],
                  previousStatement: null, nextStatement: null, colour: LCD_COLOUR, tooltip: 'lcd.clear()' },
                { type: 'lcd_putstr', message0: '%1 ' + t('blk_mlcd_putstr') + ' %2', args0: [
                    { type: 'input_value', name: 'LCD' }, { type: 'input_value', name: 'TEXT' } ],
                  previousStatement: null, nextStatement: null, colour: LCD_COLOUR, inputsInline: true, tooltip: 'lcd.putstr(text)' },
                { type: 'lcd_move_to', message0: '%1 ' + t('blk_mlcd_move_to') + ' %2 %3', args0: [
                    { type: 'input_value', name: 'LCD' },
                    { type: 'field_number', name: 'X', value: 0, min: 0, max: 15, precision: 1 },
                    { type: 'field_number', name: 'Y', value: 0, min: 0, max: 3, precision: 1 } ],
                  previousStatement: null, nextStatement: null, colour: LCD_COLOUR, inputsInline: true, tooltip: 'lcd.move_to(x, y)' },
                { type: 'lcd_cmd', message0: '%1 ' + t('blk_mlcd_cmd') + ' %2', args0: [
                    { type: 'input_value', name: 'LCD' },
                    { type: 'field_dropdown', name: 'CMD', options: LCD_CMDS.map(c => [c, c]) } ],
                  previousStatement: null, nextStatement: null, colour: LCD_COLOUR, inputsInline: true, tooltip: 'lcd.<command>()' },
            ]);
        }
        defineBlocks();
        
        if (UpyHooks.list('blockRedefiner').indexOf(defineBlocks) === -1) UpyHooks.on('blockRedefiner', defineBlocks);

        PY['lcd_import'] = () => 'from machine_i2c_lcd import I2cLcd\n';
        PY['lcd_obj'] = b => {
            const bus = root.valueToCode(b, 'I2C', 'i2c');
            return [`I2cLcd(${bus}, ${b.getFieldValue('ADDR')}, ${b.getFieldValue('SIZE').replace(',', ', ')})`, 0];
        };
        PY['lcd_move_to'] = b => {
            const lcd = root.valueToCode(b, 'LCD', '');
            return lcd ? `${lcd}.move_to(${b.getFieldValue('X')}, ${b.getFieldValue('Y')})\n` : '';
        };
        PY['lcd_cmd'] = b => {
            const lcd = root.valueToCode(b, 'LCD', '');
            return lcd ? `${lcd}.${b.getFieldValue('CMD')}()\n` : '';
        };
        PY['lcd_clear'] = b => {
            const lcd = root.valueToCode(b, 'LCD', '');
            return lcd ? `${lcd}.clear()\n` : '';
        };
        PY['lcd_putstr'] = b => {
            const lcd = root.valueToCode(b, 'LCD', '');
            return lcd ? `${lcd}.putstr(${root.valueToCode(b, 'TEXT', "''")})\n` : '';
        };

        // Розпізнавачі (пріоритет unshift — щоб спільні рядки не перехоплювали старі блоки плат)
        UpyHooks.prepend('lineRecognizer', function (text, idx) {
            if (!mcuOn()) return null;
            if (text === 'from machine_i2c_lcd import I2cLcd') return { xml: '<block type="lcd_import"></block>', nextIdx: idx + 1 };
            let mv, mc;
            if ((mv = text.match(/^([A-Za-z_]\w*)\.move_to\((\d+), (\d+)\)$/)) && root.__machineLcdNames.has(mv[1])) {
                return { xml: `<block type="lcd_move_to"><value name="LCD">${parseExpr(mv[1])}</value><field name="X">${mv[2]}</field><field name="Y">${mv[3]}</field></block>`, nextIdx: idx + 1 };
            }
            if ((mc = text.match(/^([A-Za-z_]\w*)\.(backlight_on|backlight_off|display_on|display_off|show_cursor|hide_cursor|blink_cursor_on|blink_cursor_off)\(\)$/)) && root.__machineLcdNames.has(mc[1])) {
                return { xml: `<block type="lcd_cmd"><value name="LCD">${parseExpr(mc[1])}</value><field name="CMD">${mc[2]}</field></block>`, nextIdx: idx + 1 };
            }
            let m;
            if ((m = text.match(/^([A-Za-z_]\w*)\.clear\(\)$/)) && root.__machineLcdNames.has(m[1])) {
                return { xml: `<block type="lcd_clear"><value name="LCD">${parseExpr(m[1])}</value></block>`, nextIdx: idx + 1 };
            }
            if ((m = text.match(/^([A-Za-z_]\w*)\.putstr\((.+)\)$/)) && root.__machineLcdNames.has(m[1])) {
                return { xml: `<block type="lcd_putstr"><value name="LCD">${parseExpr(m[1])}</value><value name="TEXT">${parseExpr(m[2])}</value></block>`, nextIdx: idx + 1 };
            }
            return null;
        });
        UpyHooks.on('exprRecognizer', function (s) {
            if (!mcuOn() || !root.__machineImported.lcd) return null;
            const m = s.match(/^I2cLcd\((.+), (0x27|0x3F), (\d+), (\d+)\)$/);
            if (!m || LCD_SIZES.every(z => z[1] !== `${m[3]},${m[4]}`)) return null;
            const bus = parseExpr(m[1]);
            return bus ? `<block type="lcd_obj"><value name="I2C">${bus}</value><field name="ADDR">${m[2]}</field><field name="SIZE">${m[3]},${m[4]}</field></block>` : null;
        });
    }

    // ----- OLED (SSD1306): спільний набір блоків для обох плат (за довідником SSD1306) -----
    // Таблиця команд: одна команда — один рядок. opt: останній параметр COLOR необов'язковий.
    const SSD_STMT = [
        { key: 'fill', method: 'fill', params: ['COLOR'], opt: false, label: 'blk_mssd_fill' },
        { key: 'text', method: 'text', params: ['TEXT', 'X', 'Y', 'COLOR'], opt: true, label: 'blk_mssd_text' },
        { key: 'pixel', method: 'pixel', params: ['X', 'Y', 'COLOR'], opt: false, label: 'blk_mssd_pixel' },
        { key: 'contrast', method: 'contrast', params: ['LEVEL'], opt: false, label: 'blk_mssd_contrast' },
        { key: 'invert', method: 'invert', params: ['FLAG'], opt: false, label: 'blk_mssd_invert' },
        { key: 'scroll', method: 'scroll', params: ['DX', 'DY'], opt: false, label: 'blk_mssd_scroll' },
        { key: 'hline', method: 'hline', params: ['X', 'Y', 'W', 'COLOR'], opt: true, label: 'blk_mssd_hline' },
        { key: 'vline', method: 'vline', params: ['X', 'Y', 'H', 'COLOR'], opt: true, label: 'blk_mssd_vline' },
        { key: 'line', method: 'line', params: ['X1', 'Y1', 'X2', 'Y2', 'COLOR'], opt: true, label: 'blk_mssd_line' },
        { key: 'rect', method: 'rect', params: ['X', 'Y', 'W', 'H', 'COLOR'], opt: true, label: 'blk_mssd_rect' },
        { key: 'fill_rect', method: 'fill_rect', params: ['X', 'Y', 'W', 'H', 'COLOR'], opt: true, label: 'blk_mssd_fill_rect' },
    ];
    const SSD_CMDS = ['show', 'poweroff', 'poweron'];
    const SSD_DEFAULT_VALUE = p => (p === 'TEXT' ? "''" : '0');

    let oledDefined = false;
    function defineOledShared(PY, t) {
        if (oledDefined) return;
        oledDefined = true;
        const OLED_COLOUR = '#0e7490';

        function defineBlocks() {
            const stmtBlocks = SSD_STMT.map(sp => ({
                type: 'ssd_' + sp.key,
                message0: '%1 ' + t(sp.label) + sp.params.map((p, i) => ' ' + p.toLowerCase() + ' %' + (i + 2)).join(''),
                args0: [{ type: 'input_value', name: 'OLED' }].concat(sp.params.map(p => ({ type: 'input_value', name: p }))),
                previousStatement: null, nextStatement: null, colour: OLED_COLOUR, inputsInline: true,
                tooltip: 'oled.' + sp.method + '(...)',
            }));
            Blockly.defineBlocksWithJsonArray([
                { type: 'ssd_import', message0: 'import ssd1306', previousStatement: null, nextStatement: null, colour: OLED_COLOUR },
                { type: 'ssd_obj', message0: t('blk_mssd_obj') + ' %1 × %2 %3', args0: [
                    { type: 'input_value', name: 'W' }, { type: 'input_value', name: 'H' }, { type: 'input_value', name: 'I2C' } ],
                  output: 'SSD1306', colour: OLED_COLOUR, inputsInline: true, tooltip: 'ssd1306.SSD1306_I2C(width, height, i2c)' },
                { type: 'ssd_cmd', message0: '%1 ' + t('blk_mssd_cmd') + ' %2', args0: [
                    { type: 'input_value', name: 'OLED' },
                    { type: 'field_dropdown', name: 'CMD', options: SSD_CMDS.map(c => [c, c]) } ],
                  previousStatement: null, nextStatement: null, colour: OLED_COLOUR, inputsInline: true, tooltip: 'oled.show() / poweroff() / poweron()' },
                { type: 'ssd_pixel_get', message0: '%1 ' + t('blk_mssd_pixel_get') + ' x %2 y %3', args0: [
                    { type: 'input_value', name: 'OLED' }, { type: 'input_value', name: 'X' }, { type: 'input_value', name: 'Y' } ],
                  output: 'Number', colour: OLED_COLOUR, inputsInline: true, tooltip: 'oled.pixel(x, y)' },
            ].concat(stmtBlocks));
        }
        defineBlocks();
        
        if (UpyHooks.list('blockRedefiner').indexOf(defineBlocks) === -1) UpyHooks.on('blockRedefiner', defineBlocks);

        PY['ssd_import'] = () => 'import ssd1306\n';
        PY['ssd_obj'] = b => [`ssd1306.SSD1306_I2C(${root.valueToCode(b, 'W', '128')}, ${root.valueToCode(b, 'H', '64')}, ${root.valueToCode(b, 'I2C', 'i2c')})`, 0];
        PY['ssd_cmd'] = b => {
            const o = root.valueToCode(b, 'OLED', '');
            return o ? `${o}.${b.getFieldValue('CMD')}()\n` : '';
        };
        PY['ssd_pixel_get'] = b => {
            const o = root.valueToCode(b, 'OLED', '');
            return o ? [`${o}.pixel(${root.valueToCode(b, 'X', '0')}, ${root.valueToCode(b, 'Y', '0')})`, 0] : ['', 0];
        };
        SSD_STMT.forEach(sp => {
            PY['ssd_' + sp.key] = b => {
                const o = root.valueToCode(b, 'OLED', '');
                if (!o) return '';
                const args = [];
                sp.params.forEach(p => {
                    const optLast = sp.opt && p === 'COLOR';
                    const v = root.valueToCode(b, p, optLast ? '' : SSD_DEFAULT_VALUE(p));
                    if (optLast && !v) return;          // необов'язковий колір: без нього в коді його немає
                    args.push(v);
                });
                return `${o}.${sp.method}(${args.join(', ')})\n`;
            };
        });

        // Розпізнавачі (лише відомі форми; решта лишається сирим кодом)
        UpyHooks.prepend('lineRecognizer', function (text, idx) {
            if (!mcuOn()) return null;
            if (text === 'import ssd1306') return { xml: '<block type="ssd_import"></block>', nextIdx: idx + 1 };
            const mo = text.match(/^([A-Za-z_]\w*)\.(\w+)\((.*)\)$/);
            if (!mo || !root.__machineOledNames.has(mo[1])) return null;
            const method = mo[2];
            const argText = mo[3].trim();
            const oled = `<value name="OLED">${parseExpr(mo[1])}</value>`;
            if (SSD_CMDS.indexOf(method) !== -1) {
                if (argText !== '') return null;
                return { xml: `<block type="ssd_cmd">${oled}<field name="CMD">${method}</field></block>`, nextIdx: idx + 1 };
            }
            const sp = SSD_STMT.find(x => x.method === method);
            if (!sp) return null;
            const args = argText === '' ? [] : splitTopLevelComma(argText).map(x => x.trim());
            const n = sp.params.length;
            const required = sp.opt ? n - 1 : n;
            if (args.length < required || args.length > n) return null;
            let xml = `<block type="ssd_${sp.key}">${oled}`;
            sp.params.forEach((p, i) => { if (i < args.length) xml += `<value name="${p}">${parseExpr(args[i])}</value>`; });
            xml += '</block>';
            return { xml, nextIdx: idx + 1 };
        });
        UpyHooks.on('exprRecognizer', function (s) {
            if (!mcuOn()) return null;
            let m;
            if (root.__machineImported.oled && (m = s.match(/^ssd1306\.SSD1306_I2C\((.*)\)$/))) {
                const a = splitTopLevelComma(m[1]).map(x => x.trim());
                if (a.length !== 3) return null;
                return `<block type="ssd_obj"><value name="W">${parseExpr(a[0])}</value><value name="H">${parseExpr(a[1])}</value><value name="I2C">${parseExpr(a[2])}</value></block>`;
            }
            if ((m = s.match(/^([A-Za-z_]\w*)\.pixel\((.*)\)$/)) && root.__machineOledNames.has(m[1])) {
                const a = splitTopLevelComma(m[2]).map(x => x.trim());
                if (a.length !== 2) return null;
                return `<block type="ssd_pixel_get"><value name="OLED">${parseExpr(m[1])}</value><value name="X">${parseExpr(a[0])}</value><value name="Y">${parseExpr(a[1])}</value></block>`;
            }
            return null;
        });
    }

    const defined = {};

    // ----- блоки для кожної плати окремо: «from machine import», Pin, I2C -----
    function define(cfg) {
        const P = cfg.prefix;
        const t = cfg.t || root.t;
        const COLOUR = cfg.colour;
        const PY = cfg.ctx.PY;
        if (!defined[P]) {
            defined[P] = true;
            const isOn = cfg.enabled;
            const classOpts = NAMES.map(n => [n, n]);
            const pinOpts = [['OUT', 'OUT'], ['IN', 'IN']];

            function defineBlocks() {
                Blockly.defineBlocksWithJsonArray([
                    { type: P + '_from_machine', message0: t('blk_from_machine') + ' %1', args0: [{ type: 'input_dummy', name: 'SLOTS' }],
                      previousStatement: null, nextStatement: null,
                      colour: COLOUR, mutator: P + '_from_mutator', tooltip: t('blktip_from_machine') },
                    { type: P + '_from_container', message0: t('blk_from_machine'),
                      message1: '%1', args1: [{ type: 'input_statement', name: 'STACK' }], colour: COLOUR },
                    { type: P + '_from_item', message0: t('blk_from_slot'), previousStatement: null, nextStatement: null, colour: COLOUR },
                    { type: P + '_pin_obj', message0: t('blk_pin_obj'), args0: [
                        { type: 'field_number', name: 'PIN', value: cfg.defaults.pin, min: 0, max: 39, precision: 1 },
                        { type: 'field_dropdown', name: 'MODE', options: pinOpts } ],
                      output: 'Pin', colour: COLOUR, tooltip: 'Pin(2, Pin.OUT)' },
                    { type: P + '_i2c_obj', message0: t('blk_i2c_obj'), args0: [
                        { type: 'field_number', name: 'ID', value: 0, min: 0, max: 1, precision: 1 },
                        { type: 'field_number', name: 'SCL', value: cfg.defaults.scl, min: 0, max: 39, precision: 1 },
                        { type: 'field_number', name: 'SDA', value: cfg.defaults.sda, min: 0, max: 39, precision: 1 },
                        { type: 'field_number', name: 'FREQ', value: 400000, min: 1000, precision: 1 } ],
                      output: 'I2C', colour: COLOUR, tooltip: 'I2C(0, scl=Pin(22), sda=Pin(21), freq=400000)' },
                ]);
            }
            defineBlocks();
            
            if (UpyHooks.list('blockRedefiner').indexOf(defineBlocks) === -1) UpyHooks.on('blockRedefiner', defineBlocks);

            // ----- мутатор: слоти з випадаючими списками (кнопка «+») -----
            const mixin = {
                slots: 0,
                getSlots() { return this.slots || 0; },
                saveExtraState() {
                    const names = [];
                    for (let i = 0; i < this.getSlots(); i++) names.push(this.getFieldValue('CLASS' + i));
                    return { slots: this.getSlots(), names };
                },
                loadExtraState(state) {
                    this.slots = (state && state.slots) || 0;
                    this.updateShape_();
                    ((state && state.names) || []).forEach((n, i) => this.setFieldValue(n, 'CLASS' + i));
                },
                mutationToDom() {
                    const el = Blockly.utils.xml.createElement('mutation');
                    el.setAttribute('slots', String(this.getSlots()));
                    return el;
                },
                domToMutation(el) {
                    this.slots = parseInt(el.getAttribute('slots') || '0', 10) || 0;
                    this.updateShape_();
                },
                decompose(ws) {
                    const container = ws.newBlock(P + '_from_container');
                    container.initSvg();
                    let conn = container.getInput('STACK').connection;
                    for (let i = 0; i < this.getSlots(); i++) {
                        const item = ws.newBlock(P + '_from_item');
                        item.initSvg();
                        conn.connect(item.previousConnection);
                        conn = item.nextConnection;
                    }
                    return container;
                },
                compose(container) {
                    let n = 0;
                    let item = container.getInputTargetBlock('STACK');
                    while (item) { n++; item = item.getNextBlock(); }
                    this.slots = n;
                    this.updateShape_();
                },
                updateShape_() {
                    // Слоти — у тому самому вході, що й текст (справа від тексту, в один рядок)
                    const want = this.getSlots();
                    const vals = [];
                    for (let i = 0; i < want; i++) vals.push(this.getFieldValue('CLASS' + i) || classOpts[0][1]);
                    const inp = this.getInput('SLOTS');
                    const prev = this.shownSlots || 0;
                    for (let i = 0; i < Math.max(prev, want); i++) {
                        if (this.getField('CLASS' + i)) inp.removeField('CLASS' + i);
                        if (this.getField('SEP' + i)) inp.removeField('SEP' + i);
                    }
                    for (let i = 0; i < want; i++) {
                        if (i) inp.appendField(new Blockly.FieldLabel(','), 'SEP' + i);
                        inp.appendField(new Blockly.FieldDropdown(classOpts), 'CLASS' + i);
                        this.setFieldValue(vals[i], 'CLASS' + i);
                    }
                    this.shownSlots = want;
                },
            };
            if (!root.__machineMutatorDefined) root.__machineMutatorDefined = {};
            if (!root.__machineMutatorDefined[P]) {
                root.__machineMutatorDefined[P] = true;
                Blockly.Extensions.registerMutator(P + '_from_mutator', mixin, undefined, [P + '_from_item']);
            }

            PY[P + '_from_machine'] = b => {
                const names = [];
                for (let i = 0; i < b.getSlots(); i++) names.push(b.getFieldValue('CLASS' + i));
                return names.length ? 'from machine import ' + names.join(', ') + '\n' : '';
            };
            PY[P + '_pin_obj'] = b => [`Pin(${b.getFieldValue('PIN')}, Pin.${b.getFieldValue('MODE')})`, 0];
            PY[P + '_i2c_obj'] = b => [`I2C(${b.getFieldValue('ID')}, scl=Pin(${b.getFieldValue('SCL')}), sda=Pin(${b.getFieldValue('SDA')}), freq=${b.getFieldValue('FREQ')})`, 0];

            const on = () => !!isOn();
            if (!root.__machineRecognizers) root.__machineRecognizers = {};
            if (!root.__machineRecognizers[P]) {
                root.__machineRecognizers[P] = true;
                UpyHooks.on('lineRecognizer', function (text, idx) {
                    if (!on()) return null;
                    const m = text.match(IMPORT_RE);
                    if (!m) return null;
                    const names = m[1].split(',').map(s => s.trim());
                    if (!names.every(n => NAMES.includes(n))) return null;
                    names.forEach(n => imported(P).add(n));
                    const fields = names.map((n, i) => `<field name="CLASS${i}">${n}</field>`).join('');
                    return { xml: `<block type="${P}_from_machine"><mutation slots="${names.length}"></mutation>${fields}</block>`, nextIdx: idx + 1 };
                });
                UpyHooks.on('exprRecognizer', function (s) {
                    if (!on()) return null;
                    let m;
                    if (imported(P).has('Pin') && (m = s.match(/^Pin\((\d+), Pin\.(OUT|IN)\)$/))) {
                        return `<block type="${P}_pin_obj"><field name="PIN">${m[1]}</field><field name="MODE">${m[2]}</field></block>`;
                    }
                    if (imported(P).has('I2C') && imported(P).has('Pin') &&
                        (m = s.match(/^I2C\((\d+), scl=Pin\((\d+)\), sda=Pin\((\d+)\), freq=(\d+)\)$/))) {
                        return `<block type="${P}_i2c_obj"><field name="ID">${m[1]}</field><field name="SCL">${m[2]}</field><field name="SDA">${m[3]}</field><field name="FREQ">${m[4]}</field></block>`;
                    }
                    return null;
                });
            }
        }
        // Спільний LCD — один раз для обох плат
        defineShared(PY, t);
        defineOledShared(PY, t);
    }

    // XML для категорії плати: «from machine import», Pin, I2C (без LCD)
    function categoryBlocksXml(P) {
        return `<block type="${P}_from_machine"></block>\n    <block type="${P}_pin_obj"></block>\n    <block type="${P}_i2c_obj"></block>`;
    }

    // XML спільної категорії LCD (однакова для обох плат)
    function lcdCategoryXml() {
        return `<category name="LCD" colour="${LCD_COLOUR}" data-i18n-cat="cat_lcd">
    <block type="lcd_import"></block>
    <block type="lcd_obj"></block>
    <block type="lcd_clear"></block>
    <block type="lcd_putstr"><value name="TEXT"><shadow type="text"><field name="TEXT">Hello</field></shadow></value></block>
    <block type="lcd_move_to"></block>
    <block type="lcd_cmd"></block>
</category>`;
    }

    function oledCategoryXml() {
        const shadow = (name, val, text) => text
            ? `<value name="${name}"><shadow type="text"><field name="TEXT">${val}</field></shadow></value>`
            : `<value name="${name}"><shadow type="math_number"><field name="NUM">${val}</field></shadow></value>`;
        const stmt = SSD_STMT.map(sp => {
            const extra = sp.key === 'fill' ? shadow('COLOR', 0, false)
                : sp.key === 'text' ? shadow('TEXT', 'Hello', true) + shadow('X', 0, false) + shadow('Y', 0, false)
                : '';
            return `    <block type="ssd_${sp.key}">${extra}</block>`;
        }).join('\n');
        return `<category name="OLED (SSD1306)" colour="#0e7490" data-i18n-cat="cat_oled">
    <block type="ssd_import"></block>
    <block type="ssd_obj">${shadow('W', 128, false)}${shadow('H', 64, false)}</block>
    <block type="ssd_cmd"></block>
    <block type="ssd_pixel_get"></block>
${stmt}
</category>`;
    }

    root.MachineImport = { define, categoryBlocksXml, lcdCategoryXml, oledCategoryXml, NAMES };
})(typeof window !== 'undefined' ? window : globalThis);
