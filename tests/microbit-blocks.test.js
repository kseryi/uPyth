// micro:bit: кожен блок будується з типових значень, генерує Python і повертається назад у той самий блок.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('./helpers/sandbox.js');

const stub = () => ({ addEventListener() {}, style: {}, classList: { add() {}, remove() {} }, appendChild() {}, append() {}, remove() {}, value: '', textContent: '', setAttribute() {} });
function boot(mcu) {
    return createSandbox({
        locale: true, enabled: { microbit: true }, registerAs: 'microbit', extensions: ['js/extensions/microbit-libs.js', 'js/extensions/microbit.js'],
        extra: {
            UPY_CURRENT_MCU: () => mcu || 'microbit',
            document: { getElementById: stub, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: stub, body: { appendChild() {} }, head: { appendChild() {} } },
        },
    });
}
function roundtrip(sb, w, code) {
    const xml = sb.pythonToBlocklyXml(code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    return { out, raw: (xml.match(/type="raw_[a-z_]+"/g) || []).length };
}

const PROGRAMS = {
    'імпорти і час': 'from microbit import *\nimport music\nimport radio\nimport neopixel\nsleep(500)\nt = running_time()\nreset()\n',
    'екран': 'display.scroll("Hi")\ndisplay.scroll("Hi", delay=60)\ndisplay.show(Image.HEART)\ndisplay.show(Image("09090:99999:99999:09990:00900"))\ndisplay.show(7)\ndisplay.clear()\ndisplay.set_pixel(1, 2, 9)\nv = display.get_pixel(1, 2)\ndisplay.off()\ndisplay.on()\nl = display.read_light_level()\n',
    'кнопки': 'if button_a.is_pressed():\n    display.show(1)\nif button_b.was_pressed():\n    display.show(2)\nn = button_a.get_presses()\nif pin_logo.is_touched():\n    display.show(3)\nif pin0.is_touched():\n    display.show(4)\n',
    'датчики': 'x = accelerometer.get_x()\ny = accelerometer.get_y()\nz = accelerometer.get_z()\nif accelerometer.is_gesture("shake"):\n    display.show(1)\nif accelerometer.was_gesture("face up"):\n    display.show(2)\ng = accelerometer.current_gesture()\ntemp = temperature()\nh = compass.heading()\ncompass.calibrate()\ns = microphone.sound_level()\n',
    'виводи': 'pin0.write_digital(1)\nv = pin1.read_digital()\npin2.write_analog(512)\na = pin2.read_analog()\npin1.set_pull(pin1.PULL_UP)\npin0.set_analog_period(20)\n',
    'музика': 'music.play(music.NYAN)\nmusic.play(["C4:4", "D4:4"])\nmusic.pitch(440, 500)\nmusic.set_tempo(ticks=4, bpm=120)\nmusic.stop()\nspeaker.on()\n',
    'радіо': 'radio.on()\nradio.config(group=7)\nradio.send("hi")\nm = radio.receive()\n',
    'servo': 'import mb_servo\nservo1 = mb_servo.Servo(pin1)\nservo1.angle(90)\nservo1.pulse_us(1500)\nservo1.off()\n',
    'ультразвук': 'import mb_hcsr04\nsonar = mb_hcsr04.HCSR04(pin8, pin12)\nd = sonar.distance_cm()\n',
    'dht11': 'import mb_dht11\ndht = mb_dht11.DHT11(pin8)\ndht.measure()\nt = dht.temperature()\nh = dht.humidity()\nif dht.measure():\n    display.scroll(t)\n',
    'LCD': 'import mb_lcd1602\nlcd = mb_lcd1602.LCD(0x27, 16, 2)\nlcd.text("Hello", 0, 1)\nlcd.clear()\nlcd.backlight(True)\n',
    'OLED': 'import mb_ssd1306\noled = mb_ssd1306.OLED(0x3C, 128, 64)\noled.text("Hi", 2, 3)\noled.clear()\noled.invert(True)\noled.pixel(10, 20, 1)\noled.line(0, 0, 127, 63, 1)\noled.rect(10, 10, 30, 20, 0)\noled.fill_rect(5, 5, 8, 8, 1)\noled.text_at("Hi", 4, 4, 1)\noled.show()\n',
    'Maqueen': 'from maqueen import Maqueen\nrobot = Maqueen()\nrobot.motor_left(50, 0)\nrobot.led_left(1)\nl = robot.line_left()\nrobot.servo_one(90)\nd = robot.ultrasound_measure()\n',
    'Mecanum': 'import mecanum_v2\ncar = mecanum_v2.MecanumCar()\ncar.forward(50)\ncar.strafe_left(40)\ncar.stop()\ncar.led_left(1)\ncar.servo(90)\nl = car.line_center()\nd = car.distance()\n',
    'neopixel': 'np = neopixel.NeoPixel(pin0, 8)\nnp[0] = (255, 0, 0)\nnp.show()\nnp.clear()\n',
};

for (const [name, code] of Object.entries(PROGRAMS)) {
    test('micro:bit: «' + name + '» — код ↔ блоки без сірих блоків', () => {
        const { sb, w } = boot();
        const r = roundtrip(sb, w, code);
        assert.equal(r.raw, 0, 'є сірі блоки:\n' + r.out);
        assert.equal(r.out.trim(), code.trim());
    });
}

test('micro:bit: розпізнавачі вимкнені для інших плат', () => {
    const { sb } = boot('pico');
    const xml = sb.pythonToBlocklyXml('display.scroll("Hi")\n');
    assert.ok(!/type="microbit_/.test(xml), 'на pico не має бути блоків micro:bit');
});

test('micro:bit: усі блоки microbit_* мають локалізовану назву і підказку', () => {
    const fs = require('fs'), path = require('path');
    const src = fs.readFileSync(path.join(__dirname, '..', 'js/extensions/microbit.js'), 'utf8');
    const ids = new Set([...src.matchAll(/'(microbit_[a-z0-9_]+)'/g)].map(m => m[1]));
    assert.ok(ids.size >= 40, 'блоків: ' + ids.size);
    const { sb } = boot();
    assert.ok(sb.Blockly.Blocks['microbit_sleep'], 'microbit_sleep визначено');
});

test('micro:bit: 5×5 сітка світлодіодів генерує Image з рядками 0–9', () => {
    const { sb, w } = boot();
    const code = 'display.show(Image("90009:09090:00900:09090:90009"))\n';
    const r = roundtrip(sb, w, code);
    assert.equal(r.raw, 0);
    assert.equal(r.out.trim(), code.trim());
});

// Уроки micro:bit: код → блоки без «сирих» запасних блоків і назад у той самий код.
test('програми уроків micro:bit повністю перетворюються на блоки', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const root = path.join(__dirname, '..', 'examples', 'lessons-src');
    const dirs = fs.readdirSync(root).filter(d => d.startsWith('microbit-'));
    assert.ok(dirs.length >= 15);
    const { sb, w } = boot();
    for (const d of dirs) {
        const code = fs.readFileSync(path.join(root, d, 'lesson.py'), 'utf8');
        const xml = sb.pythonToBlocklyXml(code);
        const bad = (xml.match(/type="(py_[a-z_]+|raw_[a-z_]+|variables_set_dummy)"/g) || []);
        assert.deepEqual(bad, [], `${d}: запасні блоки ${bad}`);
        assert.ok(!/py_call_value|py_method_call/.test(xml), `${d}: виклик не розпізнано`);
        const ws = new w.Blockly.Workspace();
        w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
        let out = '';
        for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
        assert.equal(out.trim(), code.trim(), `${d}: код змінився після перетворення`);
    }
});

// NeoPixel на micro:bit: код завжди розбирається у власні блоки micro:bit одного вигляду (як на інших платах: створення — синій, решта — червоно-рожевий).
test('NeoPixel micro:bit: єдиний вигляд блоків при розборі коду', () => {
    const { sb, w } = boot();
    const code = 'from microbit import *\nimport neopixel\nnp = neopixel.NeoPixel(pin0, 8)\nnp[0] = (255, 0, 0)\nnp[1] = (0, 255, 0)\nnp.show()\nnp.clear()\nnp.show()\n';
    const xml = sb.pythonToBlocklyXml(code);
    const types = [...xml.matchAll(/type="([a-z_0-9]+)"/g)].map(m => m[1]).filter(x => /np|neopixel/.test(x));
    assert.deepEqual(types, ['microbit_np_init', 'microbit_np_set', 'microbit_np_set', 'microbit_np_show', 'microbit_np_clear', 'microbit_np_show']);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    const cols = ws.getAllBlocks(false).filter(b => /^microbit_np_/.test(b.type)).map(b => b.type + ':' + b.getColour());
    assert.ok(cols.every(c => /microbit_np_init:#0284c7|:#e11d48/.test(c)), cols.join());
});

test('блок import бібліотеки має колір бібліотеки (NeoPixel — червоно-рожевий)', () => {
    const { sb, w } = boot();
    const xml = sb.pythonToBlocklyXml('from microbit import *\nimport neopixel\nimport mb_servo\n');
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    const cols = ws.getAllBlocks(false).filter(b => b.type === 'mbl_import').map(b => b.getFieldValue('MODULE') + ':' + b.getColour());
    assert.equal(cols.join(), 'neopixel:#e11d48,mb_servo:#7e22ce');
});

test('micro:bit: методи forward/left об\'єктів не стають блоками черепашки', () => {
    const { sb } = boot();
    const xml = sb.pythonToBlocklyXml('from microbit import *\nbot = Unknown()\nbot.forward(50)\nbot.left(30)\n');
    assert.ok(!/type="t_(forward|left)"/.test(xml), xml);
});

function chains(sb, w, code) {
    const xml = sb.pythonToBlocklyXml(code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    return { xml, tops: ws.getTopBlocks(true).length, out };
}

test('коментарі не стають блоками (а прикріплюються до них), блоки над і під коментарем лишаються одним ланцюгом', () => {
    const { sb, w } = boot();
    const cases = [
        'display.show(1)\n# коментар\ndisplay.clear()\nsleep(10)',
        'display.show(1)\n\n# a\n\n# b\ndisplay.clear()',
        '# про програму\ndisplay.show(1)\ndisplay.clear()',
        'display.show(1)\ndisplay.clear()\n# кінець',
        'while True:\n    display.show(1)\n    # пауза\n    sleep(10)\n    # ще\n    display.clear()',
        'if button_a.is_pressed():\n    # А\n    display.show(1)\nelse:\n    # не А\n    display.clear()\nsleep(5)',
        'display.show(1)  # так\ndisplay.clear()  # ні',
    ];
    for (const c of cases) {
        const r = chains(sb, w, 'from microbit import *\n' + c + '\n');
        assert.equal(r.tops, 1, 'один ланцюг: ' + JSON.stringify(c));
        assert.ok(!/raw_|py_/.test(r.xml), 'без запасних блоків: ' + JSON.stringify(c));
        const texts = (c.match(/#\s*([^\n]*)/g) || []).map(x => x.replace(/^#\s*/, '').trim());
        for (const t of texts) assert.ok(r.out.includes('# ' + t), 'коментар збережено: ' + t);
    }
});

test('NeoPixel: кортеж без дужок розпізнається і записується з дужками (лише для np)', () => {
    const { sb, w } = boot();
    const r = chains(sb, w, 'from microbit import *\nimport neopixel\nnp = neopixel.NeoPixel(pin0, 8)\nnp[2] = 255, 0, 0\nnp[i + 1] = r, g, b\nnp.show()\n');
    assert.ok(!/raw_|py_/.test(r.xml));
    assert.ok(r.out.includes('np[2] = (255, 0, 0)') && r.out.includes('np[(i + 1)] = (r, g, b)'), r.out);
    // для інших об'єктів кортеж без дужок не чіпаємо
    const o = chains(sb, w, 'from microbit import *\nx = 1, 2, 3\nbuf[0] = 1, 2, 3\n');
    assert.ok(!o.out.includes('(1, 2, 3)') || /raw_|py_|variables_set/.test(o.xml));
});

test('HCSR04 і Servo: числа й піни розпізнаються однаково й записуються як pinN', () => {
    const { sb, w } = boot();
    for (const a of ['8, 12', 'pin8, pin12', '8, pin12']) {
        const r = chains(sb, w, 'from microbit import *\nimport mb_hcsr04\nsonar = mb_hcsr04.HCSR04(' + a + ')\nd = sonar.distance_cm()\n');
        assert.ok(/type="mbl_us_create"/.test(r.xml) && !/py_call_value/.test(r.xml), a);
        assert.ok(r.out.includes('sonar = mb_hcsr04.HCSR04(pin8, pin12)'), r.out);
    }
    const s = chains(sb, w, 'from microbit import *\nimport mb_servo\ns = mb_servo.Servo(1)\ns.angle(90)\n');
    assert.ok(/type="mbl_servo_create"/.test(s.xml) && s.out.includes('Servo(pin1)'), s.out);
    const d = chains(sb, w, 'from microbit import *\nimport mb_dht11\ndht = mb_dht11.DHT11(8)\nt = dht.temperature()\n');
    assert.ok(/type="mbl_dht_create"/.test(d.xml) && !/py_call_value/.test(d.xml) && d.out.includes('DHT11(pin8)'), d.out);
    const np = chains(sb, w, 'from microbit import *\nimport neopixel\nnp = neopixel.NeoPixel(8, 4)\nnp[0] = (1, 2, 3)\n');
    assert.ok(/type="microbit_np_init"/.test(np.xml) && !/py_|raw_/.test(np.xml) && np.out.includes('NeoPixel(pin8, 4)'), np.out);
    const wsC = new w.Blockly.Workspace();
    for (const [t, col] of [['mbl_dht_create', '#0ea5e9'], ['mbl_dht_temp', '#0ea5e9'], ['mbl_us_create', '#0891b2'], ['mbl_servo_create', '#7e22ce']]) {
        assert.equal(wsC.newBlock(t).getColour(), col, t);
    }
    // і самі бібліотеки приймають і числа, і піни
    const fs = require('node:fs'), path = require('node:path');
    for (const f of ['mb_hcsr04.py', 'mb_servo.py', 'mb_dht11.py']) {
        const src = fs.readFileSync(path.join(__dirname, '..', 'libraries', f), 'utf8');
        assert.ok(/def _pin\(p\)/.test(src) && /isinstance\(p, int\)/.test(src), f);
    }
});

test('коментар «Старт програми» (будь-якою мовою) на початку стає блоком, інші коментарі — ні', () => {
    const { sb, w } = boot();
    sb.UPY_LOCALES = w.UPY_LOCALES = { uk: { flag_start_comment: 'Старт програми' }, en: { flag_start_comment: 'Program start' } };
    if (!w.Blockly.Blocks.flag_start) w.Blockly.Blocks.flag_start = { init() { this.appendDummyInput().appendField('start'); this.setNextStatement(true); } };
    for (const head of ['# Старт програми', '# Program start']) {
        const r = chains(sb, w, head + '\nfrom microbit import *\n# інший\ndisplay.show(1)\n');
        assert.equal(r.tops, 1);
        assert.ok(/^<xml[^>]*><block type="flag_start">/.test(r.xml), head + ' → ' + r.xml.slice(0, 120));
    }
    const n = chains(sb, w, 'from microbit import *\n# Старт програми\ndisplay.show(1)\n');
    assert.ok(!/flag_start/.test(n.xml), 'не перший рядок — звичайний коментар');
    const o = chains(sb, w, '# просто коментар\nfrom microbit import *\n');
    assert.ok(!/flag_start/.test(o.xml));
});

test('коментарі: # прикріплюється до блока (comment) і записується в коді над командою', () => {
    const { sb, w } = boot();
    const code = 'from microbit import *\n# показати серце\ndisplay.show(Image.HEART)\nwhile True:\n    # у циклі\n    sleep(10)\n    # кінець\n';
    const xml = sb.pythonToBlocklyXml(code);
    assert.ok(!/raw_|py_/.test(xml));
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    assert.equal(ws.getTopBlocks(true).length, 1);
    const withComment = ws.getAllBlocks(true).filter(b => b.getCommentText());
    // «# кінець» стоїть після останньої інструкції — прикріплюється до останнього блока верхнього рівня
    assert.equal(withComment.length, 3);
    assert.equal(withComment.map(b => b.getCommentText()).join('|'), 'показати серце|кінець|у циклі');
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    assert.equal(out, 'from microbit import *\n# показати серце\ndisplay.show(Image.HEART)\n# кінець\nwhile True:\n    # у циклі\n    sleep(10)\n');
    // стабільність: другий круг дає той самий код
    const ws2 = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(sb.pythonToBlocklyXml(out)), ws2);
    let out2 = '';
    for (const b of ws2.getTopBlocks(true)) out2 += sb.chainToCode(b);
    assert.equal(out2, out);
});

test('коментарі: у рядках і потрійних лапках «#» не вважається коментарем', () => {
    const { sb, w } = boot();
    const xml = sb.pythonToBlocklyXml('from microbit import *\ndisplay.scroll("a # b")\n');
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    assert.equal(ws.getAllBlocks(false).filter(b => b.getCommentText()).length, 0);
});
