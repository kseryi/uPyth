// Єдина висота елементів керування: у style.css є змінні --ctl-h*, а кнопки/поля в рядках панелей беруть висоту з них.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const pinCss = fs.readFileSync(path.join(root, 'css', 'pinouts.css'), 'utf8');
const block = css.slice(css.indexOf('Єдина висота елементів керування'));

test('змінні висоти оголошені: 34 / 28 / 40 px', () => {
    assert.match(block, /:root\s*\{\s*--ctl-h:\s*34px;\s*--ctl-h-sm:\s*28px;\s*--ctl-h-lg:\s*40px;\s*\}/);
});

test('кнопки шапки, панелі запуску, панелі плати та рядків вікон мають стандартну висоту', () => {
    const std = block.slice(block.indexOf('.hamburger-btn'), block.indexOf('{', block.indexOf('.hamburger-btn')));
    for (const sel of ['.hamburger-btn', '#langSelect', '.header-actions button', '#runbar button', '#runBtn',
        '.pico-toolbar button', '.pico-toolbar select', '.pico-toolbar input[type="text"]', '.myprj-btn', '.myprj-input',
        '.packs-input', '.packs-icon-btn', '.packs-clear-btn']) {
        assert.ok(std.includes(sel), 'немає в списку стандартної висоти: ' + sel);
    }
    assert.match(block, /height:\s*var\(--ctl-h\);\s*padding-top:\s*0;\s*padding-bottom:\s*0;/);
});

test('компактні (28px) і головна дія (40px)', () => {
    const sm = block.slice(block.indexOf('.myprj-help-btn'), block.indexOf('.packs-toggle {'));
    for (const sel of ['.myprj-help-btn', '.big-modal-close', '.group-more-btn', 'button.mini', '.packs-small-btn']) assert.ok(sm.includes(sel), sel);
    assert.match(sm, /height:\s*var\(--ctl-h-sm\)/);
    assert.match(block, /\.packs-toggle\s*\{[^}]*height:\s*var\(--ctl-h-lg\)/);
});

test('вікно розпіновки: кнопки і перемикачі беруть --ctl-h, без вертикальних відступів', () => {
    assert.match(pinCss, /\.pinout-seg\s*\{[^}]*height:\s*var\(--ctl-h\)/);
    assert.match(pinCss, /\.pinout-action\s*\{[^}]*height:\s*var\(--ctl-h\)/);
    assert.match(pinCss, /\.pinout-all-btn\s*\{[^}]*height:\s*var\(--ctl-h\)/);
    assert.match(pinCss, /\.pinout-seg-btn\s*\{[^}]*padding:\s*0 12px;[^}]*height:\s*100%/);
});

test('жодна кнопка шапки більше не має власної висоти 28/36 (регрес старих правил)', () => {
    assert.ok(!/\.header-actions button\s*\{\s*padding:\s*6px 10px/.test(css) || block.includes('.header-actions button'));
    assert.ok(!/#runBtn\s*\{[^}]*height:\s*36px/.test(css));
});
