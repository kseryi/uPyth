// Уроки від джерела до плитки: файл у папці категорії, завантаження пакета, теорія, розпізнавання (відтворення коду),
// і побудова плиток модального вікна з каталогу.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { loadPackageLibs } = require('../tools/build-lesson-zip.js');
const { createSandbox } = require('./helpers/sandbox.js');

const root = path.join(__dirname, '..');
const sb0 = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'lessons/catalog.js'), 'utf8'), sb0);
const CAT = sb0.window.LESSON_CATALOG;
const libs = loadPackageLibs();

test('каталог: усі уроки в категоріях, які існують; файл лежить у папці своєї категорії', () => {
    const cids = new Set(CAT.categories.map(c => c.id));
    for (const l of CAT.lessons) {
        assert.ok(cids.has(l.category), l.id + ': немає категорії ' + l.category);
        assert.ok(l.file.startsWith('lessons/' + l.category + '/'), l.id + ': не в папці категорії');
        assert.ok(fs.existsSync(path.join(root, l.file)), l.id + ': файл відсутній');
    }
});

test('завантаження: кожен пакет читається, має блоки і теорію обома мовами', () => {
    for (const l of CAT.lessons) {
        const pkg = libs.LessonPackage.read(new Uint8Array(fs.readFileSync(path.join(root, l.file))));
        assert.equal(pkg.id, l.id, l.id + ': id у пакеті не збігається');
        assert.ok(pkg.lessonXml.includes('<xml'), l.id + ': немає блоків');
        assert.ok(pkg.theory.uk && pkg.theory.en, l.id + ': теорія не в обох мовах');
    }
});

test('розпізнавання і парсинг: блоки відтворюють код уроку точно (без сирих конструкцій)', () => {
    // Плата береться з маніфесту уроку (проєктні уроки ESP-01/ESP32 потребують блоків Wi-Fi)
    const sandboxes = {};
    const sandboxFor = board => {
        if (sandboxes[board]) return sandboxes[board];
        const env = createSandbox(board === 'pico'
            ? { locale: true, enabled: { pico: true } }
            : { locale: true, enabled: { [board]: true }, extensions: ['js/extensions/wifi-blocks.js'], extra: { UPY_WIFI_ON: true } });
        if (board !== 'pico') {
            // блоки бібліотек (DS18B20 тощо) визначаються в застосунку при завантаженні pico-library-blocks.js
            vm.runInContext(fs.readFileSync(path.join(root, 'js/extensions/pico-library-blocks.js'), 'utf8'), env.sb, { filename: 'pico-library-blocks.js' });
            env.sb.PicoLibBlocks.defineLibraryBlocks({ PY: env.sb.PY, valueToCode: env.sb.valueToCode, escapeXml: env.sb.escapeXml, ident: env.sb.ident || ((b, n, d) => d), LIB_MODULES: {} });
        }
        return (sandboxes[board] = env);
    };
    for (const l of CAT.lessons) {
        const pkg = libs.LessonPackage.read(new Uint8Array(fs.readFileSync(path.join(root, l.file))));
        const { sb, w } = sandboxFor(pkg.board || 'pico');
        const srcPath = path.join(root, 'examples/lessons-src', l.id, 'lesson.py');
        // готові пакети без джерел (чернетки) потребують блоків усіх плат — їх перевіряє tools/check-lessons-browser.js у живому застосунку
        if (l.status === 'draft' && !fs.existsSync(srcPath)) continue;
        const ws = new w.Blockly.Workspace();
        w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(pkg.lessonXml), ws);
        let out = '';
        for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
        // точне відтворення — для уроків з джерелом; старі уроки (лише XML→пакет) перевіряються на сирі конструкції
        if (fs.existsSync(srcPath)) assert.equal(out, fs.readFileSync(srcPath, 'utf8'), l.id + ': код після розбору відрізняється');
        else assert.ok(out.length > 0, l.id + ': блоки порожні');
        assert.ok(!pkg.lessonXml.includes('raw_'), l.id + ': є сирі конструкції');
    }
});

