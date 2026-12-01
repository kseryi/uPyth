// Блоки ESP8266 і ESP-01 (спільна фабрика профілів) і єдиний розмір модальних вікон.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createSandbox } = require('./helpers/sandbox.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function loadProfiles() {
    const env = createSandbox({ locale: true });
    vm.runInContext(read('js/extensions/esp-profiles.js'), env.sb, { filename: 'esp-profiles.js' });
    return env;
}
const fakeBlock = (fields) => ({ getFieldValue: k => fields[k] !== undefined ? fields[k] : null, getInputTargetBlock: () => null });

test('ESP8266: набір блоків з пінами, ADC A0 і категорією ESP8266', () => {
    const { sb } = loadProfiles();
    const xml = sb.EspProfiles.defineBlocks({ PY: sb.PY, valueToCode: sb.valueToCode }, sb.EspProfiles.PROFILES.esp8266, '#16a34a');
    assert.ok(xml.includes('<category name="ESP8266"'), xml);
    assert.ok(xml.includes('esp8266_pin_setup') && xml.includes('esp8266_sleep'));
    assert.ok(xml.includes('esp8266_adc_read'), 'ESP8266 має мати ADC');
    assert.ok(sb.Blockly.Blocks['esp8266_pin_setup'], 'блок не визначено');
});

test('ESP-01: блоки без ADC, категорія ESP-01 (два піни)', () => {
    const { sb } = loadProfiles();
    const xml = sb.EspProfiles.defineBlocks({ PY: sb.PY, valueToCode: sb.valueToCode }, sb.EspProfiles.PROFILES.esp01, '#16a34a');
    assert.ok(xml.includes('<category name="ESP-01"'), xml);
    assert.ok(xml.includes('esp01_pin_setup'));
    assert.ok(!xml.includes('esp01_adc_read'), 'у ESP-01 немає ADC');
});

test('генератори: ESP-01 — machine.Pin на дозволеному піні, ESP8266 — ADC(0)', () => {
    const { sb } = loadProfiles();
    sb.EspProfiles.defineBlocks({ PY: sb.PY, valueToCode: sb.valueToCode }, sb.EspProfiles.PROFILES.esp01, '#16a34a');
    sb.EspProfiles.defineBlocks({ PY: sb.PY, valueToCode: sb.valueToCode }, sb.EspProfiles.PROFILES.esp8266, '#16a34a');
    assert.equal(sb.PY['esp01_pin_setup'](fakeBlock({ VAR: 'relay', PIN: 2, MODE: 'OUT' })), 'relay = machine.Pin(2, machine.Pin.OUT)\n');
    assert.equal(sb.PY['esp8266_pin_value_set'](fakeBlock({ VAR: 'led', VALUE: 1 })), 'led.value(1)\n');
    const [code] = sb.PY['esp8266_adc_read'](fakeBlock({}));
    assert.equal(code, 'machine.ADC(0).read()');
});

test('плитки ESP8266 і ESP-01 викликають фабрику блоків', () => {
    assert.ok(read('js/extensions/esp8266.js').includes('window.EspProfiles.defineBlocks(ctx, profile'), 'ESP8266 без блоків');
    assert.ok(read('js/extensions/esp01.js').includes('window.EspProfiles.defineBlocks(ctx, profile'), 'ESP-01 без блоків');
    assert.ok(read('index.htm').includes('js/extensions/esp-profiles.js'), 'профілі не підключено');
});

test('єдиний розмір модальних вікон: .big-modal-box — до HD 1280 px (модулі і уроки)', () => {
    const css = read('style.css');
    const rule = css.match(/\.big-modal-box \{[^}]*\}/)[0];
    assert.ok(rule.includes('width: min(1280px, 96vw)'), rule);
    assert.ok(!/#extensionsPopover \.big-modal-box/.test(css), 'лишилась окрема ширина для модулів');
    assert.ok(read('js/lessons.js').includes("box.className = 'big-modal-box';"), 'уроки не використовують стандартний клас');
});
