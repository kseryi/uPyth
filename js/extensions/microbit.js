// =====================================================================
// extensions/microbit.js — модуль «BBC micro:bit» (MicroPython)
// =====================================================================
// 1) Блоки: екран 5×5, кнопки, датчики (рух, компас, температура), піни, музика, радіо. NeoPixel — окрема бібліотека (як на Pico/ESP).
//    Кожен блок має генератор Python і зворотний розпізнавач: рядок коду стає тим самим блоком
//    (двосторонній парсинг). Розпізнавачі активні лише коли вибрано плату micro:bit.
// 2) Панель плати (js/extensions/microbit-panel.js): одна кнопка «Завантажити код» — збирає .hex з MicroPython,
//    програмою і бібліотеками та записує на диск MICROBIT (js/extensions/microbit-hex.js).
//
// ⚠️ Код micro:bit виконується на самій платі: Skulpt модуля `microbit` не має, тому «▶ Run» лише
// підказує, як запустити програму з панелі плати.
// Що умовно: блоки позначені «V2» працюють лише на micro:bit V2 (логотип-сенсор, динамік, мікрофон, рівень світла).
//
// Дані блоків зібрано в таблицю SPECS: з одного запису виходять визначення блоку, генератор Python
// і розпізнавач рядка коду, тож вони не розходяться.

