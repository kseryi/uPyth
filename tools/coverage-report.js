// Звіт покриття: скільки рядків розпізнано як блоки, а скільки лишаються сірими (raw_*), і чому.
// Запуск: node tools/coverage-report.js [файли...]   (за замовчуванням — examples/*.py)
const fs = require('fs');
const path = require('path');
const { createSandbox } = require('../tests/helpers/sandbox.js');

const root = path.join(__dirname, '..');
const files = process.argv.length > 2 ? process.argv.slice(2)
    : fs.readdirSync(path.join(root, 'examples')).filter(f => f.endsWith('.py')).map(f => path.join(root, 'examples', f));

// Ті самі розширення, що й у застосунку: без них розпізнавачі NeoPixel, імпорту і Wi-Fi не працюють
const { sb } = createSandbox({
    locale: true,
    enabled: { pico: true, esp32: true, machine_import: true },
    extensions: ['js/extensions/pico-library-blocks.js', 'js/extensions/machine-import.js', 'js/extensions/wifi-blocks.js'],
    afterLoad: sb => {
        const LIB = {};
        sb.PicoLibBlocks.defineLibraryBlocks({ PY: sb.PY, valueToCode: sb.valueToCode, escapeXml: sb.escapeXml,
            ident: sb.ident || ((b, n, d) => d), LIB_MODULES: LIB });
        sb.window.MachineImport.define({ prefix: 'machine_import', colour: '#16a34a',
            ctx: { PY: sb.PY, valueToCode: sb.valueToCode, toIdentifier: sb.toIdentifier },
            enabled: () => true, defaults: { pin: 2, scl: 22, sda: 21 }, t: sb.t });
    },
});
const decode = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

let totalLines = 0, rawLines = 0;
const rawCount = new Map();
const perFile = [];
for (const f of files) {
    const code = fs.readFileSync(f, 'utf8');
    const lines = code.split('\n').filter(l => l.trim() !== '');
    const xml = sb.pythonToBlocklyXml(code.endsWith('\n') ? code : code + '\n');
    const raws = [...xml.matchAll(/<block type="(raw_[a-z_]+)"[^>]*>\s*<field name="CODE">([\s\S]*?)<\/field>/g)]
        .map(m => ({ kind: m[1], text: decode(m[2]).trim() }));
    totalLines += lines.length;
    rawLines += raws.length;
    for (const r of raws) rawCount.set(r.text, (rawCount.get(r.text) || 0) + 1);
    perFile.push({ file: path.basename(f), lines: lines.length, raw: raws.length });
}

const pct = total => (total === 0 ? 0 : Math.round(((total - rawLines) * 100) / totalLines));
const out = [];
out.push('# Звіт покриття розбору коду');
out.push('');
out.push(`Файлів: ${files.length}. Рядків: ${totalLines}. Розпізнано як блоки: ${totalLines - rawLines} (${pct(totalLines)}%). Сірі: ${rawLines}.`);
out.push('');
out.push('## По файлах');
out.push('| Файл | Рядків | Сірих | Покриття |');
out.push('|---|---|---|---|');
for (const p of perFile) out.push(`| ${p.file} | ${p.lines} | ${p.raw} | ${p.lines ? Math.round(((p.lines - p.raw) * 100) / p.lines) : 0}% |`);
out.push('');
out.push('## Сірі рядки за частотою (що додати в таблицю або в розбір першим)');
out.push('| Кількість | Рядок |');
out.push('|---|---|');
[...rawCount.entries()].sort((a, b) => b[1] - a[1]).forEach(([text, n]) => out.push(`| ${n} | \`${text.replace(/\|/g, '\\|')}\` |`));
out.push('');
const md = out.join('\n');
const dest = path.join(root, 'COVERAGE.md');
fs.writeFileSync(dest, md, 'utf8');
console.log(md);
console.log('\nЗвіт записано у COVERAGE.md');
