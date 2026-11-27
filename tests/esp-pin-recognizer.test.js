// Код під вибраною ESP-01 розбирається в блоки ESP-01 (а не Pico); піни поза профілем — не розбираються.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { createSandbox, read } = require('./helpers/sandbox.js');

function setupEsp01() {
    const env = createSandbox({ extensions: [], enabled: {}, locale: true });
    const { sb } = env;
    sb.UPY_CURRENT_MCU = () => 'esp01';
    vm.runInContext(read('js/extensions/esp-profiles.js'), sb, { filename: 'esp-profiles.js' });
    sb.EspProfiles.defineBlocks({ PY: sb.PY, valueToCode: sb.valueToCode }, sb.EspProfiles.PROFILES.esp01, '#16a34a');
    return env;
}

test('ESP-01: led = Pin(2, Pin.OUT) → блок esp01_pin_setup з піном 2 і режимом OUT', () => {
    const { sb } = setupEsp01();
    const xml = sb.pythonToBlocklyXml('from machine import Pin\nled = Pin(2, Pin.OUT)\n');
    assert.ok(xml.includes('<block type="esp01_pin_setup">'), xml);
    assert.ok(xml.includes('<field name="PIN">2</field>') && xml.includes('<field name="MODE">OUT</field>'), xml);
});

test('ESP-01: led.value(0) і led.toggle() → блоки значення і перемикання', () => {
    const { sb } = setupEsp01();
    const xml = sb.pythonToBlocklyXml('led.value(0)\nled.toggle()\n');
    assert.ok(xml.includes('<block type="esp01_pin_value_set">'), xml);
    assert.ok(xml.includes('<block type="esp01_pin_toggle">'), xml);
});

test('ESP-01: пін поза профілем (GPIO5) не розбирається як блок ESP-01', () => {
    const { sb } = setupEsp01();
    const xml = sb.pythonToBlocklyXml('led = Pin(5, Pin.OUT)\n');
    assert.ok(!xml.includes('esp01_pin_setup'), xml);
});

test('розпізнавачі Pico вимикаються, коли вибрана інша плата', () => {
    for (const f of ['js/extensions/pico.js', 'js/extensions/pico-library-blocks.js']) {
        const src = read(f);
        assert.ok(src.includes("if (window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU() && window.UPY_CURRENT_MCU() !== 'pico') return null;"), f);
    }
});
