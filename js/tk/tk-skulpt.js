// =====================================================================
// js/tk/tk-skulpt.js — з'єднання рушія Tk (tk-engine.js) зі Skulpt
// =====================================================================
// Реєструє JS-модуль `_upytk`, на який спирається Python-пакет tkinter
// (js/tk/py/tkinter/*.py, зібраний у tk-py-files.js), і обробник запуску
// (runHandler): код з `import tkinter` виконується по-справжньому в Skulpt,
// а вікна малюються в зоні виконання.
// =====================================================================
(function (root) {
    'use strict';
    const B = { session: null };

    function toPy(v) {
        if (v === undefined || v === null) return Sk.builtin.none.none$;
        return Sk.ffi.remapToPy(v);
    }
    function S() {
        if (!B.session) throw new Sk.builtin.RuntimeError('tkinter: windows can only be created while a program is running');
        return B.session;
    }
    function engine() { return S().engine; }

    function makeModule(SkRef) {
        const Sk = SkRef;
        const mod = {};
        const fn = f => new Sk.builtin.func(function () {
            const args = Array.prototype.slice.call(arguments);
            try { return f.apply(null, args); } catch (e) {
                if (e && e.tclError) throw Sk.misceval.callsim(S().errorClass || Sk.builtin.Exception, Sk.ffi.remapToPy(e.message));
                throw e;
            }
        });
        const js = x => (x === undefined ? undefined : Sk.ffi.remapToJs(x));
        const susp = p => Sk.misceval.promiseToSuspension(p.then(v => toPy(v)));
        const nonePy = Sk.builtin.none.none$;

        mod.seterror = fn(c => { S().errorClass = c; return nonePy; });
        mod.setdispatch = fn(f => { S().pyDispatch = f; return nonePy; });
        mod.create = fn((kind, parent, opts) => toPy(engine().createWidget(js(kind), parent === nonePy ? null : js(parent), js(opts))));
        mod.configure = fn((id, opts, init) => { engine().configureWidget(js(id), js(opts), js(init)); return nonePy; });
        mod.cget = fn((id, key) => {
            const k = js(key); const o = engine().optsOf(js(id));
            const alias = { background: 'bg', foreground: 'fg', borderwidth: 'bd' }[k] || k;
            const v = o[alias];
            return toPy(v === undefined ? '' : v);
        });
        mod.destroy = fn(id => { engine().destroyWidget(js(id)); return nonePy; });
        mod.manage = fn((id, m, o) => { engine().managerSet(js(id), js(m), js(o) || {}); return nonePy; });
        mod.forget = fn(id => { engine().managerForget(js(id)); return nonePy; });
        mod.gridremove = fn(id => { engine().gridRemove(js(id)); return nonePy; });
        mod.propagate = fn((id, f) => { engine().propagate(js(id), js(f)); return nonePy; });
        mod.gridconf = fn((id, kind, idx, o) => { engine().gridConf(js(id), js(kind), js(idx), js(o)); return nonePy; });
        mod.bind = fn((id, seq) => { engine().bind(js(id), js(seq)); return nonePy; });
        mod.unbind = fn((id, seq) => { engine().unbind(js(id), js(seq)); return nonePy; });
        mod.bindall = fn((seq, on) => { engine().bindAll(js(seq), js(on)); return nonePy; });
        mod.generate = fn((id, seq, d) => { engine().eventGenerate(js(id), js(seq), js(d)); return nonePy; });
        mod.after = fn((ms, token) => { engine().afterStart(js(ms), js(token)); return nonePy; });
        mod.aftercancel = fn(token => { engine().afterCancel(js(token)); return nonePy; });
        mod.sleep = fn(ms => susp(new Promise(res => setTimeout(res, Math.max(0, js(ms)))).then(() => null)));
        mod.update = fn(() => { engine().flushLayout(); return susp(new Promise(res => setTimeout(res, 0)).then(() => null)); });
        mod.wcall = fn((id, m, a) => toPy(engine().call(js(id), js(m), js(a))));
        mod.invoke = fn(id => { engine().invoke(js(id)); return nonePy; });
        mod.image = fn((op, id, a) => toPy(engine().imageOp(js(op), js(id), js(a))));
        mod.win = fn((id, what, arg) => toPy(engine().win(js(id), js(what), js(arg))));
        mod.varset = fn((n, v) => { engine().varSet(js(n), js(v)); return nonePy; });
        mod.varget = fn(n => toPy(engine().varGet(js(n))));
        mod.quit = fn(() => { engine().quit(); return nonePy; });
        mod.dialog = fn((kind, title, msg, initial) => susp(engine().dialog(js(kind), js(title), js(msg), { initial: js(initial) })));
        mod.mainloop = fn(() => {
            const s = S(); s.hadMainloop = true;
            const E = s.engine;
            if (E.finished) return nonePy;
            return susp(new Promise(res => { s.waiters.push(res); }).then(() => null));
        });
        mod.fontdefine = fn((n, spec) => { engine().fontDefine(js(n), js(spec)); return nonePy; });
        mod.fontmeasure = fn((spec, text) => toPy(engine().fontMeasure(js(spec), js(text))));
        mod.fontmetrics = fn(spec => toPy(engine().fontMetrics(js(spec))));
        return mod;
    }

    // ---- eval() для програм з tkinter (у Skulpt його немає)
    let evalSeq = 0;
    function installEval() {
        const KEY = 'eval_$rw$', prev = Sk.builtins[KEY];
        const impl = new Sk.builtin.func(function (expr) {
            const src = '__upy_eval__ = (' + String(Sk.ffi.remapToJs(expr)).trim() + ')\n';
            const name = '_upy_eval_' + (++evalSeq);
            const m = Sk.importModuleInternal_(name, false, name, src, undefined, false, true);
            return Sk.misceval.chain(m, mm => {
                const d = (mm && mm.$d) || {};
                try { Sk.sysmodules.mp$del_subscript(new Sk.builtin.str(name)); } catch (e) { /* модуль-одноразовий */ }
                return d.__upy_eval__;
            });
        });
        Sk.builtins[KEY] = impl;   // у Skulpt зарезервоване ім'я eval зберігається як eval_$rw$
        return () => { Sk.builtins[KEY] = prev; };
    }

    function installFiles() {
        const files = root.UpyTkPyFiles || {};
        if (!Sk.builtinFiles) Sk.builtinFiles = { files: {} };
        for (const k of Object.keys(files)) Sk.builtinFiles.files[k] = files[k];
        Sk.builtinFiles.files['src/lib/_upytk.js'] = 'var $builtinmodule = function(name){ return window.UpyTkBridge.makeModule(Sk); };';
    }

    // Обробники призупинень Skulpt (зупинка користувачем); без них yield не відновлюється
    function stopHandlers() { return (typeof SKULPT_STOP_HANDLERS !== 'undefined') ? SKULPT_STOP_HANDLERS : { '*': () => null }; }

    B.makeModule = makeModule;
    B.installFiles = installFiles;

    B.stop = function () {
        const s = B.session; if (!s) return;
        s.userStopped = true;
        try { s.engine.destroyAll(); } catch (e) { /* ignore */ }
    };

    // Запуск програми з tkinter. out — функція виводу (outf), host — елемент для вікон.
    B.run = async function (code, o) {
        o = o || {};
        const out = o.out || (s => { if (root.console) console.log(s); });
        const doc = o.doc || document;
        B.stop();
        const host = o.host || doc.getElementById('turtle-area');
        host.innerHTML = '';
        const area = doc.createElement('div'); area.className = 'tk-host'; host.appendChild(area);
        const session = { engine: null, waiters: [], hadMainloop: false, pyDispatch: null, errorClass: null, queue: Promise.resolve() };
        B.session = session;
        const hooks = {
            noMainloopText: o.noMainloopText,
            dialogAnswer: o.dialogAnswer,
            finished: () => { const w = session.waiters.splice(0); w.forEach(r => r()); },
            dispatch: ev => {
                session.queue = session.queue.then(() => {
                    if (!session.pyDispatch || (session.stopped && ev.kind !== 'destroyed')) return null;
                    const handlers = stopHandlers();
                    return Sk.misceval.callsimAsync(handlers, session.pyDispatch, Sk.ffi.remapToPy(ev)).catch(err => {
                        if (String(err).indexOf('STOPPED_BY_USER') >= 0) return null;
                        out('Exception in Tkinter callback\n' + (err && err.toString ? err.toString() : String(err)) + '\n');
                        return null;
                    });
                });
            },
        };
        session.engine = root.UpyTkEngine.create({ doc, host: area, hooks, syncLayout: !!o.syncLayout });
        installFiles();
        let restoreEval = () => {};
        try {
            Sk.configure({
                output: out, read: o.read || (typeof builtinRead === 'function' ? builtinRead : undefined),
                execLimit: Infinity, yieldLimit: 100, inputfunTakesPrompt: true,
                inputfun: o.inputfun || (typeof skulptInputFun === 'function' ? skulptInputFun : undefined),
            });
            restoreEval = installEval();   // після configure: він перебудовує Sk.builtins
            const handlers = stopHandlers();
            await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, code, true), handlers);
        } catch (e) {
            // «Зупинити»: stopRun() ставить Sk.execLimit = 0, тож відновлений mainloop
            // кидає TimeLimitError / STOPPED_BY_USER — це не помилка програми.
            const msg = String(e && e.toString ? e.toString() : e);
            if (!(session.userStopped && /TimeLimitError|STOPPED_BY_USER/.test(msg))) throw e;
        } finally {
            restoreEval();
            session.stopped = true;
            session.engine.endScript(session.hadMainloop);
        }
        await session.queue;
        return session;
    };

    root.UpyTkBridge = B;

    if (root.UpyHooks) {
        root.UpyHooks.on('runHandler', {
            test: code => !!(root.UPY_EXTENSIONS_ENABLED && root.UPY_EXTENSIONS_ENABLED.tkinter) && /(^|\n)[ \t]*(import[ \t]+tkinter|from[ \t]+tkinter)/.test(code),
            run: async code => {
                await B.run(code, {
                    out: typeof outf === 'function' ? outf : undefined,
                    noMainloopText: typeof t === 'function' ? t('tk_no_mainloop') : undefined,
                });
            },
        });
    }
})(typeof window !== 'undefined' ? window : globalThis);
