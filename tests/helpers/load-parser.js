// =====================================================================
// tests/helpers/load-parser.js
// =====================================================================
// Завантажує src/core/workspace.js у vm-контексті з мінімальною
// заглушкою DOM (document.getElementById і т.п. — тільки щоб
// синхронний верхній рівень файлу не впав) і повертає parseExpr —
// функцію, що перетворює один Python-вираз назад у XML одного блоку
// (частина парсера "Python → Blockly").
// =====================================================================

const vm = require('vm');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');

function stubEl() {
    return {
        addEventListener: () => {},
        style: {},
        classList: { add: () => {}, remove: () => {} },
        appendChild: () => {},
        remove: () => {},
        value: '',
        textContent: '',
    };
}

function loadParser() {
    const sandbox = { console, requestAnimationFrame: (f) => f(), setTimeout };
    sandbox.window = sandbox;   // як у браузері: window — глобальний об'єкт (реєстр хуків)
    sandbox.document = {
        getElementById: () => stubEl(),
        addEventListener: () => {},
        createElement: () => stubEl(),
        body: { appendChild: () => {} },
    };
    sandbox.Blockly = { Xml: {}, Themes: { Classic: {} }, Theme: { defineTheme: () => ({}) } };
    sandbox.t = (key) => key;
    sandbox.Sk = {};
    sandbox.localStorage = { getItem: () => null, setItem: () => {} };

    vm.createContext(sandbox);

    // Ядро розбито на частини (порядок важливий)
    ['hooks.js', 'blocks-turtle.js', 'workspace.js', 'py-parser.js', 'run-code.js', 'project-io.js', 'panels.js'].forEach(name => {
        const src = fs.readFileSync(path.join(ROOT, 'src/core', name), 'utf8');
        vm.runInContext(src, sandbox, { filename: name });
    });
    vm.runInContext(
        'this.__parseExpr = parseExpr; this.__pythonToBlocklyXml = pythonToBlocklyXml; this.__tokenizeLines = tokenizeLines;',
        sandbox
    );

    return {
        parseExpr: sandbox.__parseExpr,
        pythonToBlocklyXml: sandbox.__pythonToBlocklyXml,
        tokenizeLines: sandbox.__tokenizeLines,
    };
}

module.exports = { loadParser };
