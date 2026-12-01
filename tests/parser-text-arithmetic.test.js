// Текст в арифметиці (форматування %, "a" + b) не має ламати код при переході код → блоки → код,
// а інструкції, що розпалися на «осиротілі» блоки, замінюються сірим рядком із точним текстом.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('./helpers/sandbox.js');

function setup() {
    return createSandbox({ locale: true, enabled: { esp01: true }, extensions: ['js/extensions/wifi-blocks.js'], extra: { UPY_WIFI_ON: true } });
}
function roundtrip(sb, w, code) {
    const xml = sb.pythonToBlocklyXml(code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    return { out, xml };
}

const TEXT_CASES = [
    'msg = "%s,%d" % (name, t)\n',
    'msg = "T=%d" % t\n',
    'print("T=%d" % t)\n',
    'msg = "a" + str(t)\n',
    'x = "a" + "b"\n',
    'x = "ab" * 3\n',
    'req = b"GET /push?v=%s,%d,%d HTTP/1.0\\r\\n\\r\\n" % (name, t, h)\n',
    'line = name + ": " + str(t)\n'
];

test('вирази з текстом в арифметиці/форматуванні проходять код → блоки → код без змін', () => {
    const { sb, w } = setup();
    for (const c of TEXT_CASES) assert.equal(roundtrip(sb, w, c).out, c, c);
});

test('такі вирази стають одним сірим блоком-виразом, а не арифметичними блоками', () => {
    const { sb, w } = setup();
    const { xml } = roundtrip(sb, w, 'msg = "T=%d" % t\n');
    assert.ok(xml.includes('raw_python_expr'));
    assert.ok(!xml.includes('math_modulo') && !xml.includes('math_arithmetic'));
});

test('числова арифметика не зачеплена: розпізнається як і раніше', () => {
    const { sb, w } = setup();
    for (const c of ['x = (1 + 2)\n', 'x = (a % 3)\n', 'x = ((a + b) * 2)\n', 't = str(a) + str(b)\n']) {
        const { out, xml } = roundtrip(sb, w, c);
        assert.equal(out, c, c);
        assert.ok(!xml.includes('raw_python_expr'), c + ' став сірим блоком');
    }
    assert.ok(roundtrip(sb, w, 't = str(a) + str(b)\n').xml.includes('text_join'));
});

test('ЗАХИСТ: якщо розбір залишив «осиротілі» блоки, інструкція стає сірим рядком із точним текстом', () => {
    const { sb, w } = setup();
    sb.isTextOperand = () => false;     // імітуємо пропущений випадок
    for (const c of ['msg = "T=%d" % t\n', 'x = "a" + "b"\n']) {
        sb.__parseFallbacks = 0;
        const { out, xml } = roundtrip(sb, w, c);
        assert.equal(out, c, c);
        assert.ok(xml.includes('raw_python_line'));
        assert.equal(sb.__parseFallbacks, 1);
    }
});

test('захист не чіпає звичайний код: лічильник резервних рядків = 0', () => {
    const { sb, w } = setup();
    roundtrip(sb, w, 'import time\nx = 1 + 2\nwhile True:\n    time.sleep(1)\n');
    assert.equal(sb.__parseFallbacks, 0);
});

test('рядок у статусі про часткове перетворення є в обох локалях', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    for (const lang of ['uk', 'en']) {
        assert.match(fs.readFileSync(path.join(__dirname, '..', 'js/locales/' + lang + '.js'), 'utf8'), /status_blocks_partial: '[^']*\{n\}/);
    }
});
