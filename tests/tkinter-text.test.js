// Text: індекси, теги, позначки, пошук, undo; Scrollbar і Listbox.yview
const test = require('node:test');
const assert = require('node:assert/strict');
const { run } = require('./helpers/tk-run.js');

async function go(body, tail) {
    const code = 'import tkinter as tk\nroot = tk.Tk()\ntx = tk.Text(root, width=40, height=10, undo=True)\ntx.pack()\n' + body + '\nroot.mainloop()\n';
    const c = await run(code);
    await c.ready();
    c.lines = c.out.join('').split('\n').filter(Boolean);
    if (tail) await tail(c);
    return c;
}
const textW = c => c.byKind('text')[0];

test('text: insert/get/delete та індекси', async () => {
    const c = await go(`
tx.insert("1.0", "Hello\\nWorld\\nПривіт")
print(repr(tx.get("1.0", "end")))
print(repr(tx.get("1.0", "end-1c")))
print(tx.index("end"), tx.index("end-1c"), tx.index("1.end"), tx.index("2.0 + 3 chars"), tx.index("2.2 lineend"))
print(repr(tx.get("2.0", "2.end")), repr(tx.get("1.0")))
tx.delete("1.0", "1.3")
print(repr(tx.get("1.0", "1.end")))
tx.insert(tk.END, "!")
print(repr(tx.get("3.0", "end-1c")))
tx.delete("1.0", tk.END)
print(repr(tx.get("1.0", tk.END)))
tx.insert("1.0", "one two three")
print(tx.index("1.5 wordstart"), tx.index("1.5 wordend"), tx.index("1.0 + 1 lines"))
print(tx.compare("1.0", "<", "1.5"), tx.compare("1.5", "==", "1.5"))
`);
    try {
        assert.deepEqual(c.lines, ["'Hello\\nWorld\\nПривіт\\n'", "'Hello\\nWorld\\nПривіт'", '4.0 3.6 1.5 2.3 2.5', "'World' 'H'", "'lo'", "'Привіт!'", "'\\n'", '1.4 1.7 2.0', 'True True']);
    } finally { await c.end(); }
});

test('text: теги, ranges, configure, видалення впливає на діапазони', async () => {
    const c = await go(`
tx.insert("1.0", "abc def ghi")
tx.tag_configure("red", foreground="red", font=("Arial", 12, "bold"))
tx.tag_add("red", "1.4", "1.7")
print(tx.tag_ranges("red"), tx.tag_names(), tx.tag_cget("red", "foreground"))
tx.insert("1.5", "XX")
print(tx.tag_ranges("red"), repr(tx.get("1.4", "1.9")))
tx.delete("1.0", "1.2")
print(tx.tag_ranges("red"))
tx.tag_remove("red", "1.0", "end")
print(tx.tag_ranges("red"))
tx.insert("end-1c", " tail", "red")
print(tx.tag_ranges("red"), tx.tag_nextrange("red", "1.0"))
tx.tag_delete("red")
print(tx.tag_names())
`);
    try {
        assert.deepEqual(c.lines, ["('1.4', '1.7') ('sel', 'red') red", "('1.4', '1.9') 'def X'".replace("def X", "dXXef"), "('1.2', '1.7')", '()', "('1.11', '1.16') ('1.11', '1.16')", "('sel',)"]);
        const sp = textW(c).tx.view;
        assert.equal(sp.querySelector('span[data-tags]'), null, 'після tag_delete стилізованих фрагментів не лишається');
    } finally { await c.end(); }
});

test('text: тег у DOM має колір, шрифт і tag_bind спрацьовує', async () => {
    const c = await go(`
tx.insert("1.0", "plain RED plain")
tx.tag_configure("r", foreground="red", background="yellow", underline=True)
tx.tag_add("r", "1.6", "1.9")
def hit(e):
    print("tag click")
tx.tag_bind("r", "<Button-1>", hit)
`, async c2 => {
        const sp = textW(c2).tx.view.querySelector('span[data-tags="r"]');
        assert.ok(sp);
        assert.equal(sp.textContent, 'RED');
        assert.match(sp.style.cssText, /color: red/); assert.match(sp.style.cssText, /background: yellow/); assert.match(sp.style.cssText, /underline/);
        sp.dispatchEvent(new c2.w.MouseEvent('mousedown', { bubbles: true, clientX: 3, clientY: 3 }));
        await c2.tick(60);
    });
    try { assert.match(c.out.join(''), /tag click/); } finally { await c.end(); }
});

