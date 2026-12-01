// Команди послідовностей: len, x in t, t.count(x), tuple()/list(), t[a:b] — роундтрип і блоки.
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

test('len(t) — блок довжини списку, роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const { xml, out } = roundtrip(sb, w, 'n = len(t)\n');
    assert.ok(xml.includes('lists_length'), xml);
    assert.equal(out, 'n = len(t)\n');
});

test('x in t — seq_contains; канонічна форма з дужками', () => {
    const { sb, w } = createSandbox({ locale: true });
    const { xml, out } = roundtrip(sb, w, 'ok = x in t\n');
    assert.ok(xml.includes('seq_contains'), xml);
    assert.equal(out, 'ok = (x in t)\n');
});

test('t.count(x) — seq_count, роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const { xml, out } = roundtrip(sb, w, 'n = t.count(x)\n');
    assert.ok(xml.includes('seq_count'), xml);
    assert.equal(out, 'n = t.count(x)\n');
});

test('tuple(lst) і list(t) — seq_convert з перемикачем типу', () => {
    const { sb, w } = createSandbox({ locale: true });
    const a = roundtrip(sb, w, 'u = tuple(lst)\n');
    assert.ok(a.xml.includes('<field name="TYPE">tuple</field>'), a.xml);
    assert.equal(a.out, 'u = tuple(lst)\n');
    const b = roundtrip(sb, w, 'u = list(t)\n');
    assert.ok(b.xml.includes('<field name="TYPE">list</field>'), b.xml);
    assert.equal(b.out, 'u = list(t)\n');
});

test('t[a:b] і t[:2] — seq_slice, порожні межі опускаються', () => {
    const { sb, w } = createSandbox({ locale: true });
    const a = roundtrip(sb, w, 'u = t[1:3]\n');
    assert.ok(a.xml.includes('seq_slice'), a.xml);
    assert.equal(a.out, 'u = t[1:3]\n');
    const b = roundtrip(sb, w, 'u = t[:2]\n');
    assert.equal(b.out, 'u = t[:2]\n');
});

test('команди є в палітрі «Структури даних»', () => {
    const fs = require('fs'), path = require('path');
    const idx = fs.readFileSync(path.join(__dirname, '..', 'index.htm'), 'utf8');
    const arr = idx.match(/<category name="Масиви"[\s\S]*?<\/category>/)[0];
    for (const t of ['seq_contains', 'seq_count', 'seq_convert', 'seq_slice', 'py_tuple']) {
        assert.ok(arr.includes('<block type="' + t + '">'), t);
    }
});
