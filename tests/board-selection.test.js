// Вибір плати: одна плата одночасно; активна плата і назви для чотирьох; бібліотеки для ESP8266 і ESP-01; панель за профілем.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('MCU-плати взаємовиключні: Pico, ESP32, ESP8266, ESP-01 — лише одна одночасно', () => {
    assert.ok(read('js/extensions.js').includes("const MCU_MODULES = ['pico', 'esp32', 'esp8266', 'esp01', 'microbit'];"));
});

test('активна плата визначається для всіх чотирьох (ESP-01, ESP8266, ESP32, Pico)', () => {
    const src = read('js/extensions/pico.js');
    assert.ok(src.includes("if (en.esp01) return 'esp01';"));
    assert.ok(src.includes("if (en.microbit) return 'microbit';"));
    assert.ok(src.includes("if (en.esp8266) return 'esp8266';"));
    assert.ok(src.includes("const BOARD_NAMES = { pico: 'Raspberry Pi Pico', esp32: 'ESP32', esp8266: 'ESP8266 (NodeMCU)', esp01: 'ESP-01', microbit: 'BBC micro:bit' };"));
});

test('бібліотеки: ESP8266 отримує набір ESP32; ESP-01 — без I2C-бібліотек', () => {
    const cat = read('js/extensions/pico-catalog.js');
    const line = id => cat.split('\n').find(l => l.includes("id: '" + id + "'"));
    assert.ok(line('dht').includes("'esp8266'") && line('dht').includes("'esp01'"), 'dht не для ESP8266/ESP-01');
    assert.ok(line('i2c').includes("'esp8266'") && !line('i2c').includes("'esp01'"), 'i2c має бути без ESP-01');
    assert.ok(line('ssd1306').includes("'esp8266'") && !line('ssd1306').includes("'esp01'"), 'ssd1306 має бути без ESP-01');
    assert.ok(!line('lcd1602').includes("'esp01'"), 'lcd1602 має бути без ESP-01');
});

test('панель прошивки: назва, адреса і позначка журналу — з профілю плати', () => {
    const src = read('js/extensions/esp32.js');
    assert.ok(src.includes('let drawerBoard = null;'));
    assert.ok(src.includes('function applyDrawerBoard()'));
    assert.ok(src.includes("refs.title.textContent = drawerBoard ? drawerBoard.name : t('esp32_drawer_title');"));
    assert.ok(src.includes("refs.offsetInput.value = drawerBoard ? drawerBoard.flashOffset : '0x1000';"));
    assert.ok(src.includes('return drawerBoard ? drawerBoard.tag : chipTag(chip);'));
    assert.ok(read('js/extensions/esp-profiles.js').includes('window.Esp32FlashWire(container, profile)'));
});
