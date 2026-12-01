// =====================================================================
// extensions/pico-motor.js — модуль «Мотори (Waveshare Pico Motor Driver)».
// =====================================================================
// Видимий лише коли увімкнено Raspberry Pi Pico (requires: 'pico' у MODULE_CATALOG).
// Блоки генерують Python для бібліотеки waveshareMD (libraries/waveshareMD.py),
// яка сама потребує pca9685. Імпорт waveshareMD — у групі «Старт».
//
// Двосторонній парсинг: кожен блок має PY-генератор, а кожен згенерований рядок
// розпізнається назад у той самий блок (UPY_LINE_RECOGNIZERS). Тести:
// tests/pico-motor.test.js і tests/pico-motor-roundtrip.test.js.
// =====================================================================

registerExtension('pico_motor', function (ctx) {
    const PY = ctx.PY;
    const valueToCode = ctx.valueToCode;
    const toIdentifier = ctx.toIdentifier;
    const COLOUR = '#0d9488';

    function ident(b, name, fallback) {
        return toIdentifier(b.getFieldValue(name) || fallback);
    }

    // Визначення блоків з перекладами. Перевизначаються при зміні мови
    // (UPY_BLOCK_REDEFINERS — той самий механізм, що в Tkinter).
    function defineMotorBlocks() {
        Blockly.defineBlocksWithJsonArray([
            // ===== Старт: імпорт =====
            { type: 'import_waveshare_md', message0: 'import waveshareMD', previousStatement: null, nextStatement: null, colour: COLOUR,
              tooltip: t('blktip_motor_import') },
            // ===== Мотори =====
            { type: 'motor_init', message0: t('blk_motor_init'),
              args0: [
                  { type: 'field_input', name: 'VAR', text: 'md' },
                  { type: 'field_number', name: 'SDA', value: 20, min: 0, max: 29, precision: 1 },
                  { type: 'field_number', name: 'SCL', value: 21, min: 0, max: 29, precision: 1 },
              ],
              previousStatement: null, nextStatement: null, colour: COLOUR,
              tooltip: t('blktip_motor_init') },
            { type: 'motor_set', message0: t('blk_motor_set'),
              args0: [
                  { type: 'field_dropdown', name: 'MOTOR', options: [['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D']] },
                  { type: 'field_input', name: 'VAR', text: 'md' },
                  { type: 'input_value', name: 'SPEED', check: 'Number' },
              ],
              previousStatement: null, nextStatement: null, colour: COLOUR,
              tooltip: t('blktip_motor_set') },
            { type: 'motor_stop', message0: t('blk_motor_stop'),
              args0: [
                  { type: 'field_dropdown', name: 'MOTOR', options: [['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D']] },
                  { type: 'field_input', name: 'VAR', text: 'md' },
              ],
              previousStatement: null, nextStatement: null, colour: COLOUR,
              tooltip: t('blktip_motor_stop') },
            { type: 'motor_stop_all', message0: t('blk_motor_stop_all'),
              args0: [{ type: 'field_input', name: 'VAR', text: 'md' }],
              previousStatement: null, nextStatement: null, colour: COLOUR,
              tooltip: t('blktip_motor_stop_all') },
        ]);
    }
    defineMotorBlocks();
    
    if (UpyHooks.list('blockRedefiner').indexOf(defineMotorBlocks) === -1) {
        UpyHooks.on('blockRedefiner', defineMotorBlocks);
    }

    // ----- генератори коду -----
    PY['import_waveshare_md'] = () => 'import waveshareMD\n';
    PY['motor_init'] = b => `${ident(b, 'VAR', 'md')} = waveshareMD.MotorDriver(machine.I2C(0, scl=machine.Pin(${b.getFieldValue('SCL')}), sda=machine.Pin(${b.getFieldValue('SDA')})))\n`;
    PY['motor_set'] = b => `${ident(b, 'VAR', 'md')}.motor('${b.getFieldValue('MOTOR')}', ${valueToCode(b, 'SPEED', '0')})\n`;
    PY['motor_stop'] = b => `${ident(b, 'VAR', 'md')}.stop('${b.getFieldValue('MOTOR')}')\n`;
    PY['motor_stop_all'] = b => `${ident(b, 'VAR', 'md')}.stop_all()\n`;

    // ----- розпізнавачі рядків коду (двосторонній парсинг) -----
    if (!window.__picoMotorRecognizerRegistered) {
        window.__picoMotorRecognizerRegistered = true;
        UpyHooks.on('lineRecognizer', function (text, idx) {
            let m;
            if (text === 'import waveshareMD') {
                return { xml: '<block type="import_waveshare_md"></block>', nextIdx: idx + 1 };
            }
            m = text.match(/^([A-Za-z_]\w*) = waveshareMD\.MotorDriver\(machine\.I2C\(0, scl=machine\.Pin\((\d+)\), sda=machine\.Pin\((\d+)\)\)\)$/);
            if (m) {
                return { xml: `<block type="motor_init"><field name="VAR">${m[1]}</field><field name="SDA">${m[3]}</field><field name="SCL">${m[2]}</field></block>`, nextIdx: idx + 1 };
            }
            m = text.match(/^([A-Za-z_]\w*)\.motor\(['"]([A-D])['"], (.+)\)$/);
            if (m) {
                return { xml: `<block type="motor_set"><field name="VAR">${m[1]}</field><field name="MOTOR">${m[2]}</field><value name="SPEED">${parseExpr(m[3])}</value></block>`, nextIdx: idx + 1 };
            }
            m = text.match(/^([A-Za-z_]\w*)\.stop\(['"]([A-D])['"]\)$/);
            if (m) {
                return { xml: `<block type="motor_stop"><field name="VAR">${m[1]}</field><field name="MOTOR">${m[2]}</field></block>`, nextIdx: idx + 1 };
            }
            m = text.match(/^([A-Za-z_]\w*)\.stop_all\(\)$/);
            if (m) {
                return { xml: `<block type="motor_stop_all"><field name="VAR">${m[1]}</field></block>`, nextIdx: idx + 1 };
            }
            return null;
        });
    }

    return {
        colour: COLOUR,
        categoryXml: `
<category name="Motors" colour="${COLOUR}" data-i18n-cat="cat_motors">
    <block type="motor_init"></block>
    <block type="motor_set">
        <value name="SPEED"><shadow type="math_number"><field name="NUM">50</field></shadow></value>
    </block>
    <block type="motor_stop"></block>
    <block type="motor_stop_all"></block>
</category>`,
        // Імпорт — у групі «Старт» разом з модулем
        startBlocksXml: '<block type="import_waveshare_md"></block>',
    };
});
