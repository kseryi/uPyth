// Текст розширення Pico для перевірок: pico.js + винесені файли (каталог і протокол).
// Тести читають один «віртуальний» файл, як і раніше, тож після розбиття перевірки не змінились.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const FILES = ['js/extensions/pico-catalog.js', 'js/extensions/pico-serial.js', 'js/extensions/pico-library-blocks.js', 'js/extensions/pico-board-panel.js', 'js/extensions/pico.js'];

function readPicoSource() {
    return FILES.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
}

module.exports = { readPicoSource, FILES };
