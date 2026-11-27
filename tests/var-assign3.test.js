// Множинне присвоєння: блок var_assign_n (від 2 до 6 змінних, мутатор), роундтрип і межі.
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

test('a, b, c = x, y, z — код → блоки → код, кількість у мутації', () => {
    const { sb, w } = createSandbox({ locale: true });
    const { xml, out } = roundtrip(sb, w, 'a, b, c = x, y, z\n');
    assert.ok(xml.includes('<block type="var_assign_n">'), xml);
    assert.ok(xml.includes('<mutation items="3"'), xml);
    assert.equal(out, 'a, b, c = x, y, z\n');
});

test('роундтрип для 2 і 4 змінних (мутатор задає кількість)', () => {
    const { sb, w } = createSandbox({ locale: true });
    const two = roundtrip(sb, w, 'p, q = 1, 2\n');
    assert.ok(two.xml.includes('<mutation items="2"'), two.xml);
    assert.equal(two.out, 'p, q = 1, 2\n');
    const four = roundtrip(sb, w, 'a, b, c, d = 1, 2, 3, 4\n');
    assert.ok(four.xml.includes('<mutation items="4"'), four.xml);
    assert.equal(four.out, 'a, b, c, d = 1, 2, 3, 4\n');
});

test('мутатор: decompose створює стек елементів, compose змінює кількість', () => {
    const { sb, w } = createSandbox({ locale: true });
    const { ws } = roundtrip(sb, w, 'a, b, c = 1, 2, 3\n');
    const blk = ws.getTopBlocks(true).find(b => b.type === 'var_assign_n');
    assert.ok(blk, 'блок var_assign_n не знайдено');
    const container = blk.decompose(ws);
    assert.equal(container.type, 'var_assign_container');
    let n = 0; let it = container.getInputTargetBlock('STACK');
    while (it) { n++; it = it.nextConnection && it.nextConnection.targetBlock(); }
    assert.equal(n, 3);
    // зменшуємо стек до двох елементів і застосовуємо
    const second = container.getInputTargetBlock('STACK').nextConnection.targetBlock();
    second.nextConnection.targetBlock().dispose(false);
    blk.compose(container);
    assert.equal(blk.itemCount_, 2);
});

test('межі: x = 1 лишається variables_set; вираз з комою на верхньому рівні не стає розпакуванням', () => {
    const { sb } = createSandbox({ locale: true });
    assert.ok(sb.pythonToBlocklyXml('x = 1\n').includes('variables_set'));
    assert.ok(!sb.pythonToBlocklyXml('a, b = 1, 2, 3\n').includes('UNPACK'));
});

test('розпакування r, g, b = color — код → блоки → код, режим UNPACK', () => {
    const { sb, w } = createSandbox({ locale: true });
    const { xml, out } = roundtrip(sb, w, 'r, g, b = color\n');
    assert.ok(xml.includes('<field name="MODE">UNPACK</field>'), xml);
    assert.ok(xml.includes('<mutation items="3" mode="UNPACK">'), xml);
    assert.equal(out, 'r, g, b = color\n');
});

test('розпакування з виразом праворуч: x, y = f(a, b) — роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const { out } = roundtrip(sb, w, 'x, y = f(a, b)\n');
    assert.equal(out, 'x, y = f(a, b)\n');
});
