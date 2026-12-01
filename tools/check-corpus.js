// Перевірка корпусу програм (examples/corpus/*.py): скільки конструкцій розібрано в блоки, скільки лишилось сирими.
// Запуск: node tools/check-corpus.js
// ВАЖЛИВО: це лише орієнтовна перевірка без розширень застосунку (бібліотеки, плати, імпорти).
// Остаточну перевірку роблять у браузері (вибрана плата, вмикання модулів). Тут сирі конструкції — верхня межа.
const fs = require('fs');
const path = require('path');
const { createSandbox } = require('../tests/helpers/sandbox.js');

const dir = path.join(__dirname, '..', 'examples', 'corpus');
const { sb } = createSandbox({ locale: true });
let ok = 0, withRaw = 0;
const files = fs.readdirSync(dir).filter(f => f.endsWith('.py')).sort();
console.log('Корпус: ' + dir + '\n(орієнтовно, без розширень застосунку)\n');
for (const f of files) {
    const code = fs.readFileSync(path.join(dir, f), 'utf8');
    const xml = sb.pythonToBlocklyXml(code);
    const raws = (xml.match(/<block type="raw_[a-z_]+"/g) || []).length;
    if (raws === 0) ok++; else withRaw++;
    console.log((raws === 0 ? 'OK     ' : 'RAW ' + raws + ' ') + f);
}
console.log('\nУсього: ' + files.length + ' | без сирих конструкцій: ' + ok + ' | із сирими: ' + withRaw);
