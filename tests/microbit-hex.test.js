// Прошивка micro:bit: розбір Intel HEX / Universal Hex (синтетичні файли), перевірка диска MICROBIT і запис.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const win = { addEventListener() {} };
new Function('window', 'document', 't', 'tf', 'outf', read('js/extensions/microbit-hex.js'))(win, {}, k => k, k => k, () => {});
const vm = require('vm');
const H = win.MicrobitHex;

function rec(type, addr, data) {
    const b = [data.length, (addr >> 8) & 255, addr & 255, type].concat(data);
    let sum = 0; b.forEach(x => { sum += x; });
    b.push((256 - (sum & 255)) & 255);
    return ':' + b.map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
}
const ascii = s => Array.from(s).map(c => c.charCodeAt(0));
const EOF = rec(1, 0, []);
const hex = (...lines) => lines.join('\n') + '\n';
const v1 = hex(rec(4, 0, [0, 0]), rec(0, 0, ascii('MicroPython v1.9')), rec(4, 0, [0, 3]), rec(0, 0, [1, 2, 3, 4]), EOF);
const v2 = hex(rec(4, 0, [0, 0]), rec(0, 0, ascii('MicroPython v1.9')), rec(4, 0, [0, 6]), rec(0, 0, [1, 2, 3, 4]), EOF);

test('inspectHex: один образ — плата за адресами, є підпис MicroPython', () => {
    const a = H.inspectHex(v1);
    assert.deepEqual([a.ok, a.universal, a.boards, a.micropython], [true, false, ['V1'], true]);
    assert.deepEqual(H.inspectHex(v2).boards, ['V2']);
    assert.equal(H.inspectHex(v1).bytes, 20);
});

test('inspectHex: Universal Hex — плати з ідентифікаторів 0x9901 і 0x9903', () => {
    const u = hex(rec(0x0a, 0, [0x99, 0x01, 0, 0]), rec(0, 0, [1]), rec(0x0a, 0, [0x99, 0x03, 0, 0]), rec(0, 0, [2]), EOF);
    const r = H.inspectHex(u);
    assert.deepEqual([r.ok, r.universal, r.boards], [true, true, ['V1', 'V2']]);
    assert.deepEqual(H.inspectHex(hex(rec(0x0a, 0, [0x99, 0x03, 0, 0]), EOF)).boards, ['V2']);
});

test('inspectHex: порожній, не-hex, помилка контрольної суми і відсутній кінець', () => {
    assert.equal(H.inspectHex('').error, 'empty');
    assert.equal(H.inspectHex('hello world\n').error, 'format');
    const bad = v1.replace(/\n:00000001FF/, '\n:00000001FE');
    assert.equal(H.inspectHex(bad).error, 'checksum');
    assert.equal(H.inspectHex(hex(rec(0, 0, [1, 2]))).error, 'no_eof');
    assert.equal(H.inspectHex(v1).error, undefined);
});

test('inspectHex: дані поза Flash (UICR) не збільшують розмір образу', () => {
    const r = H.inspectHex(hex(rec(4, 0, [0x10, 0x00]), rec(0, 0, [1, 2, 3]), rec(4, 0, [0, 0]), rec(0, 0, [9]), EOF));
    assert.equal(r.maxAddr, 1);
    assert.deepEqual(r.boards, ['V1']);
});

function fakeDir(files, name, failClose) {
    const written = {};
    return {
        name, written,
        async getFileHandle(n, opts) {
            if (files[n] === undefined && !(opts && opts.create)) throw new Error('NotFound');
            return {
                async getFile() { return { async text() { return files[n]; } }; },
                async createWritable() {
                    let total = 0;
                    return { async write(c) { total += c.byteLength; }, async close() { if (failClose) throw new Error('gone'); written[n] = total; } };
                },
            };
        },
    };
}

