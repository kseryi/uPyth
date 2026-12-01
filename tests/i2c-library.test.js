// Бібліотека I2C: каталог, залежності OLED і LCD, категорія блоків, SoftI2C у мутаторі from machine import, переклади.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('каталог: I2C — окрема бібліотека в категорії «Шина», вбудована (без файлу)', () => {
    const cat = read('js/extensions/pico-catalog.js');
    assert.match(cat, /category: 'bus'[\s\S]*?id: 'i2c'[^}]*builtin: true/, 'немає бібліотеки I2C');
});

test('OLED (ssd1306) і LCD (lcd1602) вимагають I2C — вибір дисплея вмикає шину', () => {
    const cat = read('js/extensions/pico-catalog.js');
    assert.match(cat, /id: 'ssd1306', name: 'ssd1306', requires: \['i2c'\]/, 'OLED не вимагає I2C');
    assert.match(cat, /requires: \['lcd_api', 'i2c'\]/, 'LCD не вимагає I2C');
});

test('pico.js реєструє категорію блоків I2C з командами шини', () => {
    const p = read('js/extensions/pico.js');
    assert.ok(p.includes("LIB_MODULES['i2c']"), 'немає категорії I2C');
    assert.ok(p.includes('scan</field>'), 'немає scan');
    assert.ok(p.includes('py_i2c'), 'немає блока шини');
});

test('from machine import: SoftI2C є в переліку мутатора', () => {
    const m = read('js/extensions/machine-import.js');
    assert.match(m, /const NAMES = \[[^\]]*'I2C', 'SoftI2C'\];/, 'SoftI2C відсутній у NAMES');
});

test('переклади категорії I2C є в uk і en', () => {
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        assert.ok(new RegExp('^\\s{4}cat_bus:', 'm').test(src), lang + ': cat_bus');
        assert.ok(new RegExp('^\\s{4}lib_desc_i2c:', 'm').test(src), lang + ': lib_desc_i2c');
    }
});
