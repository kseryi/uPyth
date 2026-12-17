// Збирає проєктні уроки для ESP-01/ESP32 з examples/lessons-src/<id>/ (ті, де в meta.json є поле "board"):
// lesson.xml з тегами <board> і <page>, теорія uk/en, схеми з assets/*.svg.
// Запуск: node tools/build-esp-lessons.js [--canon]   (--canon переписує lesson.py у канонічний вигляд після розбору)
const fs = require('fs');
const path = require('path');
const { loadPackageLibs } = require('./build-lesson-zip.js');
const { createSandbox } = require('../tests/helpers/sandbox.js');

const root = path.join(__dirname, '..');
const srcRoot = path.join(root, 'examples', 'lessons-src');
const canon = process.argv.includes('--canon');
const win = loadPackageLibs();
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function roundtrip(sb, w, code) {
    const xml = sb.pythonToBlocklyXml(code);
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    return { xml, out, raw: (xml.match(/<block type="raw_[a-z_]+"/g) || []).length };
}

let bad = 0, count = 0;
for (const id of fs.readdirSync(srcRoot).sort()) {
    const dir = path.join(srcRoot, id);
    const metaPath = path.join(dir, 'meta.json');
    if (!fs.existsSync(metaPath)) continue;
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    if (!meta.board) continue;
    let sb, w;
    if (meta.board === 'microbit') {
        // блоки micro:bit визначає js/extensions/microbit.js; розпізнавачі працюють, коли UPY_CURRENT_MCU() === 'microbit'
        const stub = () => ({ addEventListener() {}, style: {}, classList: { add() {}, remove() {} }, appendChild() {}, append() {}, remove() {}, value: '', textContent: '', setAttribute() {} });
        ({ sb, w } = createSandbox({ locale: true, enabled: { microbit: true }, registerAs: 'microbit', extensions: ['js/extensions/microbit-libs.js', 'js/extensions/microbit.js'],
            extra: { UPY_CURRENT_MCU: () => 'microbit', document: { getElementById: stub, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: stub, body: { appendChild() {} }, head: { appendChild() {} } } } }));
    } else {
        ({ sb, w } = createSandbox({ locale: true, enabled: { [meta.board]: true }, extensions: ['js/extensions/wifi-blocks.js'], extra: { UPY_WIFI_ON: true } }));
        // Блоки бібліотек (DHT, DS18B20 тощо) — як у застосунку після завантаження pico-library-blocks.js
        require('vm').runInContext(fs.readFileSync(path.join(root, 'js/extensions/pico-library-blocks.js'), 'utf8'), sb, { filename: 'pico-library-blocks.js' });
        sb.PicoLibBlocks.defineLibraryBlocks({ PY: sb.PY, valueToCode: sb.valueToCode, escapeXml: sb.escapeXml, ident: sb.ident || ((b, n, d) => d), LIB_MODULES: {} });
    }
    let code = fs.readFileSync(path.join(dir, 'lesson.py'), 'utf8');
    let rt = roundtrip(sb, w, code);
    if (rt.out !== code && canon) { fs.writeFileSync(path.join(dir, 'lesson.py'), rt.out); code = rt.out; rt = roundtrip(sb, w, code); }
    const same = rt.out === code;
    const theory = {};
    for (const f of fs.readdirSync(path.join(dir, 'theory'))) {
        const m = f.match(/^([a-z]{2})\.md$/);
        if (m) theory[m[1]] = { format: 'md', body: fs.readFileSync(path.join(dir, 'theory', f), 'utf8') };
    }
    const assets = {};
    const assetDir = path.join(dir, 'assets');
    if (fs.existsSync(assetDir)) for (const f of fs.readdirSync(assetDir)) assets['assets/' + f] = new Uint8Array(fs.readFileSync(path.join(assetDir, f)));
    const body = rt.xml.replace(/^<xml[^>]*>/, '').replace(/<\/xml>\s*$/, '');
    const titles = Object.keys(meta.titles).map(l => `<title lang="${l}">${esc(meta.titles[l])}</title>`).join('');
    const page = meta.page ? `<page name="index.htm">${esc(fs.readFileSync(path.join(dir, meta.page), 'utf8'))}</page>` : '';
    const lessonXml = `<xml><lesson id="${meta.id}">${titles}</lesson>${body}<board id="${meta.board}"></board>${page}</xml>`;
    const bytes = win.LessonPackage.build({ id: meta.id, titles: meta.titles, lessonXml, theory, board: meta.board, assets });
    const outDir = path.join(root, 'lessons', meta.category);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, id + '.zip'), Buffer.from(bytes));
    const ok = same && rt.raw === 0;
    console.log((ok ? 'OK       ' : 'ПРОБЛЕМА ') + meta.category + '/' + id + '.zip' + (same ? '' : '  (код після розбору відрізняється; запустіть з --canon)') + (rt.raw ? '  сирих: ' + rt.raw : ''));
    count++; if (!ok) bad++;
}
console.log(`\nПроєктних уроків: ${count} | з проблемами: ${bad}`);
process.exit(bad ? 1 : 0);