test('checkMicrobitDrive: диск MICROBIT визначається, плата береться з Unique ID', async () => {
    const r = await H.checkMicrobitDrive(fakeDir({ 'DETAILS.TXT': 'Version: 0254\nUnique ID: 990300001234\nDaplink Mode: Interface\n' }, 'MICROBIT'));
    assert.deepEqual([r.ok, r.board], [true, 'V2']);
    assert.equal((await H.checkMicrobitDrive(fakeDir({ 'MICROBIT.HTM': '<html>' }, 'MICROBIT'))).ok, true);
});

test('checkMicrobitDrive: чужа папка і режим MAINTENANCE відхиляються', async () => {
    assert.equal((await H.checkMicrobitDrive(fakeDir({}, 'Documents'))).error, 'not_microbit');
    assert.equal((await H.checkMicrobitDrive(fakeDir({ 'DETAILS.TXT': 'Daplink Mode: Bootloader\n' }, 'MAINTENANCE'))).error, 'maintenance');
});

test('writeHex: записує файл частинами; помилка закриття після запису — перезавантаження, а не збій', async () => {
    const data = new Uint8Array(150 * 1024).buffer;
    const d = fakeDir({}, 'MICROBIT');
    const r = await H.writeHex(d, 'mp.hex', data);
    assert.equal(r.rebooted, false);
    assert.equal(d.written['mp.hex'], data.byteLength);
    assert.equal((await H.writeHex(fakeDir({}, 'MICROBIT', true), 'mp.hex', data)).rebooted, true);
});

// ---- buildHex: логіка вибору плати й помилок (бібліотеку microbit-fs підміняємо) ----
function fakeFs(opts) {
    opts = opts || {};
    const calls = { images: null, written: [] };
    class Fs {
        constructor(images) { calls.images = images; }
        getStorageRemaining() { return opts.free === undefined ? 1000 : opts.free; }
        write(name, bytes) { if (opts.full) throw new Error('There is no storage space left.'); calls.written.push([name, bytes.length]); }
        getIntelHex(id) { return 'INTEL:' + id; }
        getUniversalHex() { return 'UNIVERSAL'; }
    }
    return { lib: { MicropythonFsHex: Fs, separateUniversalHex: () => [{ hex: 'a', boardId: 0x9900 }, { hex: 'b', boardId: 0x9903 }] }, calls };
}
const uni = hex(rec(0x0a, 0, [0x99, 0x00, 0, 0]), rec(0, 0, ascii('MicroPython v1.9')), rec(0x0a, 0, [0x99, 0x03, 0, 0]), rec(0, 0, [2]), EOF);

test('buildHex: плата відома — звичайний hex саме для неї; невідома — Universal', () => {
    const f1 = fakeFs();
    const r1 = H.buildHex(uni, [{ name: 'main.py', content: 'print(1)\n' }], 'V2', f1.lib);
    assert.deepEqual([r1.ok, r1.hex, r1.universal, r1.boards], [true, 'INTEL:' + 0x9903, false, ['V2']]);
    assert.equal(f1.calls.images.length, 1);
    const f2 = fakeFs();
    const r2 = H.buildHex(uni, [{ name: 'main.py', content: 'x' }], null, f2.lib);
    assert.deepEqual([r2.ok, r2.hex, r2.universal], [true, 'UNIVERSAL', true]);
});

test('buildHex: одиночний hex — плата за адресами; чужа плата — помилка board', () => {
    const f = fakeFs();
    const r = H.buildHex(v1, [{ name: 'main.py', content: 'x' }], 'V1', f.lib);
    assert.equal(r.hex, 'INTEL:' + 0x9900);
    const bad = H.buildHex(v1, [{ name: 'main.py', content: 'x' }], 'V2', fakeFs().lib);
    assert.deepEqual([bad.ok, bad.error, bad.board], [false, 'board', 'V2']);
});

