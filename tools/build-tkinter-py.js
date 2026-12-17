#!/usr/bin/env node
// Збирає Python-файли імітації tkinter (js/tk/py/**) у js/tk/tk-py-files.js для Skulpt.
// Запуск: node tools/build-tkinter-py.js   (тест tests/tkinter-py-build.test.js перевіряє, що файл свіжий)
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const src = path.join(root, 'js', 'tk', 'py');

function walk(dir, base) {
    let out = {};
    for (const n of fs.readdirSync(dir).sort()) {
        const p = path.join(dir, n);
        if (fs.statSync(p).isDirectory()) Object.assign(out, walk(p, base));
        else if (n.endsWith('.py')) out['src/lib/' + path.relative(base, p).split(path.sep).join('/')] = fs.readFileSync(p, 'utf8');
    }
    return out;
}
function build() {
    const files = walk(src, src);
    return '// Автогенерація: node tools/build-tkinter-py.js (джерела — js/tk/py/**). Не редагувати вручну.\n' +
        'window.UpyTkPyFiles = ' + JSON.stringify(files, null, 1) + ';\n';
}
if (require.main === module) {
    fs.writeFileSync(path.join(root, 'js', 'tk', 'tk-py-files.js'), build());
    console.log('js/tk/tk-py-files.js оновлено');
}
module.exports = { build };
