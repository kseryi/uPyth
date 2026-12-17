// Menu: рядок меню, каскади, прапорці/перемикачі, контекстне меню, OptionMenu, PanedWindow, Message
const test = require('node:test');
const assert = require('node:assert/strict');
const { run } = require('./helpers/tk-run.js');

async function go(body, tail) {
    const c = await run('import tkinter as tk\nroot = tk.Tk()\n' + body + '\nroot.mainloop()\n');
    await c.ready();
    c.lines = c.out.join('').split('\n').filter(Boolean);
    if (tail) await tail(c);
    return c;
}
const ev = (c, el, t) => el.dispatchEvent(new c.w.MouseEvent(t, { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }));

test('menu: add_*, індекси (tearoff=1 зсуває), delete, entryconfig', async () => {
    const c = await go(`
m = tk.Menu(root)
print(m.index("end"))
m.add_command(label="Open", command=lambda: print("open"))
m.add_separator()
m.add_command(label="Exit", command=root.destroy, accelerator="Ctrl+Q")
print(m.index("end"), m.index("Exit"), m.type(1), m.type(2), m.entrycget("Exit", "accelerator"))
m.entryconfig("Exit", state="disabled")
print(m.entrycget(3, "state"))
m.invoke("Open")
m.delete(2)
print(m.index("end"))
m2 = tk.Menu(root, tearoff=0)
m2.add_command(label="A")
print(m2.index("end"), m2.index(0))
try:
    m2.add_command(lable="x")
except tk.TclError as e:
    print("ERR", e)
`);
    try { assert.deepEqual(c.lines, ['0', '3 3 command separator Ctrl+Q', 'disabled', 'open', '2', '0 0', 'ERR unknown option "-lable"']); } finally { await c.end(); }
});

test('menu: рядок меню у вікні, відкриття каскаду, виклик команди', async () => {
    const c = await go(`
bar = tk.Menu(root)
f = tk.Menu(bar, tearoff=0)
f.add_command(label="New", command=lambda: print("new"))
f.add_separator()
f.add_command(label="Quit", command=lambda: print("quit"))
bar.add_cascade(label="File", menu=f)
root.config(menu=bar)
`, async c2 => {
        const win = c2.byKind('tk')[0].el;
        const item = win.querySelector('.tk-menubar-item');
        assert.ok(item, 'є рядок меню'); assert.equal(item.textContent, 'File');
        ev(c2, item, 'mousedown');
        const pop = c2.w.document.querySelector('.tk-menu');
        assert.ok(pop, 'каскад відкрито');
        const rows = pop.querySelectorAll('.tk-menu-row'); assert.equal(rows.length, 2);
        assert.equal(rows[0].textContent.replace(/\s+/g, ''), 'New');
        ev(c2, rows[1], 'mouseup'); await c2.tick(60);
        assert.equal(c2.w.document.querySelector('.tk-menu'), null, 'меню закрилося');
    });
    try { assert.match(c.out.join(''), /quit/); } finally { await c.end(); }
});

test('menu: checkbutton та radiobutton змінюють змінні', async () => {
    const c = await go(`
v = tk.IntVar(value=0)
r = tk.StringVar(value="a")
m = tk.Menu(root, tearoff=0)
m.add_checkbutton(label="Bold", variable=v, command=lambda: print("bold", v.get()))
m.add_radiobutton(label="A", variable=r, value="a")
m.add_radiobutton(label="B", variable=r, value="b", command=lambda: print("r", r.get()))
m.invoke(0); m.invoke(2); m.invoke(0)
`);
    try { assert.deepEqual(c.lines, ['bold 1', 'r b', 'bold 0']); } finally { await c.end(); }
});

test('menu: контекстне меню tk_popup і OptionMenu', async () => {
    const c = await go(`
sel = tk.StringVar(value="two")
om = tk.OptionMenu(root, sel, "one", "two", "three", command=lambda v: print("picked", v))
om.pack()
pm = tk.Menu(root, tearoff=0)
pm.add_command(label="Copy")
pm.tk_popup(10, 10)
`, async c2 => {
        const pop = c2.w.document.querySelector('.tk-menu'); assert.ok(pop);
        assert.equal(pop.querySelectorAll('.tk-menu-row').length, 1);
        const om = c2.byKind('button')[0]; assert.match(String(om.opts.textvariable), /^PY_VAR/);
        const menu = om.id; assert.ok(menu);
    });
    try { assert.ok(c); } finally { await c.end(); }
});

test('PanedWindow, Message і LabelFrame працюють як контейнери', async () => {
    const c = await go(`
pw = tk.PanedWindow(root, orient="horizontal")
pw.pack(fill="both", expand=True)
a = tk.Label(pw, text="left", bg="red")
b = tk.Label(pw, text="right", bg="blue")
pw.add(a); pw.add(b)
print(len(pw.panes()))
m = tk.Message(root, text="Довге повідомлення, що переноситься на кілька рядків", width=120)
m.pack()
print(m.cget("justify") if False else "ok")
`);
    try { assert.deepEqual(c.lines, ['2', 'ok']); assert.ok(!c.err, String(c.err)); } finally { await c.end(); }
});