test('плитки модального вікна: групи будуються з каталогу, кожна категорія з уроками має свої плитки', () => {
    const ls = fs.readFileSync(path.join(root, 'js/lessons.js'), 'utf8');
    const start = ls.indexOf('function lessonStatus(l) {');   // допоміжні функції статусу йдуть перед buildLessonGroups
    const end = ls.indexOf('\n}\n', ls.indexOf('function buildLessonGroups() {')) + 3;
    const fn = new Function('window', ls.slice(start, end) + '\nreturn buildLessonGroups();');
    const groups = fn({ LESSON_CATALOG: CAT });
    assert.equal(groups.length, CAT.categories.length, 'кількість груп не збігається з категоріями');
    for (const cat of CAT.categories) {
        const g = groups.find(x => x.id === cat.id);
        const want = CAT.lessons.filter(l => l.category === cat.id && (l.status === undefined || l.status === 'published')).map(l => l.id);
        assert.deepEqual(g.lessons.map(l => l.id), want, 'плитки категорії ' + cat.id);
    }
    // кожна плитка веде на пакет, який існує
    for (const g of groups) for (const l of g.lessons) assert.ok(fs.existsSync(path.join(root, l.path)), l.id);
});

test('проєктні уроки ESP: плата в маніфесті й XML, сторінка там, де потрібна, схеми в теорії існують у пакеті', () => {
    const esp = CAT.lessons.filter(l => (l.category === 'esp01' || l.category === 'esp32') && fs.existsSync(path.join(root, 'examples/lessons-src', l.id, 'meta.json')));
    assert.equal(esp.length, 6, 'очікується 6 проєктних уроків із джерелами');
    for (const l of esp) {
        const pkg = libs.LessonPackage.read(new Uint8Array(fs.readFileSync(path.join(root, l.file))));
        assert.equal(pkg.board, l.category, l.id + ': плата в маніфесті');
        assert.ok(pkg.lessonXml.includes('<board id="' + l.category + '"'), l.id + ': немає <board>');
        for (const lang of ['uk', 'en']) {
            for (const m of pkg.theory[lang].body.matchAll(/\]\((assets\/[\w.-]+)\)/g)) {
                assert.ok(pkg.assets[m[1]], l.id + ' ' + lang + ': у пакеті немає ' + m[1]);
            }
        }
        const meta = JSON.parse(fs.readFileSync(path.join(root, 'examples/lessons-src', l.id, 'meta.json'), 'utf8'));
        assert.equal(pkg.lessonXml.includes('<page name="index.htm">'), !!meta.page, l.id + ': сторінка index.htm');
    }
});

test('завантаження проєкту й уроку: блок wifi_import вмикає бібліотеку webserver (кнопка HTML і сторінка)', () => {
    const io = fs.readFileSync(path.join(root, 'src/core/project-io.js'), 'utf8');
    assert.ok(io.includes("function importLinesFromXml") && io.includes("wifi_import") && io.includes("'import webserver'"));
    assert.equal((io.match(/importLinesFromXml\(/g) || []).length, 3, 'визначення і два виклики (урок, проєкт)');
});

test('усі пакети каталогу: файл існує, читається, id збігається, теорія uk і en непорожня, плата відповідає категорії', () => {
    const boards = new Set(['pico', 'esp32', 'esp8266', 'esp01']);
    const seen = new Set();
    for (const l of CAT.lessons) {
        assert.ok(!seen.has(l.id), l.id + ': дублікат id у каталозі');
        seen.add(l.id);
        const pkg = libs.LessonPackage.read(new Uint8Array(fs.readFileSync(path.join(root, l.file))));
        assert.equal(pkg.id, l.id, l.id + ': id у маніфесті');
        for (const lang of ['uk', 'en']) assert.ok(pkg.theory[lang] && pkg.theory[lang].body.length > 100, l.id + ': немає теорії ' + lang);
        if (boards.has(l.category) && pkg.board) assert.equal(pkg.board, l.category, l.id + ': плата не збігається з категорією');
        assert.ok(pkg.lessonXml.includes('<block'), l.id + ': порожній XML');
    }
});
