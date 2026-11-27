// Цикли: for x in t (loop_each), range(len(t)), range(N) з одним аргументом — роундтрип.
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

test('for x in t: — loop_each, роундтрип з тілом', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'for x in t:\n    total = x\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="loop_each">'), xml);
    assert.equal(out, code);
});

test('for x in colours: з обчисленням у тілі (вкладений виклик)', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'for color in colours:\n    np[i] = color\n';
    const { out } = roundtrip(sb, w, code);
    assert.equal(out, code);
});

test('for _ in range(N) лишається блоком повтору, а не loop_each', () => {
    const { sb } = createSandbox({ locale: true });
    const xml = sb.pythonToBlocklyXml('for _ in range(3):\n    x = 1\n');
    assert.ok(!xml.includes('loop_each'), xml);
});

test('range(len(t)) — цикл з лічильником (controls_for), код зберігається', () => {
    const { sb, w } = createSandbox({ locale: true });
    const { xml, out } = roundtrip(sb, w, 'for i in range(len(t)):\n    total = i\n');
    assert.ok(xml.includes('controls_for'), xml);
    assert.ok(out.includes('range(') && out.includes('len(t)'), out);
});

test('range(N) з одним аргументом — controls_for', () => {
    const { sb, w } = createSandbox({ locale: true });
    const { xml, out } = roundtrip(sb, w, 'for i in range(5):\n    total = i\n');
    assert.ok(xml.includes('controls_for'), xml);
    assert.ok(out.startsWith('for i in range('), out);
});

test('range зберігає форму, як написано: range(N), range(A, B), range(A, B, C)', () => {
    const { sb, w } = createSandbox({ locale: true });
    for (const head of ['for i in range(5):', 'for i in range(2, 9):', 'for i in range(0, 10, 2):']) {
        const code = head + '\n    x = i\n';
        const { out } = roundtrip(sb, w, code);
        assert.equal(out, code, head);
    }
});
