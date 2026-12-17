// Допоміжне: запуск Python-коду з tkinter у Skulpt (jsdom) + керування віджетами.
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.join(__dirname, '..', '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function setup() {
    const dom = new JSDOM('<!doctype html><body><div id="turtle-area"></div></body>', { runScripts: 'outside-only', pretendToBeVisual: true });
    const w = dom.window;
    w.eval(rd('js/vendor/skulpt/skulpt.min.js'));
    w.eval(rd('js/vendor/skulpt/skulpt-stdlib.js'));
    // Полігон setImmediate Skulpt у jsdom ненадійний — підміняємо на setTimeout
    w.HTMLCanvasElement.prototype.getContext = () => null;
    w.setImmediate = f => w.setTimeout(f, 0);
    if (w.Sk.global) w.Sk.global.setImmediate = w.setImmediate;
    for (const f of ['js/tk/tk-colors.js', 'js/tk/tk-layout.js', 'js/tk/tk-canvas.js', 'js/tk/tk-text.js', 'js/tk/tk-menu.js', 'js/tk/tk-engine.js', 'js/tk/tk-py-files.js', 'js/tk/tk-skulpt.js']) w.eval(rd(f));
    return w;
}

// Повертає { out, session, E, W, click(widget), find(pred) ... }
async function run(code, opts) {
    opts = opts || {};
    const w = setup();
    const out = [];
    const answers = opts.dialogs || [];
    const dialogLog = [];
    const read = x => { if (w.Sk.builtinFiles.files[x] === undefined) throw new Error('File not found: ' + x); return w.Sk.builtinFiles.files[x]; };
    const p = w.UpyTkBridge.run(code, {
        out: s => out.push(s), doc: w.document, host: w.document.getElementById('turtle-area'), read, syncLayout: true,
        inputfun: () => '',
        dialogAnswer: (kind, title, msg, o) => { dialogLog.push({ kind, title, msg }); return answers.length ? (typeof answers[0] === 'function' ? answers[0](kind, title, msg) : answers.shift()) : (kind === 'askyesno' || kind === 'askokcancel' ? true : kind === 'askquestion' ? 'yes' : 'ok'); },
    });
    const ctx = { w, out, dialogLog, promise: p, get session() { return w.UpyTkBridge.session; } };
    const E = () => ctx.session.engine;
    ctx.E = E;
    ctx.widgets = () => Array.from(E().widgets.values()).filter(x => !x.destroyed);
    ctx.byKind = k => ctx.widgets().filter(x => x.kind === k);
    ctx.byText = t => ctx.widgets().find(x => x.opts.text === t);
    ctx.tick = (ms) => new Promise(r => setTimeout(r, ms || 20));
    ctx.click = async x => { E().widgetClick(x, {}); await ctx.tick(30); };
    ctx.type = async (x, s) => { x.input.value = s; x.input.dispatchEvent(new w.Event('input', { bubbles: true })); await ctx.tick(10); };
    ctx.text = x => (x.opts.textvariable ? String(E().varGet(x.opts.textvariable)) : String(x.opts.text));
    ctx.shown = x => x.el.textContent;
    let done = false; p.then(() => { done = true; }, e => { done = true; ctx.err = e; });
    ctx.ready = async () => { for (let i = 0; i < 300 && !done && !(ctx.session && ctx.session.hadMainloop); i++) await ctx.tick(20); await ctx.tick(30); };
    ctx.end = async () => { w.UpyTkBridge.stop(); try { await p; } catch (e) { ctx.err = e; } };
    return ctx;
}
module.exports = { run, setup };
