// ESP-01 + webserver: бібліотека відкрита для плати, працює як вузол, що шле дані на ESP32,
// і лишається сумісною з обмеженим MicroPython (1 МБ флешу, мало пам'яті).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function catalogEntry(id) {
    const m = read('js/extensions/pico-catalog.js').match(new RegExp("\\{ id: '" + id + "'[^\\n]*"));
    assert.ok(m, 'немає ' + id);
    return m[0];
}
function run(py) {
    const r = spawnSync('python3', ['-I', '-c', py], { cwd: path.join(ROOT, 'libraries'), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
}
// Підміна модулів плати: network (WLAN) і socket
const FAKES = `
import sys, types
sys.path.insert(0, '.')
net = types.ModuleType('network')
class WLAN:
    def __init__(self, mode): self.cfg = None; self.up = False
    def active(self, v=None):
        if v is not None: self.up = v
        return self.up
    def ifconfig(self, cfg=None):
        if cfg is not None: self.cfg = cfg
        return self.cfg
    def connect(self, ssid, pw): self.ssid = ssid
    def isconnected(self): return True
net.WLAN = WLAN; net.STA_IF = 0; net.AP_IF = 1
sys.modules['network'] = net
import webserver
`;

test('webserver відкрито для ESP-01 (каталог і профіль), решта бібліотек — ні', () => {
    assert.match(catalogEntry('webserver'), /boards: \['pico', 'esp32', 'esp8266', 'esp01'\]/);
    assert.match(catalogEntry('dht'), /'esp01'/);
    for (const id of ['i2c', 'ssd1306', 'servo', 'urequests', 'umqtt_simple', 'asyncio', 'neopixel']) {
        assert.ok(!/'esp01'/.test(catalogEntry(id)), id + ' не має бути для ESP-01');
    }
    const profiles = read('js/extensions/esp-profiles.js');
    assert.match(profiles, /allowedLibraries: \['dht', 'ds18b20', 'webserver'\]/);
});

test('стан Wi-Fi та синхронізація бібліотек враховують ESP-01', () => {
    const pico = read('js/extensions/pico.js');
    assert.equal((pico.match(/UPY_EXTENSIONS_ENABLED\.esp01/g) || []).length, 2);
    assert.ok(pico.includes("window.UPY_WIFI_ON = mcuOn && selected.has('webserver');"));
});

test('webserver.py входить у вбудований набір бібліотек (його можна скопіювати на ESP-01)', () => {
    assert.ok(read('js/extensions/pico_libraries.js').includes('webserver.py'));
});

test('webserver.py сумісний з обмеженим MicroPython: без f-рядків, :=, typing, dataclasses; невеликий файл', () => {
    const src = read('libraries/webserver.py');
    assert.ok(!/\bf"|\bf'/.test(src), 'f-рядки');
    assert.ok(!/:=/.test(src), 'оператор :=');
    assert.ok(!/^\s*(from|import)\s+(typing|dataclasses|asyncio|json|re)\b/m.test(src), 'важкі модулі');
    assert.ok(Buffer.byteLength(src) < 12 * 1024, 'файл завеликий для ESP-01 (' + Buffer.byteLength(src) + ' байт)');
    run('import ast,sys; ast.parse(open("webserver.py", encoding="utf8").read())');
});

test('ESP-01 як вузол: статична адреса застосовується при connect()', () => {
    const out = run(FAKES + `
webserver.static_ip("192.168.1.51", "255.255.255.0", "192.168.1.1", "8.8.8.8")
print(webserver._static)
webserver.dynamic_ip()
print(webserver._static)
`);
    assert.equal(out, "('192.168.1.51', '255.255.255.0', '192.168.1.1', '8.8.8.8')\nNone");
});

test('сервер-приймач (ESP32): /push?v=кімната,темп,волог зберігає значення, /data віддає таблицю', () => {
    const out = run(FAKES + `
import time
data = {}
def push(v):
    name, t, h = v.split(",")
    data[name] = (t, h)
    return "ok"
def all_data(v):
    return ";".join("%s,%s,%s" % (k, t, h) for k, (t, h) in sorted(data.items()))
webserver.route("push", push)
webserver.route("data", all_data)
print(webserver.handle("/push?v=kitchen,23,45"))
print(webserver.handle("/push?v=hall,21,50"))
print(webserver.handle("/data"))
print(webserver.handle("/nope")[0])
`);
    assert.equal(out, "(200, 'text/plain', 'ok')\n(200, 'text/plain', 'ok')\n(200, 'text/plain', 'hall,21,50;kitchen,23,45')\n404");
});

test('помилка в обробнику не валить сервер; відсутня сторінка index.htm → 404 без винятку', () => {
    const out = run(FAKES + `
def bad(v):
    raise ValueError("boom")
webserver.route("bad", bad)
print(webserver.handle("/bad?v=1"))
print(webserver.handle("/")[0])
`);
    assert.equal(out, "(500, 'text/plain', 'boom')\n404");
});

test('poll() без start() безпечний (ESP-01 може викликати його в основному циклі)', () => {
    assert.equal(run(FAKES + 'print(webserver.poll())'), 'False');
});

test('зразок програми ESP-01 (клієнт): код із raw socket і DHT складений синтаксично правильно', () => {
    const code = `
import network, socket, time, dht, machine
sensor = dht.DHT11(machine.Pin(2))
def send(ip, name, t, h):
    s = socket.socket()
    s.settimeout(3)
    s.connect((ip, 80))
    s.send(b"GET /push?v=%s,%d,%d HTTP/1.0\\r\\n\\r\\n" % (name, t, h))
    s.close()
`;
    run('import ast,sys; ast.parse(sys.stdin.read())'.replace('sys.stdin.read()', JSON.stringify(code)));
});
