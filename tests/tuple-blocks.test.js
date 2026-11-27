// Кортеж: блок py_tuple з мутатором (0–8 елементів), роундтрип і межі.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('./helpers/sandbox.js');

function roundtrip(sb, w, code) {
    const xml = sb.pythonToBlocklyXml(code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    return { xml, out, ws };
}

test('роундтрип кортежів різного розміру: (), (a,), (a, b), (a, b, c, d)', () => {
    const { sb, w } = createSandbox({ locale: true });
    for (const code of ['t = ()\n', 't = (1,)\n', 't = (1, 2)\n', 't = (1, 2, 3, 4)\n']) {
        const { out } = roundtrip(sb, w, code);
        assert.equal(out, code, code);
    }
});

test('кортежі всередині списку: colours = [(255, 0, 0), (0, 255, 0)]', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'colours = [(255, 0, 0), (0, 255, 0)]\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.equal((xml.match(/<block type="py_tuple">/g) || []).length, 2, xml);
    assert.equal(out, code);
});

test('мутатор: кількість елементів зберігається в XML і змінюється через compose', () => {
    const { sb, w } = createSandbox({ locale: true });
    const { xml, ws } = roundtrip(sb, w, 't = (1, 2, 3)\n');
    assert.ok(xml.includes('<mutation items="3"'), xml);
    const blk = ws.getTopBlocks(true).find(b => b.type === 'variables_set').getInputTargetBlock('VALUE');
    const container = blk.decompose(ws);
    assert.equal(container.type, 'tuple_container');
    const second = container.getInputTargetBlock('STACK').nextConnection.targetBlock();
    second.nextConnection.targetBlock().dispose(false);
    blk.compose(container);
    assert.equal(blk.itemCount_, 2);
});

test('межі: (a) — звичайні дужки, не кортеж; (a, b, c, d, e, f, g, h, i) — понад 8, лишається сирим', () => {
    const { sb } = createSandbox({ locale: true });
    assert.ok(!sb.pythonToBlocklyXml('x = (a)\n').includes('py_tuple'));
    const big = 'x = (1, 2, 3, 4, 5, 6, 7, 8, 9)\n';
    assert.ok(!sb.pythonToBlocklyXml(big).includes('py_tuple'));
});
