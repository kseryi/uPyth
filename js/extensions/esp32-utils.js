// =====================================================================
// extensions/esp32-utils.js — чисті функції модуля ESP32 (без DOM, перевіряються тестами).
// =====================================================================
(function (root, factory) {
    const api = factory();
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.Esp32Utils = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {

    const MAX_FLASH_BYTES = 16 * 1024 * 1024;   // найбільший flash для ESP32-родини

    // Адреса прошивки: "0x1000", "4096" або "1000" як hex не приймаємо без 0x.
    // Повертає число або null, якщо значення некоректне.
    function parseFlashOffset(text) {
        const s = String(text === undefined || text === null ? '' : text).trim();
        if (s === '') return null;
        let n;
        if (/^0[xX][0-9a-fA-F]+$/.test(s)) n = parseInt(s, 16);
        else if (/^\d+$/.test(s)) n = parseInt(s, 10);
        else return null;
        if (!Number.isFinite(n) || n < 0 || n >= MAX_FLASH_BYTES) return null;
        return n;
    }

    // Перевірка файлу прошивки. Повертає { ok: true } або { ok: false, error: код }.
    function checkFirmwareFile(name, size) {
        if (!/\.bin$/i.test(String(name || ''))) return { ok: false, error: 'not_bin' };
        if (!size || size <= 0) return { ok: false, error: 'empty' };
        if (size > MAX_FLASH_BYTES) return { ok: false, error: 'too_big' };
        return { ok: true };
    }

    return { MAX_FLASH_BYTES, parseFlashOffset, checkFirmwareFile };
});
