// Синхронізація коду з блоками виконується через чергу (без паралельних перебудов полотна).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'src/core/py-parser.js'), 'utf8');

test('applyCodeToBlocks працює через чергу, а не паралельно', () => {
    assert.ok(src.includes('let syncQueue = Promise.resolve();'), 'немає черги');
    assert.ok(src.includes('syncQueue = syncQueue.then(() => applyCodeToBlocksNow(code, !!force))'), 'виклик не стає в чергу');
    assert.ok(src.includes('async function applyCodeToBlocksNow(code, force) {'), 'внутрішня функція відсутня');
});
