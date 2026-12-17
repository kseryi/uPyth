/* Частина ядра (класичний скрипт браузера). Порядок підключення — index.htm. */
// run-code.js — Запуск коду у Skulpt, зупинка, стан виконання. Винесено з workspace.js.
// ================= RUN CODE (Skulpt) =================
// Стан виконання: кнопка «🛑 Зупинити» активна лише поки програма працює.
let runInProgress = false;
let stopRequested = false;
function setRunning(on) {
    runInProgress = on;
    const btn = document.getElementById('stopRunBtn');
    if (btn) btn.disabled = !on;
}

// Зупинка: Skulpt перевіряє Date.now() - Sk.execStart > Sk.execLimit у циклах і
// викликах, тож execLimit = 0 завершує програму на наступній перевірці. Ліміту часу
// за замовчуванням немає — зупиняє лише користувач.
function stopRun() {
    if (!runInProgress) return;
    stopRequested = true;
    // Два незалежні механізми (будь-який зупинить програму): ліміт Skulpt = 0 і
    // обробник призупинень у runCodeInner (перевіряє stopRequested).
    if (typeof Sk !== 'undefined') Sk.execLimit = 0;
    // Закриваємо вікна tkinter: так завершується mainloop(), що чекає подій
    if (typeof UpyTkBridge !== 'undefined') UpyTkBridge.stop();
    outf('\n[' + t('status_stopped') + ']\n');
}

// Обробники призупинень Skulpt: на кожному призупиненні (виведення, анімація, цикли)
// перевіряємо прапорець зупинки. Повернення null — звичайна обробка Skulpt.
const SKULPT_STOP_HANDLERS = {
    '*': function () {
        if (stopRequested) throw new Error('STOPPED_BY_USER');
        return null;
    },
};

async function runCode() {
    setRunning(true);
    try {
        await runCodeInner();
    } finally {
        setRunning(false);
    }
}

async function runCodeInner() {
    stopRequested = false;
    clearTurtle();
    const code = document.getElementById('code').value;

    // Дозволяємо розширенням (напр. Tkinter) перехопити виконання власним
    // обробником замість Skulpt — наприклад, щоб показати попередній
    // перегляд вікна, яке Skulpt все одно не вміє виконати насправді.
    for (const handler of (UpyHooks.list('runHandler'))) {
        if (handler.test(code)) {
            setStatus(t('status_running'), 'running');
            try {
                await handler.run(code, workspace);
                setStatus(t('status_execution_done'), 'done');
            } catch (e) {
                outf('\n' + t('err_generic_prefix') + ' ' + e);
                setStatus(t('status_execution_error'), 'error');
                console.error(e);
            }
            return;
        }
    }

    // FIX: якщо Skulpt (тепер vendored локально, js/vendor/skulpt/) з
    // якоїсь причини не завантажився (пошкоджений файл, розширення
    // браузера блокує скрипти тощо), раніше тут кидався неперехоплений
    // ReferenceError і кнопка "Run" просто мовчки "не працювала" без
    // жодного пояснення. Тепер даємо зрозуміле повідомлення.
    if (typeof Sk === 'undefined') {
        setStatus(t('status_execution_error'), 'error');
        outf(t('skulpt_load_failed'));
        return;
    }

    setStatus(t('status_running'), 'running');
    try {
        // Без ліміту часу: програму зупиняє кнопка «🛑 Зупинити» (stopRun).
        // execLimit передаємо ЯВНО: Skulpt оновлює його лише з цим ключем, інакше
        // значення 0 після зупинки лишилось би і зупинило б наступний запуск.
        Sk.configure({
            output: outf, read: builtinRead, execLimit: Infinity, yieldLimit: 100,
            inputfunTakesPrompt: true, inputfun: skulptInputFun,
        });

        const area = document.getElementById('turtle-area');
        const w = Math.max(300, Math.floor(area.clientWidth) || 600);
        const h = Math.max(300, Math.floor(area.clientHeight) || 420);
        Sk.TurtleGraphics = { target: 'turtle-area', width: w, height: h };

        await Sk.misceval.asyncToPromise(
            () => Sk.importMainWithBody("<stdin>", false, code, true),
            SKULPT_STOP_HANDLERS);
        setStatus(t('status_execution_done'), 'done');
    } catch (e) {
        const msg = e && e.toString ? e.toString() : String(e);
        if (stopRequested) {
            // Зупинка користувачем: це не помилка програми
            setStatus(t('status_stopped'), 'error');
            console.info('Execution stopped by the user');
            return;
        }
        outf('\n[Execution Error] ' + msg);
        setStatus(t('status_execution_error'), 'error');
        console.error(e);
    }
}

