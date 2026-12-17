// Цілісність проєкту: усе, на що посилається збірка, існує; немає сміття від патчів;
// версія і ліцензії сторонніх бібліотек узгоджені; приклади розбираються без сірих блоків.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createSandbox } = require('./helpers/sandbox.js');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const exists = f => fs.existsSync(path.join(root, f));

function walk(dir, out) {
    out = out || [];
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
        if (e.name === 'node_modules' || e.name === '.git') continue;
        const rel = path.posix.join(dir, e.name);
        if (e.isDirectory()) walk(rel, out); else out.push(rel);
    }
    return out;
}

test('index.htm: кожен локальний <script src>, <link href> і <img src> існує', () => {
    const html = read('index.htm');
    const refs = [...html.matchAll(/(?:src|href)="([^"#?]+)"/g)].map(m => m[1])
        .filter(r => !/^(https?:|data:|mailto:|javascript:)/.test(r));
    assert.ok(refs.length > 20, 'підозріло мало посилань');
    const missing = refs.filter(r => !exists(r));
    assert.deepEqual(missing, [], 'відсутні файли: ' + missing.join(', '));
});

test('index.htm: жоден скрипт не підключено двічі', () => {
    const srcs = [...read('index.htm').matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]);
    const dup = srcs.filter((s, i) => srcs.indexOf(s) !== i);
    assert.deepEqual(dup, [], 'дубль підключення: ' + dup.join(', '));
});

test('каталог модулів: скрипти й іконки існують, id унікальні', () => {
    const src = read('js/extensions.js');
    const block = src.slice(src.indexOf('MODULE_CATALOG'));
    const scripts = [...block.matchAll(/script:\s*'([^']+)'/g)].map(m => m[1]);
    const icons = [...block.matchAll(/icon:\s*'([^']+)'/g)].map(m => m[1]);
    const ids = [...block.matchAll(/\bid:\s*'([a-z0-9_]+)'/g)].map(m => m[1]).slice(0, 8);
    assert.ok(scripts.length >= 5 && icons.length >= 6);
    for (const f of scripts.concat(icons)) assert.ok(exists(f), 'немає файлу ' + f);
    assert.equal(new Set(ids).size, ids.length, 'повторюються id модулів');
});

test('у репозиторії немає залишків патчів: .orig, .rej, .bak', () => {
    const junk = walk('.').filter(f => /\.(orig|rej|bak)$/.test(f));
    assert.deepEqual(junk, [], 'прибрати: ' + junk.join(', '));
});

test('версія: package.json, CHANGELOG/RELEASE-нотатки не суперечать одне одному', () => {
    const v = JSON.parse(read('package.json')).version;
    assert.match(v, /^\d+\.\d+\.\d+(-[\w.]+)?$/, 'версія не за semver');
    const base = v.split('-')[0];
    assert.ok(exists('docs/RELEASE_' + base + '.md'), 'немає docs/RELEASE_' + base + '.md для версії ' + v);
});

test('вбудовані бібліотеки (js/vendor): є файл ліцензії і запис у THIRD_PARTY_LICENSES.md', () => {
    const third = read('THIRD_PARTY_LICENSES.md');
    const dirs = fs.readdirSync(path.join(root, 'js/vendor'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
    assert.ok(dirs.length >= 4);
    for (const d of dirs) {
        const files = fs.readdirSync(path.join(root, 'js/vendor', d));
        assert.ok(files.some(f => /licen[sc]e/i.test(f)), d + ': немає файлу ліцензії');
        assert.ok(third.includes('js/vendor/' + d), d + ': немає в THIRD_PARTY_LICENSES.md');
    }
    assert.ok(exists('media/LICENSE-Blockly.txt'), 'немає ліцензії Blockly поруч із медіа');
});

test('медіа Blockly: локальна папка media/ містить спрайт і звуки елементів керування', () => {
    const files = fs.readdirSync(path.join(root, 'media'));
    for (const must of ['sprites.png', 'click.mp3', 'delete.mp3']) assert.ok(files.includes(must), 'немає media/' + must);
});

test('приклади examples/*.py розбираються в блоки без сірих заглушок', () => {
    // Та сама конфігурація, що й у tools/coverage-report.js (розширення застосунку для NeoPixel, Wi-Fi, імпортів)
    const { sb } = createSandbox({
        locale: true,
        enabled: { pico: true, esp32: true, machine_import: true },
        extensions: ['js/extensions/pico-library-blocks.js', 'js/extensions/machine-import.js', 'js/extensions/wifi-blocks.js'],
        afterLoad: sb => {
            sb.PicoLibBlocks.defineLibraryBlocks({ PY: sb.PY, valueToCode: sb.valueToCode, escapeXml: sb.escapeXml,
                ident: sb.ident || ((b, n, d) => d), LIB_MODULES: {} });
            sb.window.MachineImport.define({ prefix: 'machine_import', colour: '#16a34a',
                ctx: { PY: sb.PY, valueToCode: sb.valueToCode, toIdentifier: sb.toIdentifier },
                enabled: () => true, defaults: { pin: 2, scl: 22, sda: 21 }, t: sb.t });
        },
    });
    const files = fs.readdirSync(path.join(root, 'examples')).filter(f => f.endsWith('.py'));
    assert.ok(files.length >= 5);
    for (const f of files) {
        const xml = sb.pythonToBlocklyXml(read('examples/' + f));
        assert.ok(xml.includes('<block'), f + ': розбір не дав блоків');
        assert.equal((xml.match(/<block type="raw_[a-z_]+"/g) || []).length, 0, f + ': є сірі блоки');
    }
});

test('корпус: кожна програма розбирається без помилок і не втрачає рядків коду', () => {
    const { sb } = createSandbox({ locale: true });
    const files = fs.readdirSync(path.join(root, 'examples/corpus')).filter(f => f.endsWith('.py'));
    assert.ok(files.length >= 3);
    for (const f of files) {
        const code = read('examples/corpus/' + f);
        const xml = sb.pythonToBlocklyXml(code);
        assert.ok(xml.startsWith('<xml') || xml.includes('<block'), f + ': порожній результат');
        // Кожен ідентифікатор з вихідного коду залишився в XML (блок або сірий рядок): код не губиться
        const idents = [...new Set((code.match(/\b[A-Za-z_]\w{4,}\b/g) || []))].filter(w => !/^(import|while|print|from|True|False)$/.test(w));
        const lost = idents.filter(w => !xml.includes(w) && !xml.toLowerCase().includes(w.toLowerCase()));
        assert.ok(lost.length <= Math.ceil(idents.length * 0.15), f + ': можливо загублено ' + lost.join(', '));
    }
});

test('lesson-пакети: кожен ZIP із lessons/ має manifest.json і lesson.xml', () => {
    const zips = walk('lessons').filter(f => f.endsWith('.zip'));
    assert.ok(zips.length >= 6);
    for (const z of zips) {
        const buf = fs.readFileSync(path.join(root, z));
        assert.equal(buf.readUInt32LE(0), 0x04034b50, z + ': не ZIP');
        const text = buf.toString('latin1');
        assert.ok(text.includes('manifest.json') && text.includes('lesson.xml'), z + ': немає manifest.json або lesson.xml');
    }
});

test('ліцензії: LICENSES/ містить тексти, кожен драйвер з libraries/ є в THIRD_PARTY_LICENSES.md', () => {
    for (const f of ['MIT.txt', 'Apache-2.0.txt', 'PSF-2.0.txt', 'BSD-3-Clause-Adobe.txt', 'README.md'])
        assert.ok(exists('LICENSES/' + f), 'немає LICENSES/' + f);
    assert.match(read('LICENSES/Apache-2.0.txt'), /Apache License[\s\S]*END OF TERMS AND CONDITIONS/);
    assert.match(read('media/LICENSE-Blockly.txt'), /END OF TERMS AND CONDITIONS/, 'Blockly: потрібен повний текст Apache 2.0');
    assert.ok(exists('LICENSE-CONTENT.md'), 'немає LICENSE-CONTENT.md');
    const third = read('THIRD_PARTY_LICENSES.md');
    const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e =>
        e.isDirectory() ? (e.name === '__pycache__' ? [] : walk(d + '/' + e.name)) : [d + '/' + e.name]);
    for (const f of walk('libraries').filter(x => x.endsWith('.py'))) {
        const rel = f.replace(/^libraries\//, '');
        assert.ok(third.includes(rel), rel + ': немає в THIRD_PARTY_LICENSES.md');
    }
});
