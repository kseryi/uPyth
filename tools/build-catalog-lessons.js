// Збирає уроки з джерел examples/lessons-src/<id>/ у пакети lessons/<категорія>/<id>.zip і перевіряє розпізнавання.
// Запуск: node tools/build-catalog-lessons.js
const fs = require('fs');
const path = require('path');
const { buildLessonZip } = require('./build-lesson-zip.js');
const { createSandbox } = require('../tests/helpers/sandbox.js');

const root = path.join(__dirname, '..');
const srcRoot = path.join(root, 'examples', 'lessons-src');
const { sb, w } = createSandbox({ locale: true, enabled: { pico: true } });
// блоки Tkinter живуть у власному розширенні — окрема пісочниця для уроків категорії tkinter
const tk = createSandbox({ locale: true, enabled: { tkinter: true }, extensions: ['js/extensions/tkinter.js'], registerAs: 'tkinter', extra: { requestAnimationFrame: f => f() } });

function roundtrip(code, env) {
    const E = env || { sb, w };
    const xml = E.sb.pythonToBlocklyXml(code);
    const ws = new E.w.Blockly.Workspace();
    E.w.Blockly.Xml.domToWorkspace(E.w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += E.sb.chainToCode(b);
    return { xml, out, raw: (xml.match(/<block type="raw_[a-z_]+"/g) || []).length };
}

let ok = 0, bad = 0;
for (const id of fs.readdirSync(srcRoot).sort()) {
    const dir = path.join(srcRoot, id);
    if (!fs.statSync(dir).isDirectory()) continue;
    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
    if (meta.board) continue; // проєктні уроки для ESP збирає tools/build-esp-lessons.js
    const code = fs.readFileSync(path.join(dir, 'lesson.py'), 'utf8');
    const rt = roundtrip(code, meta.category === 'tkinter' ? tk : null);
    const same = rt.out === code;
    const outDir = path.join(root, 'lessons', meta.category);
    fs.mkdirSync(outDir, { recursive: true });
    const r = buildLessonZip(dir);
    fs.writeFileSync(path.join(outDir, id + '.zip'), Buffer.from(r.bytes));
    const status = same && rt.raw === 0 ? 'OK     ' : 'ПРОБЛЕМА';
    console.log(status + ' ' + meta.category + '/' + id + '.zip' + (same ? '' : '  (код після розбору відрізняється)') + (rt.raw ? '  сирих: ' + rt.raw : ''));
    if (same && rt.raw === 0) ok++; else bad++;
}
console.log('\nУроків: ' + (ok + bad) + ' | без проблем: ' + ok + ' | з проблемами: ' + bad);
