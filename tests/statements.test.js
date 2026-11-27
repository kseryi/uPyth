// Оператори: import X (py_import) і obj.method(args) (py_method_call) — точний роундтрип.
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

test('import machine / neopixel / time — py_import, роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    for (const code of ['import machine\n', 'import neopixel\n', 'import time\n']) {
        const { xml, out } = roundtrip(sb, w, code);
        assert.ok(xml.includes('<block type="py_import">'), xml);
        assert.equal(out, code);
    }
});

test('import turtle лишається своїм блоком (не py_import)', () => {
    const { sb } = createSandbox({ locale: true });
    assert.ok(!sb.pythonToBlocklyXml('import turtle\n').includes('py_import'));
});

test('obj.method(args) як оператор — роундтрип з аргументами і без', () => {
    const { sb, w } = createSandbox({ locale: true });
    for (const code of ['time.sleep_ms(80)\n', 'webserver.poll()\n', 'webserver.start("index.htm", 80)\n',
                        'led1.value(not led1.value())\n', 'led1.value(1 if v == "on" else 0)\n']) {
        const { xml, out } = roundtrip(sb, w, code);
        assert.ok(xml.includes('<block type="py_method_call">'), code + ' → ' + xml);
        assert.equal(out, code);
    }
});

test('присвоєння з викликом лишається присвоєнням, не py_method_call', () => {
    const { sb } = createSandbox({ locale: true });
    const xml = sb.pythonToBlocklyXml('v = led1.value()\n');
    assert.ok(!xml.includes('py_method_call'), xml);
});

test('import: загальний блок лише зі списку модулів; інші імпорти — сирі рядки (без поля «введіть текст»)', () => {
    const { sb, w } = createSandbox({ locale: true });
    const r = roundtrip(sb, w, 'import webserver\n');
    assert.ok(r.xml.includes('<block type="py_import">'), r.xml);
    assert.equal(r.out, 'import webserver\n');
    assert.ok(!sb.pythonToBlocklyXml('import foo_bar\n').includes('py_import'));
});