test('buildHex: файли кодуються в UTF-8, помилки firmware / nospace / fs', () => {
    const f = fakeFs();
    H.buildHex(v1, [{ name: 'main.py', content: '# Привіт' }, { name: 'maqueen.py', content: 'x=1' }], 'V1', f.lib);
    assert.deepEqual(f.calls.written, [['main.py', 2 + 6 * 2], ['maqueen.py', 3]]);
    assert.equal(H.buildHex('nonsense', [], 'V1', fakeFs().lib).error, 'firmware');
    assert.equal(H.buildHex(hex(rec(0, 0, [1, 2]), EOF), [], 'V1', fakeFs().lib).error, 'firmware');   // без MicroPython
    assert.equal(H.buildHex(v1, [{ name: 'main.py', content: 'x' }], 'V1', fakeFs({ full: true }).lib).error, 'nospace');
    assert.equal(H.buildHex(v1, [], 'V1', null).error, 'fs');
});

// Повна перевірка на вбудованій прошивці MicroPython (assets/firmware); MB_FIRMWARE_HEX=/шлях/до/universal.hex — інший файл
test('buildHex + справжня прошивка: main.py і всі бібліотеки вкладаються, результат — валідний hex', () => {
    const w = {};
    vm.runInNewContext(read('js/vendor/microbit-fs/microbit-fs.min.js'), { window: w, TextEncoder, TextDecoder, Uint8Array, console });
    const fw = fs.readFileSync(process.env.MB_FIRMWARE_HEX || path.join(__dirname, '..', 'assets/firmware/microbit-micropython.hex'), 'utf8');
    const files = [{ name: 'main.py', content: 'from microbit import *\ndisplay.scroll("Привіт")\n' }, { name: 'maqueen.py', content: read('libraries/maqueen.py') }, { name: 'mb_ssd1306.py', content: read('libraries/mb_ssd1306.py') }, { name: 'mb_lcd1602.py', content: read('libraries/mb_lcd1602.py') }];
    for (const board of ['V1', 'V2', null]) {
        const r = H.buildHex(fw, files, board, w.MicrobitFs);
        assert.equal(r.ok, true, board + ' ' + r.error + ' ' + r.message);
        const i = H.inspectHex(r.hex);
        assert.equal(i.ok, true);
        assert.equal(i.micropython, true);
        assert.deepEqual(i.boards, board ? [board] : ['V1', 'V2']);
    }
});

test('вбудована прошивка: Universal Hex V1 + V2, завантажується за замовчуванням', async () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'assets/firmware/microbit-micropython.hex'), 'utf8');
    const r = H.inspectHex(text);
    assert.deepEqual([r.ok, r.universal, r.micropython, r.boards], [true, true, true, ['V1', 'V2']]);
    win.fetch = async () => ({ ok: true, text: async () => text });
    const fw = await H.loadFirmware();
    assert.deepEqual(fw.boards, ['V1', 'V2']);
});

// ---- WebUSB: підключення і прошивання (бібліотека microbit-connection підмінена) ----
function usbHarness(opts) {
    opts = opts || {};
    const w = { addEventListener() {}, navigator: opts.noUsb ? {} : { usb: {} }, loadExtensionScript: async () => {} };
    const out = [];
    const flashed = [];
    let downloaded = null;
    const listeners = {};
    const connection = {
        addEventListener(type, fn) { listeners[type] = fn; },
        async connect() { if (opts.failConnect) { const e = new Error('boom'); e.code = 'connection-error'; throw e; } if (opts.cancel) { const e = new Error('x'); e.code = 'no-device-selected'; throw e; } listeners.status && listeners.status({ status: 'Connected' }); },
        async disconnect() { listeners.status && listeners.status({ status: 'Disconnected' }); },
        async flash(source, o) { const hexV2 = await source('V2'); flashed.push(hexV2); o.progress('FullFlashing', 1); },
    };
    w.MicrobitConnection = { createUSBConnection: () => connection, DeviceSelectionMode: { AlwaysAsk: 'AlwaysAsk' }, ConnectionStatus: { Connected: 'Connected', Connecting: 'Connecting' } };
    vm.runInNewContext(read('js/vendor/microbit-fs/microbit-fs.min.js'), { window: w, TextEncoder, TextDecoder, Uint8Array, console });
    const fwText = fs.readFileSync(path.join(__dirname, '..', 'assets/firmware/microbit-micropython.hex'), 'utf8');
    w.fetch = async () => ({ ok: true, text: async () => fwText });
    w.UPY_LIBRARY_FILES = async () => [{ filename: 'mb_servo.py', content: read('libraries/mb_servo.py') }];
    const doc = { getElementById: id => (id === 'code' ? { value: 'from microbit import *\ndisplay.scroll("Hi")\n' } : null), createElement: () => ({ click() { downloaded = true; }, remove() {} }), body: { appendChild() {} } };
    const g = { URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} }, Blob: class {} };
    new Function('window', 'document', 't', 'tf', 'outf', 'URL', 'Blob', read('js/extensions/microbit-hex.js'))(w, doc, k => k, (k, p) => k + JSON.stringify(p || {}), s => out.push(s), g.URL, g.Blob);
    return { win: w, H: w.MicrobitHex, out, flashed, wasDownloaded: () => downloaded };
}

