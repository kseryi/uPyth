// Кнопка Flash для Raspberry Pi Pico: інструкція UF2 (без esptool), кнопка видима на Pico, переклади.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('Pico має прапорець flash: true, тобто кнопка Flash видима', () => {
    assert.match(read('js/extensions/pico.js'), /id: 'pico', img: 'assets\/boards\/rpi_pico\.svg', name: 'Raspberry Pi Pico', flash: true/);
});

test('для Pico кнопка має id picoUf2Btn, а не picoFlashBtn (esptool її не чіпає)', () => {
    const p = read('js/extensions/pico-board-panel.js');
    assert.ok(p.includes("cfg.id === 'pico'") && p.includes('id="picoUf2Btn"'), 'немає кнопки UF2 для Pico');
    assert.ok(p.includes("querySelector('#picoUf2Btn')") && p.includes('showUf2Instructions'), 'обробник не підключено');
});

test('інструкція UF2: чотири кроки і посилання, переклади uk і en', () => {
    const p = read('js/extensions/pico-board-panel.js');
    assert.ok(p.includes("[1, 2, 3, 4].map(n => n + '. ' + t('pico_uf2_step' + n))"), 'кроки не виводяться');
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        for (const k of ['pico_uf2_btn', 'pico_uf2_title', 'pico_uf2_step1', 'pico_uf2_step2', 'pico_uf2_step3', 'pico_uf2_step4', 'pico_uf2_link']) {
            assert.ok(new RegExp('^\\s{4}' + k + ':', 'm').test(src), lang + ': ' + k);
        }
    }
});
