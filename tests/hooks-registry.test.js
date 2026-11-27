// Реєстр хуків: порядок, відсів дублікатів, prepend, list; старі масиви window.UPY_* більше не використовуються.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createSandbox } = require('./helpers/sandbox.js');

test('реєстр: on без дублікатів, prepend на початок, list у порядку', () => {
    const { sb } = createSandbox({});
    const f1 = () => 1, f2 = () => 2, f3 = () => 3;
    sb.UpyHooks.on('lineRecognizer', f1);
    sb.UpyHooks.on('lineRecognizer', f2);
    sb.UpyHooks.on('lineRecognizer', f1);      // дублікат — ігнорується
    sb.UpyHooks.prepend('lineRecognizer', f3); // на початок
    const got = Array.from(sb.UpyHooks.list('lineRecognizer'));   // масив з іншого контексту vm
    assert.equal(got.length, 3);
    assert.ok(got[0] === f3 && got[1] === f1 && got[2] === f2, 'порядок обробників');
});

test('реєстр: list повертає живий масив (ітерація бачить нові обробники)', () => {
    const { sb } = createSandbox({});
    const arr = sb.UpyHooks.list('runHandler');
    sb.UpyHooks.on('runHandler', { x: 1 });
    assert.equal(arr.length, 1);
});

test('старі масиви window.UPY_* (розпізнавачі, обробники, секції, PARSE_START) не використовуються поза коментарями', () => {
    const root = path.join(__dirname, '..');
    const files = [];
    const walk = d => fs.readdirSync(d).forEach(n => {
        const p = path.join(d, n);
        if (fs.statSync(p).isDirectory()) { if (n !== 'vendor' && n !== 'node_modules') walk(p); }
        else if (p.endsWith('.js') && !p.endsWith('blockly.min.js')) files.push(p);
    });
    walk(path.join(root, 'js')); walk(path.join(root, 'src'));
    const re = /(?:window|root)\.UPY_(BLOCK_REDEFINERS|LINE_RECOGNIZERS|EXPR_RECOGNIZERS|RUN_HANDLERS|MODAL_EXTRA_SECTIONS|PARSE_START)\b/;
    const bad = [];
    for (const f of files) {
        fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
            const s = l.trim();
            if (re.test(l) && !s.startsWith('//') && !s.startsWith('*')) bad.push(path.relative(root, f) + ':' + (i + 1));
        });
    }
    assert.deepEqual(bad, []);
});
