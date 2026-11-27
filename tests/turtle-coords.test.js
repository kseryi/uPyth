// Розпізнавання координатних команд черепашки в коді (workspace.js) і канонічні назви.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadParser } = require('./helpers/load-parser');

const { pythonToBlocklyXml, parseExpr } = loadParser();

function types(xml) {
    return [...xml.matchAll(/<block type="([^"]+)"/g)].map(m => m[1]);
}

// position() і pos() — одна команда: обидві дають блок t_pos (канонічна назва pos)
test('pos() і position() в виразі дають один і той самий блок t_pos', () => {
    assert.equal(types(parseExpr('t.pos()'))[0], 't_pos');
    assert.equal(types(parseExpr('t.position()'))[0], 't_pos');
});

test('x і y у виразі: xcor() і ycor()', () => {
    assert.equal(types(parseExpr('t.xcor()'))[0], 't_xcor');
    assert.equal(types(parseExpr('t.ycor()'))[0], 't_ycor');
});

test('значення координат вставляються в арифметику', () => {
    const xml = pythonToBlocklyXml('x = t.xcor() + 10');
    assert.ok(types(xml).includes('t_xcor'), xml);
});

test('position() всередині print розпізнається як t_pos', () => {
    const xml = pythonToBlocklyXml('print(t.position())');
    assert.ok(types(xml).includes('t_pos'), xml);
});

test('goto, setpos і setposition розпізнаються як один блок t_goto', () => {
    for (const code of ['t.goto(10, 20)', 't.setpos(10, 20)', 't.setposition(10, 20)']) {
        const xml = pythonToBlocklyXml(code);
        assert.equal(types(xml)[0], 't_goto', code);
        assert.match(xml, /<value name="X">/);
        assert.match(xml, /<value name="Y">/);
    }
});

test('setx, sety і home — окремі блоки', () => {
    assert.equal(types(pythonToBlocklyXml('t.setx(5)'))[0], 't_setx');
    assert.equal(types(pythonToBlocklyXml('t.sety(-5)'))[0], 't_sety');
    assert.equal(types(pythonToBlocklyXml('t.home()'))[0], 't_home');
});

test('goto з виразами в аргументах: X і Y розбираються окремо', () => {
    const xml = pythonToBlocklyXml('t.goto(a + 1, b * 2)');
    assert.equal(types(xml)[0], 't_goto');
    assert.ok(types(xml).includes('math_arithmetic'));
});

test('ім\'я черепашки інше, ніж t, теж розпізнається', () => {
    assert.equal(types(parseExpr('my_turtle.position()'))[0], 't_pos');
});

// Блок goto має бути в один рядок: X і Y у одному рядку (inputsInline), без переносу Y
test('блок t_goto оголошено з inputsInline: true (один рядок)', () => {
    const fs = require('fs');
    const path = require('path');
    const src = fs.readFileSync(path.join(__dirname, '..', 'src/core/blocks-turtle.js'), 'utf8');
    const m = src.match(/\{ type: "t_goto"[^\n]*\}/);
    assert.ok(m, 't_goto не знайдено');
    assert.match(m[0], /inputsInline:\s*true/);
});
