'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');

test('версія в js/version.js збігається з package.json і не є кандидатом', () => {
    const win = {};
    vm.runInNewContext(fs.readFileSync(path.join(root, 'js/version.js'), 'utf8'), { window: win });
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    assert.equal(win.UPYTH_VERSION, pkg.version);
    assert.match(pkg.version, /^\d+\.\d+\.\d+$/, 'версія без суфікса rc/alpha/beta');
});

test('index.htm підключає version.js і показує версію без вікна «Що нового»', () => {
    const html = fs.readFileSync(path.join(root, 'index.htm'), 'utf8');
    assert.match(html, /js\/version\.js/);
    for (const id of ['versionBtn', 'helpVersion']) assert.ok(html.includes('id="' + id + '"'), id);
    assert.ok(!/whatsNew|whatsnew/.test(html), 'вікно «Що нового» прибрано (воно є у довідці «?»)');
    for (const lang of ['uk', 'en']) {
        const loc = fs.readFileSync(path.join(root, 'js/locales', lang + '.js'), 'utf8');
        assert.match(loc, /help_version:/);
    }
});
