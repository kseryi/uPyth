// time.sleep(...) і button.value() на платах ESP8266/ESP-01 мають ставати блоками плати,
// а не загальним «викликом методу» (раніше sleep виходив як py_method_call).
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const { createSandbox, read } = require('./helpers/sandbox.js');

function setup(id) {
    const env = createSandbox({ extensions: [], enabled: {}, locale: true });
    const { sb } = env;
    sb.UPY_CURRENT_MCU = () => id;
    vm.runInContext(read('js/extensions/esp-profiles.js'), sb, { filename: 'esp-profiles.js' });
    sb.EspProfiles.defineBlocks({ PY: sb.PY, valueToCode: sb.valueToCode }, sb.EspProfiles.PROFILES[id], '#16a34a');
    return sb;
}

for (const id of ['esp8266', 'esp01']) {
    test(`${id}: time.sleep(1) → ${id}_sleep зі значенням`, () => {
        const sb = setup(id);
        const xml = sb.pythonToBlocklyXml('time.sleep(1)\n');
        assert.ok(xml.includes(`<block type="${id}_sleep">`), xml);
        assert.ok(!xml.includes('py_method_call'), xml);
    });
    test(`${id}: time.sleep(delay * 2) зберігає вираз усередині блока`, () => {
        const sb = setup(id);
        const xml = sb.pythonToBlocklyXml('time.sleep(delay * 2)\n');
        assert.ok(xml.includes(`<block type="${id}_sleep">`) && xml.includes('name="SECONDS"'), xml);
    });
    test(`${id}: print(button.value()) → блок ${id}_pin_value_get`, () => {
        const sb = setup(id);
        const xml = sb.pythonToBlocklyXml('print(button.value())\n');
        assert.ok(xml.includes(`<block type="${id}_pin_value_get">`), xml);
    });
}

test('esp8266: machine.ADC(0).read() → esp8266_adc_read', () => {
    const sb = setup('esp8266');
    const xml = sb.pythonToBlocklyXml('x = machine.ADC(0).read()\n');
    assert.ok(xml.includes('<block type="esp8266_adc_read">'), xml);
});

test('інша плата активна — sleep не перехоплюється', () => {
    const sb = setup('esp8266');
    sb.UPY_CURRENT_MCU = () => 'esp01';
    const xml = sb.pythonToBlocklyXml('time.sleep(1)\n');
    assert.ok(!xml.includes('esp8266_sleep'), xml);
});
