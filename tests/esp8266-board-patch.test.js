// Патч ESP8266: перевірки плати в LCD/Wi-Fi і відновлення бібліотек після перезавантаження для всіх MCU-плат.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('патч ESP8266: LCD (machine-import) і Wi-Fi (pico.js) вважають ESP8266 увімкненою платою', () => {
    assert.ok(read('js/extensions/machine-import.js').includes('root.UPY_EXTENSIONS_ENABLED.esp8266'));
    const pico = read('js/extensions/pico.js');
    assert.ok(pico.includes('window.refreshWifiState = function refreshWifiState()'));
    assert.ok((pico.match(/UPY_EXTENSIONS_ENABLED\.esp8266/g) || []).length >= 2, 'refreshWifiState і syncLibraryCategories мають перевіряти ESP8266');
});

test('ESP-01 отримує Wi-Fi (webserver) і DHT; LCD/машинний імпорт для ESP-01 лишаються вимкненими', () => {
    assert.ok((read('js/extensions/pico.js').match(/UPY_EXTENSIONS_ENABLED\.esp01/g) || []).length >= 2, 'refreshWifiState і syncLibraryCategories мають перевіряти ESP-01');
    assert.ok(!read('js/extensions/machine-import.js').includes('UPY_EXTENSIONS_ENABLED.esp01'));
});

test('відновлення бібліотек після перезавантаження: для будь-якої вибраної MCU-плати', () => {
    const pico = read('js/extensions/pico.js');
    assert.ok(pico.includes('if (window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU()) {\n        getSelectedLibraryIds().forEach(id => toggleLibraryBlocks(id, true));'));
    assert.ok(!pico.includes('if (window.UPY_EXTENSIONS_ENABLED.pico || window.UPY_EXTENSIONS_ENABLED.esp32) {\n        getSelectedLibraryIds()'), 'стара умова лишилась');
});
