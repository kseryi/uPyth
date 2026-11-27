// Палітра: блок кількох змінних — у «Змінних» (через обробник Blockly), кортеж — у категорії «Кортежі» (ядро).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createSandbox } = require('./helpers/sandbox.js');

const root = path.join(__dirname, '..');

test('обробник категорії VARIABLE додає var_assign_n до вбудованого списку', () => {
    const ws = fs.readFileSync(path.join(root, 'src/core/workspace.js'), 'utf8');
    assert.ok(ws.includes("workspace.getToolboxCategoryCallback('VARIABLE')"), 'немає вбудованого обробника');
    assert.ok(ws.includes("registerToolboxCategoryCallback('VARIABLE'"), 'обробник не зареєстровано');
    assert.ok(ws.includes("{ kind: 'block', type: 'var_assign_n' }"), 'var_assign_n не додано до палітри');
});

test('py_tuple у категорії масивів; окремої категорії «Кортежі» немає', () => {
    const idx = fs.readFileSync(path.join(root, 'index.htm'), 'utf8');
    const arr = idx.match(/<category name="Масиви"[\s\S]*?<\/category>/);
    assert.ok(arr, 'категорії масивів немає');
    assert.ok(arr[0].includes('<block type="py_tuple">'), 'py_tuple не в категорії масивів');
    assert.ok(!idx.includes('name="Tuples"'), 'окрема категорія Tuples ще є');
});

test('py_tuple визначений у ядрі, а не в бібліотеці (доступний без модуля)', () => {
    const core = fs.readFileSync(path.join(root, 'src/core/blocks-turtle.js'), 'utf8');
    const lib = fs.readFileSync(path.join(root, 'js/extensions/pico-library-blocks.js'), 'utf8');
    assert.ok(core.includes("Blockly.Blocks['py_tuple']"), 'py_tuple не в ядрі');
    assert.ok(core.includes("PY['py_tuple']"), 'генератор py_tuple не в ядрі');
    assert.ok(!lib.includes('py_tuple'), 'py_tuple ще в бібліотеці');
});

test('py_tuple: роундтрип (a, b, c) працює в ядрі без бібліотеки', () => {
    const { sb, w } = createSandbox({ locale: true });
    const xml = sb.pythonToBlocklyXml('t = (1, 2, 3)\n');
    assert.ok(xml.includes('<block type="py_tuple">'), xml);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    assert.equal(out, 't = (1, 2, 3)\n');
});

test('усі нові блоки є в палітрі (інакше їх не видно і не перетягнути)', () => {
    const fs = require('fs'), path = require('path');
    const idx = fs.readFileSync(path.join(__dirname, '..', 'index.htm'), 'utf8');
    for (const t of ['loop_each', 'py_ifexp', 'seq_index', 'py_import', 'py_method_call', 'py_return', 'py_call_value']) {
        assert.ok(idx.includes('<block type="' + t + '">'), 'немає в палітрі: ' + t);
    }
});
