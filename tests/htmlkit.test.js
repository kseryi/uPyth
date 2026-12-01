// Набори елементів конструктора веб-сторінок (js/htmlkit/elements.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const HK = require(path.join(__dirname, '..', 'js/htmlkit/elements.js'));

// Перевіряє, що кожен відкривний тег має закриття (для тегів, які не порожні)
function balanced(html) {
    const tags = ['div', 'span', 'label', 'table', 'tr', 'td', 'th', 'button', 'fieldset', 'legend', 'p', 'h2', 'h3', 'h4', 'main', 'body', 'html', 'head', 'style', 'script'];
    for (const t of tags) {
        const open = (html.match(new RegExp('<' + t + '[\\s>]', 'g')) || []).length;
        const close = (html.match(new RegExp('</' + t + '>', 'g')) || []).length;
        assert.equal(open, close, 'незбалансований тег <' + t + '>');
    }
}

test('кожен тип елемента генерує збалансований HTML', () => {
    const nodes = HK.TYPE_NAMES.map(type => ({ type, label: 'x' }));
    balanced(HK.buildDocument(nodes));
});

test('сторінка: HTML + JS в документі, CSS — окремий файл style.css (посилання в head)', () => {
    const d = HK.buildDocument([{ type: 'button', label: 'Go' }]);
    assert.ok(d.startsWith('<!doctype html>'));
    assert.ok(d.includes('<link rel="stylesheet" href="style.css">'), 'немає посилання на style.css');
    assert.ok(d.includes('<script>'));
    assert.ok(!d.includes('<style>'), 'CSS має бути окремим файлом');
    assert.ok(!/<script[^>]+src=/.test(d), 'зовнішній JS');
});

test('style.css: містить стилі всіх елементів, фони сторінок і мобільні правила', () => {
    const css = HK.buildStyleCss('');
    assert.ok(css.includes('.hk-btn{'));
    assert.ok(css.includes('body[data-page="white"]'));
    assert.ok(css.includes('@media (max-width:640px)'));
});

test('підписи екрануються (захист від вставки HTML)', () => {
    const d = HK.buildDocument([{ type: 'text', label: '<script>alert(1)</script>' }]);
    assert.ok(!d.includes('<script>alert(1)'), 'не екрановано');
    assert.ok(d.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
});

test('ідентифікатори елементів унікальні', () => {
    const d = HK.buildDocument([{ type: 'button' }, { type: 'button' }, { type: 'switch' }]);
    const ids = [...d.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length);
});

test('таблиця: елементи розміщуються в комірках', () => {
    const d = HK.buildDocument([{ type: 'table', rows: 1, cols: 2, cells: [[[{ type: 'button', label: 'A' }], [{ type: 'value', label: 'T', value: '20' }]]] }]);
    assert.ok(/<td><button class="hk-btn"[^>]*>A<\/button><\/td>/.test(d));
    assert.ok(/<td><div class="hk-value"[^>]*>/.test(d));
    balanced(d);
});

test('позиція для перетягування: відсотки від полотна (адаптивна сторінка)', () => {
    const d = HK.buildDocument([{ type: 'button', label: 'Go', pos: { x: 40, y: 120 } }]);
    assert.ok(d.includes('data-x="5"') && d.includes('data-y="20"'), 'немає позиції в HTML');
    assert.ok(HK.buildStyleCss('', [{ type: 'button', label: 'Go', pos: { x: 40, y: 120 } }]).includes('left:5%;top:20%'), 'немає позиції в CSS');
});

test('показник датчика: значення і одиниці видно, джерело збережено для прив\'язки', () => {
    const d = HK.buildDocument([{ type: 'value', label: 'Temperature', value: '23.5', unit: '°C', source: 'bmp280.temperature' }]);
    assert.ok(d.includes('23.5'));
    assert.ok(d.includes('°C'));
    assert.ok(d.includes('data-source="bmp280.temperature"'));
});

test('радіо: перша опція обрана, група спільна', () => {
    const d = HK.buildDocument([{ type: 'radio', group: 'mode', options: ['A', 'B'] }]);
    assert.equal((d.match(/name="mode"/g) || []).length, 2);
    assert.ok(/value="A" checked/.test(d));
});

test('невідомий тип викликає зрозумілу помилку', () => {
    assert.throws(() => HK.buildDocument([{ type: 'nope' }]), /Unknown element type: nope/);
});
