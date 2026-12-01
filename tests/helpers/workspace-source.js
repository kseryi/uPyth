// Текст ядра воркспейсу для перевірок: workspace.js + винесені частини (у порядку підключення).
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const CORE_FILES = ['src/core/hooks.js', 'src/core/blocks-turtle.js', 'src/core/workspace.js', 'src/core/py-parser.js', 'src/core/run-code.js',
    'src/core/project-io.js', 'src/core/panels.js'];

function readWorkspaceSource() {
    return CORE_FILES.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
}

module.exports = { readWorkspaceSource, CORE_FILES };
