// =====================================================================
// js/extensions/pwm-blocks.js — класичні блоки ШІМ (machine.PWM) для всіх плат.
// =====================================================================
// Світлодіод/буззер/мотор: PWM(Pin(n)), freq, duty_u16, duty, deinit.
// Це НЕ сервопривід — для кутів повороту є окрема бібліотека servo.py (блоки «Servo»).
// Розпізнавачі спрацьовують лише для змінних, яким у коді присвоєно machine.PWM(...),
// тому не чіпають чужі об'єкти з методами freq()/duty().
// =====================================================================
(function (root) {
    const COLOUR = '#0d9488';
    const PY = root.PY;
    const tt = (k, d) => (typeof root.t === 'function' ? root.t(k) : d) || d;
    let names = {};

    function defineBlocks() {
        const v = (def) => ({ type: 'field_input', name: 'VAR', text: def });
        Blockly.defineBlocksWithJsonArray([
            { type: 'pwm_create', message0: tt('blk_pwm_create', '%1 = PWM(Pin %2)'), args0: [v('led'), { type: 'field_number', name: 'PIN', value: 15, min: 0, max: 48, precision: 1 }],
              previousStatement: null, nextStatement: null, colour: COLOUR, inputsInline: true, tooltip: 'led = machine.PWM(machine.Pin(15))' },
            { type: 'pwm_freq', message0: tt('blk_pwm_freq', 'PWM %1 frequency (Hz) %2'), args0: [v('led'), { type: 'field_number', name: 'HZ', value: 1000, min: 1, precision: 1 }],
              previousStatement: null, nextStatement: null, colour: COLOUR, inputsInline: true, tooltip: 'led.freq(1000)' },
            { type: 'pwm_duty_u16', message0: tt('blk_pwm_duty_u16', 'PWM %1 duty_u16 (0-65535) %2'), args0: [v('led'), { type: 'input_value', name: 'DUTY', check: 'Number' }],
              previousStatement: null, nextStatement: null, colour: COLOUR, inputsInline: true, tooltip: 'led.duty_u16(32768)' },
            { type: 'pwm_duty', message0: tt('blk_pwm_duty', 'PWM %1 duty (0-1023) %2'), args0: [v('led'), { type: 'input_value', name: 'DUTY', check: 'Number' }],
              previousStatement: null, nextStatement: null, colour: COLOUR, inputsInline: true, tooltip: tt('blktip_pwm_duty', 'led.duty(512) — ESP8266 / older ESP32') },
            { type: 'pwm_deinit', message0: tt('blk_pwm_deinit', 'PWM %1 off (deinit)'), args0: [v('led')],
              previousStatement: null, nextStatement: null, colour: COLOUR, tooltip: 'led.deinit()' }
        ]);
    }
    defineBlocks();
    UpyHooks.on('blockRedefiner', defineBlocks);

    const ident = (b, f, d) => { const x = String(b.getFieldValue(f) || '').trim(); return /^[A-Za-z_]\w*$/.test(x) ? x : d; };
    PY['pwm_create'] = b => `${ident(b, 'VAR', 'led')} = machine.PWM(machine.Pin(${b.getFieldValue('PIN')}))\n`;
    PY['pwm_freq'] = b => `${ident(b, 'VAR', 'led')}.freq(${b.getFieldValue('HZ')})\n`;
    PY['pwm_duty_u16'] = b => `${ident(b, 'VAR', 'led')}.duty_u16(${root.valueToCode(b, 'DUTY', '0')})\n`;
    PY['pwm_duty'] = b => `${ident(b, 'VAR', 'led')}.duty(${root.valueToCode(b, 'DUTY', '0')})\n`;
    PY['pwm_deinit'] = b => `${ident(b, 'VAR', 'led')}.deinit()\n`;

    UpyHooks.on('parseStart', function (code) {
        names = {};
        String(code || '').split('\n').forEach(line => {
            const m = line.match(/^\s*(\w+)\s*=\s*(?:machine\.)?PWM\(/);
            if (m) names[m[1]] = true;
        });
    });

    UpyHooks.prepend('lineRecognizer', function (text, idx) {
        let m;
        if ((m = text.match(/^(\w+)\s*=\s*(?:machine\.)?PWM\(\s*(?:machine\.)?Pin\(\s*(\d+)\s*\)\s*\)$/)))
            return { xml: leaf('pwm_create', { VAR: m[1], PIN: m[2] }, idx).xml, nextIdx: idx + 1 };
        if (!(m = text.match(/^(\w+)\.(freq|duty_u16|duty|deinit)\((.*)\)$/)) || !names[m[1]]) return null;
        if (m[2] === 'deinit' && m[3] === '') return { xml: leaf('pwm_deinit', { VAR: m[1] }, idx).xml, nextIdx: idx + 1 };
        if (m[2] === 'freq' && /^\d+$/.test(m[3].trim())) return { xml: leaf('pwm_freq', { VAR: m[1], HZ: m[3].trim() }, idx).xml, nextIdx: idx + 1 };
        if ((m[2] === 'duty_u16' || m[2] === 'duty') && m[3].trim())
            return { xml: leafWithValue('pwm_' + m[2], { VAR: m[1] }, { DUTY: m[3].trim() }, idx).xml, nextIdx: idx + 1 };
        return null;
    });

    const num = v => `<value name="DUTY"><shadow type="math_number"><field name="NUM">${v}</field></shadow></value>`;
    root.PwmBlocks = {
        blocksXml: () => `<block type="pwm_create"></block><block type="pwm_freq"></block><block type="pwm_duty_u16">${num(32768)}</block><block type="pwm_duty">${num(512)}</block><block type="pwm_deinit"></block>`
    };
})(window);
