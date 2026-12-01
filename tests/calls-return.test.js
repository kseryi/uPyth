// Виклик як значення (machine.Pin(...)) і оператор return — точний роундтрип.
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

test('machine.Pin(...) як значення у присвоєнні — роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'led1 = machine.Pin(2, machine.Pin.OUT)\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="py_call_value">'), xml);
    assert.equal(out, code);
});

test('return v у функції — роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'def f(v):\n    return v\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="py_return">'), xml);
    assert.equal(out, code);
});

test('return з викликом як значенням — роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'def g():\n    return led1.value()\n';
    const { out } = roundtrip(sb, w, code);
    assert.equal(out, code);
});

test('межі: (a) без виклику і присвоєння зі звичайною змінною не стають py_call_value', () => {
    const { sb } = createSandbox({ locale: true });
    assert.ok(!sb.pythonToBlocklyXml('x = y\n').includes('py_call_value'));
});
