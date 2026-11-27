// Маршрути веб-сервера і дія кнопки «виклик на платі» (крок 1: сторінка ↔ Python).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const HK = require(path.join(__dirname, '..', 'js/htmlkit/elements.js'));
const M = require(path.join(__dirname, '..', 'js/htmlkit/model.js'));
const P = require(path.join(__dirname, '..', 'js/htmlkit/parse.js'));
const { JSDOM } = require('jsdom');
const DOMParserCtor = new JSDOM('').window.DOMParser;

test('сторінка: кнопка з дією «виклик на платі» пише маршрут у HTML і обробник у JavaScript', () => {
    const html = HK.buildDocument([{ type: 'button', label: 'LED', action: { type: 'board', route: 'led', value: 'on' } }]);
    assert.ok(html.includes('data-route="led"'));
    assert.ok(html.includes('data-value="on"'));
    assert.ok(html.includes("querySelectorAll('button[data-route]')"));
    assert.ok(html.includes("'?v='"), 'значення не передається');
    assert.ok(!html.includes('getElementById'), 'JavaScript кнопки не має містити локальної логіки');
});

test('роундтрип: маршрут кнопки зберігається при розборі коду назад', () => {
    const nodes = [];
    M.addNode(nodes, 'button', 10, 10);
    Object.assign(nodes[0], { label: 'LED', action: { type: 'board', route: 'led' } });
    const r = P.parsePage(M.buildPage(nodes), DOMParserCtor);
    assert.equal(r.ok, true);
    assert.equal(r.nodes[0].action.type, 'board');
    assert.equal(r.nodes[0].action.route, 'led');
});

test('конструктор: дія «виклик на платі» має поле маршруту', () => {
    const b = fs.readFileSync(path.join(__dirname, '..', 'js/htmlkit/builder.js'), 'utf8');
    assert.ok(b.includes("'board'"), 'немає дії board');
    assert.ok(b.includes('ui.route.value = isPoll'), 'немає поля маршруту');
});

const py = spawnSync('python3', ['--version']);
const hasPython = py.status === 0;

