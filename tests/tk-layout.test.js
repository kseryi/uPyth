// Геометричні менеджери Tk: pack / grid / place (js/tk/tk-layout.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/tk/tk-layout.js');

const S = (rw, rh, o) => ({ rw, rh, o: o || {} });

test('pack: за замовчуванням top, центрування по горизонталі', () => {
    const r = L.packArrange([S(40, 20), S(60, 30)], 200, 100);
    assert.deepEqual(r[0], { x: 80, y: 0, w: 40, h: 20 });
    assert.deepEqual(r[1], { x: 70, y: 20, w: 60, h: 30 });
});
test('pack: anchor="center" не плутається з n/e (регрес)', () => {
    const r = L.packArrange([S(40, 20, { anchor: 'center', side: 'left' })], 200, 100);
    assert.deepEqual(r[0], { x: 0, y: 40, w: 40, h: 20 });
});
test('pack: fill x, padx/pady', () => {
    const r = L.packArrange([S(40, 20, { fill: 'x', padx: [5, 5], pady: [3, 3] })], 200, 100);
    assert.deepEqual(r[0], { x: 5, y: 3, w: 190, h: 20 });
});
test('pack: expand ділить вільне місце між слейвами', () => {
    const r = L.packArrange([S(40, 20, { side: 'left', expand: true, fill: 'both' }), S(40, 20, { side: 'left', expand: true, fill: 'both' })], 200, 100);
    assert.equal(r[0].w, 100); assert.equal(r[1].x, 100); assert.equal(r[1].w, 100); assert.equal(r[0].h, 100);
});
test('pack: side=bottom і right', () => {
    const r = L.packArrange([S(40, 20, { side: 'bottom' }), S(30, 10, { side: 'right' })], 200, 100);
    assert.equal(r[0].y, 80); assert.equal(r[1].x, 170);
});
test('pack: запитаний розмір — як у tkPack.c', () => {
    assert.deepEqual(L.packRequirements([S(40, 20), S(60, 30)]), { w: 60, h: 50 });
    assert.deepEqual(L.packRequirements([S(40, 20, { side: 'left' }), S(60, 30, { side: 'left' })]), { w: 100, h: 30 });
});
test('grid: комірки, колонки за максимумом, відступи', () => {
    const slaves = [S(30, 20, { row: 0, column: 0 }), S(50, 20, { row: 0, column: 1 }), S(30, 40, { row: 1, column: 0 })];
    assert.deepEqual(L.gridRequirements(slaves, {}), { w: 80, h: 60 });
    const r = L.gridArrange(slaves, {}, 80, 60);
    assert.deepEqual(r[1], { x: 30, y: 0, w: 50, h: 20 }); assert.equal(r[2].y, 20);
});
test('grid: sticky="nsew" розтягує, weight розподіляє залишок', () => {
    const slaves = [S(30, 20, { row: 0, column: 0, sticky: 'nsew' }), S(30, 20, { row: 0, column: 1, sticky: 'nsew' })];
    const r = L.gridArrange(slaves, { cols: { 0: { weight: 1 }, 1: { weight: 3 } }, rows: { 0: { weight: 1 } } }, 260, 100);
    assert.equal(r[0].w, 30 + 50); assert.equal(r[1].w, 30 + 150); assert.equal(r[0].h, 100);
});
test('grid: columnspan', () => {
    const slaves = [S(100, 20, { row: 0, column: 0, columnspan: 2, sticky: 'we' }), S(20, 20, { row: 1, column: 0 }), S(20, 20, { row: 1, column: 1 })];
    const r = L.gridArrange(slaves, {}, 100, 40);
    assert.equal(r[0].w, 100); assert.equal(r[2].x, 50 + 15);
});
test('grid: padx/pady збільшують комірку', () => {
    const slaves = [S(30, 20, { row: 0, column: 0, padx: [4, 4], pady: [4, 4] })];
    assert.deepEqual(L.gridRequirements(slaves, {}), { w: 38, h: 28 });
    assert.deepEqual(L.gridArrange(slaves, {}, 38, 28)[0], { x: 4, y: 4, w: 30, h: 20 });
});
test('place: x/y, relx/rely і anchor', () => {
    const r = L.placeArrange([S(40, 20, { x: 10, y: 5 }), S(40, 20, { relx: 0.5, rely: 0.5, anchor: 'center' })], 200, 100);
    assert.deepEqual(r[0], { x: 10, y: 5, w: 40, h: 20 }); assert.deepEqual(r[1], { x: 80, y: 40, w: 40, h: 20 });
});
