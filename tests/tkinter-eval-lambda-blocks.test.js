// Блоки tk_eval і tk_lambda: розбір Python → блоки → Python без сірих (raw_) блоків
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('./helpers/sandbox.js');

const { sb, w } = createSandbox({ locale: true, enabled: { tkinter: true }, extensions: ['js/extensions/tkinter.js'], registerAs: 'tkinter', extra: { requestAnimationFrame: f => f() } });

function roundtrip(code) {
    const xml = sb.pythonToBlocklyXml(code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    return { xml, out };
}

test('tk_eval: result = eval(entry.get()) — без сірих блоків, код збігається', () => {
    const src = 'result = eval(entry.get())\n';
    const r = roundtrip(src);
    assert.ok(r.xml.includes('type="tk_eval"'));
    assert.ok(!r.xml.includes('raw_python'));
    assert.equal(r.out, src);
});

test('tk_eval: вкладений вираз усередині рядка з дужками не ламається', () => {
    const src = 'result = eval("(2+3)*4")\n';
    const r = roundtrip(src);
    assert.ok(r.xml.includes('type="tk_eval"') && !r.xml.includes('raw_python'));
    assert.equal(r.out, src);
});

test('tk_lambda: cmd = lambda: add_symbol(text) — блок із функцією й аргументом', () => {
    const src = 'cmd = lambda: add_symbol(text)\n';
    const r = roundtrip(src);
    assert.ok(r.xml.includes('type="tk_lambda"') && r.xml.includes('>add_symbol<'));
    assert.ok(!r.xml.includes('raw_python'));
    assert.equal(r.out, src);
});

test('tk_lambda: command=lambda: f(num) у ланцюжку Button(...).grid(...)', () => {
    const src = 'tk.Button(root, text="1", command=lambda: add_digit(num)).grid(row=1, column=0)\n';
    const r = roundtrip(src);
    assert.ok(!r.xml.includes('raw_python'));
    assert.equal(r.out, src);
});

test('tk_lambda: lambda з двома аргументами залишається сирим кодом (блок лише для одного аргументу)', () => {
    const r = roundtrip('cmd = lambda: f(a, b)\n');
    assert.ok(!r.xml.includes('type="tk_lambda"'));
});

test('tk_lambda_default: cmd = lambda t=text: add_symbol(t) — блок, код збігається', () => {
    const src = 'cmd = lambda t=text: add_symbol(t)\n';
    const r = roundtrip(src);
    assert.ok(r.xml.includes('type="tk_lambda_default"') && !r.xml.includes('raw_python'));
    assert.equal(r.out, src);
});

test('tk_lambda_default: command=lambda f=fruit: show_fruit(f) у ланцюжку кнопки', () => {
    const src = 'tk.Button(root, text=fruit, command=lambda f=fruit: show_fruit(f)).pack(pady=4)\n';
    const r = roundtrip(src);
    assert.ok(!r.xml.includes('raw_python'));
    assert.equal(r.out, src);
});
