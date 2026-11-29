// Ліміт зображень у теорії уроку і ліміти zip-пакета узгоджені: MD із зображенням (base64) має поміститися у файл архіву.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
require(path.join(root, 'js/zip-lite.js'));
const ZipLite = globalThis.ZipLite;

test('ліміт зображення в редакторі теорії — 2 МБ, і текст у локалях збігається з ним', () => {
    const src = read('js/theory-editor.js');
    assert.match(src, /MAX_IMAGE_BYTES = 2 \* 1024 \* 1024/);
    assert.match(read('js/locales/uk.js'), /te_too_big: '[^']*макс\. 2 МБ/);
    assert.match(read('js/locales/en.js'), /te_too_big: '[^']*max 2 MB/);
    assert.match(read('js/locales/uk.js'), /te_image_hint: '[^']*до 2 МБ/);
    assert.match(read('js/locales/en.js'), /te_image_hint: '[^']*up to 2 MB/);
});

test('MD з найбільшим зображенням (base64 = 4/3) вміщується в ліміт файлу zip-пакета', () => {
    const maxImage = 2 * 1024 * 1024;
    const mdWithImage = Math.ceil(maxImage * 4 / 3) + 64 * 1024; // + текст уроку
    assert.ok(mdWithImage <= ZipLite.LIMITS.MAX_ENTRY_BYTES, 'ліміт файлу в zip замалий для MD із зображенням');
    assert.ok(ZipLite.LIMITS.MAX_TOTAL_BYTES >= ZipLite.LIMITS.MAX_ENTRY_BYTES * 2);
});
