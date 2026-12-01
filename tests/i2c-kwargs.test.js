// Іменовані аргументи шини: I2C / SoftI2C (scl=, sda=, freq=) — блок py_i2c, роундтрип обох прикладів.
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

test('SoftI2C(scl=, sda=) з попереднього прикладу — роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'i2c = SoftI2C(scl=Pin(22), sda=Pin(21))\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="py_i2c">'), xml);
    assert.equal(out, code);
});

test('machine.I2C(0, scl=, sda=, freq=) з першого прикладу — роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'i2c = machine.I2C(0, scl=machine.Pin(22), sda=machine.Pin(21), freq=400000)\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<field name="BUS">0</field>'), xml);
    assert.equal(out, code);
});

test('SoftI2C з freq — роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'i2c = SoftI2C(scl=Pin(22), sda=Pin(21), freq=100000)\n';
    assert.equal(roundtrip(sb, w, code).out, code);
});

test('межі: I2C без номера шини або з невідомим аргументом лишається сирим', () => {
    const { sb } = createSandbox({ locale: true });
    assert.ok(!sb.pythonToBlocklyXml('i2c = I2C(scl=Pin(22), sda=Pin(21))\n').includes('py_i2c'));
    assert.ok(!sb.pythonToBlocklyXml('i2c = SoftI2C(scl=Pin(22), sda=Pin(21), timeout=5)\n').includes('py_i2c'));
});

test('py_i2c є в палітрі функцій', () => {
    const idx = fs.readFileSync(path.join(__dirname, '..', 'index.htm'), 'utf8');
    const m = idx.match(/<category name="[^"]*" data-i18n-cat="cat_functions"[\s\S]*?<\/category>/);
    assert.ok(m && m[0].includes('<block type="py_i2c">'), 'немає py_i2c у Функціях');
});
