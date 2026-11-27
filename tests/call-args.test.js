// Виклики з мутатором: print з кількома аргументами, іменовані аргументи (timeout=), роундтрип.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('./helpers/sandbox.js');

function roundtrip(sb, w, code) {
    const xml = sb.pythonToBlocklyXml(code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    return { xml, out };
}

test('print з кількома аргументами — py_call, роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'print("Temp:", t, "C")\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="py_call">'), xml);
    assert.equal(out, code);
});

test('print() без аргументів і print з одним аргументом — роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    assert.equal(roundtrip(sb, w, 'print()\n').out, 'print()\n');
    assert.equal(roundtrip(sb, w, 'print(x)\n').out, 'print(x)\n');
});

test('іменований аргумент timeout= у виклику-значенні — py_callv, роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'i2c = SoftI2C(scl=Pin(22), sda=Pin(21), timeout=5)\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="py_callv">'), xml);
    assert.equal(out, code);
});

test('позиційний аргумент після іменованого — лишається сирим (недопустимо в Python)', () => {
    const { sb } = createSandbox({ locale: true });
    assert.ok(!sb.pythonToBlocklyXml('f(a=1, 2)\n').includes('py_call'));
});

test('звичайний виклик без іменованих аргументів не змінює поведінку (не py_callv)', () => {
    const { sb } = createSandbox({ locale: true });
    assert.ok(!sb.pythonToBlocklyXml('x = f(a, b)\n').includes('py_callv'));
});

test('приклад DHT11 з try/except і print з кількома аргументами — без сирих рядків', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = [
        'import machine',
        'import dht',
        'import ssd1306',
        'sensor = dht.DHT11(machine.Pin(4))',
        'i2c = machine.I2C(0, scl=machine.Pin(22), sda=machine.Pin(21), freq=400000)',
        'oled = ssd1306.SSD1306_I2C(128, 64, i2c)',
        'while True:',
        '    try:',
        '        sensor.measure()',
        '        t = sensor.temperature()',
        '        oled.text("{} C".format(t), 0, 16)',
        '        oled.show()',
        '        print("Temp:", t, "C  Hum:", 0, "%")',
        '    except OSError:',
        '        oled.show()',
        ''].join('\n');
    const { xml, out } = roundtrip(sb, w, code);
    assert.equal((xml.match(/raw_/g) || []).length, 0, 'є сирі рядки');
    assert.equal(out, code);
});

test('py_call і py_callv є в палітрі функцій', () => {
    const fs = require('fs'), path = require('path');
    const idx = fs.readFileSync(path.join(__dirname, '..', 'index.htm'), 'utf8');
    const m = idx.match(/<category name="[^"]*" data-i18n-cat="cat_functions"[\s\S]*?<\/category>/);
    assert.ok(m && m[0].includes('<block type="py_call">') && m[0].includes('<block type="py_callv">'));
});

test('палітра: print — блок виклику з мутатором і однією коміркою (не старий Hello World)', () => {
    const fs = require('fs'), path = require('path');
    const idx = fs.readFileSync(path.join(__dirname, '..', 'index.htm'), 'utf8');
    assert.ok(idx.includes('<block type="py_call"><mutation args="1" names=""></mutation><field name="FUNC">print</field>'), 'print у палітрі не py_call');
    assert.ok(!/<block type="print">/.test(idx), 'старий блок print ще в палітрі');
});

test('print(x) розбирається як py_call з однією коміркою; print() — з нулем', () => {
    const { sb, w } = createSandbox({ locale: true });
    const one = roundtrip(sb, w, 'print(x)\n');
    assert.ok(one.xml.includes('<mutation args="1"'), one.xml);
    assert.equal(one.out, 'print(x)\n');
    const zero = roundtrip(sb, w, 'print()\n');
    assert.ok(zero.xml.includes('<mutation args="0"'), zero.xml);
    assert.equal(zero.out, 'print()\n');
});

test('назва функції у блоці виклику — нередагований напис (FieldLabel), не поле введення', () => {
    const fs = require('fs'), path = require('path');
    const src = fs.readFileSync(path.join(__dirname, '..', 'src/core/blocks-turtle.js'), 'utf8');
    assert.ok(src.includes("head.appendField(new Blockly.FieldLabel(fn), 'FUNC');"), 'назва не як напис');
    assert.ok(src.includes("const fn = (this.getFieldValue && this.getFieldValue('FUNC'))"), 'назва має зчитуватись до перебудови');
});
