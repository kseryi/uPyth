// =====================================================================
// src/core/hooks.js — реєстр хуків застосунку.
// =====================================================================
// Замість розкиданих window.UPY_*_HOOKS: розширення і ядро викликають одні й ті самі
// іменовані точки розширення.
//   on(name, fn)     — додати обробник (їх може бути багато), emit(name, arg) — викликати всі
//   set(name, fn)    — встановити одну реалізацію, call(name, ...args) — викликати її (або undefined)
//   has(name)        — чи є хоч один обробник або реалізація
// Імена хуків: 'projectSave', 'projectLoad' (список); 'extraUploads', 'openPage' (одна реалізація).
// =====================================================================
(function (root) {
    const lists = {};
    const single = {};

    const listOf = name => (lists[name] = lists[name] || []);

    const api = {
        // Додає обробник у кінець списку (без дублікатів — повторна реєстрація безпечна)
        on(name, fn) {
            const l = listOf(name);
            if (l.indexOf(fn) === -1) l.push(fn);
        },
        // Додає обробник на початок списку (раніше за інших — як unshift)
        prepend(name, fn) {
            const l = listOf(name);
            if (l.indexOf(fn) === -1) l.unshift(fn);
        },
        // Живий масив обробників у порядку додавання (для ітерації і перевірок)
        list(name) {
            return listOf(name);
        },
        emit(name, arg) {
            listOf(name).forEach(h => h(arg));
        },
        set(name, fn) {
            single[name] = fn;
        },
        call(name, ...args) {
            const fn = single[name];
            return fn ? fn(...args) : undefined;
        },
        has(name) {
            return !!single[name] || listOf(name).length > 0;
        },
    };
    root.UpyHooks = api;
})(typeof window !== 'undefined' ? window : globalThis);