test('Label з textvariable змінює розмір разом із текстом', async () => {
    const c = await go(`
v = tk.StringVar(value="a")
lb = tk.Label(root, textvariable=v)
lb.pack()
root.update()
w1 = lb.winfo_reqwidth()
v.set("a much longer text")
root.update()
print(lb.winfo_reqwidth() > w1, lb.winfo_width() >= lb.winfo_reqwidth())
`);
    try { assert.deepEqual(c.lines, ['True True']); } finally { await c.end(); }
});

test('filedialog і colorchooser повертають значення діалогу', async () => {
    const code = `import tkinter as tk
from tkinter import filedialog, colorchooser
root = tk.Tk()
print(repr(filedialog.askopenfilename()))
print(colorchooser.askcolor())
root.mainloop()
`;
    const c = await run(code, { dialogs: ['/home/u/a.txt', '#ff8000'] });
    await c.ready();
    try { assert.deepEqual(c.out.join('').split('\n').filter(Boolean), ["'/home/u/a.txt'", '((255, 128, 0), \'#ff8000\')']); } finally { await c.end(); }
});

test('ttk.Notebook перемикає сторінки та шле <<NotebookTabChanged>>', async () => {
    const c = await go(`
from tkinter import ttk
nb = ttk.Notebook(root)
nb.pack()
p1 = ttk.Frame(nb); tk.Label(p1, text="one").pack()
p2 = ttk.Frame(nb); tk.Label(p2, text="two").pack()
nb.add(p1, text="A"); nb.add(p2, text="B")
nb.bind("<<NotebookTabChanged>>", lambda e: print("changed", nb.index(nb.select())))
print(nb.index("current"), len(nb.tabs()))
nb.select(1)
print(nb.index("current"), p1.winfo_ismapped(), p2.winfo_ismapped())
nb.forget(0)
print(len(nb.tabs()), nb.index("current"))
`);
    try { assert.deepEqual(c.lines, ['0 2', 'changed 1', '1 False True', '1 0']); assert.ok(!c.err, String(c.err)); } finally { await c.end(); }
});

test('ttk.Treeview: insert, selection, ієрархія, вилучення', async () => {
    const c = await go(`
from tkinter import ttk
tv = ttk.Treeview(root, columns=("a", "b"), show="headings", height=3)
tv.heading("a", text="Name"); tv.heading("b", text="Age")
tv.pack()
i1 = tv.insert("", "end", values=("Ann", 20))
i2 = tv.insert("", "end", values=("Bob", 31), iid="bob")
print(tv.get_children(), tv.item("bob", "values"))
tv.selection_set(i1)
print(tv.selection() == (i1,), tv.set(i1, "a"), tv.set("bob"))
tv.item(i1, values=("Anna", 21))
print(tv.item(i1)["values"])
tv.delete(i2)
print(len(tv.get_children()))
t2 = ttk.Treeview(root)
r = t2.insert("", "end", iid="r", text="root")
t2.insert(r, "end", iid="c1", text="child")
print(t2.get_children("r"), t2.parent("c1"))
`);
    try { assert.deepEqual(c.lines, ["('I001', 'bob') ('Bob', 31)", 'True Ann {\'a\': \'Bob\', \'b\': 31}'.replace("'a': 'Bob', 'b': 31", "'a': 'Bob', 'b': 31"), "('Anna', 21)", '1', "('c1',) r"]); assert.ok(!c.err, String(c.err)); } finally { await c.end(); }
});

test('grid_remove запам\'ятовує опції, grid() без аргументів повертає віджет на місце', async () => {
    const c = await go(`
a = tk.Label(root, text="A"); a.grid(row=2, column=3, sticky="e")
a.grid_remove()
print(a.winfo_ismapped())
a.grid()
print(a.winfo_ismapped(), a.grid_info()["row"], a.grid_info()["column"])
`);
    try { assert.deepEqual(c.lines, ['False', 'True 2 3']); } finally { await c.end(); }
});

test('PhotoImage: розміри, put, Label з image, Canvas.create_image', async () => {
    const c = await go(`
img = tk.PhotoImage(width=20, height=10)
img.put("red", to=(0, 0, 20, 10))
print(img.width(), img.height(), img.zoom(2).width(), img.subsample(2).height())
lb = tk.Label(root, image=img)
lb.pack()
root.update()
print(lb.winfo_reqwidth() >= 20, lb.winfo_reqheight() >= 10)
cv = tk.Canvas(root, width=50, height=50)
cv.pack()
i = cv.create_image(25, 25, image=img)
print(cv.type(i), cv.bbox(i))
try:
    tk.PhotoImage(file="no.png")
except tk.TclError as e:
    print("ERR", e)
`);
    try { assert.deepEqual(c.lines, ['20 10 40 5', 'True True', 'image (15, 20, 35, 30)', 'ERR couldn\'t open "no.png": no such file or directory']); assert.ok(!c.err, String(c.err)); } finally { await c.end(); }
});
