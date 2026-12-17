// Завантажує каталог уроків так, як index.htm: спершу файли модулів lessons/<категорія>/catalog.js,
// потім lessons/catalog.js (категорії + збирання списку). Повертає LESSON_CATALOG.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..', '..');
const MODULES = ['examples', 'python_basics', 'turtle', 'tkinter', 'pico', 'esp32', 'esp8266', 'esp01', 'microbit'];

function loadCatalog(sandbox) {
    const sb = sandbox || { window: {} };
    if (!sb.window) sb.window = {};
    vm.createContext(sb);
    for (const m of MODULES) vm.runInContext(fs.readFileSync(path.join(ROOT, 'lessons', m, 'catalog.js'), 'utf8'), sb, { filename: m + '/catalog.js' });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'lessons/catalog.js'), 'utf8'), sb, { filename: 'catalog.js' });
    return sb.window.LESSON_CATALOG;
}

module.exports = { loadCatalog, MODULES };
