// try / except: блок py_try, роундтрип, межі (невідомий виняток лишається сирим), палітра.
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

test('try/except OSError — роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'try:\n    x = 1\nexcept OSError:\n    x = 0\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="py_try">'), xml);
    assert.equal(out, code);
});

test('bare except (будь-який виняток) — роундтрип', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'try:\n    x = 1\nexcept:\n    x = 0\n';
    const { out } = roundtrip(sb, w, code);
    assert.equal(out, code);
});

test('try з викликами методів і print — як у прикладі DHT11', () => {
    const { sb, w } = createSandbox({ locale: true });
    const code = 'try:\n    sensor.measure()\n    t = sensor.temperature()\nexcept OSError:\n    print("error")\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="py_try">'), xml);
    assert.equal(out, code);
});

test('межі: except з невідомим винятком лишається сирим, не стає py_try', () => {
    const { sb } = createSandbox({ locale: true });
    const xml = sb.pythonToBlocklyXml('try:\n    x = 1\nexcept MyError:\n    x = 0\n');
    assert.ok(!xml.includes('py_try'), xml);
});

test('py_try є в палітрі розділу Логіка', () => {
    const idx = fs.readFileSync(path.join(__dirname, '..', 'index.htm'), 'utf8');
    const m = idx.match(/<category name="[^"]*" data-i18n-cat="cat_logic"[\s\S]*?<\/category>/);
    assert.ok(m && m[0].includes('<block type="py_try">'), 'немає py_try у Логіці');
});
