// Збирає архів уроку (ZIP) з текстових джерел: lesson.py + meta.json + theory/<мова>.md.
// Запуск: node tools/build-lesson-zip.js examples/lessons/snowflake [вихідний.zip]
const fs = require('fs');
const path = require('path');
const { createSandbox } = require('../tests/helpers/sandbox.js');

const root = path.join(__dirname, '..');

function loadPackageLibs() {
    const win = {};
    new Function('window', fs.readFileSync(path.join(root, 'js/zip-lite.js'), 'utf8'))(win);
    new Function('window', fs.readFileSync(path.join(root, 'js/lesson-package.js'), 'utf8'))(win);
    return win;
}

// Збирає архів у пам'яті: повертає {bytes, id, theory, code}
function buildLessonZip(dir) {
    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
    const code = fs.readFileSync(path.join(dir, 'lesson.py'), 'utf8');
    const theory = {};
    for (const f of fs.readdirSync(path.join(dir, 'theory'))) {
        const m = f.match(/^([a-z]{2})\.md$/);
        if (m) theory[m[1]] = { format: 'md', body: fs.readFileSync(path.join(dir, 'theory', f), 'utf8') };
    }
    // уроки Tkinter потребують блоків розширення tkinter (інакше `import tkinter` стане сирим рядком)
    const { sb } = createSandbox(meta.category === 'tkinter'
        ? { locale: true, enabled: { tkinter: true }, extensions: ['js/extensions/tkinter.js'], registerAs: 'tkinter' }
        : { locale: true });
    // Блоки беремо з того самого коду, який учень побачить у Python-редакторі
    const body = sb.pythonToBlocklyXml(code).replace(/^<xml[^>]*>/, '').replace(/<\/xml>\s*$/, '');
    const lessonTitles = Object.keys(meta.titles).map(l =>
        `<title lang="${l}">${meta.titles[l].replace(/&/g, '&amp;').replace(/</g, '&lt;')}</title>`).join('');
    const lessonXml = `<xml><lesson id="${meta.id}">${lessonTitles}</lesson>${body}</xml>`;
    // Зображення теорії: assets/*.png|svg|jpg|gif поруч із lesson.py
    const assets = {};
    const assetDir = path.join(dir, 'assets');
    if (fs.existsSync(assetDir)) for (const f of fs.readdirSync(assetDir).sort()) assets['assets/' + f] = new Uint8Array(fs.readFileSync(path.join(assetDir, f)));
    const win = loadPackageLibs();
    const bytes = win.LessonPackage.build({ id: meta.id, titles: meta.titles, lessonXml, theory, assets });
    return { bytes, id: meta.id, theory, code };
}

module.exports = { buildLessonZip, loadPackageLibs };

if (require.main === module) {
    const dir = process.argv[2] || path.join(root, 'examples/lessons/snowflake');
    const out = process.argv[3] || path.join(root, 'dist', path.basename(dir) + '.zip');
    const r = buildLessonZip(dir);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(r.bytes));
    console.log('OK', out, '| id:', r.id, '| теорія:', Object.keys(r.theory).join(', '));
}
