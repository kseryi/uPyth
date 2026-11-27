// Розбір: and/or/not, словники, join, global, try … as e, @webserver.route з будь-яким іменем функції.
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

const SAME = [
    'x = {"a": 1, "b": 2}\n',
    'x = {}\n',
    'd[k] = (t, h)\n',
    'data[name] = (t, h, time.time())\n',
    'x = data[name]\n',
    'items[i] = 5\n',
    'text = ";".join(items)\n',
    'global last\n',
    'import socket\n',
    'x = (a and (not b))\n',
    'try:\n    x = 1\nexcept Exception as e:\n    print(e)\n',
    'try:\n    x = 1\nexcept:\n    x = 2\n',
    '@webserver.route("push")\ndef push(v):\n    return "ok"\n',
    '@webserver.route("led")\ndef route_led(v):\n    return "ok"\n'
];

test('нові конструкції проходять код → блоки → код без змін', () => {
    const { sb, w } = setup();
    for (const c of SAME) {
        const r = roundtrip(sb, w, c);
        assert.equal(r.out, c, c);
        assert.ok(!r.xml.includes('raw_python'), 'не має бути сірих блоків: ' + c);
    }
});

test('and/or/not розбираються в логічні блоки (з канонічними дужками)', () => {
    const { sb, w } = setup();
    assert.equal(roundtrip(sb, w, 'while not sta.isconnected():\n    pass\n').out, 'while (not sta.isconnected()):\n    pass\n');
    assert.equal(roundtrip(sb, w, 'x = a or b or c\n').out, 'x = ((a or b) or c)\n');
    assert.ok(roundtrip(sb, w, 'x = a and b\n').xml.includes('logic_operation'));
});

test('генератор-вирази й множини лишаються сірими, не ламаючи код', () => {
    const { sb, w } = setup();
    for (const c of ['x = {1, 2}\n', 'x = [i for i in y if i]\n']) assert.equal(roundtrip(sb, w, c).out, c);
});

test('webserver.route("шлях", функція) → окремий блок реєстрації маршруту', () => {
    const { sb, w } = setup();
    const c = 'webserver.route("data", all_data)\n';
    const r = roundtrip(sb, w, c);
    assert.equal(r.out, c);
    assert.ok(r.xml.includes('wifi_route_add') && !r.xml.includes('raw_python'));
});

test('генератори й comprehension розбираються в блок py_genexpr', () => {
    const { sb, w } = setup();
    for (const c of [
        'x = [i for i in y if i]\n',
        'x = (i for i in y)\n',
        'text = ";".join(str(i) for i in y)\n',
        'text = ";".join(k for k, (t, h) in data.items())\n'
    ]) {
        const r = roundtrip(sb, w, c);
        assert.equal(r.out, c, c);
        assert.ok(r.xml.includes('py_genexpr') && !r.xml.includes('raw_python'), c);
    }
    assert.equal(roundtrip(sb, w, 'x = [i * 2 for i in y]\n').out, 'x = [(i * 2) for i in y]\n');
});

test('складні генератори (два for, подвійний if) лишаються сірими без зміни коду', () => {
    const { sb, w } = setup();
    for (const c of ['x = [a for a in b for c in d]\n', 'x = [i for i in y if i if j]\n']) assert.equal(roundtrip(sb, w, c).out, c);
});