registerExtension('microbit', function (ctx) {
    const PY = ctx.PY;
    const valueToCode = ctx.valueToCode;
    const escapeXml = ctx.escapeXml;
    const BOARD = { id: 'microbit', img: 'assets/boards/microbit.svg', name: 'BBC micro:bit', flash: true };
    const PICO_SRC = 'js/extensions/pico.js';
    // Спільна панель плати і Web Serial живуть у pico.js: завантажуємо одразу
    loadExtensionScript(PICO_SRC).catch(() => {});

    const COL = { basic: '#0e7490', display: '#191970', input: '#2563eb', sensor: '#059669', pins: '#ea580c', sound: '#db2777', radio: '#0d9488', neo: '#e11d48',
        l_servo: '#7e22ce', l_us: '#0891b2', l_dht: '#0ea5e9', l_lcd: '#16a34a', l_oled: '#4f46e5', l_maq: '#dc2626', l_mec: '#b45309' };
    const on = () => !!(window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU() === 'microbit');

    // ---------- Довідники ----------
    // Виводи на краю плати: P0–P16, P19, P20 (P17 і P18 — живлення 3V3, на краї їх немає як пінів)
    const PIN_NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 20];
    const TOUCH_PINS = [0, 1, 2];
    const IMAGES = ['HEART', 'HEART_SMALL', 'HAPPY', 'SMILE', 'SAD', 'CONFUSED', 'ANGRY', 'ASLEEP', 'SURPRISED', 'SILLY', 'FABULOUS', 'MEH',
        'YES', 'NO', 'TRIANGLE', 'DIAMOND', 'DIAMOND_SMALL', 'SQUARE', 'SQUARE_SMALL', 'CHESSBOARD', 'RABBIT', 'COW', 'DUCK', 'HOUSE',
        'TORTOISE', 'BUTTERFLY', 'GHOST', 'SKULL', 'UMBRELLA', 'SNAKE', 'MUSIC_QUAVER', 'ARROW_N', 'ARROW_E', 'ARROW_S', 'ARROW_W'];
    const MELODIES = ['DADADADUM', 'ENTERTAINER', 'PRELUDE', 'ODE', 'NYAN', 'RINGTONE', 'FUNK', 'BLUES', 'BIRTHDAY', 'WEDDING', 'FUNERAL',
        'PUNCHLINE', 'PYTHON', 'BADDY', 'CHASE', 'BA_DING', 'WAWAWAWAA', 'JUMP_UP', 'JUMP_DOWN', 'POWER_UP', 'POWER_DOWN'];
    const GESTURES = ['up', 'down', 'left', 'right', 'face up', 'face down', 'freefall', '3g', '6g', '8g', 'shake'];
    const MODULES = ['music', 'radio', 'speech', 'audio'];   // neopixel — окрема бібліотека (блок mbl_import)
    const RESERVED_NAMES = ['display', 'music', 'radio', 'speaker', 'compass', 'accelerometer', 'microphone', 'button_a', 'button_b', 'audio', 'speech', 'i2c', 'spi', 'uart'];
    const HEART_LEDS = '09090:99999:99999:09990:00900';

    // ---------- Допоміжні функції розбору ----------
    // Індекс дужки, що закриває ту, яка відкривається в open; -1, якщо не знайдено (враховує лапки і вкладеність)
    function matchClose(s, open) {
        let depth = 0, quote = null;
        for (let i = open; i < s.length; i++) {
            const c = s[i];
            if (quote) { if (c === '\\') i++; else if (c === quote) quote = null; continue; }
            if (c === '"' || c === "'") { quote = c; continue; }
            if (c === '(' || c === '[' || c === '{') depth++;
            else if (c === ')' || c === ']' || c === '}') { depth--; if (depth === 0) return i; }
        }
        return -1;
    }
    // Аргументи виклику name(...), якщо весь рядок — саме цей виклик; інакше null
    function callArgs(s, name) {
        const head = name + '(';
        if (s.slice(0, head.length) !== head) return null;
        if (matchClose(s, head.length - 1) !== s.length - 1) return null;
        const inner = s.slice(head.length, -1).trim();
        if (inner === '') return [];
        return window.splitTopLevelComma ? window.splitTopLevelComma(inner).map(x => x.trim()) : inner.split(',').map(x => x.trim());
    }
    const optAt = (list, v) => list.indexOf(v) !== -1;
    const pinName = n => 'pin' + n;

    // ---------- Таблиця блоків ----------
    const SPECS = [];
    function spec(kind, type, cat, o) { SPECS.push(Object.assign({ kind, type, colour: COL[cat], cat }, o)); }
    const stmt = (type, cat, o) => spec('stmt', type, cat, o);
    const value = (type, cat, o) => spec('value', type, cat, o);

    const num = name => ({ type: 'input_value', name, check: 'Number' });
    const any = name => ({ type: 'input_value', name });
    const dd = (name, options) => ({ type: 'field_dropdown', name, options });
    const pinOptions = list => () => list.map(n => ['P' + n, String(n)]);
    const onOffOptions = () => [[t('blkopt_mb_on'), 'on'], [t('blkopt_mb_off'), 'off']];
    const buttonOptions = () => [['A', 'a'], ['B', 'b']];
    const v = (b, name, d) => valueToCode(b, name, d);
    const f = (b, name) => b.getFieldValue(name);

    // ===== Основне =====
    stmt('microbit_sleep', 'basic', { msg: 'blk_mb_sleep', args: [num('MS')], tip: 'sleep(1000)',
        gen: b => `sleep(${v(b, 'MS', '1000')})\n`,
        parse: s => { const a = callArgs(s, 'sleep'); return a && a.length === 1 ? { values: { MS: a[0] } } : null; },
        shadows: { MS: 1000 } });
    value('microbit_running_time', 'basic', { msg: 'blk_mb_running_time', args: [], tip: 'running_time()',
        gen: () => 'running_time()', parse: s => (s === 'running_time()' ? {} : null) });
    stmt('microbit_reset', 'basic', { msg: 'blk_mb_reset', args: [], tip: 'reset()',
        gen: () => 'reset()\n', parse: s => (s === 'reset()' ? {} : null) });

    // ===== Екран =====
    stmt('microbit_display_scroll', 'display', { msg: 'blk_mb_scroll', args: [any('TEXT')], tip: 'display.scroll("Hello")',
        gen: b => `display.scroll(${v(b, 'TEXT', '""')})\n`,
        parse: s => { const a = callArgs(s, 'display.scroll'); return a && a.length === 1 ? { values: { TEXT: a[0] } } : null; },
        texts: { TEXT: 'Hello' } });
    stmt('microbit_display_scroll_delay', 'display', { msg: 'blk_mb_scroll_delay', args: [any('TEXT'), num('DELAY')], tip: 'display.scroll("Hello", delay=80)',
        gen: b => `display.scroll(${v(b, 'TEXT', '""')}, delay=${v(b, 'DELAY', '150')})\n`,
        parse: s => {
            const a = callArgs(s, 'display.scroll');
            const d = a && a.length === 2 && a[1].match(/^delay\s*=\s*(.+)$/);
            return d ? { values: { TEXT: a[0], DELAY: d[1] } } : null;
        },
        texts: { TEXT: 'Hello' }, shadows: { DELAY: 80 } });
    stmt('microbit_display_show_image', 'display', { msg: 'blk_mb_show_image', args: [dd('IMAGE', () => IMAGES.map(n => [n, n]))], tip: 'display.show(Image.HEART)',
        gen: b => `display.show(Image.${f(b, 'IMAGE') || 'HEART'})\n`,
        parse: s => { const m = s.match(/^display\.show\(Image\.([A-Z0-9_]+)\)$/); return m && optAt(IMAGES, m[1]) ? { fields: { IMAGE: m[1] } } : null; } });
    // Малюнок із 25 галочок: display.show(Image("09090:99999:...")), де 9 — світиться, 0 — ні
    stmt('microbit_display_show_leds', 'display', { custom: true, tip: 'display.show(Image("09090:99999:99999:09990:00900"))',
        gen: b => {
            const rows = [];
            for (let r = 0; r < 5; r++) {
                let row = '';
                for (let c = 0; c < 5; c++) row += f(b, 'L' + r + c) === 'TRUE' ? '9' : '0';
                rows.push(row);
            }
            return `display.show(Image("${rows.join(':')}"))\n`;
        },
        parse: s => {
            const a = callArgs(s, 'display.show');
            const m = a && a.length === 1 && a[0].match(/^Image\("([09]{5}(?::[09]{5}){4})"\)$/);
            if (!m) return null;
            const fields = {};
            m[1].split(':').forEach((row, r) => row.split('').forEach((ch, c) => { fields['L' + r + c] = ch === '9' ? 'TRUE' : 'FALSE'; }));
            return { fields };
        } });
    stmt('microbit_display_show', 'display', { msg: 'blk_mb_show', args: [any('VALUE')], tip: 'display.show(5)',
        gen: b => `display.show(${v(b, 'VALUE', '""')})\n`,
        parse: s => { const a = callArgs(s, 'display.show'); return a && a.length === 1 ? { values: { VALUE: a[0] } } : null; },
        texts: { VALUE: 'A' } });
    stmt('microbit_display_clear', 'display', { msg: 'blk_mb_display_clear', args: [], tip: 'display.clear()',
        gen: () => 'display.clear()\n', parse: s => (s === 'display.clear()' ? {} : null) });
    stmt('microbit_display_set_pixel', 'display', { msg: 'blk_mb_set_pixel', args: [num('X'), num('Y'), num('B')], tip: 'display.set_pixel(2, 2, 9)',
        gen: b => `display.set_pixel(${v(b, 'X', '0')}, ${v(b, 'Y', '0')}, ${v(b, 'B', '9')})\n`,
        parse: s => { const a = callArgs(s, 'display.set_pixel'); return a && a.length === 3 ? { values: { X: a[0], Y: a[1], B: a[2] } } : null; },
        shadows: { X: 2, Y: 2, B: 9 } });
    value('microbit_display_get_pixel', 'display', { msg: 'blk_mb_get_pixel', args: [num('X'), num('Y')], tip: 'display.get_pixel(2, 2)',
        gen: b => `display.get_pixel(${v(b, 'X', '0')}, ${v(b, 'Y', '0')})`,
        parse: s => { const a = callArgs(s, 'display.get_pixel'); return a && a.length === 2 ? { values: { X: a[0], Y: a[1] } } : null; },
        shadows: { X: 2, Y: 2 } });
    stmt('microbit_display_power', 'display', { msg: 'blk_mb_display_power', args: [dd('STATE', onOffOptions)], tip: 'display.on() / display.off()',
        gen: b => `display.${f(b, 'STATE') === 'off' ? 'off' : 'on'}()\n`,
        parse: s => { const m = s.match(/^display\.(on|off)\(\)$/); return m ? { fields: { STATE: m[1] } } : null; } });
    value('microbit_light_level', 'sensor', { msg: 'blk_mb_light_level', args: [], tip: 'display.read_light_level()  (V2)',
        gen: () => 'display.read_light_level()', parse: s => (s === 'display.read_light_level()' ? {} : null) });

    // ===== Кнопки і дотики =====
    value('microbit_button_pressed', 'input', { msg: 'blk_mb_button_pressed', args: [dd('BTN', buttonOptions)], tip: 'button_a.is_pressed()',
        gen: b => `button_${f(b, 'BTN') === 'b' ? 'b' : 'a'}.is_pressed()`,
        parse: s => { const m = s.match(/^button_(a|b)\.is_pressed\(\)$/); return m ? { fields: { BTN: m[1] } } : null; } });
    value('microbit_button_was_pressed', 'input', { msg: 'blk_mb_button_was', args: [dd('BTN', buttonOptions)], tip: 'button_a.was_pressed()',
        gen: b => `button_${f(b, 'BTN') === 'b' ? 'b' : 'a'}.was_pressed()`,
        parse: s => { const m = s.match(/^button_(a|b)\.was_pressed\(\)$/); return m ? { fields: { BTN: m[1] } } : null; } });
    value('microbit_button_presses', 'input', { msg: 'blk_mb_button_count', args: [dd('BTN', buttonOptions)], tip: 'button_a.get_presses()',
        gen: b => `button_${f(b, 'BTN') === 'b' ? 'b' : 'a'}.get_presses()`,
        parse: s => { const m = s.match(/^button_(a|b)\.get_presses\(\)$/); return m ? { fields: { BTN: m[1] } } : null; } });
    value('microbit_logo_touched', 'input', { msg: 'blk_mb_logo_touched', args: [], tip: 'pin_logo.is_touched()  (V2)',
        gen: () => 'pin_logo.is_touched()', parse: s => (s === 'pin_logo.is_touched()' ? {} : null) });
    value('microbit_pin_touched', 'input', { msg: 'blk_mb_pin_touched', args: [dd('PIN', pinOptions(TOUCH_PINS))], tip: 'pin0.is_touched()',
        gen: b => `${pinName(f(b, 'PIN') || 0)}.is_touched()`,
        parse: s => { const m = s.match(/^pin(\d+)\.is_touched\(\)$/); return m && optAt(TOUCH_PINS, Number(m[1])) ? { fields: { PIN: m[1] } } : null; } });

    // ===== Датчики =====
    value('microbit_accelerometer', 'sensor', { msg: 'blk_mb_accel', args: [dd('AXIS', () => [['X', 'x'], ['Y', 'y'], ['Z', 'z']])], tip: 'accelerometer.get_x()',
        gen: b => `accelerometer.get_${f(b, 'AXIS') || 'x'}()`,
        parse: s => { const m = s.match(/^accelerometer\.get_(x|y|z)\(\)$/); return m ? { fields: { AXIS: m[1] } } : null; } });
    const gestureOptions = () => GESTURES.map(g => [t('blkopt_mb_gesture_' + g.replace(' ', '_')), g]);
    const gestureParse = fn => s => {
        const a = callArgs(s, 'accelerometer.' + fn);
        const m = a && a.length === 1 && a[0].match(/^(["'])(.+)\1$/);
        return m && optAt(GESTURES, m[2]) ? { fields: { GESTURE: m[2] } } : null;
    };
    value('microbit_gesture_is', 'sensor', { msg: 'blk_mb_gesture_is', args: [dd('GESTURE', gestureOptions)], tip: 'accelerometer.is_gesture("shake")',
        gen: b => `accelerometer.is_gesture("${f(b, 'GESTURE') || 'shake'}")`, parse: gestureParse('is_gesture') });
    value('microbit_gesture_was', 'sensor', { msg: 'blk_mb_gesture_was', args: [dd('GESTURE', gestureOptions)], tip: 'accelerometer.was_gesture("shake")',
        gen: b => `accelerometer.was_gesture("${f(b, 'GESTURE') || 'shake'}")`, parse: gestureParse('was_gesture') });
    value('microbit_gesture_now', 'sensor', { msg: 'blk_mb_gesture_now', args: [], tip: 'accelerometer.current_gesture()',
        gen: () => 'accelerometer.current_gesture()', parse: s => (s === 'accelerometer.current_gesture()' ? {} : null) });
    value('microbit_temperature', 'sensor', { msg: 'blk_mb_temperature', args: [], tip: 'temperature()',
        gen: () => 'temperature()', parse: s => (s === 'temperature()' ? {} : null) });
    value('microbit_compass_heading', 'sensor', { msg: 'blk_mb_heading', args: [], tip: 'compass.heading()',
        gen: () => 'compass.heading()', parse: s => (s === 'compass.heading()' ? {} : null) });
    stmt('microbit_compass_calibrate', 'sensor', { msg: 'blk_mb_calibrate', args: [], tip: 'compass.calibrate()',
        gen: () => 'compass.calibrate()\n', parse: s => (s === 'compass.calibrate()' ? {} : null) });
    value('microbit_sound_level', 'sensor', { msg: 'blk_mb_sound_level', args: [], tip: 'microphone.sound_level()  (V2)',
        gen: () => 'microphone.sound_level()', parse: s => (s === 'microphone.sound_level()' ? {} : null) });

    // ===== Піни =====
    const pinDd = () => dd('PIN', pinOptions(PIN_NUMBERS));
    const pinCall = (method, argc) => s => {
        const m = s.match(/^pin(\d+)\.(\w+)\((.*)\)$/);
        if (!m || m[2] !== method || !optAt(PIN_NUMBERS, Number(m[1]))) return null;
        const a = callArgs(s.slice(m[1].length + 4), method);   // відкидаємо «pin<N>.»
        return a && a.length === argc ? { pin: m[1], args: a } : null;
    };
    {
        const wd = pinCall('write_digital', 1), rd = pinCall('read_digital', 0), wa = pinCall('write_analog', 1), ra = pinCall('read_analog', 0), per = pinCall('set_analog_period', 1);
        stmt('microbit_pin_write_digital', 'pins', { msg: 'blk_mb_pin_write_digital', args: [pinDd(), num('VALUE')], tip: 'pin0.write_digital(1)',
            gen: b => `${pinName(f(b, 'PIN') || 0)}.write_digital(${v(b, 'VALUE', '1')})\n`,
            parse: s => { const r = wd(s); return r ? { fields: { PIN: r.pin }, values: { VALUE: r.args[0] } } : null; }, shadows: { VALUE: 1 } });
        value('microbit_pin_read_digital', 'pins', { msg: 'blk_mb_pin_read_digital', args: [pinDd()], tip: 'pin0.read_digital()',
            gen: b => `${pinName(f(b, 'PIN') || 0)}.read_digital()`,
            parse: s => { const r = rd(s); return r ? { fields: { PIN: r.pin } } : null; } });
        stmt('microbit_pin_write_analog', 'pins', { msg: 'blk_mb_pin_write_analog', args: [pinDd(), num('VALUE')], tip: 'pin0.write_analog(512)  (0–1023)',
            gen: b => `${pinName(f(b, 'PIN') || 0)}.write_analog(${v(b, 'VALUE', '512')})\n`,
            parse: s => { const r = wa(s); return r ? { fields: { PIN: r.pin }, values: { VALUE: r.args[0] } } : null; }, shadows: { VALUE: 512 } });
        value('microbit_pin_read_analog', 'pins', { msg: 'blk_mb_pin_read_analog', args: [pinDd()], tip: 'pin0.read_analog()  (0–1023)',
            gen: b => `${pinName(f(b, 'PIN') || 0)}.read_analog()`,
            parse: s => { const r = ra(s); return r ? { fields: { PIN: r.pin } } : null; } });
        stmt('microbit_pin_analog_period', 'pins', { msg: 'blk_mb_pin_period', args: [pinDd(), num('MS')], tip: 'pin0.set_analog_period(20)',
            gen: b => `${pinName(f(b, 'PIN') || 0)}.set_analog_period(${v(b, 'MS', '20')})\n`,
            parse: s => { const r = per(s); return r ? { fields: { PIN: r.pin }, values: { MS: r.args[0] } } : null; }, shadows: { MS: 20 } });
    }
    stmt('microbit_pin_pull', 'pins', { msg: 'blk_mb_pin_pull', args: [pinDd(), dd('PULL', () => [[t('blkopt_mb_pull_up'), 'PULL_UP'], [t('blkopt_mb_pull_down'), 'PULL_DOWN'], [t('blkopt_mb_pull_none'), 'NO_PULL']])],
        tip: 'pin0.set_pull(pin0.PULL_UP)',
        gen: b => { const p = pinName(f(b, 'PIN') || 0); return `${p}.set_pull(${p}.${f(b, 'PULL') || 'NO_PULL'})\n`; },
        parse: s => { const m = s.match(/^pin(\d+)\.set_pull\(pin\1\.(PULL_UP|PULL_DOWN|NO_PULL)\)$/); return m && optAt(PIN_NUMBERS, Number(m[1])) ? { fields: { PIN: m[1], PULL: m[2] } } : null; } });

    // ===== Звук =====
    stmt('microbit_music_play', 'sound', { msg: 'blk_mb_music_play', args: [dd('TUNE', () => MELODIES.map(n => [n, n]))], tip: 'music.play(music.DADADADUM)',
        gen: b => `music.play(music.${f(b, 'TUNE') || 'DADADADUM'})\n`,
        parse: s => { const m = s.match(/^music\.play\(music\.([A-Z_]+)\)$/); return m && optAt(MELODIES, m[1]) ? { fields: { TUNE: m[1] } } : null; } });
    stmt('microbit_music_notes', 'sound', { msg: 'blk_mb_music_notes', args: [{ type: 'field_input', name: 'NOTES', text: 'C4:4 D4:4 E4:4' }], tip: 'music.play(["C4:4", "D4:4", "E4:4"])',
        gen: b => {
            const notes = String(f(b, 'NOTES') || '').split(/[\s,]+/).map(x => x.replace(/["'\\]/g, '')).filter(Boolean);
            return `music.play([${(notes.length ? notes : ['R']).map(n => '"' + n + '"').join(', ')}])\n`;
        },
        parse: s => {
            const a = callArgs(s, 'music.play');
            const m = a && a.length > 0 && a.join(', ').match(/^\[("[^"]+"(?:, "[^"]+")*)\]$/);
            return m ? { fields: { NOTES: Array.from(m[1].matchAll(/"([^"]+)"/g)).map(x => x[1]).join(' ') } } : null;
        } });
    stmt('microbit_music_pitch', 'sound', { msg: 'blk_mb_music_pitch', args: [num('FREQ'), num('MS')], tip: 'music.pitch(440, 500)',
        gen: b => `music.pitch(${v(b, 'FREQ', '440')}, ${v(b, 'MS', '500')})\n`,
        parse: s => { const a = callArgs(s, 'music.pitch'); return a && a.length === 2 ? { values: { FREQ: a[0], MS: a[1] } } : null; },
        shadows: { FREQ: 440, MS: 500 } });
    stmt('microbit_music_stop', 'sound', { msg: 'blk_mb_music_stop', args: [], tip: 'music.stop()',
        gen: () => 'music.stop()\n', parse: s => (s === 'music.stop()' ? {} : null) });
    stmt('microbit_music_tempo', 'sound', { msg: 'blk_mb_music_tempo', args: [num('BPM')], tip: 'music.set_tempo(bpm=120)',
        gen: b => `music.set_tempo(bpm=${v(b, 'BPM', '120')})\n`,
        parse: s => { const a = callArgs(s, 'music.set_tempo'); const m = a && a.length === 1 && a[0].match(/^bpm\s*=\s*(.+)$/); return m ? { values: { BPM: m[1] } } : null; },
        shadows: { BPM: 120 } });
    stmt('microbit_speaker_power', 'sound', { msg: 'blk_mb_speaker_power', args: [dd('STATE', onOffOptions)], tip: 'speaker.on() / speaker.off()  (V2)',
        gen: b => `speaker.${f(b, 'STATE') === 'off' ? 'off' : 'on'}()\n`,
        parse: s => { const m = s.match(/^speaker\.(on|off)\(\)$/); return m ? { fields: { STATE: m[1] } } : null; } });

    // ===== Радіо =====
    stmt('microbit_radio_power', 'radio', { msg: 'blk_mb_radio_power', args: [dd('STATE', onOffOptions)], tip: 'radio.on() / radio.off()',
        gen: b => `radio.${f(b, 'STATE') === 'off' ? 'off' : 'on'}()\n`,
        parse: s => { const m = s.match(/^radio\.(on|off)\(\)$/); return m ? { fields: { STATE: m[1] } } : null; } });
    stmt('microbit_radio_group', 'radio', { msg: 'blk_mb_radio_group', args: [num('GROUP')], tip: 'radio.config(group=1)  (0–255)',
        gen: b => `radio.config(group=${v(b, 'GROUP', '1')})\n`,
        parse: s => { const a = callArgs(s, 'radio.config'); const m = a && a.length === 1 && a[0].match(/^group\s*=\s*(.+)$/); return m ? { values: { GROUP: m[1] } } : null; },
        shadows: { GROUP: 1 } });
    stmt('microbit_radio_send', 'radio', { msg: 'blk_mb_radio_send', args: [any('TEXT')], tip: 'radio.send("hello")',
        gen: b => `radio.send(${v(b, 'TEXT', '""')})\n`,
        parse: s => { const a = callArgs(s, 'radio.send'); return a && a.length === 1 ? { values: { TEXT: a[0] } } : null; },
        texts: { TEXT: 'hello' } });
    value('microbit_radio_receive', 'radio', { msg: 'blk_mb_radio_receive', args: [], tip: 'radio.receive()',
        gen: () => 'radio.receive()', parse: s => (s === 'radio.receive()' ? {} : null) });

    // ===== NeoPixel =====
    const varField = def => ({ type: 'field_input', name: 'VAR', text: def });
    const identOk = n => /^[A-Za-z_]\w*$/.test(n) && RESERVED_NAMES.indexOf(n) === -1;
    // змінна, створена бібліотекою (OLED, LCD…), — не NeoPixel
    const libKind = n => (window.MicrobitLibs && window.MicrobitLibs.kindOf ? window.MicrobitLibs.kindOf(n) : null);
    const npName = b => { const n = String(f(b, 'VAR') || 'np').trim(); return /^[A-Za-z_]\w*$/.test(n) ? n : 'np'; };
    stmt('microbit_np_init', 'neo', { msg: 'blk_mb_np_init', args: [varField('np'), pinDd(), { type: 'field_number', name: 'COUNT', value: 8, min: 1, max: 256, precision: 1 }],
        tip: 'np = neopixel.NeoPixel(pin0, 8)', colour: '#0284c7',
        gen: b => `${npName(b)} = neopixel.NeoPixel(${pinName(f(b, 'PIN') || 0)}, ${f(b, 'COUNT') || 8})\n`,
        parse: s => {
            const m = s.match(/^([A-Za-z_]\w*)\s*=\s*neopixel\.NeoPixel\((?:pin)?(\d+),\s*(\d+)\)$/);
            return m && optAt(PIN_NUMBERS, Number(m[2])) && Number(m[3]) >= 1 && Number(m[3]) <= 256 ? { fields: { VAR: m[1], PIN: m[2], COUNT: m[3] } } : null;
        } });
    stmt('microbit_np_set', 'neo', { msg: 'blk_mb_np_set', args: [varField('np'), num('I'), num('R'), num('G'), num('B')], tip: 'np[0] = (255, 0, 0)',
        gen: b => `${npName(b)}[${v(b, 'I', '0')}] = (${v(b, 'R', '0')}, ${v(b, 'G', '0')}, ${v(b, 'B', '0')})\n`,
        parse: s => {
            const m = s.match(/^([A-Za-z_]\w*)\[/);
            if (!m || !identOk(m[1])) return null;
            const close = matchClose(s, m[0].length - 1);
            const rest = close > 0 ? s.slice(close + 1).match(/^\s*=\s*(.+)$/) : null;
            if (!rest) return null;
            // кортеж із дужками або без: np[0] = (255, 0, 0) / np[0] = 255, 0, 0 (код після синхронізації записується з дужками)
            const tup = rest[1].trim();
            const a = callArgs(/^\(/.test(tup) && matchClose(tup, 0) === tup.length - 1 ? tup.replace(/^\(/, 'x(') : 'x(' + tup + ')', 'x');
            return a && a.length === 3 ? { fields: { VAR: m[1] }, values: { I: s.slice(m[0].length, close).trim(), R: a[0], G: a[1], B: a[2] } } : null;
        },
        shadows: { I: 0, R: 255, G: 0, B: 0 } });
    stmt('microbit_np_show', 'neo', { msg: 'blk_mb_np_show', args: [varField('np')], tip: 'np.show()',
        gen: b => `${npName(b)}.show()\n`,
        parse: s => { const m = s.match(/^([A-Za-z_]\w*)\.show\(\)$/); return m && identOk(m[1]) && !libKind(m[1]) ? { fields: { VAR: m[1] } } : null; } });
    stmt('microbit_np_clear', 'neo', { msg: 'blk_mb_np_clear', args: [varField('np')], tip: 'np.clear()',
        gen: b => `${npName(b)}.clear()\n`,
        parse: s => { const m = s.match(/^([A-Za-z_]\w*)\.clear\(\)$/); return m && identOk(m[1]) && !libKind(m[1]) ? { fields: { VAR: m[1] } } : null; } });

    // ---------- Бібліотеки (Servo, Ultrasonic, LCD, OLED, роботи): js/extensions/microbit-libs.js ----------
    if (window.MicrobitLibs) {
        window.MicrobitLibs.install({ stmt, value, num, any, dd, pinDd, v, f, callArgs, optAt, pinName, PIN_NUMBERS });
    }

    // ---------- Імпорти ----------
    function defineImports() {
        Blockly.defineBlocksWithJsonArray([
            { type: 'microbit_import_all', message0: 'from microbit import *', previousStatement: null, nextStatement: null, colour: COL.basic, tooltip: t('blktip_mb_import_all') },
            { type: 'microbit_import_module', message0: 'import %1', args0: [dd('MODULE', () => MODULES.map(n => [n, n]))], previousStatement: null, nextStatement: null, colour: COL.basic, tooltip: t('blktip_mb_import_module') },
        ].concat(window.MicrobitLibs ? window.MicrobitLibs.importDefs(COL.basic, dd) : []));
        // Блок import бібліотеки має колір самої бібліотеки (NeoPixel — як усі блоки NeoPixel)
        const impBlock = Blockly.Blocks && Blockly.Blocks.mbl_import;
        if (impBlock && window.MicrobitLibs && !impBlock.__colourByModule) {
            const L = window.MicrobitLibs.LIBS, origInit = impBlock.init;
            const colourOfModule = m => { const id = m === 'neopixel' ? 'mb_neopixel' : m === 'mecanum_v2' ? 'mecanum' : m; return (L[id] && L[id].colour) || COL.basic; };
            impBlock.__colourByModule = true;
            impBlock.init = function () {
                origInit.call(this);
                const fld = this.getField('MODULE');
                fld.setValidator(v => { this.setColour(colourOfModule(v)); return v; });
                this.setColour(colourOfModule(fld.getValue()));
            };
        }
    }
    PY['microbit_import_all'] = () => 'from microbit import *\n';
    PY['microbit_import_module'] = b => `import ${f(b, 'MODULE') || 'music'}\n`;
    PY['mbl_import'] = b => `import ${f(b, 'MODULE') || 'mb_servo'}\n`;
    PY['mbl_import_maqueen'] = () => 'from maqueen import Maqueen\n';

    // ---------- Визначення блоків ----------
    function defineMicrobitBlocks() {
        defineImports();
        const json = SPECS.filter(sp => !sp.custom).map(sp => {
            const def = { type: sp.type, message0: t(sp.msg), args0: sp.args.map(a => (typeof a.options === 'function' ? Object.assign({}, a, { options: a.options() }) : a)), colour: sp.colour, tooltip: sp.tip };
            if (sp.kind === 'stmt') { def.previousStatement = null; def.nextStatement = null; } else def.output = null;
            if (sp.args.some(a => a.type === 'input_value')) def.inputsInline = true;
            return def;
        });
        // dropdown із функцією-постачальником варіантів: перекладені підписи рахуємо при кожному (пере)визначенні
        Blockly.defineBlocksWithJsonArray(json);
        // Клітинка світлодіода 5×5: квадрат (темна — вимкнено, червона з білим контуром — світиться). Значення те саме, що в галочки (TRUE/FALSE),
        // тому код, парсер і збереження проєктів не змінюються. Без SVG-API (тести/старий Blockly) лишається звичайна галочка.
        const LED_CELL = 22, LED_GAP = 6;
        function makeLedCell() {
            const B = Blockly;
            if (!(B.FieldCheckbox && B.utils && B.utils.dom && B.utils.dom.createSvgElement && B.utils.Size)) {
                return new B.FieldCheckbox('FALSE', null, { checkCharacter: '\u25A0' });
            }
            if (!B.__MbLedCell) {
                B.__MbLedCell = class MbLedCell extends B.FieldCheckbox {
                    initView() {
                        super.initView();
                        if (this.textElement_) this.textElement_.style.display = 'none';
                        if (this.borderRect_) this.borderRect_.style.display = 'none';
                        this.ledRect_ = B.utils.dom.createSvgElement('rect', { x: LED_GAP / 2 + 2, y: LED_GAP / 2, width: LED_CELL, height: LED_CELL, rx: 4, ry: 4, class: 'mbLedCell' }, this.fieldGroup_);
                        this.ledRect_.style.cursor = 'pointer';
                        this.paintLed_();
                    }
                    paintLed_() {
                        if (!this.ledRect_) return;
                        const on = this.getValue() === 'TRUE' || this.getValue() === true;
                        const st = this.ledRect_.style;
                        st.setProperty('fill', on ? '#ff2a2a' : '#0a0a33', 'important');
                        st.setProperty('stroke', on ? '#ffffff' : '#3b3b9a', 'important');
                        st.setProperty('stroke-width', on ? '2px' : '1.5px', 'important');
                    }
                    doValueUpdate_(newValue) {
                        super.doValueUpdate_(newValue);
                        this.paintLed_();
                    }
                    render_() {
                        this.paintLed_();
                        this.size_ = new B.utils.Size(LED_CELL + LED_GAP + 4, LED_CELL + LED_GAP);
                    }
                    updateSize_() { this.size_ = new B.utils.Size(LED_CELL + LED_GAP + 4, LED_CELL + LED_GAP); }
                };
            }
            return new B.__MbLedCell('FALSE');
        }
        // Малюнок 5×5: п'ять рядків по п'ять клітинок-світлодіодів
        Blockly.Blocks['microbit_display_show_leds'] = {
            init: function () {
                this.appendDummyInput().appendField(t('blk_mb_show_leds'));
                for (let r = 0; r < 5; r++) {
                    const row = this.appendDummyInput();
                    for (let c = 0; c < 5; c++) row.appendField(makeLedCell(), 'L' + r + c);
                }
                this.setPreviousStatement(true, null);
                this.setNextStatement(true, null);
                this.setColour(COL.display);
                this.setTooltip('display.show(Image("09090:99999:99999:09990:00900"))');
            },
        };
    }
    defineMicrobitBlocks();
    if (UpyHooks.list('blockRedefiner').indexOf(defineMicrobitBlocks) === -1) UpyHooks.on('blockRedefiner', defineMicrobitBlocks);

    // ---------- Генератори Python ----------
    SPECS.forEach(sp => { PY[sp.type] = sp.gen; });

    // ---------- Розпізнавачі (двосторонній парсинг) ----------
    function blockXml(sp, r) {
        const fields = Object.keys(r.fields || {}).map(k => `<field name="${k}">${escapeXml(String(r.fields[k]))}</field>`).join('');
        const values = Object.keys(r.values || {}).map(k => `<value name="${k}">${parseExpr(r.values[k])}</value>`).join('');
        return `<block type="${sp.type}">${fields}${values}</block>`;
    }
    const STMT_SPECS = SPECS.filter(sp => sp.kind === 'stmt');
    const VALUE_SPECS = SPECS.filter(sp => sp.kind === 'value');
    if (!window.__microbitRecognizers) {
        window.__microbitRecognizers = true;
        UpyHooks.on('lineRecognizer', function (text, idx) {
            if (!on()) return null;
            if (text === 'from microbit import *') return { xml: '<block type="microbit_import_all"></block>', nextIdx: idx + 1 };
            const m = text.match(/^import (music|radio|speech|audio)$/);
            if (m) return { xml: `<block type="microbit_import_module"><field name="MODULE">${m[1]}</field></block>`, nextIdx: idx + 1 };
            const ml = window.MicrobitLibs && text.match(/^import (\w+)$/);
            if (ml && window.MicrobitLibs.MODULE_FILES.indexOf(ml[1]) !== -1) return { xml: `<block type="mbl_import"><field name="MODULE">${ml[1]}</field></block>`, nextIdx: idx + 1 };
            if (text === 'from maqueen import Maqueen') return { xml: '<block type="mbl_import_maqueen"></block>', nextIdx: idx + 1 };
            for (const sp of STMT_SPECS) {
                const r = sp.parse(text);
                if (r) return { xml: blockXml(sp, r), nextIdx: idx + 1 };
            }
            return null;
        });
        UpyHooks.on('exprRecognizer', function (s) {
            if (!on()) return null;
            for (const sp of VALUE_SPECS) {
                const r = sp.parse(s);
                if (r) return blockXml(sp, r);
            }
            return null;
        });
    }

    // ---------- Панель плати (спільна з Pico/ESP) ----------
    let base = null;
    async function ensureBase() {
        if (!window.PicoBoardPanel) await loadExtensionScript(PICO_SRC);
        if (!base) base = window.PicoBoardPanel.make(BOARD);
        return base;
    }
    const panelProvider = {
        mount(container) {
            ensureBase().then(b => b.mount(container)).catch(e => console.error('micro:bit panel failed:', e));
        },
    };

    // Skulpt не має модуля microbit: «▶ Run» пояснює, як запустити код на платі
    UpyHooks.on('runHandler', {
        test: code => /(^|\n)\s*(from\s+microbit\s+import|import\s+microbit)\b/.test(code),
        run: async () => {
            if (typeof outf === 'function') outf(typeof tfb === 'function' ? tfb('microbit_log_run_note') : '');
            if (typeof window.updateActivePanel === 'function') window.updateActivePanel();
        },
    });

    // ---------- Панель команд ----------
    const nameOf = key => t(key);
    function blockInner(sp) {
        let inner = '';
        const shadow = (name, kind, val) => `<value name="${name}"><shadow type="${kind}"><field name="${kind === 'math_number' ? 'NUM' : 'TEXT'}">${escapeXml(String(val))}</field></shadow></value>`;
        Object.keys(sp.shadows || {}).forEach(k => { inner += shadow(k, 'math_number', sp.shadows[k]); });
        Object.keys(sp.texts || {}).forEach(k => { inner += shadow(k, 'text_literal', sp.texts[k]); });
        return inner;
    }
    function categoryOf(cat, nameKey, items) {
        const blocks = items.map(type => {
            if (type === 'microbit_display_show_leds') {
                const rows = HEART_LEDS.split(':');
                const fields = rows.map((row, r) => row.split('').map((ch, c) => (ch === '9' ? `<field name="L${r}${c}">TRUE</field>` : '')).join('')).join('');
                return `<block type="${type}">${fields}</block>`;
            }
            const sp = SPECS.find(x => x.type === type);
            return `<block type="${type}">${sp ? blockInner(sp) : ''}</block>`;
        }).join('');
        return `<category name="${escapeXml(nameOf(nameKey))}" colour="${COL[cat]}" data-i18n-cat="${nameKey}">${blocks}</category>`;
    }
    const ofCat = cat => SPECS.filter(sp => sp.cat === cat).map(sp => sp.type);
    function buildCategoryXml() {
        return `<category name="micro:bit" colour="${COL.basic}" data-i18n-cat="cat_microbit">` +
            categoryOf('basic', 'cat_mb_basic', ofCat('basic')) +
            categoryOf('display', 'cat_mb_display', ofCat('display')) +
            categoryOf('input', 'cat_mb_input', ofCat('input')) +
            categoryOf('sensor', 'cat_mb_sensors', ofCat('sensor')) +
            categoryOf('pins', 'cat_mb_pins', ofCat('pins')) +
            categoryOf('sound', 'cat_mb_sound', ofCat('sound')) +
            categoryOf('radio', 'cat_mb_radio', ofCat('radio')) +
            '</category>';
    }

    // Дескриптори бібліотек для pico.js (LIB_MODULES): категорія з'являється, коли бібліотеку вибрано в каталозі
    function libModuleStart(id) {
        if (id === 'maqueen') return '<block type="mbl_import_maqueen"></block>';
        return `<block type="mbl_import"><field name="MODULE">${id === 'mecanum' ? 'mecanum_v2' : id === 'mb_neopixel' ? 'neopixel' : id}</field></block>`;
    }
    function registerLibModules(target) {
        const L = window.MicrobitLibs;
        if (!L || !target) return;
        Object.keys(L.LIBS).forEach(id => {
            const info = L.LIBS[id];
            Object.defineProperty(target, id, { configurable: true, enumerable: true, get: () => ({
                colour: info.colour,
                categoryXml: categoryOf(info.cat, info.nameKey, ofCat(info.cat)),
                startBlocksXml: libModuleStart(id),
            }) });
        });
    }
    window.MicrobitLibModules = registerLibModules;
    registerLibModules(window.UPY_LIB_MODULES);

    window.MicrobitBlocks = { PIN_NUMBERS, IMAGES, MELODIES, GESTURES, MODULES, SPEC_TYPES: SPECS.map(sp => sp.type).concat(['microbit_import_all', 'microbit_import_module', 'mbl_import', 'mbl_import_maqueen']) };

    return {
        colour: COL.basic,
        categoryXml: buildCategoryXml(),
        startBlocksXml: '<block type="microbit_import_all"></block><block type="microbit_import_module"></block>',
        panel: panelProvider,
    };
});
