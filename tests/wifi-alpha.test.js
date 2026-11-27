// Плитка Wi-Fi (веб-сервер) в бібліотеках: блоки, двосторонній парсинг, прапорець, редактор HTML.
const test = require('node:test');
const { readWorkspaceSource } = require('./helpers/workspace-source.js');
const { readPicoSource } = require('./helpers/pico-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createSandbox } = require('./helpers/sandbox.js');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function setup() {
    return createSandbox({ extensions: ['js/extensions/wifi-blocks.js'], enabled: {}, locale: false, extra: { UPY_WIFI_ON: true } });
}

const PROGRAM = [
    'import webserver',
    'webserver.connect("MyWiFi", "secret")',
    'webserver.serve("index.htm", 80)',
    '',
].join('\n');

test('Wi-Fi: код → блоки → код (connect і serve)', () => {
    const { w, sb } = setup();
    const xml = sb.pythonToBlocklyXml(PROGRAM);
    assert.match(xml, /<block type="wifi_import">/, xml);
    assert.match(xml, /<block type="wifi_connect">/, xml);
    assert.match(xml, /<block type="wifi_serve">/, xml);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let code = '';
    for (const b of ws.getTopBlocks(true)) code += sb.chainToCode(b);
    assert.equal(code, PROGRAM);
});

test('Wi-Fi: при вимкненій галочці плитки рядки лишаються сирими', () => {
    const { sb } = setup();
    sb.UPY_WIFI_ON = false;
    const xml = sb.pythonToBlocklyXml(PROGRAM);
    assert.ok(!xml.includes('wifi_connect'), xml);
    assert.ok(!xml.includes('wifi_serve'), xml);
});

test('Wi-Fi: serve з одним аргументом і чужий метод лишаються сирими', () => {
    const { sb } = setup();
    const xml = sb.pythonToBlocklyXml('webserver.serve("index.htm")\nwebserver.start()\n');
    assert.ok(!xml.includes('wifi_serve'), xml);
    assert.ok(!xml.includes('wifi_connect'), xml);
});

test('Wi-Fi: бібліотека webserver.py містить connect і serve', () => {
    const src = read('libraries/webserver.py');
    assert.ok(src.includes('def connect(ssid, password'), 'немає connect');
    assert.ok(src.includes('def serve(page="index.htm", port=80)'), 'немає serve');
});

test('Wi-Fi: плитка в бібліотеках для обох плат з категорією; прапорець від галочки плитки', () => {
    const pico = readPicoSource();
    assert.ok(/id: 'webserver'[^\n]*boards: \['pico', 'esp32', 'esp8266', 'esp01'\][^\n]*hasBlocks: true/.test(pico), 'Wi-Fi: Pico, ESP32, ESP8266, ESP-01');
    assert.ok(pico.includes("LIB_MODULES['webserver'] = { categoryXml: window.WifiBlocks.categoryXml()"), 'немає категорії');
    assert.ok(pico.includes("window.UPY_WIFI_ON = mcuOn && selected.has('webserver')"), 'немає прапорця');
});

test('Wi-Fi: модуля в переліку модулів немає', () => {
    assert.ok(!/id: 'wifi'/.test(read('js/extensions.js')), 'модуль wifi досі в переліку');
});

test('Wi-Fi: кнопка HTML і вікно мають закриття, розмір 90%', () => {
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(w.includes("closeX.addEventListener('click', close)"), 'немає кнопки ×');
    assert.ok(w.includes("e.key === 'Escape'"), 'немає Escape');
    assert.ok(w.includes('width:90vw;height:90vh'), 'немає розміру 90%');
});


test('Wi-Fi: експорт завантаження файлу з панелі плати', () => {
    assert.ok(readPicoSource().includes('window.picoUploadFile = async (filename, content)'), 'немає picoUploadFile');
});


test('автовідновлення: запис каталогу без detect не ламає відновлення (перевірка типу)', () => {
    const ext = read('js/extensions.js');
    assert.ok(ext.includes("typeof cat.detect === 'function' && types.some(ty => cat.detect(ty))"), 'немає перевірки типу detect');
});

test('автовідновлення: чекаємо завершення підвантаження скриптів модулів перед відновленням блоків', () => {
    const ws = readWorkspaceSource();
    assert.ok(ws.includes('await Promise.allSettled(Object.values(window.UPY_SCRIPT_PROMISES))'), 'немає очікування модулів');
    const i = ws.indexOf('Promise.allSettled(Object.values(window.UPY_SCRIPT_PROMISES))');
    const j = ws.indexOf('Blockly.Xml.domToWorkspace(xmlTextToDom(xml), workspace)');
    assert.ok(i !== -1 && j !== -1 && i < j, 'очікування має бути перед відновленням');
});

