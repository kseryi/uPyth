/* global t, UpyHooks */
// js/extensions/microbit-libs.js — блоки бібліотек micro:bit: Servo, Ultrasonic (HC-SR04), LCD1602, OLED SSD1306,
// роботи Maqueen (DFRobot) і Keyestudio Mecanum V2. Файли бібліотек лежать у libraries/ і вкладаються в .hex
// разом із програмою. Фабрика викликається з microbit.js: отримує його допоміжні функції (h) і додає
// записи в таблицю SPECS, звідки беруться визначення блоків, генератори Python і розпізнавачі коду.
(function (root) {
    // Категорії блоків бібліотек: id бібліотеки каталогу → колір, ключ назви, перелік типів блоків
    const LIBS = {
        mb_neopixel: { cat: 'neo', colour: '#e11d48', nameKey: 'cat_mb_neopixel' },
        mb_servo: { cat: 'l_servo', colour: '#7e22ce', nameKey: 'cat_mbl_servo' },
        mb_hcsr04: { cat: 'l_us', colour: '#0891b2', nameKey: 'cat_mbl_us' },
        mb_dht11: { cat: 'l_dht', colour: '#0ea5e9', nameKey: 'cat_mbl_dht' },
        mb_lcd1602: { cat: 'l_lcd', colour: '#16a34a', nameKey: 'cat_mbl_lcd' },
        mb_ssd1306: { cat: 'l_oled', colour: '#4f46e5', nameKey: 'cat_mbl_oled' },
        maqueen: { cat: 'l_maq', colour: '#dc2626', nameKey: 'cat_mbl_maq' },
        mecanum: { cat: 'l_mec', colour: '#b45309', nameKey: 'cat_mbl_mec' },
    };
    const MODULE_FILES = ['neopixel', 'mb_servo', 'mb_hcsr04', 'mb_dht11', 'mb_lcd1602', 'mb_ssd1306', 'mecanum_v2'];
    const KIND_RE = [
        ['servo', /^mb_servo\.Servo$/], ['us', /^mb_hcsr04\.HCSR04$/], ['dht', /^mb_dht11\.DHT11$/], ['lcd', /^mb_lcd1602\.LCD$/], ['oled', /^mb_ssd1306\.OLED$/],
        ['maq', /^(maqueen\.)?Maqueen$/], ['mec', /^mecanum_v2\.MecanumCar$/],
    ];

    function install(h) {
        const { stmt, value, num, dd, pinDd, v, f, callArgs, optAt, pinName, PIN_NUMBERS } = h;
        const kinds = {};   // ім'я змінної → тип пристрою (за рядками створення в коді)
        if (!root.__microbitLibNames) {
            root.__microbitLibNames = true;
            root.MicrobitLibs.kindOf = n => kinds[n] || null;
            UpyHooks.on('parseStart', function (code) {
                Object.keys(kinds).forEach(k => delete kinds[k]);
                root.UPY_NON_TURTLE_NAMES = {};   // робот.forward(...) — не блок черепашки
                String(code || '').split('\n').forEach(line => {
                    const m = line.match(/^\s*(\w+)\s*=\s*([\w.]+)\(/);
                    if (m) KIND_RE.forEach(([k, re]) => { if (re.test(m[2])) { kinds[m[1]] = k; root.UPY_NON_TURTLE_NAMES[m[1]] = true; } });
                });
            });
        }
        const name = (b, def) => { const n = String(f(b, 'VAR') || def).trim(); return /^[A-Za-z_]\w*$/.test(n) ? n : def; };
        const varIn = def => ({ type: 'field_input', name: 'VAR', text: def });
        const onOff = () => [[t('blkopt_mb_on'), '1'], [t('blkopt_mb_off'), '0']];
        const bool = () => [[t('blkopt_mb_on'), 'True'], [t('blkopt_mb_off'), 'False']];
        // Метод змінної відомого типу: { fields:{VAR}, args:[...] } або null
        function method(s, kind, names) {
            const m = s.match(/^(\w+)\.(\w+)\(/);
            if (!m || kinds[m[1]] !== kind || names.indexOf(m[2]) === -1) return null;
            const a = callArgs(s.slice(m[1].length + 1), m[2]);
            return a ? { var: m[1], name: m[2], args: a } : null;
        }
        const ok = (cond, r) => (cond ? r : null);
        const addrOk = a => /^(0x[0-9A-Fa-f]{1,2}|\d{1,3})$/.test(a);
        const addrIn = def => ({ type: 'field_input', name: 'ADDR', text: def });

        // ===== Servo =====
        stmt('mbl_servo_create', 'l_servo', { msg: 'blk_mbl_servo_create', args: [varIn('servo1'), pinDd()], tip: 'servo1 = mb_servo.Servo(pin1)',
            gen: b => `${name(b, 'servo1')} = mb_servo.Servo(${pinName(f(b, 'PIN') || 0)})\n`,
            parse: s => { const m = s.match(/^(\w+)\s*=\s*mb_servo\.Servo\((?:pin)?(\d+)\)$/); return m && optAt(PIN_NUMBERS, Number(m[2])) ? { fields: { VAR: m[1], PIN: m[2] } } : null; } });
        stmt('mbl_servo_angle', 'l_servo', { msg: 'blk_mbl_servo_angle', args: [varIn('servo1'), num('ANGLE')], tip: 'servo1.angle(90)',
            gen: b => `${name(b, 'servo1')}.angle(${v(b, 'ANGLE', '90')})\n`,
            parse: s => { const r = method(s, 'servo', ['angle']); return ok(r && r.args.length === 1, { fields: { VAR: r && r.var }, values: { ANGLE: r && r.args[0] } }); },
            shadows: { ANGLE: 90 } });
        stmt('mbl_servo_pulse', 'l_servo', { msg: 'blk_mbl_servo_pulse', args: [varIn('servo1'), num('US')], tip: 'servo1.pulse_us(1500)',
            gen: b => `${name(b, 'servo1')}.pulse_us(${v(b, 'US', '1500')})\n`,
            parse: s => { const r = method(s, 'servo', ['pulse_us']); return ok(r && r.args.length === 1, { fields: { VAR: r && r.var }, values: { US: r && r.args[0] } }); },
            shadows: { US: 1500 } });
        stmt('mbl_servo_off', 'l_servo', { msg: 'blk_mbl_servo_off', args: [varIn('servo1')], tip: 'servo1.off()',
            gen: b => `${name(b, 'servo1')}.off()\n`,
            parse: s => { const r = method(s, 'servo', ['off']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });

        // ===== Ultrasonic =====
        stmt('mbl_us_create', 'l_us', { msg: 'blk_mbl_us_create', args: [varIn('sonar'), dd('TRIG', () => PIN_NUMBERS.map(n => ['P' + n, String(n)])), dd('ECHO', () => PIN_NUMBERS.map(n => ['P' + n, String(n)]))],
            tip: 'sonar = mb_hcsr04.HCSR04(pin1, pin2)',
            gen: b => `${name(b, 'sonar')} = mb_hcsr04.HCSR04(${pinName(f(b, 'TRIG') || 1)}, ${pinName(f(b, 'ECHO') || 2)})\n`,
            parse: s => { const m = s.match(/^(\w+)\s*=\s*mb_hcsr04\.HCSR04\((?:pin)?(\d+),\s*(?:pin)?(\d+)\)$/); return m && optAt(PIN_NUMBERS, Number(m[2])) && optAt(PIN_NUMBERS, Number(m[3])) ? { fields: { VAR: m[1], TRIG: m[2], ECHO: m[3] } } : null; } });
        value('mbl_us_distance', 'l_us', { msg: 'blk_mbl_us_distance', args: [varIn('sonar')], tip: 'sonar.distance_cm()',
            gen: b => `${name(b, 'sonar')}.distance_cm()`,
            parse: s => { const r = method(s, 'us', ['distance_cm']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });

        // ===== DHT11 =====
        stmt('mbl_dht_create', 'l_dht', { msg: 'blk_mbl_dht_create', args: [varIn('dht'), pinDd()], tip: 'dht = mb_dht11.DHT11(pin1)',
            gen: b => `${name(b, 'dht')} = mb_dht11.DHT11(${pinName(f(b, 'PIN') || 0)})\n`,
            parse: s => { const m = s.match(/^(\w+)\s*=\s*mb_dht11\.DHT11\((?:pin)?(\d+)\)$/); return m && optAt(PIN_NUMBERS, Number(m[2])) ? { fields: { VAR: m[1], PIN: m[2] } } : null; } });
        stmt('mbl_dht_measure', 'l_dht', { msg: 'blk_mbl_dht_measure', args: [varIn('dht')], tip: 'dht.measure()',
            gen: b => `${name(b, 'dht')}.measure()\n`,
            parse: s => { const r = method(s, 'dht', ['measure']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });
        value('mbl_dht_ok', 'l_dht', { msg: 'blk_mbl_dht_ok', args: [varIn('dht')], tip: 'dht.measure()',
            gen: b => `${name(b, 'dht')}.measure()`,
            parse: s => { const r = method(s, 'dht', ['measure']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });
        value('mbl_dht_temp', 'l_dht', { msg: 'blk_mbl_dht_temp', args: [varIn('dht')], tip: 'dht.temperature()',
            gen: b => `${name(b, 'dht')}.temperature()`,
            parse: s => { const r = method(s, 'dht', ['temperature']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });
        value('mbl_dht_hum', 'l_dht', { msg: 'blk_mbl_dht_hum', args: [varIn('dht')], tip: 'dht.humidity()',
            gen: b => `${name(b, 'dht')}.humidity()`,
            parse: s => { const r = method(s, 'dht', ['humidity']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });

        // ===== LCD 1602/2004 =====
        stmt('mbl_lcd_create', 'l_lcd', { msg: 'blk_mbl_lcd_create', args: [varIn('lcd'), addrIn('0x27'), dd('COLS', () => [['16', '16'], ['20', '20']]), dd('ROWS', () => [['2', '2'], ['4', '4']])],
            tip: 'lcd = mb_lcd1602.LCD(0x27, 16, 2)',
            gen: b => `${name(b, 'lcd')} = mb_lcd1602.LCD(${/^(0x[0-9A-Fa-f]{1,2}|\d{1,3})$/.test(String(f(b, 'ADDR')).trim()) ? String(f(b, 'ADDR')).trim() : '0x27'}, ${f(b, 'COLS') || 16}, ${f(b, 'ROWS') || 2})\n`,
            parse: s => { const m = s.match(/^(\w+)\s*=\s*mb_lcd1602\.LCD\(([^,]+),\s*(16|20),\s*(2|4)\)$/); return m && addrOk(m[2].trim()) ? { fields: { VAR: m[1], ADDR: m[2].trim(), COLS: m[3], ROWS: m[4] } } : null; } });
        stmt('mbl_lcd_text', 'l_lcd', { msg: 'blk_mbl_lcd_text', args: [varIn('lcd'), h.any('TEXT'), num('COL'), num('ROW')], tip: 'lcd.text("Hello", 0, 0)',
            gen: b => `${name(b, 'lcd')}.text(${v(b, 'TEXT', '""')}, ${v(b, 'COL', '0')}, ${v(b, 'ROW', '0')})\n`,
            parse: s => { const r = method(s, 'lcd', ['text']); return ok(r && r.args.length === 3, { fields: { VAR: r && r.var }, values: { TEXT: r && r.args[0], COL: r && r.args[1], ROW: r && r.args[2] } }); },
            texts: { TEXT: 'Hello' }, shadows: { COL: 0, ROW: 0 } });
        stmt('mbl_lcd_clear', 'l_lcd', { msg: 'blk_mbl_lcd_clear', args: [varIn('lcd')], tip: 'lcd.clear()',
            gen: b => `${name(b, 'lcd')}.clear()\n`,
            parse: s => { const r = method(s, 'lcd', ['clear']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });
        stmt('mbl_lcd_backlight', 'l_lcd', { msg: 'blk_mbl_lcd_backlight', args: [varIn('lcd'), dd('STATE', bool)], tip: 'lcd.backlight(True)',
            gen: b => `${name(b, 'lcd')}.backlight(${f(b, 'STATE') === 'False' ? 'False' : 'True'})\n`,
            parse: s => { const r = method(s, 'lcd', ['backlight']); return ok(r && r.args.length === 1 && /^(True|False)$/.test(r.args[0]), { fields: { VAR: r && r.var, STATE: r && r.args[0] } }); } });

        // ===== OLED SSD1306 (текст 8×8 + графіка в буфері) =====
        stmt('mbl_oled_create', 'l_oled', { msg: 'blk_mbl_oled_create', args: [varIn('oled'), addrIn('0x3C'), dd('HEIGHT', () => [['64', '64'], ['32', '32']])], tip: 'oled = mb_ssd1306.OLED(0x3C, 128, 64)',
            gen: b => `${name(b, 'oled')} = mb_ssd1306.OLED(${/^(0x[0-9A-Fa-f]{1,2}|\d{1,3})$/.test(String(f(b, 'ADDR')).trim()) ? String(f(b, 'ADDR')).trim() : '0x3C'}, 128, ${f(b, 'HEIGHT') || 64})\n`,
            parse: s => { const m = s.match(/^(\w+)\s*=\s*mb_ssd1306\.OLED\(([^,]+),\s*128,\s*(64|32)\)$/); return m && addrOk(m[2].trim()) ? { fields: { VAR: m[1], ADDR: m[2].trim(), HEIGHT: m[3] } } : null; } });
        stmt('mbl_oled_text', 'l_oled', { msg: 'blk_mbl_oled_text', args: [varIn('oled'), h.any('TEXT'), num('COL'), num('ROW')], tip: 'oled.text("Hello", 0, 0)',
            gen: b => `${name(b, 'oled')}.text(${v(b, 'TEXT', '""')}, ${v(b, 'COL', '0')}, ${v(b, 'ROW', '0')})\n`,
            parse: s => { const r = method(s, 'oled', ['text']); return ok(r && r.args.length === 3, { fields: { VAR: r && r.var }, values: { TEXT: r && r.args[0], COL: r && r.args[1], ROW: r && r.args[2] } }); },
            texts: { TEXT: 'Hello' }, shadows: { COL: 0, ROW: 0 } });
        const colourDd = () => dd('COLOR', () => [[t('blkopt_mbl_white'), '1'], [t('blkopt_mbl_black'), '0']]);
        const isCol = x => x === '1' || x === '0';
        stmt('mbl_oled_pixel', 'l_oled', { msg: 'blk_mbl_oled_pixel', args: [varIn('oled'), num('X'), num('Y'), colourDd()], tip: 'oled.pixel(10, 20, 1)',
            gen: b => `${name(b, 'oled')}.pixel(${v(b, 'X', '0')}, ${v(b, 'Y', '0')}, ${f(b, 'COLOR') === '0' ? 0 : 1})\n`,
            parse: s => { const r = method(s, 'oled', ['pixel']); return ok(r && r.args.length === 3 && isCol(r.args[2]), { fields: { VAR: r && r.var, COLOR: r && r.args[2] }, values: { X: r && r.args[0], Y: r && r.args[1] } }); },
            shadows: { X: 10, Y: 10 } });
        stmt('mbl_oled_line', 'l_oled', { msg: 'blk_mbl_oled_line', args: [varIn('oled'), num('X0'), num('Y0'), num('X1'), num('Y1'), colourDd()], tip: 'oled.line(0, 0, 127, 63, 1)',
            gen: b => `${name(b, 'oled')}.line(${v(b, 'X0', '0')}, ${v(b, 'Y0', '0')}, ${v(b, 'X1', '0')}, ${v(b, 'Y1', '0')}, ${f(b, 'COLOR') === '0' ? 0 : 1})\n`,
            parse: s => { const r = method(s, 'oled', ['line']); return ok(r && r.args.length === 5 && isCol(r.args[4]), { fields: { VAR: r && r.var, COLOR: r && r.args[4] }, values: { X0: r && r.args[0], Y0: r && r.args[1], X1: r && r.args[2], Y1: r && r.args[3] } }); },
            shadows: { X0: 0, Y0: 0, X1: 127, Y1: 63 } });
        const RECTS = () => [[t('blkopt_mbl_rect'), 'rect'], [t('blkopt_mbl_fill_rect'), 'fill_rect']];
        stmt('mbl_oled_rect', 'l_oled', { msg: 'blk_mbl_oled_rect', args: [varIn('oled'), dd('SHAPE', RECTS), num('X'), num('Y'), num('W'), num('H'), colourDd()], tip: 'oled.rect(10, 10, 30, 20, 1)',
            gen: b => `${name(b, 'oled')}.${f(b, 'SHAPE') === 'fill_rect' ? 'fill_rect' : 'rect'}(${v(b, 'X', '0')}, ${v(b, 'Y', '0')}, ${v(b, 'W', '10')}, ${v(b, 'H', '10')}, ${f(b, 'COLOR') === '0' ? 0 : 1})\n`,
            parse: s => { const r = method(s, 'oled', ['rect', 'fill_rect']); return ok(r && r.args.length === 5 && isCol(r.args[4]), { fields: { VAR: r && r.var, SHAPE: r && r.name, COLOR: r && r.args[4] }, values: { X: r && r.args[0], Y: r && r.args[1], W: r && r.args[2], H: r && r.args[3] } }); },
            shadows: { X: 10, Y: 10, W: 30, H: 20 } });
        stmt('mbl_oled_text_at', 'l_oled', { msg: 'blk_mbl_oled_text_at', args: [varIn('oled'), h.any('TEXT'), num('X'), num('Y'), colourDd()], tip: 'oled.text_at("Hello", 0, 0, 1)',
            gen: b => `${name(b, 'oled')}.text_at(${v(b, 'TEXT', '""')}, ${v(b, 'X', '0')}, ${v(b, 'Y', '0')}, ${f(b, 'COLOR') === '0' ? 0 : 1})\n`,
            parse: s => { const r = method(s, 'oled', ['text_at']); return ok(r && r.args.length === 4 && isCol(r.args[3]), { fields: { VAR: r && r.var, COLOR: r && r.args[3] }, values: { TEXT: r && r.args[0], X: r && r.args[1], Y: r && r.args[2] } }); },
            texts: { TEXT: 'Hello' }, shadows: { X: 0, Y: 0 } });
        stmt('mbl_oled_show', 'l_oled', { msg: 'blk_mbl_oled_show', args: [varIn('oled')], tip: 'oled.show()',
            gen: b => `${name(b, 'oled')}.show()\n`,
            parse: s => { const r = method(s, 'oled', ['show']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });
        stmt('mbl_oled_clear', 'l_oled', { msg: 'blk_mbl_oled_clear', args: [varIn('oled')], tip: 'oled.clear()',
            gen: b => `${name(b, 'oled')}.clear()\n`,
            parse: s => { const r = method(s, 'oled', ['clear']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });
        stmt('mbl_oled_invert', 'l_oled', { msg: 'blk_mbl_oled_invert', args: [varIn('oled'), dd('STATE', bool)], tip: 'oled.invert(True)',
            gen: b => `${name(b, 'oled')}.invert(${f(b, 'STATE') === 'False' ? 'False' : 'True'})\n`,
            parse: s => { const r = method(s, 'oled', ['invert']); return ok(r && r.args.length === 1 && /^(True|False)$/.test(r.args[0]), { fields: { VAR: r && r.var, STATE: r && r.args[0] } }); } });

        // ===== Maqueen (DFRobot): бібліотека kholm777/maqueen =====
        const SIDES = () => [[t('blkopt_mbl_left'), 'left'], [t('blkopt_mbl_right'), 'right']];
        const DIRS = () => [[t('blkopt_mbl_forward'), '0'], [t('blkopt_mbl_backward'), '1']];
        const RGB = ['front_left', 'rear_left', 'rear_right', 'front_right'];
        stmt('mbl_maq_create', 'l_maq', { msg: 'blk_mbl_maq_create', args: [varIn('robot')], tip: 'robot = Maqueen()',
            gen: b => `${name(b, 'robot')} = Maqueen()\n`,
            parse: s => { const m = s.match(/^(\w+)\s*=\s*(?:maqueen\.)?Maqueen\(\)$/); return m ? { fields: { VAR: m[1] } } : null; } });
        stmt('mbl_maq_motor', 'l_maq', { msg: 'blk_mbl_maq_motor', args: [varIn('robot'), dd('SIDE', SIDES), num('SPEED'), dd('DIR', DIRS)], tip: 'robot.motor_left(50, 0)',
            gen: b => `${name(b, 'robot')}.motor_${f(b, 'SIDE') === 'right' ? 'right' : 'left'}(${v(b, 'SPEED', '50')}, ${f(b, 'DIR') === '1' ? 1 : 0})\n`,
            parse: s => {
                const r = method(s, 'maq', ['motor_left', 'motor_right']);
                if (!r || r.args.length < 1 || r.args.length > 2) return null;
                const d = r.args.length === 2 ? r.args[1] : '0';
                return d === '0' || d === '1' ? { fields: { VAR: r.var, SIDE: r.name.slice(6), DIR: d }, values: { SPEED: r.args[0] } } : null;
            },
            shadows: { SPEED: 50 } });
        stmt('mbl_maq_led', 'l_maq', { msg: 'blk_mbl_maq_led', args: [varIn('robot'), dd('SIDE', SIDES), dd('STATE', onOff)], tip: 'robot.led_left(1)',
            gen: b => `${name(b, 'robot')}.led_${f(b, 'SIDE') === 'right' ? 'right' : 'left'}(${f(b, 'STATE') === '0' ? 0 : 1})\n`,
            parse: s => { const r = method(s, 'maq', ['led_left', 'led_right']); return ok(r && r.args.length === 1 && /^[01]$/.test(r.args[0]), { fields: { VAR: r && r.var, SIDE: r && r.name.slice(4), STATE: r && r.args[0] } }); } });
        stmt('mbl_maq_rgb', 'l_maq', { msg: 'blk_mbl_maq_rgb', args: [varIn('robot'), dd('POS', () => RGB.map(p => [t('blkopt_mbl_' + p), p])), num('R'), num('G'), num('B')], tip: 'robot.rgb_front_left(255, 0, 0)',
            gen: b => `${name(b, 'robot')}.rgb_${optAt(RGB, f(b, 'POS')) ? f(b, 'POS') : 'front_left'}(${v(b, 'R', '0')}, ${v(b, 'G', '0')}, ${v(b, 'B', '0')})\n`,
            parse: s => {
                const r = method(s, 'maq', RGB.map(p => 'rgb_' + p));
                return ok(r && r.args.length === 3, { fields: { VAR: r && r.var, POS: r && r.name.slice(4) }, values: { R: r && r.args[0], G: r && r.args[1], B: r && r.args[2] } });
            },
            shadows: { R: 255, G: 0, B: 0 } });
        value('mbl_maq_line', 'l_maq', { msg: 'blk_mbl_maq_line', args: [varIn('robot'), dd('SIDE', SIDES)], tip: 'robot.line_left()',
            gen: b => `${name(b, 'robot')}.line_${f(b, 'SIDE') === 'right' ? 'right' : 'left'}()`,
            parse: s => { const r = method(s, 'maq', ['line_left', 'line_right']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var, SIDE: r && r.name.slice(5) } }); } });
        stmt('mbl_maq_servo', 'l_maq', { msg: 'blk_mbl_maq_servo', args: [varIn('robot'), dd('N', () => [['1', 'one'], ['2', 'two']]), num('ANGLE')], tip: 'robot.servo_one(90)',
            gen: b => `${name(b, 'robot')}.servo_${f(b, 'N') === 'two' ? 'two' : 'one'}(${v(b, 'ANGLE', '90')})\n`,
            parse: s => { const r = method(s, 'maq', ['servo_one', 'servo_two']); return ok(r && r.args.length === 1, { fields: { VAR: r && r.var, N: r && r.name.slice(6) }, values: { ANGLE: r && r.args[0] } }); },
            shadows: { ANGLE: 90 } });
        value('mbl_maq_distance', 'l_maq', { msg: 'blk_mbl_maq_distance', args: [varIn('robot')], tip: 'robot.ultrasound_measure()',
            gen: b => `${name(b, 'robot')}.ultrasound_measure()`,
            parse: s => { const r = method(s, 'maq', ['ultrasound_measure']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });

        // ===== Keyestudio Mecanum Robot V2 (власний драйвер за протоколом mecanum_robot_v2) =====
        const MOVES = ['forward', 'back', 'turn_left', 'turn_right', 'strafe_left', 'strafe_right'];
        const WHEELS = () => [[t('blkopt_mbl_wheel_ul'), '0'], [t('blkopt_mbl_wheel_ll'), '1'], [t('blkopt_mbl_wheel_ur'), '2'], [t('blkopt_mbl_wheel_lr'), '3']];
        stmt('mbl_mec_create', 'l_mec', { msg: 'blk_mbl_mec_create', args: [varIn('car')], tip: 'car = mecanum_v2.MecanumCar()',
            gen: b => `${name(b, 'car')} = mecanum_v2.MecanumCar()\n`,
            parse: s => { const m = s.match(/^(\w+)\s*=\s*mecanum_v2\.MecanumCar\(\)$/); return m ? { fields: { VAR: m[1] } } : null; } });
        stmt('mbl_mec_move', 'l_mec', { msg: 'blk_mbl_mec_move', args: [varIn('car'), dd('ACTION', () => MOVES.map(a => [t('blkopt_mbl_' + a), a])), num('SPEED')], tip: 'car.forward(50)',
            gen: b => `${name(b, 'car')}.${optAt(MOVES, f(b, 'ACTION')) ? f(b, 'ACTION') : 'forward'}(${v(b, 'SPEED', '50')})\n`,
            parse: s => { const r = method(s, 'mec', MOVES); return ok(r && r.args.length === 1, { fields: { VAR: r && r.var, ACTION: r && r.name }, values: { SPEED: r && r.args[0] } }); },
            shadows: { SPEED: 50 } });
        stmt('mbl_mec_stop', 'l_mec', { msg: 'blk_mbl_mec_stop', args: [varIn('car')], tip: 'car.stop()',
            gen: b => `${name(b, 'car')}.stop()\n`,
            parse: s => { const r = method(s, 'mec', ['stop']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });
        stmt('mbl_mec_motor', 'l_mec', { msg: 'blk_mbl_mec_motor', args: [varIn('car'), dd('WHEEL', WHEELS), dd('DIR', DIRS), num('SPEED')], tip: 'car.motor(0, 0, 50)',
            gen: b => `${name(b, 'car')}.motor(${/^[0-3]$/.test(f(b, 'WHEEL')) ? f(b, 'WHEEL') : 0}, ${f(b, 'DIR') === '1' ? 1 : 0}, ${v(b, 'SPEED', '50')})\n`,
            parse: s => { const r = method(s, 'mec', ['motor']); return ok(r && r.args.length === 3 && /^[0-3]$/.test(r.args[0]) && /^[01]$/.test(r.args[1]), { fields: { VAR: r && r.var, WHEEL: r && r.args[0], DIR: r && r.args[1] }, values: { SPEED: r && r.args[2] } }); },
            shadows: { SPEED: 50 } });
        stmt('mbl_mec_led', 'l_mec', { msg: 'blk_mbl_mec_led', args: [varIn('car'), dd('SIDE', SIDES), dd('STATE', onOff)], tip: 'car.led_left(1)',
            gen: b => `${name(b, 'car')}.led_${f(b, 'SIDE') === 'right' ? 'right' : 'left'}(${f(b, 'STATE') === '0' ? 0 : 1})\n`,
            parse: s => { const r = method(s, 'mec', ['led_left', 'led_right']); return ok(r && r.args.length === 1 && /^[01]$/.test(r.args[0]), { fields: { VAR: r && r.var, SIDE: r && r.name.slice(4), STATE: r && r.args[0] } }); } });
        stmt('mbl_mec_servo', 'l_mec', { msg: 'blk_mbl_mec_servo', args: [varIn('car'), num('ANGLE')], tip: 'car.servo(90)',
            gen: b => `${name(b, 'car')}.servo(${v(b, 'ANGLE', '90')})\n`,
            parse: s => { const r = method(s, 'mec', ['servo']); return ok(r && r.args.length === 1, { fields: { VAR: r && r.var }, values: { ANGLE: r && r.args[0] } }); },
            shadows: { ANGLE: 90 } });
        value('mbl_mec_line', 'l_mec', { msg: 'blk_mbl_mec_line', args: [varIn('car'), dd('POS', () => [[t('blkopt_mbl_left'), 'left'], [t('blkopt_mbl_center'), 'center'], [t('blkopt_mbl_right'), 'right']])], tip: 'car.line_center()',
            gen: b => `${name(b, 'car')}.line_${/^(left|center|right)$/.test(f(b, 'POS')) ? f(b, 'POS') : 'left'}()`,
            parse: s => { const r = method(s, 'mec', ['line_left', 'line_center', 'line_right']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var, POS: r && r.name.slice(5) } }); } });
        value('mbl_mec_distance', 'l_mec', { msg: 'blk_mbl_mec_distance', args: [varIn('car')], tip: 'car.distance()',
            gen: b => `${name(b, 'car')}.distance()`,
            parse: s => { const r = method(s, 'mec', ['distance']); return ok(r && r.args.length === 0, { fields: { VAR: r && r.var } }); } });
    }

    // Блоки імпорту (не належать до SPECS: у них немає розбору виразів)
    function importDefs(colourOf, dropdown) {
        return [
            { type: 'mbl_import', message0: 'import %1', args0: [dropdown('MODULE', () => MODULE_FILES.map(n => [n, n]))], previousStatement: null, nextStatement: null, colour: colourOf, tooltip: t('blktip_mbl_import') },
            { type: 'mbl_import_maqueen', message0: 'from maqueen import Maqueen', previousStatement: null, nextStatement: null, colour: '#dc2626', tooltip: t('blktip_mbl_import') },
        ];
    }
    root.MicrobitLibs = { LIBS, MODULE_FILES, install, importDefs };
})(window);
