// DHT: PIN — вхідна комірка з блоком Pin(n); розбір і генерація sensor = dht.DHT11(machine.Pin(4)).
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const { createSandbox, read } = require('./helpers/sandbox.js');

function setup() {
    const env = createSandbox({ extensions: [], enabled: { pico: true }, locale: true });
    const { sb, w } = env;
    vm.runInContext(read('js/extensions/pico-library-blocks.js'), sb, { filename: 'pico-library-blocks.js' });
    sb.PicoLibBlocks.defineLibraryBlocks({ PY: sb.PY, valueToCode: sb.valueToCode, escapeXml: sb.escapeXml,
        ident: sb.ident || ((b, n, d) => d), LIB_MODULES: {} });
    return { sb, w };
}
function roundtrip(sb, w, code) {
    const xml = sb.pythonToBlocklyXml(code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    return { xml, out };
}

test('sensor = dht.DHT11(machine.Pin(4)) — блок dht_create з блоком Pin у комірці PIN, роундтрип', () => {
    const { sb, w } = setup();
    const code = 'sensor = dht.DHT11(machine.Pin(4))\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="dht_create">') && xml.includes('<value name="PIN"><block type="py_pin">'), xml);
    assert.equal(out, code);
});

test('DHT22 і Pin без префікса machine. — роундтрип', () => {
    const { sb, w } = setup();
    assert.equal(roundtrip(sb, w, 'sensor = dht.DHT22(Pin(15))\n').out, 'sensor = dht.DHT22(Pin(15))\n');
});

test('межі: dht з непідтримуваним виразом пінів лишається сирим рядком', () => {
    const { sb } = setup();
    assert.ok(!sb.pythonToBlocklyXml('sensor = dht.DHT11(make_pin(4))\n').includes('dht_create'));
});

test('регресія: блок Pin підключається до комірки PIN після вставки у полотно (не резервне значення генератора)', () => {
    const { sb, w } = setup();
    const xml = sb.pythonToBlocklyXml('sensor = dht.DHT22(machine.Pin(4))\n');
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    const dht = ws.getAllBlocks(false).find(b => b.type === 'dht_create');
    assert.ok(dht, 'немає блока DHT');
    const pin = dht.getInputTargetBlock('PIN');
    assert.ok(pin && pin.type === 'py_pin', 'комірка PIN порожня — блок Pin не підключено');
});