test('text: позначки, search, replace, undo/redo', async () => {
    const c = await go(`
tx.insert("1.0", "foo bar foo baz")
tx.mark_set("m", "1.4")
tx.insert("1.0", "XX")
print(tx.index("m"), tx.mark_names())
print(tx.search("foo", "1.0"), tx.search("foo", "1.3"), tx.search("foo", "end", backwards=True), repr(tx.search("zzz", "1.0")))
print(tx.search("FOO", "1.0", nocase=True), tx.search("b.r", "1.0", regexp=True))
tx.replace("1.2", "1.5", "FOO")
print(repr(tx.get("1.0", "end-1c")))
tx.edit_separator()
tx.insert("end-1c", "!")
tx.edit_undo()
print(repr(tx.get("1.0", "end-1c")))
tx.edit_undo()
print(repr(tx.get("1.0", "end-1c")))
tx.edit_redo()
print(repr(tx.get("1.0", "end-1c")))
try:
    tx.index("zzz")
except tk.TclError as e:
    print("ERR", e)
`);
    try {
        assert.deepEqual(c.lines, ["1.6 ('insert', 'current', 'm')".replace("('insert', 'current', 'm')", "('insert', 'current', 'm')"), "1.2 1.10 1.10 ''".replace('1.10 1.10', '1.10 1.10'), '1.2 1.6', "'XXFOO bar foo baz'", "'XXFOO bar foo baz'", "'XXfoo bar foo baz'", "'XXFOO bar foo baz'", 'ERR bad text index "zzz"'].map(x => x));
    } finally { await c.end(); }
});

test('text: введення користувача через beforeinput оновлює модель', async () => {
    const c = await go('tx.insert("1.0", "ab")', async c2 => {
        const v = textW(c2).tx.view; const w = c2.w;
        const sel = w.getSelection(); const r = w.document.createRange(); const t = v.querySelector('span').firstChild; r.setStart(t, 1); r.collapse(true); sel.removeAllRanges(); sel.addRange(r);
        const ev = d => { const e = new w.InputEvent('beforeinput', { inputType: d.t, data: d.data, bubbles: true, cancelable: true }); v.dispatchEvent(e); return e.defaultPrevented; };
        assert.equal(ev({ t: 'insertText', data: 'X' }), true);
        assert.equal(textW(c2).tx.text(), 'aXb');
        ev({ t: 'insertParagraph' });
        assert.equal(textW(c2).tx.text(), 'aX\nb');
        ev({ t: 'deleteContentBackward' });
        assert.equal(textW(c2).tx.text(), 'aXb');
    });
    await c.end();
});

test('text: state=disabled блокує insert/delete', async () => {
    const c = await go(`
tx.insert("1.0", "keep")
tx.config(state="disabled")
tx.insert("1.0", "NO")
tx.delete("1.0", "end")
print(repr(tx.get("1.0", "end-1c")))
tx.config(state="normal")
tx.insert("1.0", "yes ")
print(repr(tx.get("1.0", "end-1c")))
`);
    try { assert.deepEqual(c.lines, ["'keep'", "'yes keep'"]); } finally { await c.end(); }
});

test('scrollbar: команди та синхронізація з Text/Listbox', async () => {
    const code = `import tkinter as tk
root = tk.Tk()
fr = tk.Frame(root); fr.pack()
lb = tk.Listbox(fr, height=5)
sb = tk.Scrollbar(fr, orient="vertical", command=lb.yview)
lb.config(yscrollcommand=sb.set)
lb.pack(side="left"); sb.pack(side="right", fill="y")
for i in range(40): lb.insert("end", "item %d" % i)
got = []
def rec(*a): got.append(a)
sb2 = tk.Scrollbar(root, command=rec)
sb2.pack()
root.mainloop()
`;
    const c = await run(code); await c.ready();
    try {
        assert.ok(!c.err, String(c.err));
        const [s1, s2] = c.byKind('scrollbar');
        assert.ok(s1.sb && s1.sb.th, 'повзунок побудовано');
        const E = c.E();
        E.call(s1.id, 'set', [0.25, 0.5]);
        assert.deepEqual(Array.from(E.call(s1.id, 'get', [])), [0.25, 0.5]);
        assert.match(s1.sb.th.style.cssText, /top:\s*25%/);
        s2.sb.a2.dispatchEvent(new c.w.MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        s2.sb.a2.dispatchEvent(new c.w.MouseEvent('mouseup', { bubbles: true }));
        await c.tick(50);
    } finally { await c.end(); }
});
