// Прошивка Pico: перевірка .uf2, перевірка диска RPI-RP2 і запис (з підміненим API папки).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const win = {};
new Function('window', 't', 'tf', 'outf', read('js/extensions/pico-uf2.js'))(win, k => k, k => k, () => {});
const U = win.PicoUf2;

function makeUf2(blocks, family) {
    const buf = new ArrayBuffer(512 * blocks);
    const dv = new DataView(buf);
    for (let i = 0; i < blocks; i++) {
        const o = i * 512;
        dv.setUint32(o, 0x0A324655, true); dv.setUint32(o + 4, 0x9E5D5157, true);
        dv.setUint32(o + 8, family === undefined ? 0 : 0x2000, true);
        dv.setUint32(o + 28, family || 0, true);
        dv.setUint32(o + 508, 0x0AB16F30, true);
    }
    return buf;
}
function fakeDir(files, failClose) {
    const written = {};
    return {
        written,
        async getFileHandle(name, opts) {
            if (files[name] === undefined && !(opts && opts.create)) throw new Error('NotFound');
            return {
                async getFile() { return { async text() { return files[name]; } }; },
                async createWritable() {
                    const chunks = [];
                    return { async write(c) { chunks.push(c.byteLength); }, async close() { if (failClose) throw new Error('gone'); written[name] = chunks.reduce((a, b) => a + b, 0); } };
                }
            };
        }
    };
}

test('inspectUf2: коректний файл RP2040 і RP2350', () => {
    const a = U.inspectUf2(makeUf2(4, 0xe48bff56));
    assert.deepEqual([a.ok, a.blocks, a.chip], [true, 4, 'RP2040']);
    assert.equal(U.inspectUf2(makeUf2(2, 0xe48bff59)).chip, 'RP2350');
    assert.equal(U.inspectUf2(makeUf2(1)).chip, null);
});

test('inspectUf2: відхиляє порожній, обрізаний і не-UF2 файли', () => {
    assert.equal(U.inspectUf2(new ArrayBuffer(0)).error, 'size');
    assert.equal(U.inspectUf2(new ArrayBuffer(100)).error, 'size');
    assert.equal(U.inspectUf2(new ArrayBuffer(1024)).error, 'magic');
    const bad = makeUf2(3, 0xe48bff56); new DataView(bad).setUint32(512 + 508, 0, true);
    assert.equal(U.inspectUf2(bad).error, 'magic');
});

test('checkBootDrive: диск завантажувача визначається за INFO_UF2.TXT, звичайна папка — ні', async () => {
    const ok = await U.checkBootDrive(fakeDir({ 'INFO_UF2.TXT': 'UF2 Bootloader v3.0\nModel: Raspberry Pi RP2\nBoard-ID: RPI-RP2\n' }));
    assert.deepEqual([ok.ok, ok.chip], [true, 'RP2040']);
    assert.equal((await U.checkBootDrive(fakeDir({ 'INFO_UF2.TXT': 'Model: Raspberry Pi RP2350\nBoard-ID: RP2350\n' }))).chip, 'RP2350');
    assert.equal((await U.checkBootDrive(fakeDir({ 'doc.txt': 'x' }))).ok, false);
});

test('writeUf2: пише весь файл частинами; помилка закриття після запису = плата перезавантажилась', async () => {
    const buf = makeUf2(1000, 0xe48bff56); // 512 000 байт — кілька чанків
    const d1 = fakeDir({}, false); const progress = [];
    const r1 = await U.writeUf2(d1, 'fw.uf2', buf, (a, b) => progress.push(a / b));
    assert.equal(d1.written['fw.uf2'], buf.byteLength);
    assert.equal(r1.rebooted, false);
    assert.equal(progress[progress.length - 1], 1);
    const r2 = await U.writeUf2(fakeDir({}, true), 'fw.uf2', buf);
    assert.equal(r2.rebooted, true);
});

test('кнопка Pico відкриває запис на диск (з запасною інструкцією), модуль підключено в index.htm, переклади є', () => {
    const p = read('js/extensions/pico-board-panel.js');
    assert.ok(p.includes('PicoUf2.open()') && p.includes('showUf2Instructions()'));
    const html = read('index.htm');
    assert.ok(html.indexOf('pico-uf2.js') > 0 && html.indexOf('pico-uf2.js') < html.indexOf('pico-board-panel.js'));
    const keys = [...read('js/extensions/pico-uf2.js').matchAll(/\bt\('(pico_uf2_\w+)'\)|\btf\('(pico_uf2_\w+)'/g)].map(m => m[1] || m[2]).concat(['pico_uf2_w1', 'pico_uf2_w2', 'pico_uf2_w3', 'pico_uf2_w4']);
    for (const lang of ['uk', 'en']) {
        const loc = read('js/locales/' + lang + '.js');
        for (const k of new Set(keys)) assert.ok(new RegExp('^\\s{4}' + k + ':', 'm').test(loc), lang + ': ' + k);
    }
});