test('перегляд: документ передається як data:-URL, ізоляція через sandbox', () => {
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(w.includes("'data:text/html;charset=utf-8,' + encodeURIComponent(html)"), 'немає data:-URL');
    assert.ok(w.includes("preview.src = 'data:"), 'немає встановлення src');
    assert.ok(w.includes("preview.setAttribute('sandbox', 'allow-scripts')"), 'немає sandbox');
});


test('редактор: один шар тексту — CodeMirror (MIT), без накладання і без Prism', () => {
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(w.includes("sc.src = 'js/vendor/codemirror/cm-bundle.js'"), 'немає завантаження CodeMirror');
    assert.ok(w.includes('new C.EditorView('), 'немає редактора CodeMirror');
    assert.ok(!w.includes('<textarea'), 'лишилося поле вводу поверх підсвітки');
    assert.ok(!w.includes('highlightHtml'), 'лишилась ручна підсвітка');
    assert.ok(fs.existsSync(path.join(ROOT, 'js/vendor/codemirror/cm-bundle.js')), 'немає збірки CodeMirror');
    assert.ok(/MIT License/i.test(read('js/vendor/codemirror/LICENSE.codemirror.txt')), 'немає ліцензії MIT');
});

test('збереження: сторінка з редактора записується на плату разом з програмою', () => {
    const pico = readPicoSource();
    const i = pico.indexOf("UpyHooks.call('extraUploads')");
    const j = pico.indexOf('await picoSerial.writeFile(filename, code);');
    assert.ok(i !== -1 && j !== -1 && i < j, 'сторінка має записуватися раніше за програму');
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(w.includes("UpyHooks.set('extraUploads', async () => {") && w.includes("name: 'style.css'"), 'немає передачі сторінки і CSS');
});

test('сторінка з плати: подвійний клік на index.htm відкриває її в редакторі HTML', () => {
    const pico = readPicoSource();
    assert.ok(/\\.html\?\$\/i\.test\(name\)/.test(pico), 'немає перевірки htm/html у подвійному кліку');
    assert.ok(pico.includes("UpyHooks.call('openPage', name, page)"), 'немає виклику відкриття сторінки');
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(w.includes("UpyHooks.set('openPage', (name, text) =>"), 'редактор не приймає сторінку з плати');
});

test('обробник маршруту: код → блоки → код дає той самий текст (декоратор + def + тіло)', () => {
    const { w, sb } = setup();
    const code = 'import webserver\n@webserver.route("led")\ndef route_led(v):\n    led.value(not led.value())\n';
    const xml = sb.pythonToBlocklyXml(code);
    assert.ok(xml.includes('<block type="wifi_route">'), xml);
    assert.ok(xml.includes('<field name="ROUTE">led</field>'), xml);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    assert.equal(out, code);
});

test('обробник маршруту: порожнє тіло генерується як pass', () => {
    const { w, sb } = setup();
    const xml = '<xml><block type="wifi_route"><field name="ROUTE">temp</field><field name="PARAM">v</field></block></xml>';
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    const b = ws.getTopBlocks(true)[0];
    assert.equal(sb.PY['wifi_route'](b), '@webserver.route("temp")\ndef route_temp(v):\n    pass\n');
});

test('обробник маршруту: довільне ім\'я функції зберігається і не змінює код', () => {
    const { sb, w } = setup();
    const code = '@webserver.route("led")\ndef route_other(v):\n    pass\n';
    const xml = sb.pythonToBlocklyXml(code);
    assert.ok(xml.includes('wifi_route'), xml);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    assert.equal(sb.chainToCode(ws.getTopBlocks(true)[0]), code);
});

test('бібліотеки: файл на платі оновлюється, якщо вміст відрізняється від проєкту', () => {
    const pico = readPicoSource();
    assert.ok(pico.includes("if (norm(onBoard) === norm(source))"), 'немає порівняння вмісту');
    assert.ok(pico.includes("tfb('pico_lib_update'"), 'немає повідомлення про оновлення');
});

test('Wi-Fi: блоки запуску сервера і обробки запитів — код → блоки → код', () => {
    const { w, sb } = setup();
    const code = 'webserver.start("index.htm", 80)\nwebserver.poll()\n';
    const xml = sb.pythonToBlocklyXml(code);
    assert.ok(xml.includes('<block type="wifi_start">'), xml);
    assert.ok(xml.includes('<block type="wifi_poll">'), xml);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    assert.equal(out, code);
});

test('попередження: Wi-Fi підключити / веб-сервер запустити всередині обробника маршруту', () => {
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(w.includes("const NOT_IN_ROUTE = ['wifi_connect', 'wifi_start'];"), 'немає списку блоків');
    assert.ok(w.includes("p.type === 'wifi_route'"), 'немає перевірки обробника маршруту');
    assert.ok(w.includes("block.setWarningText(t('warn_wifi_in_route'))"), 'немає попередження');
    assert.ok(w.includes('block.setWarningText(null)'), 'попередження не знімається');
});