test('WebUSB: «Завантажити код» підключає плату, збирає образ для V2 і прошиває', async () => {
    const h = usbHarness();
    assert.equal(h.H.usbSupported(), true);
    const r = await h.H.uploadCode({});
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.equal(h.H.getStatus(), 'connected');
    assert.equal(h.flashed.length, 1);
    const info = h.H.inspectHex(h.flashed[0]);
    assert.deepEqual([info.ok, info.universal, info.boards], [true, false, ['V2']]);
    assert.ok(h.out.join('').includes('mb_usb_done'));
});

test('WebUSB: закрите вікно вибору пристрою — не помилка, прошивання не починається', async () => {
    const h = usbHarness({ cancel: true });
    const r = await h.H.uploadCode({});
    assert.equal(r.ok, false);
    assert.equal(h.flashed.length, 0);
    assert.ok(h.out.join('').includes('mb_up_cancelled'));
});

test('без WebUSB (Firefox, Safari) і «Зберегти .hex»: файл завантажується, плата не потрібна', async () => {
    for (const opts of [{ noUsb: true }, {}]) {
        const h = usbHarness(opts);
        const r = await h.H.uploadCode({ saveOnly: !opts.noUsb ? true : false });
        assert.equal(r.ok, true);
        assert.equal(h.wasDownloaded(), true);
        assert.equal(h.flashed.length, 0);
        assert.deepEqual(h.H.inspectHex(r.hex).boards, ['V1', 'V2']);
    }
});

test('вбудована прошивка: є ліцензійний запис у THIRD_PARTY_LICENSES.md', () => {
    const third = read('THIRD_PARTY_LICENSES.md');
    assert.ok(third.includes('assets/firmware/microbit-micropython.hex'));
});

test('запасний режим: USB не вдався — «Записувати на диск MICROBIT» і «Завантажити код» копіює .hex на диск для його плати', async () => {
    const h = usbHarness({ failConnect: true });
    const dir = fakeDir({ 'DETAILS.TXT': 'Unique ID: 990300001234\nDaplink Mode: Interface\n' }, 'MICROBIT');
    h.win.showDirectoryPicker = async () => dir;
    assert.deepEqual(await h.H.uploadCode({}), { ok: false, error: 'notconnected' });
    assert.equal(h.H.usbFailed(), true);
    assert.ok(h.out.join('').includes('mb_usb_try_drive'));
    assert.ok(h.out.join('').includes('boom'), 'у журналі має бути технічна причина помилки');
    assert.equal(await h.H.connectDrive(), true);
    assert.equal(h.H.getStatus(), 'drive');
    const r = await h.H.uploadCode({});
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.ok(dir.written['uPyth-microbit.hex'] > 100000);
    assert.deepEqual(h.H.inspectHex(r.hex).boards, ['V2']);
    assert.equal(h.flashed.length, 0);
});
