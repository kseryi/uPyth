// Пункти 2–7 плану: Pin як значення, .format(), from import, I2C; обидва приклади зі скриншотів розбираються.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createSandbox } = require('./helpers/sandbox.js');

function roundtrip(sb, w, code) {
    const xml = sb.pythonToBlocklyXml(code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    return { xml, out };
}
const rawBlocks = xml => [...xml.matchAll(/<block type="(raw_[a-z_]+)"[^>]*>\s*<field name="CODE">([^<]*)</g)].map(m => m[2].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));

test('пункт 2: Pin(n) — блок пін, роундтрип; стиль machine. зберігається', () => {
    const { sb, w } = createSandbox({ locale: true });
    for (const code of ['p = Pin(4)\n', 'p = machine.Pin(22)\n']) {
        const { xml, out } = roundtrip(sb, w, code);
        assert.ok(xml.includes('<block type="py_pin">'), xml);
        assert.equal(out, code);
    }
});

test('пункт 3: "шаблон".format(a) — роундтрип з 1–3 аргументами', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 's = "Temp: {} C".format(temp)\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="py_format">'), xml);
    assert.equal(out, code);
    assert.equal(roundtrip(sb, w, 's = "{} {} {}".format(a, b, c)\n').out, 's = "{} {} {}".format(a, b, c)\n');
});

test('пункт 4: from machine import Pin, SoftI2C — роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'from machine import Pin, SoftI2C\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="py_from_import">'), xml);
    assert.equal(out, code);
});

test('пункт 5 + 6: SoftI2C з Pin всередині — без сирих рядків', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'i2c = SoftI2C(scl=Pin(22), sda=Pin(21))\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.deepEqual(rawBlocks(xml), []);
    assert.equal(out, code);
});

test('пункт 7: приклад зі скриншота (from-імпорт, SoftI2C) розбирається повністю', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = [
        'from machine import Pin, SoftI2C',
        'import dht',
        'import ssd1306',
        'import time',
        'sensor = dht.DHT11(Pin(4))',
        'i2c = SoftI2C(scl=Pin(22), sda=Pin(21))',
        'oled = ssd1306.SSD1306_I2C(128, 64, i2c)',
        'while True:',
        '    sensor.measure()',
        '    temp = sensor.temperature()',
        '    hum = sensor.humidity()',
        '    oled.fill(0)',
        '    oled.text("Temp: {} C".format(temp), 0, 10)',
        '    oled.text("Hum: {} %".format(hum), 0, 30)',
        '    oled.show()',
        '    time.sleep(2)',
        ''].join('\n');
    const { xml, out } = roundtrip(sb, w, code);
    assert.deepEqual(rawBlocks(xml), [], 'є сирі рядки');
    assert.equal(out, code);
});

test('пункт 7: приклад DHT11 з try/except і I2C — лишається лише print з кількома аргументами', () => {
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
        '        print("Temp:", t, "C")',
        '    except OSError:',
        '        oled.show()',
        ''].join('\n');
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('py_try') && xml.includes('py_i2c'), xml);
    const raws = rawBlocks(xml);
    assert.ok(raws.length <= 1 && raws.every(r => r.includes('"Temp:"')), 'неочікувані сирі рядки: ' + raws.join(' | '));
    assert.equal(out, code);
});

test('палітра: нові блоки є в категоріях', () => {
    const idx = fs.readFileSync(path.join(__dirname, '..', 'index.htm'), 'utf8');
    for (const t of ['py_pin', 'py_format', 'py_from_import']) assert.ok(idx.includes('<block type="' + t + '">'), t);
});
