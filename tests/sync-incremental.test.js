// Поелементна синхронізація коду з блоками: незмінені інструкції зберігають id, результат = новий код.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('./helpers/sandbox.js');

function setup(code) {
    const env = createSandbox({ locale: true });
    const { sb, w } = env;
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(sb.xmlTextToDom(sb.pythonToBlocklyXml(code)), ws);
    return { sb, w, ws };
}

function codeOf(sb, ws) {
    return ws.getTopBlocks(true).map(b => sb.chainToCode(b)).join('');
}

function stmtIds(ws) {
    const ids = [];
    for (const top of ws.getTopBlocks(true)) {
        let b = top;
        while (b) { ids.push(b.id); b = b.getNextBlock(); }
    }
    return ids;
}

const BASE = 'a = 1\nb = 2\nc = 3\nd = 4\n';

test('зміна однієї інструкції: результат = новий код, інші інструкції зберігають id', () => {
    const { sb, ws } = setup(BASE);
    const before = stmtIds(ws);
    const ok = sb.syncIncremental(ws, 'a = 1\nb = 9\nc = 3\nd = 4\n');
    assert.ok(ok);
    assert.equal(codeOf(sb, ws), 'a = 1\nb = 9\nc = 3\nd = 4\n');
    const after = stmtIds(ws);
    assert.equal(after[0], before[0], 'a = 1 має зберегти id');
    assert.equal(after[2], before[2], 'c = 3 має зберегти id');
    assert.equal(after[3], before[3], 'd = 4 має зберегти id');
});

test('вставка рядка всередину', () => {
    const { sb, ws } = setup(BASE);
    const before = stmtIds(ws);
    sb.syncIncremental(ws, 'a = 1\nx = 0\nb = 2\nc = 3\nd = 4\n');
    assert.equal(codeOf(sb, ws), 'a = 1\nx = 0\nb = 2\nc = 3\nd = 4\n');
    assert.ok(stmtIds(ws).includes(before[0]));
    assert.ok(stmtIds(ws).includes(before[3]));
});

test('видалення рядка', () => {
    const { sb, ws } = setup(BASE);
    sb.syncIncremental(ws, 'a = 1\nc = 3\nd = 4\n');
    assert.equal(codeOf(sb, ws), 'a = 1\nc = 3\nd = 4\n');
});

test('додавання рядка в кінець', () => {
    const { sb, ws } = setup(BASE);
    sb.syncIncremental(ws, BASE + 'e = 5\n');
    assert.equal(codeOf(sb, ws), BASE + 'e = 5\n');
});

test('без змін: блоки не перебудовуються', () => {
    const { sb, ws } = setup(BASE);
    const before = stmtIds(ws);
    assert.ok(sb.syncIncremental(ws, BASE));
    assert.deepEqual(stmtIds(ws), before);
});

test('багаторядкова інструкція (цикл) змінюється як одне ціле', () => {
    const code = 'a = 1\nfor i in range(3):\n    b = i\nc = 3\n';
    const { sb, ws } = setup(code);
    const before = stmtIds(ws);
    sb.syncIncremental(ws, 'a = 1\nfor i in range(3):\n    b = i + 1\nc = 3\n');
    assert.equal(codeOf(sb, ws), 'a = 1\nfor i in range(3):\n    b = (i + 1)\nc = 3\n');
    assert.equal(stmtIds(ws)[0], before[0], 'a = 1 має зберегти id');
    assert.equal(stmtIds(ws)[2], before[2], 'c = 3 має зберегти id');
});
