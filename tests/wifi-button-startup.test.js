// Кнопка HTML не залежить від порядку завантаження модулів: стан Wi-Fi перераховується і при старті.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('стан Wi-Fi обчислюється в одному місці (refreshWifiState) у pico.js', () => {
    const p = read('js/extensions/pico.js');
    assert.ok(p.includes('window.refreshWifiState = function refreshWifiState()'), 'немає refreshWifiState');
    assert.ok(p.includes("window.UPY_WIFI_ON = mcuOn && selected.has('webserver');"), 'стан Wi-Fi не обчислюється');
});

test('updateWifiButtonVisibility сама перераховує стан перед показом кнопки', () => {
    const w = read('js/extensions/wifi-blocks.js');
    const fn = w.slice(w.indexOf('window.updateWifiButtonVisibility = function'));
    assert.ok(fn.indexOf('refreshWifiState') !== -1 && fn.indexOf('refreshWifiState') < fn.indexOf('ensureUi()'), 'стан має перераховуватись до показу');
});

test('pico.js після реєстрації оновлює кнопку HTML (самореєстрація)', () => {
    const p = read('js/extensions/pico.js');
    assert.ok(/\nif \(typeof window\.updateWifiButtonVisibility === 'function'\) window\.updateWifiButtonVisibility\(\);\n?$/.test(p), 'немає оновлення після реєстрації');
});

test('після відновлення збережених модулів при старті викликається синхронізація і кнопка Wi-Fi', () => {
    const e = read('js/extensions.js');
    const i = e.indexOf('Страховка: після відновлення всіх збережених модулів');
    assert.ok(i !== -1, 'немає фінальної синхронізації');
    const block = e.slice(i, i + 400);
    assert.ok(block.includes('syncLibraryCategories()') && block.includes('updateWifiButtonVisibility()'), 'синхронізація неповна');
});

test('вибір бібліотеки webserver одразу оновлює кнопку HTML (без перемикання плати)', () => {
    const p = read('js/extensions/pico.js');
    const fn = p.slice(p.indexOf('function setLibrarySelected'), p.indexOf('function getCachedLibrarySource'));
    assert.ok(/id === 'webserver'[^\n]*updateWifiButtonVisibility\(\)/.test(fn), 'setLibrarySelected не оновлює кнопку HTML');
    assert.ok(fn.indexOf('localStorage.setItem') < fn.indexOf('updateWifiButtonVisibility'), 'оновлення має йти після збереження вибору');
});

test('HTML-редактор має розмежувач, що змінює ширину коду і перегляду; переклади uk/en є', () => {
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(w.includes("setAttribute('role', 'separator')") && w.includes('setPointerCapture') && w.includes('dblclick'), 'немає розмежувача');
    assert.ok(read('js/locales/uk.js').includes('html_splitter') && read('js/locales/en.js').includes('html_splitter'), 'немає перекладу');
});

test('enableModule для MCU-плати чекає на pico.js (секція бібліотек у вікні «Модулі» з першого разу)', () => {
    const e = read('js/extensions.js');
    const i = e.indexOf('await loadExtensionScript(cat.script)');
    const seg = e.slice(i, i + 700);
    assert.ok(seg.includes("MCU_MODULES.includes(id)") && seg.includes("await loadExtensionScript('js/extensions/pico.js')"), 'не чекаємо pico.js');
});
