// NeoPixel: блоки з овальними комірками (створити, піксель, показати) і розбір назад з коду.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const { createSandbox, read } = require('./helpers/sandbox.js');

function setupNeo() {
    const env = createSandbox({ extensions: [], enabled: { pico: true }, locale: true });
    const { sb, w } = env;
    vm.runInContext(read('js/extensions/pico-library-blocks.js'), sb, { filename: 'pico-library-blocks.js' });
    const LIB = {};
    sb.PicoLibBlocks.defineLibraryBlocks({ PY: sb.PY, valueToCode: sb.valueToCode, escapeXml: sb.escapeXml,
        ident: sb.ident || ((b, n, d) => d), LIB_MODULES: LIB });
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

test('NeoPixel: створення, піксель з виразом у комірці і показ — код → блоки → код', () => {
    const { sb, w } = setupNeo();
    const code = 'import neopixel\nnp = neopixel.NeoPixel(machine.Pin(2), 8)\nnp[0] = (255, 0, 0)\nnp[(i + 1)] = (0, 255, 0)\nnp1.write()\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="np_create">'), xml);
    assert.ok(xml.includes('<block type="np_set">'), xml);
    assert.ok(xml.includes('<block type="np_write">'), xml);
    assert.equal(out, code);
});

test('NeoPixel: назва поза набором (np7x) не розпізнається — лишається сирим кодом', () => {
    const { sb } = setupNeo();
    const xml = sb.pythonToBlocklyXml('np7x = neopixel.NeoPixel(machine.Pin(2), 8)\n');
    assert.ok(!xml.includes('np_create'), xml);
});

test('NeoPixel: загальні змінні не містять імен NeoPixel (вони не в переліку змінних)', () => {
    const { sb, w } = setupNeo();
    const { xml } = roundtrip(sb, w, 'np = neopixel.NeoPixel(machine.Pin(2), 8)\n');
    assert.ok(!xml.includes('<variables>'), xml);
});

function loadOnlyLib() {
    const env = createSandbox({ extensions: [], enabled: { pico: true }, locale: true });
    const { sb } = env;
    vm.runInContext(read('js/extensions/pico-library-blocks.js'), sb, { filename: 'pico-library-blocks.js' });
    return { sb, w: env.w };
}

test('NeoPixel: розпізнавач працює одразу після завантаження файлу (без визначення блоків)', () => {
    const { sb } = loadOnlyLib();
    const xml = sb.pythonToBlocklyXml('np = neopixel.NeoPixel(machine.Pin(2), 8)\nnp[0] = (255, 0, 0)\nnp.write()\n');
    assert.ok(xml.includes('<block type="np_create">'), xml);
    assert.ok(xml.includes('<block type="np_set">'), xml);
    assert.ok(xml.includes('<block type="np_write">'), xml);
});

test('NeoPixel: пріоритет — конкуруючий розпізнавач, зареєстрований пізніше, не забирає рядок', () => {
    const { sb } = loadOnlyLib();
    sb.UpyHooks.on('lineRecognizer', (text, idx) => (text.startsWith('np') ? { xml: '<block type="fake"></block>', nextIdx: idx + 1 } : null));
    const xml = sb.pythonToBlocklyXml('np[0] = (255, 0, 0)\n');
    assert.ok(xml.includes('<block type="np_set">'), xml);
    assert.ok(!xml.includes('fake'), xml);
});

test('NeoPixel: рядок з іменем np, що не розпізнався, лишається сирим (не стає in list / встановити)', () => {
    const { sb } = loadOnlyLib();
    const xml = sb.pythonToBlocklyXml('np[0] = foo(1)\n');
    assert.ok(xml.includes('raw_python_line'), xml);
    assert.ok(!xml.includes('lists_setIndex'), xml);
    assert.ok(!xml.includes('variables_set'), xml);
});

test('NeoPixel: np.fill((r, g, b)) — код → блоки → код, блок є в палітрі', () => {
    const { sb, w } = setupNeo();
    const code = 'np.fill((255, 0, 0))\n';
    const { xml, out } = roundtrip(sb, w, code);
    assert.ok(xml.includes('<block type="np_fill">'), xml);
    assert.equal(out, code);
});

test('NeoPixel: np.fill з чотирма значеннями (RGBW) не розпізнається — лишається сирим', () => {
    const { sb } = loadOnlyLib();
    const xml = sb.pythonToBlocklyXml('np.fill((255, 0, 0, 0))\n');
    assert.ok(!xml.includes('np_fill'), xml);
});
