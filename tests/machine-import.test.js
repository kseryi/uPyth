// «з machine імпортувати» і овальні Pin/I2C: двосторонній парсинг на справжньому Blockly.
const test = require('node:test');
const { readWorkspaceSource } = require('./helpers/workspace-source.js');
const { readPicoSource } = require('./helpers/pico-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createSandbox } = require('./helpers/sandbox.js');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function setup(prefix) {
    return createSandbox({
        extensions: ['js/extensions/machine-import.js'], enabled: { [prefix]: true }, locale: true,
        afterLoad: sb => sb.window.MachineImport.define({ prefix, colour: '#16a34a', ctx: { PY: sb.PY, valueToCode: sb.valueToCode, toIdentifier: sb.toIdentifier },
            enabled: () => !!sb.UPY_EXTENSIONS_ENABLED[prefix], defaults: { pin: 2, scl: 22, sda: 21 }, t: sb.t }),
    });
}

const PROGRAM = [
    'from machine import Pin, I2C',
    'i2c = I2C(0, scl=Pin(22), sda=Pin(21), freq=400000)',
    'led = Pin(2, Pin.OUT)',
    '',
].join('\n');

const CLASSES = ['Pin', 'Signal', 'Timer', 'RTC', 'WDT', 'ADC', 'DAC', 'PWM', 'UART', 'SPI', 'I2C', 'SoftI2C'];

test('from machine import (…): код → блоки → код дає той самий текст (ESP32)', () => {
    const { w, sb } = setup('esp32');
    const xml = sb.pythonToBlocklyXml(PROGRAM);
    assert.match(xml, /<block type="esp32_from_machine"><mutation slots="2"><\/mutation><field name="CLASS0">Pin<\/field><field name="CLASS1">I2C<\/field>/, xml);
    assert.match(xml, /<block type="esp32_i2c_obj">/, xml);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let code = '';
    for (const b of ws.getTopBlocks(true)) code += sb.chainToCode(b);
    assert.equal(code, PROGRAM);
});

test('Pin(...) без імпорту Pin лишається сирим кодом (контекст імпорту працює)', () => {
    const { sb } = setup('esp32');
    const xml = sb.pythonToBlocklyXml('led = Pin(2, Pin.OUT)\n');
    assert.ok(!xml.includes('esp32_pin_obj'), xml);
});

test('блок визначено; слоти з випадаючим списком класів (усі 11 класів у списку)', () => {
    const { w } = setup('esp32');
    assert.ok(w.Blockly.Blocks['esp32_from_machine'] && w.Blockly.Blocks['esp32_from_item'] && w.Blockly.Blocks['esp32_from_container']);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom('<xml><block type="esp32_from_machine"><mutation slots="1"></mutation></block></xml>'), ws);
    const b = ws.getTopBlocks(true)[0];
    const dd = b.getField('CLASS0');
    assert.ok(dd, 'немає випадаючого списку в слоті');
    const values = dd.getOptions(false).map(o => o[1]);
    assert.deepEqual(JSON.parse(JSON.stringify(values)), CLASSES);
});

test('слоти горизонтально в одному вході; кількість з XML і генерація імпорту з обраних класів', () => {
    const { w, sb } = setup('esp32');
    const ws = new w.Blockly.Workspace();
    const xml = '<xml><block type="esp32_from_machine"><mutation slots="3"></mutation>' +
        '<field name="CLASS0">I2C</field><field name="CLASS1">Pin</field><field name="CLASS2">ADC</field></block></xml>';
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    const b = ws.getTopBlocks(true)[0];
    assert.ok(b.getInput('SLOTS'), 'слоти мають бути в одному вході (горизонтально)');
    assert.ok(!b.getInput('SLOT0') && !b.getInput('SLOT1'), 'не має бути окремих входів на кожен слот');
    assert.ok(b.getField('CLASS0') && b.getField('CLASS1') && b.getField('CLASS2'));
    assert.equal(sb.PY['esp32_from_machine'](b), 'from machine import I2C, Pin, ADC\n');
});

test('блок без слотів не генерує код', () => {
    const { w, sb } = setup('esp32');
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom('<xml><block type="esp32_from_machine"><mutation slots="0"></mutation></block></xml>'), ws);
    const b = ws.getTopBlocks(true)[0];
    assert.equal(sb.PY['esp32_from_machine'](b), '');
});

