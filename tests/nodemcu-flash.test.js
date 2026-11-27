// NodeMCU (ESP8266, CH340): адреса 0x0 і позначка ESP8266 після підключення; підказка згадує NodeMCU.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('після підключення ESP8266 адреса прошивки стає 0x0 автоматично', () => {
    const src = read('js/extensions/esp32.js');
    assert.ok(src.includes("if (/ESP8266/i.test(chip)) offsetInput.value = '0x0';"), 'немає автоматичної адреси');
});

test('журнал позначає ESP8266, а не завжди ESP32', () => {
    const src = read('js/extensions/esp32.js');
    assert.ok(src.includes("log('[' + boardTag(chip) + '] '"), 'позначка не береться з плати/чіпа');
    assert.ok(!src.includes("log('[ESP32] '"), 'жорстко задана позначка ESP32 ще є');
});

test('підказка вікна згадує ESP8266 / NodeMCU з адресою 0x0', () => {
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        const hint = src.match(/esp32_hint: '([^']*)'/)[1];
        assert.ok(hint.includes('ESP8266') && hint.includes('0x0'), lang + ': ' + hint);
    }
});