test('сервер: маршрути реєструються, “/” віддає сторінку, невідомий маршрут — 404', { skip: !hasPython && 'python3 недоступний' }, () => {
    const code = [
        "import sys, os, tempfile",
        "sys.path.insert(0, 'libraries')",
        "d = tempfile.mkdtemp(); p = os.path.join(d, 'index.htm')",
        "open(p, 'w').write('<h1>hi</h1>')",
        "import webserver as w",
        "w._page_name = p",
        "@w.route('led')",
        "def toggle(v):",
        "    return 'got:' + v",
        "@w.route('boom')",
        "def bad(v):",
        "    raise ValueError('oops')",
        "print(w.handle('/led?v=on')[2]); print(w.handle('/')[0]); print(w.handle('/nope')[0]); print(w.handle('/boom')[0]); print(','.join(w.routes()))",
    ].join('\n');
    const r = spawnSync('python3', ['-c', code], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split('\n');
    assert.equal(lines[0], 'got:on');
    assert.equal(lines[1], '200');
    assert.equal(lines[2], '404');
    assert.equal(lines[3], '500');
    assert.equal(lines[4], 'boom,led');
});

test('сервер: відсутня сторінка index.htm дає 404 з поясненням, а не падіння', { skip: !hasPython && 'python3 недоступний' }, () => {
    const code = [
        "import sys",
        "sys.path.insert(0, 'libraries')",
        "import webserver as w",
        "w._page_name = '/no/such/index.htm'",
        "print(w.handle('/')[0]); print(w.handle('/')[2])",
    ].join('\n');
    const r = spawnSync('python3', ['-c', code], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split('\n');
    assert.equal(lines[0], '404');
    assert.ok(lines[1].includes('index.htm not found'));
});

test('сервер: віддає style.css з плати (сторінка без стилів більше не буває)', { skip: !hasPython && 'python3 недоступний' }, () => {
    const code = [
        "import sys, os, tempfile",
        "lib = os.path.abspath('libraries'); sys.path.insert(0, lib)",
        "d = tempfile.mkdtemp(); cwd = os.getcwd(); os.chdir(d)",
        "open('style.css', 'w').write('body{color:red}')",
        "import webserver as w",
        "c, t, b = w.handle('/style.css')",
        "print(c); print(t); print(b); print(w.handle('/webserver.py')[0]); print(w.handle('/../etc')[0])",
        "os.chdir(cwd)",
    ].join('\n');
    const r = spawnSync('python3', ['-c', code], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split('\n');
    assert.equal(lines[0], '200');
    assert.equal(lines[1], 'text/css');
    assert.equal(lines[2], 'body{color:red}');
    assert.equal(lines[3], '404', 'файли коду (.py) не віддаються');
    assert.equal(lines[4], '404', 'вихід за межі кореня заборонено');
});

test('перемикач: передає on/off на маршрут; дія зберігається при розборі коду', () => {
    const HKs = require(path.join(__dirname, '..', 'js/htmlkit/elements.js'));
    const Ps = require(path.join(__dirname, '..', 'js/htmlkit/parse.js'));
    const { JSDOM: JD } = require('jsdom');
    const DP = new JD('').window.DOMParser;
    const nodes = [{ id: 'sw1', type: 'switch', label: 'LED', pos: { x: 80, y: 60 }, action: { type: 'board', route: 'switch1' } }];
    const html = HKs.buildDocument(nodes);
    assert.ok(html.includes('<input type="checkbox" id="sw1" data-route="switch1">'), 'маршрут не на перемикачі');
    assert.ok(html.includes("input[type=checkbox][data-route]"), 'немає обробника зміни стану');
    assert.ok(html.includes("el.checked ? 'on' : 'off'"), 'немає передачі on/off');
    const r = Ps.parsePage(html, DP);
    assert.equal(r.nodes[0].action.route, 'switch1');
    assert.equal(r.nodes[0].action.type, 'board');
});

test('показник датчика: опитування маршрутом і періодом; скрипт, розбір і конструктор', () => {
    const HKs = require(path.join(__dirname, '..', 'js/htmlkit/elements.js'));
    const Ps = require(path.join(__dirname, '..', 'js/htmlkit/parse.js'));
    const { JSDOM: JD } = require('jsdom');
    const DP = new JD('').window.DOMParser;
    const nodes = [{ id: 'v1', type: 'value', label: 'Voltage', value: '--', unit: 'V', source: 'adc', poll: { route: 'sensor', interval: 1000 }, pos: { x: 80, y: 60 } }];
    const html = HKs.buildDocument(nodes);
    assert.ok(html.includes('data-poll="sensor"') && html.includes('data-interval="1000"'), 'немає опитування в HTML');
    assert.ok(html.includes("querySelectorAll('[data-poll]')"), 'немає скрипта опитування');
    assert.ok(html.includes("box.textContent = '--'"), 'немає показу помилки');
    const r = Ps.parsePage(html, DP);
    assert.equal(r.nodes[0].poll.route, 'sensor');
    assert.equal(r.nodes[0].poll.interval, 1000);
    const b = require('fs').readFileSync(path.join(__dirname, '..', 'js/htmlkit/builder.js'), 'utf8');
    assert.ok(b.includes('ui.interval.value'), 'немає періоду в конструкторі');
});

test('сервер: повторний запуск закриває старий сокет; stop() безпечний без сокета', { skip: !hasPython && 'python3 недоступний' }, () => {
    const code = [
        "import sys",
        "sys.path.insert(0, 'libraries')",
        "import webserver as w",
        "w.stop(); w.stop()",
        "print(w._listener)",
    ].join('\n');
    const r = spawnSync('python3', ['-c', code], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim(), 'None');
    const src = fs.readFileSync(path.join(__dirname, '..', 'libraries/webserver.py'), 'utf8');
    assert.ok(src.includes('def stop():') && src.includes('stop()                                   # старий сокет'), 'start має закривати старий сокет');
    assert.ok(src.includes('натисніть Reset на платі'), 'немає зрозумілого повідомлення про зайнятий порт');
});
