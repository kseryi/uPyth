// Читання файлу з плати для відкриття в редакторі (js/extensions/pico.js)
const test = require('node:test');
const { readPicoSource } = require('./helpers/pico-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const src = readPicoSource();

function extractClass(name) {
    const start = src.indexOf('class ' + name + ' {');
    assert.ok(start !== -1, 'клас ' + name + ' не знайдено');
    let depth = 0;
    for (let i = start; i < src.length; i++) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
    }
    throw new Error('не закрито клас');
}

test('readFile надсилає код, що друкує вміст файлу без додаткового переносу', async () => {
    const sandbox = { console, TextEncoder, TextDecoder, setTimeout, Promise, Error, JSON, String, Array, Object };
    vm.runInNewContext(extractClass('PicoSerial') + '\nthis.PicoSerialClass = PicoSerial;', sandbox);
    const ps = new sandbox.PicoSerialClass();
    let sent = null;
    ps.run = async code => { sent = code; return 'print(1)\n'; };
    const text = await ps.readFile('main.py');
    assert.equal(text, 'print(1)\n');
    assert.match(sent, /open\("main\.py"\)\.read\(\), end=''/);
});

test('подвійний клік по імені файлу відкриває його в редакторі', () => {
    assert.match(src, /label\.addEventListener\('dblclick', \(\) => openFileFromBoard\(name\)\)/);
    assert.match(src, /function openFileFromBoard\(name\)/);
    assert.match(src, /applyCodeToBlocks\(text\)/);
});

test('для файлів, що не .py, є повідомлення, а не відкриття', () => {
    assert.match(src, /\\\.py\$\/i\.test\(name\)/);
    assert.match(src, /pico_open_only_py/);
});

test('переклади нових повідомлень є в uk і en', () => {
    for (const lang of ['uk', 'en']) {
        const d = fs.readFileSync(path.join(root, 'js/locales/' + lang + '.js'), 'utf8');
        for (const k of ['pico_open_hint', 'pico_open_only_py', 'pico_open_confirm']) {
            assert.match(d, new RegExp(k + ':'), lang + ' ' + k);
        }
    }
});
