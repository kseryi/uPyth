// Конвертує старий урок-XML (блоки + <theory> всередині) у пакет-ZIP: manifest.json, lesson.xml, theory/<мова>.md.
// Запуск: node tools/xml-to-lesson-zip.js lessons/examples/turtle-square.xml lessons/examples/turtle-square.zip <id>
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { loadPackageLibs } = require('./build-lesson-zip.js');

const [src, out, id] = process.argv.slice(2);
if (!src || !out || !id) { console.error('usage: xml-to-lesson-zip.js <in.xml> <out.zip> <id>'); process.exit(1); }
const xml = fs.readFileSync(src, 'utf8');
const dom = new JSDOM(xml, { contentType: 'text/xml' });
const doc = dom.window.document;
const theory = {};
Array.from(doc.getElementsByTagName('theory')).forEach(n => {
    const lang = n.getAttribute('lang') || 'uk';
    theory[lang] = { format: 'md', body: n.textContent || '' };
    n.parentNode.removeChild(n);
});
const titles = {};
Array.from(doc.getElementsByTagName('title')).forEach(n => { titles[n.getAttribute('lang') || 'uk'] = n.textContent || ''; });
const lessonXml = new dom.window.XMLSerializer().serializeToString(doc.documentElement);
const libs = loadPackageLibs();
const bytes = libs.LessonPackage.build({ id, titles, lessonXml: '<?xml version="1.0" encoding="UTF-8"?>\n' + lessonXml, theory });
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.from(bytes));
console.log('OK', out, 'теорія:', Object.keys(theory).join(', '), 'назви:', Object.keys(titles).join(', '));
