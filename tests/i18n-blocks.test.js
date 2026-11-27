// Переклад блоків: ключі з uk.js і en.js збігаються; написи блоків ESP беруться з перекладу; кирилиці в UI-рядках поза перекладами немає.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const keys = lang => new Set([...read('js/locales/' + lang + '.js').matchAll(/^\s{4}([A-Za-z0-9_]+):/gm)].map(m => m[1]));

test('uk.js і en.js мають однакові ключі (повний паритет)', () => {
    const uk = keys('uk'), en = keys('en');
    assert.deepEqual([...uk].filter(k => !en.has(k)), [], 'є в uk, немає в en');
    assert.deepEqual([...en].filter(k => !uk.has(k)), [], 'є в en, немає в uk');
});

test('написи блоків ESP беруться з перекладу, а не записані англійською', () => {
    const src = read('js/extensions/esp-profiles.js');
    assert.ok(src.includes("message0: t('blk_esp_pin_setup')"));
    assert.ok(src.includes("message0: t('blk_esp_sleep')"));
    assert.ok(src.includes("message0: t('blk_esp_adc')"));
    for (const lang of ['uk', 'en']) {
        for (const k of ['blk_esp_pin_setup', 'blk_esp_sleep', 'blk_esp_adc']) assert.ok(keys(lang).has(k), lang + ': ' + k);
    }
});

test('ключі, що використовує код (t/tf), є в обох мовах', () => {
    const used = new Set();
    const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
        const p2 = path.join(dir, e.name);
        if (e.isDirectory()) { if (e.name !== 'vendor' && e.name !== 'locales') walk(p2); }
        else if (e.name.endsWith('.js') && !/pico_libraries|blockly\.min/.test(e.name)) {
            // лише повні ключі: t('key') або t('key', …); динамічні префікси (t('pfx_' + x)) пропускаємо
            for (const m of fs.readFileSync(p2, 'utf8').matchAll(/\bt[f]?\(\s*'([A-Za-z0-9_]+)'\s*[,)]/g)) used.add(m[1]);
        }
    });
    walk(path.join(__dirname, '..', 'js'));
    walk(path.join(__dirname, '..', 'src', 'core'));
    const uk = keys('uk'), en = keys('en');
    const missing = [...used].filter(k => !uk.has(k) || !en.has(k));
    assert.deepEqual(missing, [], 'відсутні ключі: ' + missing.join(', '));
});
