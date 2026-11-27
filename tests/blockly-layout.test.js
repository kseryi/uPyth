// Розмір робочої області Blockly перераховується при зміні розміру самої області (не лише вікна).
const test = require('node:test');
const { readWorkspaceSource } = require('./helpers/workspace-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

test('робоча область Blockly слідкує за своїм розміром (ResizeObserver)', () => {
    const src = readWorkspaceSource();
    assert.ok(src.includes('new ResizeObserver(() => onResize()).observe(blocklyArea)'), 'немає спостереження за областю блоків');
    assert.ok(src.indexOf('new ResizeObserver') < src.indexOf('onResize();\n', src.indexOf('new ResizeObserver')), 'спостерігач має бути до первинного виклику');
});
