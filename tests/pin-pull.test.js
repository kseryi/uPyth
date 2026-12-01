// Блок machine.Pin(пін, режим, підтяжка): PULL_UP / PULL_DOWN розпізнаються в коді і генеруються назад.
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
    test(`${id}: button = Pin(2, Pin.IN, Pin.PULL_UP) → блок з підтяжкою PULL_UP`, () => {
        const sb = setup(id);
        const xml = sb.pythonToBlocklyXml('from machine import Pin\nbutton = Pin(2, Pin.IN, Pin.PULL_UP)\n');
        assert.ok(xml.includes(`<block type="${id}_pin_setup">`), xml);
        assert.ok(xml.includes('<field name="MODE">IN</field>') && xml.includes('<field name="PULL">PULL_UP</field>'), xml);
    });
    test(`${id}: без підтяжки → PULL = NONE; код генерується без третього аргумента`, () => {
        const sb = setup(id);
        const xml = sb.pythonToBlocklyXml('led = Pin(2, Pin.OUT)\n');
        assert.ok(xml.includes('<field name="PULL">NONE</field>'), xml);
        const gen = sb.PY[`${id}_pin_setup`];
        const f = { VAR: 'led', PIN: '2', MODE: 'OUT', PULL: 'NONE' };
        assert.equal(gen({ getFieldValue: k => f[k] }), 'led = machine.Pin(2, machine.Pin.OUT)\n');
        f.MODE = 'IN'; f.PULL = 'PULL_DOWN';
        assert.equal(gen({ getFieldValue: k => f[k] }), 'led = machine.Pin(2, machine.Pin.IN, machine.Pin.PULL_DOWN)\n');
    });
}

test('Pico і ESP32: блок має поле PULL, генератор і розпізнавач підтримують PULL_UP/PULL_DOWN', () => {
    for (const f of ['js/extensions/pico.js', 'js/extensions/esp32.js']) {
        const src = read(f);
        assert.match(src, /name: ['"]PULL['"]/, f + ': немає поля PULL');
        assert.match(src, /PULL_UP\|PULL_DOWN/, f + ': розпізнавач не бачить PULL_UP/PULL_DOWN');
        assert.match(src, /getFieldValue\('PULL'\)/, f + ': генератор не читає PULL');
    }
});
