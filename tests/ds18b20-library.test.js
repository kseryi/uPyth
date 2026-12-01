// Бібліотека DS18B20 (onewire + ds18x20): плитка, блоки, двосторонній розбір, допуск для ESP-01, переклади.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const { createSandbox, read } = require('./helpers/sandbox.js');

function setup(board) {
    const env = createSandbox({ extensions: [], enabled: { [board]: true }, locale: true });
    const { sb, w } = env;
    vm.runInContext(read('js/extensions/pico-library-blocks.js'), sb, { filename: 'pico-library-blocks.js' });
    sb.PicoLibBlocks.defineLibraryBlocks({ PY: sb.PY, valueToCode: sb.valueToCode, escapeXml: sb.escapeXml,
        ident: sb.ident || ((b, n, d) => d), LIB_MODULES: {} });
    return { sb, w };
}
function roundtrip(sb, w, code) {
    const xml = sb.pythonToBlocklyXml(code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    return { xml, out };
}

const CODE = [
    'import onewire\n',
    'import ds18x20\n',
    'ds = ds18x20.DS18X20(onewire.OneWire(machine.Pin(2)))\n',
    'roms = ds.scan()\n',
    'ds.convert_temp()\n',
    'time.sleep_ms(750)\n',
    't = ds.read_temp(roms[0])\n',
].join('');

for (const board of ['pico', 'esp32', 'esp01']) {
    test('DS18B20 на платі ' + board + ': код → блоки → код без змін і з окремими блоками', () => {
        const { sb, w } = setup(board);
        const r = roundtrip(sb, w, CODE);
        assert.equal(r.out, CODE);
        for (const t of ['ds18b20_create', 'ds18b20_scan', 'ds18b20_convert', 'ds18b20_temp']) assert.ok(r.xml.includes('<block type="' + t + '">'), t);
        assert.ok(!r.xml.includes('raw_python'), 'не має бути сірих блоків');
    });
}

test('значення read_temp у виразі, напр. round(...) і print(...)', () => {
    const { sb, w } = setup('esp01');
    const code = 'ds = ds18x20.DS18X20(onewire.OneWire(machine.Pin(2)))\nroms = ds.scan()\nprint(ds.read_temp(roms[0]))\n';
    const r = roundtrip(sb, w, code);
    assert.equal(r.out, code);
    assert.ok(r.xml.includes('ds18b20_temp'));
});

test('scan() без створеного DS18X20 (напр. i2c.scan) не стає блоком DS18B20', () => {
    const { sb } = setup('pico');
    const xml = sb.pythonToBlocklyXml('devices = i2c.scan()\n');
    assert.ok(!xml.includes('ds18b20_scan'), xml);
});

test('каталог, профіль ESP-01, відповідність імпортів і переклади', () => {
    const cat = read('js/extensions/pico-catalog.js');
    const entry = cat.split('\n').find(l => l.includes("id: 'ds18b20'"));
    assert.ok(entry, 'немає запису в каталозі');
    for (const b of ['pico', 'esp32', 'esp8266', 'esp01']) assert.ok(entry.includes("'" + b + "'"), b);
    assert.ok(/builtin: true/.test(entry) && /hasBlocks: true/.test(entry));
    assert.match(read('js/extensions/esp-profiles.js'), /allowedLibraries: \['dht', 'ds18b20', 'webserver'\]/);
    const ext = read('js/extensions.js');
    assert.match(ext, /onewire: 'ds18b20'/);
    assert.match(ext, /ds18x20: 'ds18b20'/);
    for (const f of ['uk', 'en']) {
        const loc = read('js/locales/' + f + '.js');
        for (const k of ['blk_ds18b20_create', 'blk_ds18b20_scan', 'blk_ds18b20_convert', 'blk_ds18b20_temp', 'blkcat_ds18b20', 'lib_desc_ds18b20', 'lib_ds18b20_name']) {
            assert.ok(loc.includes('    ' + k + ':'), f + ': немає ' + k);
        }
    }
});
