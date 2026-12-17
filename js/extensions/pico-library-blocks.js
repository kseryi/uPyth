/* global parseExpr, splitTopLevelComma, UpyHooks, t, leaf, leafWithValue, restoreCategoryToToolbox, removeCategoryFromToolbox, addStartBlocks, removeStartBlocks, updateToolboxNow */
// js/extensions/pico-library-blocks.js — блоки бібліотек Pico/ESP32 і їх показ у тулбоксі.
// Залежності передаються явно (deps), а не з замикання pico.js. Завантажується ДО pico.js (index.htm).
(function (root) {
    // Назви об'єктів NeoPixel: фіксований набір (np, np1 … np9). Не потрапляють у загальні змінні.
    const NP_NAMES = ['np', 'np1', 'np2', 'np3', 'np4', 'np5', 'np6', 'np7', 'np8', 'np9'];
    const NP_COLOUR = '#e11d48', NP_CREATE_COLOUR = '#0284c7';
    // NeoPixel: розпізнавач з ПРІОРИТЕТОМ (prepend) — реєструється один раз при завантаженні файлу,
    // не залежить від вибору бібліотеки і від порядку інших розпізнавачів.
    function neopixelLineRecognizer(text, idx) {
        let m;
        // micro:bit: свої блоки NeoPixel (show/clear, піни pinN) — того ж вигляду, але без machine.Pin і .write()
        if (window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU() === 'microbit') return null;
        // NeoPixel: точні форми трьох блоків з овальними комірками (будь-які вирази в комірках)
        if ((m = text.match(/^(\w+)\s*=\s*neopixel\.NeoPixel\((.*)\)$/)) && NP_NAMES.indexOf(m[1]) !== -1) {
            const a = splitTopLevelComma(m[2]).map(x => x.trim());
            const pin = a.length === 2 ? a[0].match(/^machine\.Pin\((.*)\)$/) : null;
            if (pin) return { xml: `<block type="np_create"><field name="VAR">${m[1]}</field><value name="PIN">${parseExpr(pin[1])}</value><value name="COUNT">${parseExpr(a[1])}</value></block>`, nextIdx: idx + 1 };
        }
        if ((m = text.match(/^(\w+)\[(.*)\] = \((.*)\)$/)) && NP_NAMES.indexOf(m[1]) !== -1) {
            const c = splitTopLevelComma(m[3]).map(x => x.trim());
            if (c.length === 3) return { xml: `<block type="np_set"><field name="VAR">${m[1]}</field><value name="INDEX">${parseExpr(m[2])}</value><value name="R">${parseExpr(c[0])}</value><value name="G">${parseExpr(c[1])}</value><value name="B">${parseExpr(c[2])}</value></block>`, nextIdx: idx + 1 };
        }
        if ((m = text.match(/^(\w+)\.fill\(\((.*)\)\)$/)) && NP_NAMES.indexOf(m[1]) !== -1) {
            const c = splitTopLevelComma(m[2]).map(x => x.trim());
            if (c.length === 3) return { xml: `<block type="np_fill"><field name="VAR">${m[1]}</field><value name="R">${parseExpr(c[0])}</value><value name="G">${parseExpr(c[1])}</value><value name="B">${parseExpr(c[2])}</value></block>`, nextIdx: idx + 1 };
        }
        if ((m = text.match(/^(\w+)\.write\(\)$/)) && NP_NAMES.indexOf(m[1]) !== -1)
            return { xml: `<block type="np_write"><field name="VAR">${m[1]}</field></block>`, nextIdx: idx + 1 };
        return null;
    }
    if (!root.__npLineRecognizerRegistered) {
        root.__npLineRecognizerRegistered = true;
        UpyHooks.prepend('lineRecognizer', neopixelLineRecognizer);
    }
    function defineLibraryBlocks(deps) {
        const { PY, valueToCode, escapeXml, ident, LIB_MODULES } = deps;
                // ---------- neopixel (вбудований) ----------
            Blockly.defineBlocksWithJsonArray([
                { type: "neopixel_create", message0: t('blk_neopixel_create'), args0: [
                    { type: "field_input", name: "VAR", text: "np" },
                    { type: "field_number", name: "PIN", value: 0, min: 0, max: 28, precision: 1 },
                    { type: "field_number", name: "COUNT", value: 8, min: 1, precision: 1 }
                ], previousStatement: null, nextStatement: null, colour: '#e11d48', tooltip: "np = neopixel.NeoPixel(machine.Pin(0), 8)" },
                { type: "neopixel_set", message0: t('blk_neopixel_set'), args0: [
                    { type: "field_input", name: "VAR", text: "np" },
                    { type: "field_number", name: "INDEX", value: 0, min: 0, precision: 1 },
                    { type: "field_number", name: "R", value: 255, min: 0, max: 255, precision: 1 },
                    { type: "field_number", name: "G", value: 0, min: 0, max: 255, precision: 1 },
                    { type: "field_number", name: "B", value: 0, min: 0, max: 255, precision: 1 }
                ], previousStatement: null, nextStatement: null, colour: '#e11d48', tooltip: "np[0] = (255, 0, 0)" },
                { type: "neopixel_fill", message0: t('blk_neopixel_fill'), args0: [
                    { type: "field_input", name: "VAR", text: "np" },
                    { type: "field_number", name: "R", value: 0, min: 0, max: 255, precision: 1 },
                    { type: "field_number", name: "G", value: 0, min: 0, max: 255, precision: 1 },
                    { type: "field_number", name: "B", value: 0, min: 0, max: 255, precision: 1 }
                ], previousStatement: null, nextStatement: null, colour: '#e11d48', tooltip: t('blktip_neopixel_fill') },
                { type: "np_create", message0: '%1 ' + t('blk_np_create') + ' ' + t('blk_np_pin') + ' %2 ' + t('blk_np_count') + ' %3', args0: [
                    { type: "field_dropdown", name: "VAR", options: NP_NAMES.map(n => [n, n]) },
                    { type: "input_value", name: "PIN" },
                    { type: "input_value", name: "COUNT" }
                ], previousStatement: null, nextStatement: null, colour: NP_CREATE_COLOUR, inputsInline: true, tooltip: "np = neopixel.NeoPixel(machine.Pin(pin), count)" },
                { type: "np_set", message0: '%1 ' + t('blk_np_set') + ' [%2] = (%3, %4, %5)', args0: [
                    { type: "field_dropdown", name: "VAR", options: NP_NAMES.map(n => [n, n]) },
                    { type: "input_value", name: "INDEX" },
                    { type: "input_value", name: "R" },
                    { type: "input_value", name: "G" },
                    { type: "input_value", name: "B" }
                ], previousStatement: null, nextStatement: null, colour: NP_COLOUR, inputsInline: true, tooltip: "np[index] = (r, g, b)" },
                { type: "np_fill", message0: '%1 ' + t('blk_np_fill') + ' (%2, %3, %4)', args0: [
                    { type: "field_dropdown", name: "VAR", options: NP_NAMES.map(n => [n, n]) },
                    { type: "input_value", name: "R" },
                    { type: "input_value", name: "G" },
                    { type: "input_value", name: "B" }
                ], previousStatement: null, nextStatement: null, colour: NP_COLOUR, inputsInline: true, tooltip: "np.fill((r, g, b))" },
                { type: "np_write", message0: '%1 ' + t('blk_np_write'), args0: [
                    { type: "field_dropdown", name: "VAR", options: NP_NAMES.map(n => [n, n]) }
                ], previousStatement: null, nextStatement: null, colour: NP_COLOUR, inputsInline: true, tooltip: "np.write()" },
                { type: "neopixel_write", message0: t('blk_neopixel_write'), args0: [{ type: "field_input", name: "VAR", text: "np" }], previousStatement: null, nextStatement: null, colour: '#be123c', tooltip: t('blktip_neopixel_write') }
            ]);
            PY['neopixel_create'] = b => `${ident(b, 'VAR', 'np')} = neopixel.NeoPixel(machine.Pin(${b.getFieldValue('PIN')}), ${b.getFieldValue('COUNT')})\n`;
            PY['neopixel_set'] = b => `${ident(b, 'VAR', 'np')}[${b.getFieldValue('INDEX')}] = (${b.getFieldValue('R')}, ${b.getFieldValue('G')}, ${b.getFieldValue('B')})\n`;
            PY['neopixel_fill'] = b => {
                const v = ident(b, 'VAR', 'np');
                return `for _i in range(len(${v})):\n    ${v}[_i] = (${b.getFieldValue('R')}, ${b.getFieldValue('G')}, ${b.getFieldValue('B')})\n`;
            };
            PY['neopixel_write'] = b => `${ident(b, 'VAR', 'np')}.write()\n`;
            PY['np_create'] = b => `${b.getFieldValue('VAR')} = neopixel.NeoPixel(machine.Pin(${valueToCode(b, 'PIN', '0')}), ${valueToCode(b, 'COUNT', '8')})\n`;
            PY['np_set'] = b => `${b.getFieldValue('VAR')}[${valueToCode(b, 'INDEX', '0')}] = (${valueToCode(b, 'R', '0')}, ${valueToCode(b, 'G', '0')}, ${valueToCode(b, 'B', '0')})\n`;
            PY['np_write'] = b => `${b.getFieldValue('VAR')}.write()\n`;
            PY['np_fill'] = b => `${b.getFieldValue('VAR')}.fill((${valueToCode(b, 'R', '0')}, ${valueToCode(b, 'G', '0')}, ${valueToCode(b, 'B', '0')}))\n`;
            LIB_MODULES['neopixel'] = {
                colour: '#e11d48',
                categoryXml: `<category name="NeoPixel" colour="#e11d48"><block type="np_create"><value name="PIN"><shadow type="math_number"><field name="NUM">2</field></shadow></value><value name="COUNT"><shadow type="math_number"><field name="NUM">8</field></shadow></value></block><block type="np_set"><value name="INDEX"><shadow type="math_number"><field name="NUM">0</field></shadow></value><value name="R"><shadow type="math_number"><field name="NUM">255</field></shadow></value><value name="G"><shadow type="math_number"><field name="NUM">0</field></shadow></value><value name="B"><shadow type="math_number"><field name="NUM">0</field></shadow></value></block><block type="np_fill"><value name="R"><shadow type="math_number"><field name="NUM">255</field></shadow></value><value name="G"><shadow type="math_number"><field name="NUM">0</field></shadow></value><value name="B"><shadow type="math_number"><field name="NUM">0</field></shadow></value></block><block type="np_write"></block></category>`,
                startBlocksXml: '<block type="import_neopixel"></block>'
            };


            // ---------- dht (вбудований) ----------
            Blockly.defineBlocksWithJsonArray([
                { type: "dht_create", message0: t('blk_dht_create'), args0: [
                    { type: "field_input", name: "VAR", text: "sensor" },
                    { type: "field_dropdown", name: "TYPE", options: [["DHT22", "DHT22"], ["DHT11", "DHT11"]] },
                    { type: "input_value", name: "PIN" }
                ], previousStatement: null, nextStatement: null, colour: '#0ea5e9', tooltip: "sensor = dht.DHT22(machine.Pin(15))" },
                { type: "dht_measure", message0: t('blk_dht_measure'), args0: [{ type: "field_input", name: "VAR", text: "sensor" }], previousStatement: null, nextStatement: null, colour: '#0ea5e9', tooltip: t('blktip_dht_measure') },
                { type: "dht_temperature", message0: t('blk_dht_temperature'), args0: [{ type: "field_input", name: "VAR", text: "sensor" }], output: "Number", colour: '#0ea5e9', tooltip: "sensor.temperature()" },
                { type: "dht_humidity", message0: t('blk_dht_humidity'), args0: [{ type: "field_input", name: "VAR", text: "sensor" }], output: "Number", colour: '#0ea5e9', tooltip: "sensor.humidity()" }
            ]);
            PY['dht_create'] = b => `${ident(b, 'VAR', 'sensor')} = dht.${b.getFieldValue('TYPE')}(${valueToCode(b, 'PIN', 'machine.Pin(4)')})\n`;
            PY['dht_measure'] = b => `${ident(b, 'VAR', 'sensor')}.measure()\n`;
            PY['dht_temperature'] = b => [`${ident(b, 'VAR', 'sensor')}.temperature()`, 0];
            PY['dht_humidity'] = b => [`${ident(b, 'VAR', 'sensor')}.humidity()`, 0];
            LIB_MODULES['dht'] = {
                colour: '#0ea5e9',
                categoryXml: `<category name="${escapeXml(t('blkcat_dht'))}" colour="#0ea5e9"><block type="dht_create"><value name="PIN"><block type="py_pin"><field name="MOD">machine.</field><value name="NUM"><shadow type="math_number"><field name="NUM">4</field></shadow></value></block></value></block><block type="dht_measure"></block><block type="dht_temperature"></block><block type="dht_humidity"></block></category>`,
                startBlocksXml: '<block type="import_dht"></block>'
            };

            // ---------- ds18b20 (вбудовані onewire + ds18x20) ----------
            Blockly.defineBlocksWithJsonArray([
                { type: "ds18b20_create", message0: t('blk_ds18b20_create'), args0: [
                    { type: "field_input", name: "VAR", text: "ds" },
                    { type: "input_value", name: "PIN" }
                ], previousStatement: null, nextStatement: null, colour: '#0ea5e9', tooltip: "ds = ds18x20.DS18X20(onewire.OneWire(machine.Pin(2)))" },
                { type: "ds18b20_scan", message0: t('blk_ds18b20_scan'), args0: [
                    { type: "field_input", name: "ROMS", text: "roms" },
                    { type: "field_input", name: "VAR", text: "ds" }
                ], previousStatement: null, nextStatement: null, colour: '#0ea5e9', tooltip: t('blktip_ds18b20_scan') },
                { type: "ds18b20_convert", message0: t('blk_ds18b20_convert'), args0: [{ type: "field_input", name: "VAR", text: "ds" }], previousStatement: null, nextStatement: null, colour: '#0ea5e9', tooltip: t('blktip_ds18b20_convert') },
                { type: "ds18b20_temp", message0: t('blk_ds18b20_temp'), args0: [
                    { type: "field_input", name: "VAR", text: "ds" },
                    { type: "field_input", name: "ROMS", text: "roms" }
                ], output: "Number", colour: '#0ea5e9', tooltip: t('blktip_ds18b20_temp') }
            ]);
            PY['ds18b20_create'] = b => `${ident(b, 'VAR', 'ds')} = ds18x20.DS18X20(onewire.OneWire(${valueToCode(b, 'PIN', 'machine.Pin(2)')}))\n`;
            PY['ds18b20_scan'] = b => `${ident(b, 'ROMS', 'roms')} = ${ident(b, 'VAR', 'ds')}.scan()\n`;
            PY['ds18b20_convert'] = b => `${ident(b, 'VAR', 'ds')}.convert_temp()\n`;
            PY['ds18b20_temp'] = b => [`${ident(b, 'VAR', 'ds')}.read_temp(${ident(b, 'ROMS', 'roms')}[0])`, 0];
            LIB_MODULES['ds18b20'] = {
                colour: '#0ea5e9',
                categoryXml: `<category name="${escapeXml(t('blkcat_ds18b20'))}" colour="#0ea5e9"><block type="ds18b20_create"><value name="PIN"><block type="py_pin"><field name="MOD">machine.</field><value name="NUM"><shadow type="math_number"><field name="NUM">2</field></shadow></value></block></value></block><block type="ds18b20_scan"></block><block type="ds18b20_convert"></block><block type="ds18b20_temp"></block></category>`,
                startBlocksXml: '<block type="py_import"><field name="MODULE">onewire</field><next><block type="py_import"><field name="MODULE">ds18x20</field></block></next></block>'
            };

            // ---------- hcsr04 (потребує імпортований .py) ----------
            Blockly.defineBlocksWithJsonArray([
                { type: "hcsr04_create", message0: t('blk_hcsr04_create'), args0: [
                    { type: "field_input", name: "VAR", text: "sonar" },
                    { type: "field_number", name: "TRIG", value: 5, min: 0, max: 28, precision: 1 },
                    { type: "field_number", name: "ECHO", value: 18, min: 0, max: 28, precision: 1 }
                ], previousStatement: null, nextStatement: null, colour: '#f97316', tooltip: "sonar = hcsr04.HCSR04(trigger_pin=5, echo_pin=18)" },
                { type: "hcsr04_distance", message0: t('blk_hcsr04_distance'), args0: [{ type: "field_input", name: "VAR", text: "sonar" }], output: "Number", colour: '#f97316', tooltip: "sonar.distance_cm()" }
            ]);
            PY['hcsr04_create'] = b => `${ident(b, 'VAR', 'sonar')} = hcsr04.HCSR04(trigger_pin=${b.getFieldValue('TRIG')}, echo_pin=${b.getFieldValue('ECHO')})\n`;
            PY['hcsr04_distance'] = b => [`${ident(b, 'VAR', 'sonar')}.distance_cm()`, 0];
            LIB_MODULES['hcsr04'] = {
                colour: '#f97316',
                categoryXml: `<category name="${escapeXml(t('blkcat_hcsr04'))}" colour="#f97316"><block type="hcsr04_create"></block><block type="hcsr04_distance"></block></category>`,
                startBlocksXml: '<block type="import_hcsr04"></block>'
            };

            // ---------- СТАРІ servo-блоки (лише для відкриття старих проєктів; у панелі їх більше немає) ----------
            Blockly.defineBlocksWithJsonArray([
                { type: "servo_attach", message0: t('blk_servo_attach'), args0: [{ type: "field_input", name: "VAR", text: "servo1" }, { type: "field_number", name: "PIN", value: 15, min: 0, max: 28, precision: 1 }], previousStatement: null, nextStatement: null, colour: '#a855f7', tooltip: "servo1 = machine.PWM(machine.Pin(15))" },
                { type: "servo_set_freq", message0: t('blk_servo_set_freq'), args0: [{ type: "field_input", name: "VAR", text: "servo1" }, { type: "field_number", name: "HZ", value: 50, min: 1, precision: 1 }], previousStatement: null, nextStatement: null, colour: '#a855f7', tooltip: t('blktip_servo_set_freq') },
                { type: "servo_set_angle", message0: t('blk_servo_set_angle'), args0: [{ type: "field_input", name: "VAR", text: "servo1" }, { type: "input_value", name: "ANGLE", check: "Number" }], previousStatement: null, nextStatement: null, colour: '#9333ea', tooltip: t('blktip_servo_set_angle') }
            ]);
            PY['servo_attach'] = b => `${ident(b, 'VAR', 'servo1')} = machine.PWM(machine.Pin(${b.getFieldValue('PIN')}))\n`;
            PY['servo_set_freq'] = b => `${ident(b, 'VAR', 'servo1')}.freq(${b.getFieldValue('HZ')})\n`;
            PY['servo_set_angle'] = b => {
                const v = ident(b, 'VAR', 'servo1');
                const angle = valueToCode(b, 'ANGLE', '0');
                return `${v}.duty_u16(int(1638 + (${angle}) / 180 * 6553))\n`;
            };

            // ---------- servo: бібліотека servo.py (кути + безперервне обертання) ----------
            const SV = '#a855f7';
            Blockly.defineBlocksWithJsonArray([
                { type: "import_servo", message0: "import servo", previousStatement: null, nextStatement: null, colour: SV, tooltip: t('blktip_import_servo') },
                { type: "servo_create", message0: t('blk_servo_create'), args0: [{ type: "field_input", name: "VAR", text: "servo1" }, { type: "field_number", name: "PIN", value: 15, min: 0, max: 48, precision: 1 }], previousStatement: null, nextStatement: null, colour: SV, inputsInline: true, tooltip: 'servo1 = servo.Servo(15)' },
                { type: "servo_angle", message0: t('blk_servo_angle'), args0: [{ type: "field_input", name: "VAR", text: "servo1" }, { type: "input_value", name: "ANGLE", check: "Number" }], previousStatement: null, nextStatement: null, colour: SV, inputsInline: true, tooltip: 'servo1.angle(90)' },
                { type: "servo_pulse", message0: t('blk_servo_pulse'), args0: [{ type: "field_input", name: "VAR", text: "servo1" }, { type: "input_value", name: "US", check: "Number" }], previousStatement: null, nextStatement: null, colour: SV, inputsInline: true, tooltip: 'servo1.pulse_us(1500)' },
                { type: "servo_off", message0: t('blk_servo_off'), args0: [{ type: "field_input", name: "VAR", text: "servo1" }], previousStatement: null, nextStatement: null, colour: SV, tooltip: 'servo1.off()' },
                { type: "cservo_create", message0: t('blk_cservo_create'), args0: [{ type: "field_input", name: "VAR", text: "wheel" }, { type: "field_number", name: "PIN", value: 14, min: 0, max: 48, precision: 1 }], previousStatement: null, nextStatement: null, colour: SV, inputsInline: true, tooltip: 'wheel = servo.ContinuousServo(14)' },
                { type: "cservo_speed", message0: t('blk_cservo_speed'), args0: [{ type: "field_input", name: "VAR", text: "wheel" }, { type: "input_value", name: "SPEED", check: "Number" }], previousStatement: null, nextStatement: null, colour: SV, inputsInline: true, tooltip: t('blktip_cservo_speed') },
                { type: "cservo_stop", message0: t('blk_cservo_stop'), args0: [{ type: "field_input", name: "VAR", text: "wheel" }], previousStatement: null, nextStatement: null, colour: SV, tooltip: 'wheel.stop()' }
            ]);
            PY['import_servo'] = () => 'import servo\n';
            PY['servo_create'] = b => `${ident(b, 'VAR', 'servo1')} = servo.Servo(${b.getFieldValue('PIN')})\n`;
            PY['servo_angle'] = b => `${ident(b, 'VAR', 'servo1')}.angle(${valueToCode(b, 'ANGLE', '90')})\n`;
            PY['servo_pulse'] = b => `${ident(b, 'VAR', 'servo1')}.pulse_us(${valueToCode(b, 'US', '1500')})\n`;
            PY['servo_off'] = b => `${ident(b, 'VAR', 'servo1')}.off()\n`;
            PY['cservo_create'] = b => `${ident(b, 'VAR', 'wheel')} = servo.ContinuousServo(${b.getFieldValue('PIN')})\n`;
            PY['cservo_speed'] = b => `${ident(b, 'VAR', 'wheel')}.speed(${valueToCode(b, 'SPEED', '0')})\n`;
            PY['cservo_stop'] = b => `${ident(b, 'VAR', 'wheel')}.stop()\n`;
            const num = (type, name, v) => `<block type="${type}"><value name="${name}"><shadow type="math_number"><field name="NUM">${v}</field></shadow></value></block>`;
            LIB_MODULES['servo'] = {
                colour: SV,
                categoryXml: `<category name="${escapeXml(t('blkcat_servo'))}" colour="${SV}"><block type="servo_create"></block>${num('servo_angle', 'ANGLE', 90)}${num('servo_pulse', 'US', 1500)}<block type="servo_off"></block><block type="cservo_create"></block>${num('cservo_speed', 'SPEED', 50)}<block type="cservo_stop"></block></category>`,
                startBlocksXml: '<block type="import_servo"></block>'
            };
            // Розпізнавачі servo — на будь-якій платі; методи angle/speed/... лише для змінних,
            // яким у коді присвоєно servo.Servo(...) / servo.ContinuousServo(...) (щоб не чіпати чужі об'єкти).
            if (!window.__servoRecognizerRegistered) { window.__servoRecognizerRegistered = true;
                let svNames = {};
                UpyHooks.on('parseStart', function (code) {
                    svNames = {}; window.UPY_SERVO_NAMES = svNames;
                    String(code || '').split('\n').forEach(line => {
                        const m = line.match(/^\s*(\w+)\s*=\s*servo\.(Servo|ContinuousServo)\(/);
                        if (m) svNames[m[1]] = m[2];
                    });
                });
                UpyHooks.prepend('lineRecognizer', function (text, idx) {
                    let m;
                    if (text === 'import servo') return { xml: leaf('import_servo', {}, idx).xml, nextIdx: idx + 1 };
                    if ((m = text.match(/^(\w+)\s*=\s*servo\.Servo\(\s*(\d+)\s*\)$/))) return { xml: leaf('servo_create', { VAR: m[1], PIN: m[2] }, idx).xml, nextIdx: idx + 1 };
                    if ((m = text.match(/^(\w+)\s*=\s*servo\.ContinuousServo\(\s*(\d+)\s*\)$/))) return { xml: leaf('cservo_create', { VAR: m[1], PIN: m[2] }, idx).xml, nextIdx: idx + 1 };
                    if ((m = text.match(/^(\w+)\.(angle|pulse_us|speed)\((.+)\)$/)) && svNames[m[1]]) {
                        const map = { angle: ['servo_angle', 'ANGLE', 'Servo'], pulse_us: ['servo_pulse', 'US', 'Servo'], speed: ['cservo_speed', 'SPEED', 'ContinuousServo'] }[m[2]];
                        if (map[2] === svNames[m[1]]) return { xml: leafWithValue(map[0], { VAR: m[1] }, { [map[1]]: m[3] }, idx).xml, nextIdx: idx + 1 };
                    }
                    if ((m = text.match(/^(\w+)\.off\(\)$/)) && svNames[m[1]] === 'Servo') return { xml: leaf('servo_off', { VAR: m[1] }, idx).xml, nextIdx: idx + 1 };
                    if ((m = text.match(/^(\w+)\.stop\(\)$/)) && svNames[m[1]] === 'ContinuousServo') return { xml: leaf('cservo_stop', { VAR: m[1] }, idx).xml, nextIdx: idx + 1 };
                    return null;
                });
            }

            // ---------- Import-блоки для бібліотек (кожен — 1 рядок Python) ----------
            Blockly.defineBlocksWithJsonArray([
                { type: "import_neopixel", message0: "import neopixel", previousStatement: null, nextStatement: null, colour: '#e11d48', tooltip: t('blktip_import_neopixel') },
                { type: "import_dht", message0: "import dht", previousStatement: null, nextStatement: null, colour: '#0ea5e9', tooltip: t('blktip_import_dht') },
                { type: "import_hcsr04", message0: "import hcsr04", previousStatement: null, nextStatement: null, colour: '#f97316', tooltip: t('blktip_import_hcsr04') }
            ]);
            PY['import_neopixel'] = () => 'import neopixel\n';
            PY['import_dht'] = () => 'import dht\n';
            PY['import_hcsr04'] = () => 'import hcsr04\n';

            // Розпізнавачі рядків коду (той самий фікс, що для tkinter/machine
            // раніше — інакше ці import-рядки впали б у загальний fallback-блок).
            if (!window.__picoLibRecognizerRegistered) { window.__picoLibRecognizerRegistered = true; UpyHooks.on('lineRecognizer', function (text, idx, indent, lines) {
            if (window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU() && window.UPY_CURRENT_MCU() !== 'pico') return null; // інша плата активна — її розпізнавачі
                const table = {
                    'import neopixel': 'import_neopixel',
                    'import dht': 'import_dht',
                    'import hcsr04': 'import_hcsr04'
                };
                if (table[text]) return { xml: leaf(table[text], {}, idx).xml, nextIdx: idx + 1 };

                let m;
                // ---- neopixel ----
                // ---- dht ----
                if ((m = text.match(/^(\w+)\s*=\s*dht\.(DHT11|DHT22)\((.+)\)$/)) && /^(machine\.)?Pin\(\d+\)$/.test(m[3].trim()))
                    return { xml: `<block type="dht_create"><field name="VAR">${escapeXml(m[1])}</field><field name="TYPE">${m[2]}</field><value name="PIN">${parseExpr(m[3].trim())}</value></block>`, nextIdx: idx + 1 };
                if ((m = text.match(/^(\w+)\.measure\(\)$/)))
                    return { xml: leaf('dht_measure', { VAR: m[1] }, idx).xml, nextIdx: idx + 1 };
                // ---- hcsr04 ----
                if ((m = text.match(/^(\w+)\s*=\s*hcsr04\.HCSR04\(\s*trigger_pin=(\d+)\s*,\s*echo_pin=(\d+)\s*\)$/)))
                    return { xml: leaf('hcsr04_create', { VAR: m[1], TRIG: m[2], ECHO: m[3] }, idx).xml, nextIdx: idx + 1 };
                return null;
            }); }

            // DS18B20: розпізнавачі працюють на будь-якій платі (Pico, ESP32, ESP8266, ESP-01) — рядки унікальні
            if (!window.__ds18b20RecognizerRegistered) { window.__ds18b20RecognizerRegistered = true;
                UpyHooks.on('lineRecognizer', function (text, idx, indent, lines) {
                    let m;
                    if ((m = text.match(/^(\w+)\s*=\s*ds18x20\.DS18X20\(\s*onewire\.OneWire\((.+)\)\s*\)$/)) && /^(machine\.)?Pin\(\d+\)$/.test(m[2].trim()))
                        return { xml: `<block type="ds18b20_create"><field name="VAR">${escapeXml(m[1])}</field><value name="PIN">${parseExpr(m[2].trim())}</value></block>`, nextIdx: idx + 1 };
                    if ((m = text.match(/^(\w+)\.convert_temp\(\)$/)))
                        return { xml: `<block type="ds18b20_convert"><field name="VAR">${escapeXml(m[1])}</field></block>`, nextIdx: idx + 1 };
                    // x = ds.scan(): лише якщо ds раніше створено як DS18X20 (інакше це, напр., i2c.scan())
                    if ((m = text.match(/^(\w+)\s*=\s*(\w+)\.scan\(\)$/)) && Array.isArray(lines)) {
                        const made = new RegExp('^' + m[2] + '\\s*=\\s*ds18x20\\.DS18X20\\(');
                        if (lines.slice(0, idx).some(l => l && made.test(l.text)))
                            return { xml: `<block type="ds18b20_scan"><field name="ROMS">${escapeXml(m[1])}</field><field name="VAR">${escapeXml(m[2])}</field></block>`, nextIdx: idx + 1 };
                    }
                    return null;
                });
                UpyHooks.on('exprRecognizer', function (s) {
                    const m = s.match(/^(\w+)\.read_temp\((\w+)\[0\]\)$/);
                    return m ? `<block type="ds18b20_temp"><field name="VAR">${escapeXml(m[1])}</field><field name="ROMS">${escapeXml(m[2])}</field></block>` : null;
                });
            }

            // FIX (round-trip bug): dht_temperature ("sensor.temperature()"),
            // dht_humidity ("sensor.humidity()") і hcsr04_distance
            // ("sonar.distance_cm()") — це блоки-ЗНАЧЕННЯ; window.UPY_LINE_RECOGNIZERS
            // вище бачить лише ЦІЛІ інструкції, тому вони ніколи не
            // розпізнавались, коли використовувались як аргумент (напр.
            // print(sensor.temperature())). Реєструємось у
            // window.UPY_EXPR_RECOGNIZERS (parseExpr(), workspace.js).
            if (!window.__picoLibExprRecognizerRegistered) { window.__picoLibExprRecognizerRegistered = true; UpyHooks.on('exprRecognizer', function (s) {
            if (window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU() && window.UPY_CURRENT_MCU() !== 'pico') return null; // інша плата активна — її розпізнавачі
                let m;
                if ((m = s.match(/^(\w+)\.temperature\(\)$/))) return `<block type="dht_temperature"><field name="VAR">${escapeXml(m[1])}</field></block>`;
                if ((m = s.match(/^(\w+)\.humidity\(\)$/))) return `<block type="dht_humidity"><field name="VAR">${escapeXml(m[1])}</field></block>`;
                if ((m = s.match(/^(\w+)\.distance_cm\(\)$/))) return `<block type="hcsr04_distance"><field name="VAR">${escapeXml(m[1])}</field></block>`;
                return null;
            }); }
    }

    function toggle(libId, enabled, deps) {
        const { LIB_MODULES } = deps;
            const mod = LIB_MODULES[libId];
            if (!mod) return; // бібліотека без власних блоків (напр. urequests) — нічого перемикати
            if (enabled) {
                const el = document.querySelector(`#toolbox category[data-cat-id="${libId}"]`);
                if (!el) {
                    const tmp = document.createElement('div');
                    tmp.innerHTML = mod.categoryXml;
                    const catEl = tmp.firstElementChild;
                    if (catEl) { catEl.setAttribute('data-cat-id', libId); document.getElementById('toolbox').appendChild(catEl); }
                } else {
                    restoreCategoryToToolbox(libId);
                }
                if (mod.startBlocksXml) addStartBlocks(libId, mod.startBlocksXml);
            } else {
                removeCategoryFromToolbox(libId);
                removeStartBlocks(libId);
            }
            updateToolboxNow();
    }
    root.PicoLibBlocks = { defineLibraryBlocks, toggleLibraryBlocks: toggle };
})(window);
