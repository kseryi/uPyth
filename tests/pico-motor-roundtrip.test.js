// =====================================================================
// tests/pico-motor-roundtrip.test.js — двосторонній парсинг блоків мотора.
// =====================================================================
// Код -> XML (розпізнавачі розширення) -> блоки в справжньому Blockly -> код.
// Очікуємо той самий текст, що був на вході.
// Потребує jsdom (devDependency).
// =====================================================================
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createSandbox } = require('./helpers/sandbox.js');

const ROOT = path.join(__dirname, '..');

function setup() {
    return createSandbox({ extensions: ['js/extensions/pico-motor.js'], enabled: {}, locale: true, registerAs: 'pico_motor' });
}

const PROGRAM = [
    'import waveshareMD',
    "md = waveshareMD.MotorDriver(machine.I2C(0, scl=machine.Pin(21), sda=machine.Pin(20)))",
    "md.motor('A', 50)",
    "md.motor('B', -30)",
    "md.stop('C')",
    'md.stop_all()',
    '',
].join('\n');

test('код мотора -> блоки -> код дає той самий текст (двосторонній парсинг)', () => {
    const { w, sb } = setup();
    const xml = sb.pythonToBlocklyXml(PROGRAM);
    // Порівнюємо лише блоки ланцюжка (числа в полях швидкості — вкладені math_number)
    const types = [...xml.matchAll(/<block type="([^"]+)"/g)].map(m => m[1]).filter(t => t !== 'math_number');
    assert.deepEqual(types, ['import_waveshare_md', 'motor_init', 'motor_set', 'motor_set', 'motor_stop', 'motor_stop_all'], xml);

    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let code = '';
    for (const b of ws.getTopBlocks(true)) code += sb.chainToCode(b);
    assert.equal(code, PROGRAM);
});

test('блоки мотора визначені в Blockly після реєстрації розширення', () => {
    const { w } = setup();
    for (const type of ['import_waveshare_md', 'motor_init', 'motor_set', 'motor_stop', 'motor_stop_all']) {
        assert.ok(w.Blockly.Blocks[type], type);
    }
});

test('від\'ємна швидкість і межі (-100, 100) зберігаються при поверненні', () => {
    const { w, sb } = setup();
    const code = "md = waveshareMD.MotorDriver(machine.I2C(0, scl=machine.Pin(21), sda=machine.Pin(20)))\nmd.motor('D', -100)\nmd.motor('A', 100)\n";
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(sb.pythonToBlocklyXml(code)), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    assert.equal(out, code);
});

test('інший номер I2C у коді не розпізнається як блок драйвера (лишається сирим)', () => {
    const { sb } = setup();
    const xml = sb.pythonToBlocklyXml("md = waveshareMD.MotorDriver(machine.I2C(1, scl=machine.Pin(21), sda=machine.Pin(20)))");
    assert.ok(!xml.includes('type="motor_init"'), xml);
});
