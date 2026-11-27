// Вбудовані бібліотеки Pico: каталог (pico.js), пакет (pico_libraries.js) і файли (libraries/).
const test = require('node:test');
const { readPicoSource } = require('./helpers/pico-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

function catalogEntries() {
    const src = readPicoSource();
    const out = [];
    const re = /\{ id: '([^']+)', name: '[^']*'(?:, nameKey: '[^']*')?(?:, requires: \[[^\]]*\])?, filename: (null|'[^']*'), builtin: (true|false)(?:, boards: \[[^\]]*\])?(, bundled: true)?/g;
    let m;
    while ((m = re.exec(src)) !== null) {
        out.push({ id: m[1], filename: m[2] === 'null' ? null : m[2].slice(1, -1), builtin: m[3] === 'true', bundled: !!m[4] });
    }
    return out;
}

function bundleKeys() {
    const sb = { window: {} };
    vm.runInNewContext(read('js/extensions/pico_libraries.js'), sb);
    return sb.window.UPY_PICO_BUNDLED_LIBRARIES;
}

test('кожна вбудована бібліотека каталогу має ключ у пакеті і файл у libraries/', () => {
    const bundled = catalogEntries().filter(e => e.bundled);
    const keys = bundleKeys();
    assert.ok(bundled.length >= 12, 'вбудованих бібліотек: ' + bundled.length);
    for (const e of bundled) {
        assert.ok(keys[e.id] !== undefined, 'немає ключа в пакеті: ' + e.id);
        assert.ok(fs.existsSync(path.join(root, 'libraries', e.filename)), 'немає файлу: ' + e.filename);
    }
});

test('пакет не містить зайвих ключів, яких немає в каталозі', () => {
    const ids = new Set(catalogEntries().filter(e => e.bundled).map(e => e.id));
    for (const k of Object.keys(bundleKeys())) assert.ok(ids.has(k), 'зайвий ключ: ' + k);
});

test('вміст пакету збігається з файлами libraries/ (пакет згенеровано)', () => {
    const keys = bundleKeys();
    const sample = [['sdcard', 'sdcard.py'], ['bmp280', 'bmp280.py'], ['st7789', 'st7789py.py'], ['lcd1602', 'machine_i2c_lcd.py'], ['umqtt_simple', path.join('umqtt', 'simple.py')]];
    for (const [id, rel] of sample) {
        assert.equal(keys[id], fs.readFileSync(path.join(root, 'libraries', rel), 'utf8'), id);
    }
});

test('генератор відтворює pico_libraries.js без змін', () => {
    const tmp = path.join(require('os').tmpdir(), 'pico_libraries_check.js');
    const script = [
        'import importlib.util, sys',
        `spec = importlib.util.spec_from_file_location("b", ${JSON.stringify(path.join(root, 'tools/build_pico_libraries.py'))})`,
        'm = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)',
        `m.OUT = ${JSON.stringify(tmp)}`,
        'm.main()',
    ].join('\n');
    const r = spawnSync('python3', ['-c', script], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(fs.readFileSync(tmp, 'utf8'), read('js/extensions/pico_libraries.js'));
});

test('BMP280: файл bmp280.py, опис без вологості (BMP280 її не вимірює)', () => {
    const e = catalogEntries().find(x => x.id === 'bmp280');
    assert.equal(e.filename, 'bmp280.py');
    assert.match(read('js/locales/uk.js'), /lib_desc_bmp280: 'Тиск і температура \(BMP280, Bosch\) — домашня метеостанція\.'/);
    assert.match(read('js/locales/uk.js'), /lib_desc_bmp280:[^\n]*(?<!вологість)/);
});

test('lcd1602 використовує machine_i2c_lcd.py і має залежність lcd_api', () => {
    const lcd = catalogEntries().find(x => x.id === 'lcd1602');
    assert.equal(lcd.filename, 'machine_i2c_lcd.py');
    assert.ok(catalogEntries().find(x => x.id === 'lcd_api' && x.bundled));
});
