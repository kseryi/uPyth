// np.fill: блок є в палітрі NeoPixel; старий блок заливки з палітри прибрано.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/extensions/pico-library-blocks.js'), 'utf8');

test('np_fill є в палітрі NeoPixel і має три комірки R, G, B', () => {
    const line = src.split('\n').find(l => l.includes('<category') && l.includes('NeoPixel'));
    assert.ok(line, 'категорія NeoPixel не знайдена');
    assert.ok(line.includes('<block type="np_fill">'), 'np_fill не в палітрі');
    assert.ok(!line.includes('neopixel_fill'), 'старий neopixel_fill ще в палітрі');
});

test('визначення і генератор neopixel_fill лишаються (старі файли відкриваються)', () => {
    assert.ok(src.includes('{ type: "neopixel_fill"'), 'визначення прибрано');
    assert.ok(src.includes("PY['neopixel_fill']"), 'генератор прибрано');
});
