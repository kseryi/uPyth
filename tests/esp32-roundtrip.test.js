// =====================================================================
// tests/esp32-roundtrip.test.js — двосторонній парсинг групи ESP32.
// =====================================================================
// Код -> XML (розпізнавачі esp32.js) -> блоки в справжньому Blockly -> код.
// Очікуємо той самий текст. Потребує jsdom.
// =====================================================================
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createSandbox } = require('./helpers/sandbox.js');

const ROOT = path.join(__dirname, '..');

function setup() {
    return createSandbox({ extensions: ['js/extensions/esp32.js'], enabled: { esp32: true }, locale: true, registerAs: 'esp32' });
}

const PROGRAM = [
    'import machine',
    'import time',
    'led = machine.Pin(2, machine.Pin.OUT)',
    'led.value(1)',
    'led.toggle()',
    'time.sleep(0.5)',
    'button = machine.Pin(0, machine.Pin.IN)',
    'x = button.value()',
    'v = machine.ADC(machine.Pin(32)).read_u16()',
    '',
].join('\n');

test('код ESP32 -> блоки -> код дає той самий текст (двосторонній парсинг)', () => {
    const { w, sb } = setup();
    const xml = sb.pythonToBlocklyXml(PROGRAM);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    const types = ws.getAllBlocks(false).filter(b => !b.isShadow()).map(b => b.type);
    for (const t of ['esp32_import_machine', 'esp32_import_time', 'esp32_pin_setup', 'esp32_pin_value_set',
        'esp32_pin_toggle', 'esp32_sleep', 'esp32_pin_value_get', 'esp32_adc_read']) {
        assert.ok(types.includes(t), 'немає блоку ' + t + ': ' + types.join(','));
    }
    let code = '';
    for (const b of ws.getTopBlocks(true)) code += sb.chainToCode(b);
    assert.equal(code, PROGRAM);
});

test('блоки ESP32 визначені в Blockly', () => {
    const { w } = setup();
    for (const type of ['esp32_import_machine', 'esp32_import_time', 'esp32_pin_setup', 'esp32_pin_value_set',
        'esp32_pin_toggle', 'esp32_pin_value_get', 'esp32_sleep', 'esp32_adc_read']) {
        assert.ok(w.Blockly.Blocks[type], type);
    }
});

test('розпізнавачі ESP32 вимкнені, коли ESP32 не увімкнено', () => {
    const { sb } = setup();
    sb.UPY_EXTENSIONS_ENABLED.esp32 = false;
    const xml = sb.pythonToBlocklyXml('led = machine.Pin(2, machine.Pin.OUT)');
    assert.ok(!xml.includes('esp32_pin_setup'), xml);
});
