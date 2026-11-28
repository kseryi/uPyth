// register_shape у Skulpt + орієнтація форм pacman / penguin / star (уперед = +Y, як у CPython turtle).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const TS = require(path.join(root, 'js/turtle-shapes.js'));

function vendorTurtleSource() {
    const code = fs.readFileSync(path.join(root, 'js/vendor/skulpt/skulpt-stdlib.js'), 'utf8');
    const m = new Function('window', 'Sk', code + '\n;return typeof Sk!=="undefined"?Sk:window.Sk;');
    const w = {}; const Sk = {};
    const res = m(w, Sk) || Sk;
    return (res.builtinFiles || w.Sk?.builtinFiles || Sk.builtinFiles).files['src/lib/turtle.js'];
}

test('patchTurtleSource відкриває register_shape/addshape і приймає полігон', () => {
    const src = vendorTurtleSource();
    assert.ok(typeof src === 'string' && src.length > 1000);
    const out = TS.patchTurtleSource(src);
    assert.ok(out && out !== src, 'патч не застосувався — Skulpt змінився?');
    assert.ok(out.includes('addModuleMethod(Screen,y,"$register_shape",getScreen)'));
    assert.ok(out.includes('co_varnames=["name","shape"]'));
    assert.strictEqual(TS.patchTurtleSource(out), out, 'повторний патч має бути ідемпотентним');
});

const bt = fs.readFileSync(path.join(root, 'src/core/blocks-turtle.js'), 'utf8');
function fn(name) {
    const m = bt.match(new RegExp('function ' + name + '\\(\\)[\\s\\S]*?\\n}\\n'));
    assert.ok(m, 'немає функції ' + name);
    return m[0];
}
const r1src = bt.match(/function r1\(n\)[^\n]*\n/)[0];
const make = n => new Function(r1src + fn(n) + '; return ' + n + '();')();

test('pacman: пащека дивиться уперед (+Y)', () => {
    const p = make('pacmanPolygon');
    assert.ok(!p.some(([x, y]) => Math.abs(x) < 1 && y > 3), 'на осі +Y не має бути точок — там пащека');
    assert.ok(p.some(([x, y]) => Math.abs(x) < 1 && y < -10), 'позаду має бути суцільне коло');
});
test('star: верхівка на осі +Y', () => {
    const p = make('starPolygon');
    assert.deepStrictEqual(p[0], [0, 16]);
    assert.strictEqual(p.length, 10);
});
test('penguin: симетричний силует, дзьоб на +Y', () => {
    const p = make('penguinPolygon');
    const top = p.reduce((a, b) => (b[1] > a[1] ? b : a));
    assert.deepStrictEqual(top, [0, 19]);
    for (const [x, y] of p) assert.ok(p.some(([x2, y2]) => Math.abs(x2 + x) < 1e-9 && y2 === y), `немає дзеркальної точки для ${x},${y}`);
});
