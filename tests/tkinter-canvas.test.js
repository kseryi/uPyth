// Canvas: API малювання, пошук, теги, події об'єктів
const test = require('node:test');
const assert = require('node:assert/strict');
const { run } = require('./helpers/tk-run.js');

async function go(body, tail) {
    const code = 'import tkinter as tk\nroot = tk.Tk()\ncv = tk.Canvas(root, width=300, height=200, bg="white")\ncv.pack()\n' + body + '\nroot.mainloop()\n';
    const c = await run(code);
    await c.ready();
    c.lines = c.out.join('').split('\n').filter(Boolean);
    if (tail) await tail(c);
    return c;
}
const items = c => c.byKind('canvas')[0].cv;
const fire = (c, it, type, init) => it.el.dispatchEvent(new c.w.MouseEvent(type, Object.assign({ bubbles: true, clientX: 10, clientY: 10 }, init || {})));

test('canvas: ідентифікатори, тип, координати, опції', async () => {
    const c = await go(`
a = cv.create_line(0, 0, 100, 100, fill="red", width=3)
b = cv.create_rectangle(10, 10, 50, 40, fill="blue", outline="black")
d = cv.create_oval(60, 60, 90, 90, fill="green")
t = cv.create_text(150, 100, text="Привіт", font=("Arial", 14), fill="navy")
print(a, b, d, t)
print(cv.type(a), cv.type(b), cv.type(d), cv.type(t))
print(cv.coords(b))
cv.coords(b, 20, 20, 60, 50)
print(cv.coords(b))
print(cv.itemcget(a, "fill"), cv.itemcget(a, "width"), cv.itemcget(t, "text"))
cv.itemconfig(b, fill="yellow")
print(cv.itemcget(b, "fill"))
print(cv.find_all())
`);
    try {
        assert.deepEqual(c.lines, ['1 2 3 4', 'line rectangle oval text', '[10.0, 10.0, 50.0, 40.0]', '[20.0, 20.0, 60.0, 50.0]', 'red 3 Привіт', 'yellow', '(1, 2, 3, 4)']);
        assert.equal(items(c).svg.querySelectorAll('.tk-item').length, 4);
        assert.equal(items(c).svg.querySelector('rect').getAttribute('fill'), 'yellow');
    } finally { await c.end(); }
});

test('canvas: move, delete, теги, bbox, find_*', async () => {
    const c = await go(`
r = cv.create_rectangle(10, 10, 50, 40, fill="red", tags="box")
o = cv.create_oval(100, 100, 140, 140, tags=("ball", "round"))
cv.move("box", 5, 5)
print(cv.coords(r), cv.bbox(r))
print(cv.gettags(o), cv.find_withtag("round"), cv.find_withtag("ball&&round"), cv.find_withtag("!ball"))
cv.addtag_withtag("big", "all")
print(cv.gettags(r))
print(cv.find_overlapping(0, 0, 20, 20), cv.find_overlapping(200, 200, 250, 250))
print(cv.find_closest(105, 105), cv.find_closest(0, 0))
cv.dtag(r, "big")
print(cv.gettags(r))
cv.delete("ball")
print(cv.find_all())
cv.delete("all")
print(cv.find_all())
`);
    try {
        assert.deepEqual(c.lines, ["[15.0, 15.0, 55.0, 45.0] (14, 14, 56, 46)", "('ball', 'round') (2,) (2,) (1,)", "('box', 'big')", '(1,) ()', '(2,) (1,)', "('box',)", '(1,)', '()']);
    } finally { await c.end(); }
});

test('canvas: підняти/опустити, стрілки, дуга, полігон', async () => {
    const c = await go(`
a = cv.create_rectangle(0, 0, 10, 10, tags="a")
b = cv.create_rectangle(0, 0, 10, 10, tags="b")
cv.tag_raise("a")
print(cv.find_above("a"), cv.find_below("b"))
cv.tag_lower("a")
print(cv.find_below("b"))
l = cv.create_line(10, 10, 100, 10, arrow=tk.LAST, dash=(4, 2), smooth=True)
ar = cv.create_arc(10, 10, 100, 100, start=0, extent=90, style=tk.ARC)
p = cv.create_polygon(10, 10, 50, 10, 30, 40, fill="orange")
print(cv.type(ar), cv.type(p))
`);
    try {
        assert.equal(c.lines[0], '() ()');
        assert.equal(c.lines[1], '(1,)');
        const svg = items(c).svg;
        assert.ok(svg.querySelector('.tk-item-line polygon'), 'стрілка');
        assert.ok(svg.querySelector('.tk-item-arc path'));
        assert.equal(svg.querySelector('.tk-item-polygon polygon').getAttribute('fill'), 'orange');
    } finally { await c.end(); }
});

test('canvas: tag_bind, bind на полотні та анімація через after', async () => {
    const c = await go(`
r = cv.create_rectangle(10, 10, 100, 100, fill="red", tags="hit")
def on_item(e):
    print("item", e.x, e.y)
def on_cv(e):
    print("canvas", e.x, e.y)
cv.tag_bind("hit", "<Button-1>", on_item)
cv.bind("<Button-1>", on_cv)
x = [0]
def tick():
    x[0] += 1
    cv.move(r, 1, 0)
    if x[0] < 5:
        root.after(10, tick)
root.after(10, tick)
`, async c2 => {
        const it = items(c2).items[0];
        fire(c2, it, 'mousedown');
        await c2.tick(120);
    });
    try {
        const o = c.out.join('');
        assert.match(o, /item \d+ \d+/);
        assert.match(o, /canvas \d+ \d+/);
        assert.deepEqual(Array.from(items(c).items[0].coords), [15, 10, 105, 100]);
    } finally { await c.end(); }
});

test('canvas: помилки як у Tk (колір, опція, координати)', async () => {
    const c = await go(`
def t(f):
    try:
        f()
    except tk.TclError as e:
        print("ERR", e)
t(lambda: cv.create_rectangle(0, 0, 10, 10, fill="nocolor"))
t(lambda: cv.create_rectangle(0, 0, 10, fillx="red"))
t(lambda: cv.create_line(0, 0, 10))
t(lambda: cv.create_oval(0, 0, 10, 10, bogus=1))
t(lambda: cv.itemcget(99, "fill"))
`);
    try {
        assert.match(c.lines[0], /ERR unknown color name "nocolor"/);
        assert.match(c.lines[1], /ERR wrong # coordinates: expected 4, got 3|ERR unknown option "-fillx"/);
        assert.match(c.lines[2], /ERR wrong # coordinates: expected at least 4 and an even number, got 3/);
        assert.match(c.lines[3], /ERR unknown option "-bogus"/);
        assert.match(c.lines[4], /ERR item "99" doesn't exist/);
    } finally { await c.end(); }
});

test('canvas: текст — anchor і bbox', async () => {
    const c = await go(`
a = cv.create_text(100, 50, text="Hello", font=("Courier", 10))
b = cv.create_text(100, 50, text="Hello", font=("Courier", 10), anchor="nw")
x1, y1, x2, y2 = cv.bbox(a)
u1, v1, u2, v2 = cv.bbox(b)
print((x1 + x2) // 2, (y1 + y2) // 2, u1, v1)
`);
    try { assert.deepEqual(c.lines, ['100 50 100 50']); } finally { await c.end(); }
});
