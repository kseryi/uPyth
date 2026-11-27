// MCU_MODULES має бути на рівні модуля: доступна і перемиканню плат, і ensureModulesForXmlText.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/extensions.js'), 'utf8');

test('MCU_MODULES оголошено на верхньому рівні файлу, не всередині функції', () => {
    const m = src.match(/^const MCU_MODULES = \[[^\]]*\];/m);
    assert.ok(m, 'немає оголошення на верхньому рівні');
    assert.equal((src.match(/const MCU_MODULES =/g) || []).length, 1, 'оголошено більше одного разу');
});
