// Власна Wi-Fi мережа (точка доступу): блоки (роундтрип) і логіка webserver.py на підставних модулях.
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

test('створити мережу: роундтрип з назвою і паролем', () => {
    const { sb, w } = setup();
    const code = 'webserver.create_network("MyPico", "secret123")\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="wifi_create_ap">'), xml);
    assert.equal(out, code);
});

test('адреса точки доступу: роундтрип', () => {
    const { sb, w } = setup();
    const code = 'webserver.ap_ip("10.10.0.1")\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="wifi_ap_ip">'), xml);
    assert.equal(out, code);
});

test('блоки точки доступу є в категорії Wi-Fi', () => {
    const fs = require('fs');
    const src = fs.readFileSync(path.join(__dirname, '..', 'js/extensions/wifi-blocks.js'), 'utf8');
    const cat = src.slice(src.indexOf('categoryXml:'));
    assert.ok(cat.includes('<block type="wifi_create_ap">'), 'немає створення мережі в палітрі');
    assert.ok(cat.includes('<block type="wifi_ap_ip">'), 'немає адреси точки в палітрі');
});

test('бібліотека: мережа створюється з паролем, адресою і відхиляє короткий пароль (підставні модулі)', () => {
    const script = `
import sys, types
class FakeAP:
    last = None
    def __init__(self, mode):
        self.cfg = None; self.essid = None; self.pw = None; self.on = False; FakeAP.last = self
    def active(self, v): self.on = v
    def ifconfig(self, cfg=None):
        if cfg is None: return (self.cfg[0], '', '', '')
        self.cfg = cfg
    def config(self, essid=None, password=None):
        self.essid = essid; self.pw = password
net = types.ModuleType('network'); net.WLAN = FakeAP; net.AP_IF = 1; net.STA_IF = 0
sys.modules['network'] = net
sys.path.insert(0, 'libraries')
import webserver as w
w.create_network('MyPico', 'secret123')
ap = FakeAP.last
assert ap.on and ap.essid == 'MyPico' and ap.pw == 'secret123'
assert ap.cfg == ('192.168.4.1', '255.255.255.0', '192.168.4.1', '192.168.4.1')
w.ap_ip('10.10.0.1'); w.create_network('X', 'longpass1'); assert FakeAP.last.cfg[0] == '10.10.0.1'
try:
    w.create_network('Short', '123'); raise SystemExit('очікувався ValueError')
except ValueError:
    pass
print('OK')`;
    const r = spawnSync('python3', ['-c', script], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes('OK'));
});
