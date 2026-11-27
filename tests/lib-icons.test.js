// Кожна апаратна бібліотека (датчик/дисплей/модуль) має власну іконку, файл якої існує.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'js/extensions/pico-catalog.js'), 'utf8');
const HW = ['i2c', 'neopixel', 'ssd1306', 'st7789', 'ili9341', 'lcd1602', 'dht', 'ds18b20', 'bh1750', 'bmp280', 'mpu6050', 'hcsr04', 'servo', 'stepper', 'waveshareMD', 'pca9685', 'sdcard'];
test('кожна апаратна бібліотека має власну іконку', () => {
    const used = new Map();
    for (const id of HW) {
        const line = src.split('\n').find(l => l.includes(`{ id: '${id}'`));
        assert.ok(line, `немає рядка бібліотеки ${id}`);
        const m = line.match(/icon: '([^']+)'/);
        assert.ok(m, `бібліотека ${id} без icon`);
        assert.ok(fs.existsSync(path.join(root, m[1])), `немає файлу ${m[1]}`);
        assert.ok(!used.has(m[1]), `${id} і ${used.get(m[1])} мають однакову іконку`);
        used.set(m[1], id);
        const svg = fs.readFileSync(path.join(root, m[1]), 'utf8');
        assert.ok(!svg.includes('feDropShadow'), `${m[1]}: feDropShadow не підтримується старими переглядачами`);
    }
});
