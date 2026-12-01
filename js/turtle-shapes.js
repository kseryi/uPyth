// =====================================================================
// turtle-shapes.js — підтримка turtle.register_shape(name, polygon) у Skulpt.
// =====================================================================
// Проблема: у вбудованому Skulpt модуль turtle не має register_shape/addshape
// (метод Screen є лише з одним аргументом — для gif-файлів). Через це код форм
// pacman / penguin / star падав з AttributeError.
// Рішення: до першого імпорту turtle підміняємо у тексті src/lib/turtle.js
//   1) $register_shape(name, polygon) — приймає кортеж/список точок (x, y);
//   2) відкриваємо його на рівні модуля (turtle.register_shape / turtle.addshape).
// Форма-полігон діє як у CPython: «уперед» = +Y, +X = праворуч від напрямку.
// Якщо Skulpt оновлять і текст зміниться — patchTurtleSource повертає null
// (нічого не ламаємо; тест tests/turtle-shapes.test.js це помітить).
// =====================================================================
(function (root, factory) {
    const api = factory();
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else { root.TurtleShapes = api; if (root.Sk) api.install(root.Sk); }
})(typeof window !== 'undefined' ? window : globalThis, function () {
    const OLD_REG = 'e.$register_shape=e.$addshape=function(e,t){return t?void(v[e]=t):getAsset(e).then(function(t){v[e]=t})},e.$register_shape.minArgs=1,';
    const NEW_REG = 'e.$register_shape=e.$addshape=function(e,t){if(void 0!==t&&null!==t){v[e]=Array.isArray(t)?t:Sk.ffi.remapToJs(t);return}return getAsset(e).then(function(t){v[e]=t})},e.$register_shape.minArgs=1,e.$register_shape.co_varnames=["name","shape"],';
    const OLD_MOD = 'addModuleMethod(Screen,y,"$mainloop",getScreen),';
    const NEW_MOD = 'addModuleMethod(Screen,y,"$register_shape",getScreen),addModuleMethod(Screen,y,"$addshape",getScreen),' + OLD_MOD;

    function patchTurtleSource(src) {
        if (typeof src !== 'string') return null;
        if (src.indexOf('"$register_shape",getScreen') >= 0) return src; // уже виправлено
        if (src.indexOf(OLD_REG) < 0 || src.indexOf(OLD_MOD) < 0) return null;
        return src.replace(OLD_REG, NEW_REG).replace(OLD_MOD, NEW_MOD);
    }
    function install(Sk) {
        const files = Sk && Sk.builtinFiles && Sk.builtinFiles.files;
        if (!files || typeof files['src/lib/turtle.js'] !== 'string') return false;
        const patched = patchTurtleSource(files['src/lib/turtle.js']);
        if (patched === null) { if (typeof console !== 'undefined') console.warn('turtle-shapes: Skulpt turtle.js has changed, register_shape patch not applied'); return false; }
        files['src/lib/turtle.js'] = patched;
        return true;
    }
    return { patchTurtleSource, install };
});
