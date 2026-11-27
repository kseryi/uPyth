// Статична і динамічна IP-адреса: блоки Wi-Fi (роундтрип) і бібліотека webserver.py (логіка).
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('child_process');
const path = require('path');
const { createSandbox } = require('./helpers/sandbox.js');

function setup() {
    return createSandbox({ extensions: ['js/extensions/wifi-blocks.js'], enabled: {}, locale: false, extra: { UPY_WIFI_ON: true } });
}

function roundtrip(sb, w, code) {
    const xml = sb.pythonToBlocklyXml(code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    return { xml, out };
}

test('статична IP-адреса: роундтрип з усіма чотирма полями', () => {
    const { sb, w } = setup();
    const code = 'webserver.static_ip("192.168.1.50", "255.255.255.0", "192.168.1.1", "8.8.8.8")\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="wifi_static_ip">'), xml);
    assert.equal(out, code);
});

test('динамічна IP-адреса: роундтрип', () => {
    const { sb, w } = setup();
    const { xml, out } = roundtrip(sb, w, 'webserver.dynamic_ip()\n');
    assert.ok(xml.includes('<block type="wifi_dynamic_ip">'), xml);
    assert.equal(out, 'webserver.dynamic_ip()\n');
});

test('межі: static_ip з неполним списком аргументів лишається сирим', () => {
    const { sb } = setup();
    assert.ok(!sb.pythonToBlocklyXml('webserver.static_ip("192.168.1.50")\n').includes('wifi_static_ip'));
});

test('блоки статичної і динамічної IP є в категорії Wi-Fi', () => {
    const fs = require('fs');
    const src = fs.readFileSync(path.join(__dirname, '..', 'js/extensions/wifi-blocks.js'), 'utf8');
    const cat = src.slice(src.indexOf('categoryXml:'));
    assert.ok(cat.includes('<block type="wifi_static_ip">'), 'немає статичної IP у палітрі');
    assert.ok(cat.includes('<block type="wifi_dynamic_ip">'), 'немає динамічної IP у палітрі');
});

test('бібліотека: static_ip застосовується в connect, dynamic_ip повертає DHCP (перевірка на підставних модулях)', () => {
    const script = `
import sys, types
class FakeWLAN:
    last = None
    def __init__(self, mode):
        self.cfg = None; FakeWLAN.last = self
    def active(self, v): pass
    def ifconfig(self, cfg=None):
        if cfg is None: return ('192.168.1.50', '255.255.255.0', '192.168.1.1', '8.8.8.8')
        self.cfg = cfg
    def isconnected(self): return True
    def connect(self, s, p): pass
net = types.ModuleType('network'); net.WLAN = FakeWLAN; net.STA_IF = 0
sys.modules['network'] = net
sys.path.insert(0, 'libraries')
import webserver as w
w.static_ip('192.168.1.50', '255.255.255.0', '192.168.1.1', '8.8.8.8')
w.connect('n', 'p'); assert FakeWLAN.last.cfg == ('192.168.1.50', '255.255.255.0', '192.168.1.1', '8.8.8.8')
w.static_ip('10.0.0.7'); w.connect('n', 'p'); assert FakeWLAN.last.cfg == ('10.0.0.7', '255.255.255.0', '10.0.0.1', '8.8.8.8')
w.dynamic_ip(); FakeWLAN.last = None; w.connect('n', 'p'); assert FakeWLAN.last.cfg is None
print('OK')`;
    const r = spawnSync('python3', ['-c', script], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes('OK'));
});
