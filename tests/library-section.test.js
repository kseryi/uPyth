// Секція бібліотек видима для будь-якої вибраної MCU-плати (не лише Pico/ESP32).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/extensions/pico.js'), 'utf8');

test('умова секції бібліотек: будь-яка вибрана MCU-плата', () => {
    assert.ok(src.includes('test: () => !!(window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU()),'), 'умова не змінена');
    assert.ok(!src.includes('test: () => !!(window.UPY_EXTENSIONS_ENABLED.pico || window.UPY_EXTENSIONS_ENABLED.esp32)'), 'стара умова лишилась');
});
