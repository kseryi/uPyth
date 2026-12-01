// Окрема бібліотека servo.py + класичні PWM-блоки: PWM-код світлодіода більше не стає «Servo».
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { read } = require('./helpers/sandbox.js');

test('servo.py є в збірці бібліотек і в каталозі як вбудована (bundled)', () => {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'libraries', 'servo.py')));
    assert.ok(/"servo",\s*"servo\.py"/.test(read('tools/build_pico_libraries.py')));
    assert.ok(read('js/extensions/pico_libraries.js').includes('class ContinuousServo'));
    const cat = read('js/extensions/pico-catalog.js');
    assert.ok(/id: 'servo'[^}]*filename: 'servo\.py'[^}]*bundled: true/.test(cat));
});

test('servo.py: ліцензія MIT і обидва класи', () => {
    const s = read('libraries/servo.py');
    assert.ok(/MIT/.test(s) && !/Apache/.test(s));
    assert.ok(/class Servo\b/.test(s) && /class ContinuousServo\b/.test(s));
});

test('старі розпізнавачі servo_attach / duty_u16(int(1638 …)) прибрані', () => {
    const s = read('js/extensions/pico-library-blocks.js');
    assert.ok(!/leaf\('servo_attach'/.test(s));
    assert.ok(!/leafWithValue\('servo_set_angle'/.test(s));
});

test('pwm-blocks.js підключено в index.htm й додано в панелі Pico, ESP32 та ESP8266/ESP-01', () => {
    assert.ok(read('index.htm').includes('js/extensions/pwm-blocks.js'));
    for (const f of ['pico.js', 'esp32.js', 'esp-profiles.js']) assert.ok(read('js/extensions/' + f).includes('PwmBlocks.blocksXml()'), f);
});

test('локалі: ключі servo/pwm є в uk та en', () => {
    for (const k of ['blk_servo_create', 'blk_servo_angle', 'blk_cservo_speed', 'blkcat_servo', 'blk_pwm_create', 'blk_pwm_duty_u16', 'blk_pwm_deinit']) {
        assert.ok(read('js/locales/uk.js').includes(k + ':') && read('js/locales/en.js').includes(k + ':'), k);
    }
});
