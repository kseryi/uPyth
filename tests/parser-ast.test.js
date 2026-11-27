// =====================================================================
// tests/parser-ast.test.js — розбір через AST Skulpt (альфа)
// =====================================================================
// Порівнюємо старий шлях (tokenizeLines) з AST-шляхом на наборі типових програм.
// Для AST потрібен Skulpt у DOM-середовищі, тому тест використовує jsdom.
// Якщо jsdom не встановлено, набір пропускається (npm i -D jsdom).
// =====================================================================
const test = require('node:test');
const { readWorkspaceSource } = require('./helpers/workspace-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let JSDOM = null;
try { ({ JSDOM } = require('jsdom')); } catch { JSDOM = null; }
const skip = JSDOM ? false : 'jsdom не встановлено (npm i -D jsdom)';

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function stubEl() {
    return { addEventListener() {}, style: {}, classList: { add() {}, remove() {} }, appendChild() {}, remove() {}, value: '', textContent: '' };
}

// Skulpt у jsdom; повертає Sk і завантажений workspace.js (parse-функції)
function loadWithSkulpt() {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true });
    const w = dom.window;
    w.eval(read('js/vendor/skulpt/skulpt.min.js'));
    w.eval(read('js/vendor/skulpt/skulpt-stdlib.js'));
    const sandbox = { console, setTimeout, requestAnimationFrame: f => f(), window: {}, Sk: w.Sk,
        document: { getElementById: stubEl, addEventListener() {}, createElement: stubEl, body: { appendChild() {} } },
        Blockly: { Xml: {}, Themes: { Classic: {} }, Theme: { defineTheme: () => ({}) } },
        t: k => k, localStorage: { getItem: () => null, setItem() {} } };
    vm.createContext(sandbox);
    sandbox.window = sandbox;   // як у браузері: window — глобальний об'єкт (реєстр хуків)
    // У браузері цю змінну задає blocks-turtle.js (завантажується раніше)
    vm.runInContext("var currentTurtleName = 't';", sandbox);
    vm.runInContext(readWorkspaceSource(), sandbox, { filename: 'workspace.js' });
    vm.runInContext('this.__p = pythonToBlocklyXml; this.__tok = tokenizeAst;', sandbox);
    return { p: sandbox.__p, tok: sandbox.__tok };
}

// Старий шлях: та сама vm, але без Sk (tokenizeAst поверне null)
function loadLegacy() {
    const sandbox = { console, setTimeout, requestAnimationFrame: f => f(), window: {}, Sk: {},
        document: { getElementById: stubEl, addEventListener() {}, createElement: stubEl, body: { appendChild() {} } },
        Blockly: { Xml: {}, Themes: { Classic: {} }, Theme: { defineTheme: () => ({}) } },
        t: k => k, localStorage: { getItem: () => null, setItem() {} } };
    vm.createContext(sandbox);
    sandbox.window = sandbox;   // як у браузері: window — глобальний об'єкт (реєстр хуків)
    vm.runInContext("var currentTurtleName = 't';", sandbox);
    vm.runInContext(readWorkspaceSource(), sandbox, { filename: 'workspace.js' });
    vm.runInContext('this.__p = pythonToBlocklyXml;', sandbox);
    return sandbox.__p;
}

const norm = xml => xml.replace(/>\s+</g, '><').trim();

