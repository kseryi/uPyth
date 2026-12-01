// =====================================================================
// tests/parser-blocks.test.js
// =====================================================================
// Регресійні тести для повного парсера "Python-код → Blockly XML"
// (src/core/workspace.js: tokenizeLines + pythonToBlocklyXml).
//
// Фіксують три класи багів, знайдених в аналізі:
//   1. Зайві пробіли (на початку коду, у тілі циклу, перед рядком
//      після циклу) ламали структуру або мовчки губили код.
//   2. Рядки з \ (line continuation) і "from x import *" склеювались
//      з наступним рядком або ставали сирим блоком.
//   3. Цикли for з range(n) / range(a, b) не розпізнавались як блок
//      controls_for (йшли в raw_python_block).
// =====================================================================

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadParser } = require('./helpers/load-parser');

const { pythonToBlocklyXml, tokenizeLines } = loadParser();

function blockTypes(xml) {
    return [...xml.matchAll(/<block type="([^"]+)"/g)].map((m) => m[1]);
}

// Структура рядків після токенізації: [[indent, text], ...]
// JSON-нормалізація: масиви з vm-контексту мають інший прототип Array,
// тому deepEqual порівнюватиме їх як "різні realm" — переводимо в звичайні.
function structure(code) {
    return JSON.parse(JSON.stringify(tokenizeLines(code).map((l) => [l.indent, l.text])));
}

// ---------- 1. Відступи ----------

test('зайвий пробіл на початку коду не викидає весь код', () => {
    const types = blockTypes(pythonToBlocklyXml(' x = 1\nprint(x)\nprint("done")'));
    assert.deepEqual(types, ['variables_set', 'math_number', 'py_call', 'variables_get', 'py_call', 'text_literal']);
});

test('зайвий пробіл у тілі циклу не губить решту тіла і програми', () => {
    const code = 'i = 0\nwhile i < 3:\n    print(i)\n     i = i + 1\nprint("done")';
    assert.deepEqual(structure(code), [
        [0, 'i = 0'],
        [0, 'while i < 3:'],
        [1, 'print(i)'],
        [1, 'i = i + 1'],
        [0, 'print("done")'],
    ]);
    const types = blockTypes(pythonToBlocklyXml(code));
    assert.ok(types.includes('py_call') && types.includes('text_literal'), 'print("done") має бути в результаті');
});

test('рядок з зайвим пробілом після циклу не стає частиною тіла циклу', () => {
    const code = 'i = 0\nwhile i < 3:\n    print(i)\n    i = i + 1\n  print("done")';
    const lines = tokenizeLines(code);
    assert.equal(lines[lines.length - 1].indent, 0);
    assert.equal(lines[lines.length - 1].text, 'print("done")');
});

test('коректна вкладеність (4 пробіли) не змінюється', () => {
    assert.deepEqual(structure('for i in range(3):\n    if i > 0:\n        print(i)\nprint("end")'), [
        [0, 'for i in range(3):'],
        [1, 'if i > 0:'],
        [2, 'print(i)'],
        [0, 'print("end")'],
    ]);
});

test('жоден рядок коду не губиться (кількість блоків = кількість операторів)', () => {
    const code = 'a = 1\nb = 2\nc = 3\nprint(a)\nprint(b)\nprint(c)';
    const types = blockTypes(pythonToBlocklyXml(code));
    assert.equal(types.filter((t) => t === 'variables_set').length, 3);
    assert.equal(types.filter((t) => t === 'py_call').length, 3);
});

// ---------- 2. Переноси рядків ----------

test('рядок з \\ склеюється з наступним', () => {
    assert.deepEqual(structure('x = 1 + \\\n    2\nprint(x)'), [
        [0, 'x = 1 + 2'],
        [0, 'print(x)'],
    ]);
});

test('"from math import *" не склеюється з наступним рядком', () => {
    assert.deepEqual(structure('from math import *\nprint(1)'), [
        [0, 'from math import *'],
        [0, 'print(1)'],
    ]);
});

// ---------- 3. Цикли for / range ----------

function forBlockOf(code) {
    const xml = pythonToBlocklyXml(code);
    return { xml, types: blockTypes(xml) };
}

test('for i in range(n): розпізнається як controls_for', () => {
    const { types } = forBlockOf('for i in range(5):\n    print(i)');
    assert.equal(types[0], 'controls_for');
});

test('for i in range(a, b): розпізнається як controls_for', () => {
    const { types } = forBlockOf('for i in range(1, 6):\n    print(i)');
    assert.equal(types[0], 'controls_for');
});

test('for i in range(a, b, c): розпізнається як controls_for', () => {
    const { types } = forBlockOf('for i in range(0, 10, 2):\n    print(i)');
    assert.equal(types[0], 'controls_for');
});

test('for _ in range(N): лишається блоком «повторити N разів»', () => {
    const { types } = forBlockOf('for _ in range(3):\n    print(1)');
    assert.equal(types[0], 'controls_repeat_ext');
});

test('range(5) дає TO = 4 (інклюзивна межа блоку)', () => {
    const { xml } = forBlockOf('for i in range(5):\n    print(i)');
    assert.match(xml, /<value name="TO"><block type="math_number"><field name="NUM">4<\/field>/);
});

// ---------- 4. Пробіл між range та дужкою (автовиправлення) ----------

test('for i in range (5): → пробіл прибрано, розпізнається як controls_for', () => {
    assert.deepEqual(structure('for i in range (5):\n    print(i)'), [
        [0, 'for i in range(5):'],
        [1, 'print(i)'],
    ]);
    assert.equal(blockTypes(pythonToBlocklyXml('for i in range (5):\n    print(i)'))[0], 'controls_for');
});

test('кілька пробілів і кілька аргументів: range  (1 ,  6)', () => {
    assert.deepEqual(structure('for i in range  (1 ,  6):\n    print(i)')[0], [0, 'for i in range(1 , 6):']);
});

test('пробіл у рядковому літералі не чіпається', () => {
    assert.deepEqual(structure('print("range (5)")')[0], [0, 'print("range (5)")']);
});

test('ім\'я, що закінчується на range, не змінюється', () => {
    assert.deepEqual(structure('myrange (3)')[0], [0, 'myrange (3)']);
});

// ---------- 5. Складене присвоєння (автовиправлення) ----------

test('k+=1 → k = k + 1 → math_change', () => {
    assert.deepEqual(structure('k+=1')[0], [0, 'k = k + 1']);
    assert.equal(blockTypes(pythonToBlocklyXml('k+=1'))[0], 'math_change');
});

test('k += 1 (уже з пробілами) теж розпізнається як math_change', () => {
    assert.equal(blockTypes(pythonToBlocklyXml('k += 1'))[0], 'math_change');
});

test('складний правий вираз береться в дужки: k*=n+1 → k = k * (n+1)', () => {
    assert.deepEqual(structure('k*=n+1')[0], [0, 'k = k * (n+1)']);
});

test('інші оператори: k-=2 → variables_set з math_arithmetic', () => {
    assert.deepEqual(structure('k-=2')[0], [0, 'k = k - 2']);
    assert.equal(blockTypes(pythonToBlocklyXml('k-=2'))[0], 'variables_set');
});

test('порівняння == / <= / >= / != не змінюються', () => {
    assert.deepEqual(structure('if a==1:')[0], [0, 'if a==1:']);
    assert.deepEqual(structure('x<=2')[0], [0, 'x<=2']);
});

test('присвоєння за індексом a[0] += 1 не розгортається', () => {
    assert.deepEqual(structure('a[0] += 1')[0], [0, 'a[0] += 1']);
});
