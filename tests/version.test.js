'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');

test('версія в js/version.js збігається з package.json', () => {
    const win = {};
    for (const f of ['js/version.js', 'js/locales/whatsnew.js']) vm.runInNewContext(fs.readFileSync(path.join(root, f), 'utf8'), { window: win });
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    assert.equal(win.UPYTH_VERSION, pkg.version);
    assert.ok(win.UPYTH_WHATS_NEW.length > 0);
    for (const rel of win.UPYTH_WHATS_NEW) {
        assert.ok(rel.uk.length > 0 && rel.uk.length === rel.en.length, 'uk і en мають однакову кількість пунктів');
    }
});

test('index.htm підключає version.js і містить елементи версії та «Що нового»', () => {
    const html = fs.readFileSync(path.join(root, 'index.htm'), 'utf8');
    assert.match(html, /js\/version\.js/);
    for (const id of ['versionBtn', 'helpVersion', 'whatsNewModal', 'whatsNewBody']) assert.ok(html.includes('id="' + id + '"'), id);
    for (const lang of ['uk', 'en']) {
        const loc = fs.readFileSync(path.join(root, 'js/locales', lang + '.js'), 'utf8');
        for (const k of ['title_whats_new', 'help_version', 'btn_whats_new', 'whats_new_title']) assert.match(loc, new RegExp(k + ':'));
    }
});