const CORPUS = {
    'простий присвоєння і друк': 'x = 5\ny = x + 2\nprint(y)\n',
    'цикл range з тілом': 'for i in range(5):\n    print(i)\nprint("done")\n',
    'цикл range з двома аргументами': 'for i in range(1, 6):\n    print(i)\n',
    'повтор _ in range': 'for _ in range(3):\n    print("hi")\n',
    'while з лічильником': 'i = 0\nwhile i < 3:\n    print(i)\n    i = i + 1\nprint("ok")\n',
    'if/elif/else': 'x = 3\nif x > 5:\n    print("big")\nelif x > 1:\n    print("mid")\nelse:\n    print("small")\nprint("end")\n',
    'вкладені if': 'a = 1\nif a:\n    if a > 0:\n        print("pos")\n    else:\n        print("neg")\nprint("x")\n',
    'черепашка': 'import turtle\nt = turtle.Turtle()\nt.speed(5)\nfor _ in range(4):\n    t.forward(100)\n    t.right(90)\nt.goto(10, 20)\nprint(t.xcor())\n',
    'складений присвоєння': 'k = 1\nk += 2\nk *= n + 1\n',
    'порівняння і логіка': 'x = 4\nif x >= 2 and x != 3:\n    print(x)\n',
    'переноситься вираз у дужках': 'total = (1 +\n         2 * 3)\nprint(total)\n',
    'коментарі й порожні рядки': '# початок\nx = 1  # коментар\n\nwhile x < 3:\n    # в тілі\n    x = x + 1\n\nprint(x)\n',
    'блок elif з else у кінці циклу': 'for i in range(3):\n    if i == 0:\n        print("a")\n    elif i == 1:\n        print("b")\n    else:\n        print("c")\n',
};

test('AST-шлях дає той самий XML, що й старий, на наборі типових програм', { skip }, () => {
    const ast = loadWithSkulpt();
    const legacy = loadLegacy();
    const diffs = [];
    for (const [name, code] of Object.entries(CORPUS)) {
        const a = norm(ast.p(code));
        const l = norm(legacy(code));
        if (a !== l) diffs.push(name);
    }
    assert.deepEqual(diffs, [], 'відрізняються: ' + diffs.join('; '));
});

test('AST охоплює всі програми набору (інакше порівняння не перевіряє AST)', { skip }, () => {
    const ast = loadWithSkulpt();
    const fallback = Object.entries(CORPUS).filter(([, code]) => ast.tok(code) === null).map(([n]) => n);
    assert.deepEqual(fallback, [], 'на старому шляху: ' + fallback.join('; '));
});

test('AST-шлях реально працює (не падає на старий шлях) для програми з if/else', { skip }, () => {
    const ast = loadWithSkulpt();
    const toks = ast.tok('x = 3\nif x > 5:\n    print("big")\nelse:\n    print("small")\n');
    assert.ok(toks, 'tokenizeAst має повернути масив');
    const plain = JSON.parse(JSON.stringify(toks));   // масиви з vm — інший realm
    assert.deepEqual(plain.map(t => t.text), ['x = 3', 'if x > 5:', 'print("big")', 'else:', 'print("small")']);
    assert.deepEqual(plain.map(t => t.indent), [0, 0, 1, 0, 1]);
});

test('некоректний синтаксис: AST повертає null, а pythonToBlocklyXml не падає', { skip }, () => {
    const ast = loadWithSkulpt();
    assert.equal(ast.tok('if x\n    print(1)\n'), null);
    assert.doesNotThrow(() => ast.p('if x\n    print(1)\n'));
});

test('конструкція поза підтримкою (def) — старий шлях, без помилок', { skip }, () => {
    const ast = loadWithSkulpt();
    assert.equal(ast.tok('def f():\n    return 1\n'), null);
    assert.doesNotThrow(() => ast.p('def f():\n    return 1\n'));
});

test('багаторядковий рядок з «#» зберігається дослівно (AST-шлях)', { skip }, () => {
    const ast = loadWithSkulpt();
    const xml = ast.p('s = """a\n# b\nc"""\nprint(s)\n');
    assert.match(xml, /<block type="raw_python_line"><field name="CODE">s = &quot;&quot;&quot;a\n# b\nc&quot;&quot;&quot;<\/field>/);
});

test('крапка з комою: AST не застосовується, результат як у старого шляху', { skip }, () => {
    const ast = loadWithSkulpt();
    const legacy = loadLegacy();
    const code = 'print(1); print(2)\n';
    assert.equal(ast.tok(code), null);
    assert.equal(norm(ast.p(code)), norm(legacy(code)));
});