test('блоки імпорту є в категоріях своєї плати (ESP32 і Pico), не в чужій', () => {
    const esp = read('js/extensions/esp32.js');
    const pico = readPicoSource();
    assert.match(esp, /<category name="ESP32"[^>]*>\n\s*\$\{window\.MachineImport \? window\.MachineImport\.categoryBlocksXml\('esp32'\)/);
    assert.match(pico, /<category name="Pico"[^>]*>\n\s*\$\{window\.MachineImport \? window\.MachineImport\.categoryBlocksXml\('pico'\)/);
});

test('хук скидання контексту підключено в розборі і в index.htm', () => {
    assert.match(readWorkspaceSource(), /UpyHooks\.emit\('parseStart', code\)/);
    assert.match(read('index.htm'), /js\/extensions\/machine-import\.js/);
});

test('блок без дужок: текст і слоти в одному повідомленні (слоти справа від тексту)', () => {
    const src = read('js/extensions/machine-import.js');
    assert.ok(!/message1:\s*'\)'/.test(src) && !/' \(',/.test(src), 'дужки в блоці не потрібні');
    assert.match(src, /message0: t\('blk_from_machine'\) \+ ' %1', args0: \[\{ type: 'input_dummy', name: 'SLOTS' \}\]/);
});

const LCD_PROGRAM = [
    'from machine_i2c_lcd import I2cLcd',
    'lcd = I2cLcd(i2c, 0x3F, 2, 16)',
    'big = I2cLcd(i2c, 0x27, 4, 20)',
    '',
].join('\n');

for (const prefix of ['esp32', 'pico']) {
    test(`I2cLcd(...) овальний блок: код → блоки → код (${prefix})`, () => {
        const { w, sb } = setup(prefix);
        const xml = sb.pythonToBlocklyXml(LCD_PROGRAM);
        assert.match(xml, new RegExp(`<block type="lcd_obj"><value name="I2C"><block type="variables_get">`), xml);
        assert.match(xml, new RegExp(`<field name="SIZE">2,16</field>`), xml);
        assert.match(xml, new RegExp(`<field name="SIZE">4,20</field>`), xml);
        const ws = new w.Blockly.Workspace();
        w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
        let code = '';
        for (const b of ws.getTopBlocks(true)) code += sb.chainToCode(b);
        assert.equal(code, LCD_PROGRAM);
    });
}

test('I2cLcd без рядка імпорту не розпізнається; неприпустимий розмір лишається сирим', () => {
    const { sb } = setup('esp32');
    assert.ok(!sb.pythonToBlocklyXml('lcd = I2cLcd(i2c, 0x3F, 2, 16)\n').includes('lcd_obj'));
    const xml = sb.pythonToBlocklyXml('from machine_i2c_lcd import I2cLcd\nlcd = I2cLcd(i2c, 0x3F, 3, 16)\n');
    assert.ok(!xml.includes('lcd_obj'), xml);
});

const LCD_BLOCKS_PROGRAM = [
    'from machine_i2c_lcd import I2cLcd',
    'lcd = I2cLcd(i2c, 0x3F, 2, 16)',
    'lcd.clear()',
    'lcd.putstr(str(wq))',
    '',
].join('\n');

for (const prefix of ['esp32', 'pico']) {
    test(`LCD clear/putstr: присвоєна змінна → блоки; код → блоки → код (${prefix})`, () => {
        const { w, sb } = setup(prefix);
        const xml = sb.pythonToBlocklyXml(LCD_BLOCKS_PROGRAM);
        assert.match(xml, /<block type="lcd_clear"><value name="LCD"><block type="variables_get"><field name="VAR">lcd<\/field>/, xml);
        assert.match(xml, /<block type="lcd_putstr"><value name="LCD"><block type="variables_get"><field name="VAR">lcd<\/field>/, xml);
        const ws = new w.Blockly.Workspace();
        w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
        let code = '';
        for (const b of ws.getTopBlocks(true)) code += sb.chainToCode(b);
        assert.equal(code, LCD_BLOCKS_PROGRAM);
    });
}

test('lcd.clear() без присвоєного I2cLcd лишається сирим кодом', () => {
    const { sb } = setup('esp32');
    const xml = sb.pythonToBlocklyXml('lcd = 5\nlcd.clear()\n');
    assert.ok(!xml.includes('lcd_clear'), xml);
});

test('from machine_i2c_lcd import I2cLcd: код → блок → код (спільний блок, ESP32)', () => {
    const { w, sb } = setup('esp32');
    const code = 'from machine_i2c_lcd import I2cLcd\n';
    const xml = sb.pythonToBlocklyXml(code);
    assert.match(xml, /<block type="lcd_import">/, xml);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    assert.equal(out, code);
});

test('LCD-блоки спільні: один тип для обох плат; категорія LCD містить їх, категорії плат — ні', () => {
    const lcdCat = require('fs').readFileSync(require('path').join(__dirname, '..', 'js/extensions/machine-import.js'), 'utf8');
    assert.match(lcdCat, /lcdCategoryXml\(\)/);
    const esp = require('fs').readFileSync(require('path').join(__dirname, '..', 'js/extensions/esp32.js'), 'utf8');
    assert.ok(!/esp32_import_lcd|esp32_lcd_/.test(esp), 'LCD ще є в групі ESP32');
    const pico = readPicoSource();
    assert.match(pico, /LIB_MODULES\['lcd1602'\] = \{ categoryXml: window\.MachineImport\.lcdCategoryXml\(\)/);
    assert.ok(!/lcd_shared/.test(pico), 'тимчасовий механізм lcd_shared має бути прибраний');
    assert.match(pico, /withDependencies\(getSelectedLibraryIds\(\)\.concat\(moduleLibsUsedInCode/);
});

test('порядок полів: змінна LCD першою, далі опис (lcd_clear, lcd_putstr)', () => {
    const { w } = setup('esp32');
    const ws = new w.Blockly.Workspace();
    const clear = ws.newBlock('lcd_clear');
    const put = ws.newBlock('lcd_putstr');
    assert.equal(clear.inputList[0].name, 'LCD');
    assert.equal(put.inputList[0].name, 'LCD');
    assert.equal(put.inputList[1].name, 'TEXT');
});

test('парсинг у текст: lcd.putstr("Hello!") і lcd.clear() повертаються без змін', () => {
    const { w, sb } = setup('pico');
    const code = 'lcd = I2cLcd(i2c, 0x3F, 2, 16)\nlcd.clear()\nlcd.putstr("Hello!")\n';
    const xml = sb.pythonToBlocklyXml('from machine_i2c_lcd import I2cLcd\n' + code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    assert.equal(out, 'from machine_i2c_lcd import I2cLcd\n' + code);
});

test('print text: один рядок (inputsInline) і за замовчуванням слово Hello у комірці тексту', () => {
    const src = read('js/extensions/machine-import.js');
    assert.match(src, /inputsInline: true, tooltip: 'lcd\.putstr\(text\)'/);
    const cat = src.slice(src.indexOf('function lcdCategoryXml'), src.indexOf('function lcdCategoryXml') + 600);
    assert.match(cat, /<block type="lcd_putstr"><value name="TEXT"><shadow type="text"><field name="TEXT">Hello<\/field><\/shadow><\/value><\/block>/);
});

const LCD_CMD_PROGRAM = [
    'from machine_i2c_lcd import I2cLcd',
    'lcd = I2cLcd(i2c, 0x27, 2, 16)',
    'lcd.move_to(0, 1)',
    'lcd.backlight_on()',
    'lcd.blink_cursor_on()',
    'lcd.putstr("Hi")',
    'lcd.display_off()',
    '',
].join('\n');

for (const prefix of ['esp32', 'pico']) {
    test(`LCD move_to і команди дисплея: код → блоки → код (${prefix})`, () => {
        const { w, sb } = setup(prefix);
        const xml = sb.pythonToBlocklyXml(LCD_CMD_PROGRAM);
        assert.match(xml, /<block type="lcd_move_to"><value name="LCD">/, xml);
        assert.match(xml, /<field name="X">0<\/field><field name="Y">1<\/field>/, xml);
        assert.match(xml, /<field name="CMD">backlight_on<\/field>/, xml);
        assert.match(xml, /<field name="CMD">blink_cursor_on<\/field>/, xml);
        const ws = new w.Blockly.Workspace();
        w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
        let code = '';
        for (const b of ws.getTopBlocks(true)) code += sb.chainToCode(b);
        assert.equal(code, LCD_CMD_PROGRAM);
    });
}

test('move_to з виразом і невідома команда лишаються сирим кодом', () => {
    const { sb } = setup('esp32');
    const xml = sb.pythonToBlocklyXml('from machine_i2c_lcd import I2cLcd\nlcd = I2cLcd(i2c, 0x27, 2, 16)\nlcd.move_to(x+1, 0)\nlcd.reset_all()\n');
    assert.ok(!xml.includes('lcd_move_to'), xml);
    assert.ok(!xml.includes('lcd_cmd'), xml);
});

const OLED_PROGRAM = [
    'import ssd1306',
    'i2c = I2C(0, scl=Pin(22), sda=Pin(21), freq=400000)',
    'oled = ssd1306.SSD1306_I2C(128, 64, i2c)',
    'oled.fill(0)',
    'oled.text("Hello, World!", 0, 0)',
    'oled.text("MicroPython", 10, 15)',
    'oled.show()',
    '',
].join('\n');

for (const prefix of ['esp32', 'pico']) {
    test(`OLED (SSD1306): код → блоки → код (${prefix})`, () => {
        const { w, sb } = setup(prefix);
        const xml = sb.pythonToBlocklyXml(OLED_PROGRAM);
        assert.match(xml, /<block type="ssd_import">/, xml);
        assert.match(xml, /<block type="ssd_obj">/, xml);
        assert.match(xml, /<block type="ssd_text"><value name="OLED">/, xml);
        const ws = new w.Blockly.Workspace();
        w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
        let code = '';
        for (const b of ws.getTopBlocks(true)) code += sb.chainToCode(b);
        assert.equal(code, OLED_PROGRAM);
    });
}

test('OLED: невідомий метод, неприсвоєна змінна і не ті аргументи лишаються сирим кодом', () => {
    const { sb } = setup('esp32');
    const xml = sb.pythonToBlocklyXml('import ssd1306\noled = ssd1306.SSD1306_I2C(128, 64, i2c)\noled.foo()\noled.text("a", 0)\nother.show()\n');
    assert.ok(!xml.includes('ssd_text'), xml);
    assert.ok(!xml.includes('ssd_show'), xml);
    assert.ok(xml.includes('ssd_obj'), xml);
});

const OLED_FULL_PROGRAM = [
    'import ssd1306',
    'oled = ssd1306.SSD1306_I2C(128, 64, i2c)',
    'oled.contrast(200)',
    'oled.invert(1)',
    'oled.pixel(3, 4, 1)',
    'oled.hline(0, 10, 50, 1)',
    'oled.vline(5, 0, 20)',
    'oled.line(0, 0, 127, 63, 1)',
    'oled.rect(0, 0, 128, 64)',
    'oled.fill_rect(10, 10, 20, 5, 1)',
    'oled.scroll(2, 0)',
    'oled.poweroff()',
    'oled.poweron()',
    'oled.text("Hi", 0, 0, 1)',
    'oled.text("Hi", 0, 0)',
    'c = oled.pixel(3, 4)',
    'oled.show()',
    '',
].join('\n');

for (const prefix of ['esp32', 'pico']) {
    test(`OLED: повний набір команд SSD1306, код → блоки → код (${prefix})`, () => {
        const { w, sb } = setup(prefix);
        const xml = sb.pythonToBlocklyXml(OLED_FULL_PROGRAM);
        for (const t of ['ssd_contrast', 'ssd_invert', 'ssd_pixel', 'ssd_hline', 'ssd_vline', 'ssd_line', 'ssd_rect', 'ssd_fill_rect', 'ssd_scroll', 'ssd_pixel_get', 'ssd_cmd']) {
            assert.ok(xml.includes('<block type="' + t + '">'), t + ': ' + xml.slice(0, 300));
        }
        const ws = new w.Blockly.Workspace();
        w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
        let code = '';
        for (const b of ws.getTopBlocks(true)) code += sb.chainToCode(b);
        assert.equal(code, OLED_FULL_PROGRAM);
    });
}

test('OLED: неповні аргументи, піксель з 2 аргументами як запис і невідомі методи — сирим кодом', () => {
    const { sb } = setup('esp32');
    const xml = sb.pythonToBlocklyXml('import ssd1306\noled = ssd1306.SSD1306_I2C(128, 64, i2c)\noled.line(0, 0, 1)\noled.pixel(3)\noled.blink(1)\noled.show(1)\n');
    assert.ok(!xml.includes('ssd_line'), xml);
    assert.ok(!xml.includes('ssd_pixel"'), xml);
    assert.ok(!xml.includes('ssd_cmd'), xml);
});
