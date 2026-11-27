// addBoardToDom викликається на елементі <xml> (не на документі): має створити <board> без помилок.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

test('addBoardToDom створює <board id="…"/> на елементі <xml> без помилки createElementNS', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src/core/project-io.js'), 'utf8');
    const start = src.indexOf('function addBoardToDom(dom) {');
    const end = src.indexOf('\n}\n', start) + 3;
    const fnSrc = src.slice(start, end);
    const dom = new JSDOM('<!doctype html><body></body>', { contentType: 'text/html' });
    const doc = new dom.window.DOMParser().parseFromString('<xml xmlns="https://developers.google.com/blockly/xml"><block type="x"/></xml>', 'text/xml');
    const root = doc.documentElement;
    const ctx = { window: { UPY_CURRENT_MCU: () => 'esp01' } };
    new Function('window', 'dom', fnSrc + '\naddBoardToDom(dom);')(ctx.window, root);
    const board = root.getElementsByTagName('board');
    assert.equal(board.length, 1, 'тег board не створено');
    assert.equal(board[0].getAttribute('id'), 'esp01');
});
