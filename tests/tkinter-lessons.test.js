// Уроки Tkinter (модуль tkinter): програми запускаються в симуляції без помилок, теорія узгоджена (uk/en, знімки, розділи)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { run } = require('./helpers/tk-run.js');
const { loadCatalog } = require('./helpers/load-catalog.js');
const { createSandbox } = require('./helpers/sandbox.js');
const { loadPackageLibs } = require('../tools/build-lesson-zip.js');

const root = path.join(__dirname, '..');
const CAT = loadCatalog();
const LESSONS = CAT.lessons.filter(l => l.category === 'tkinter');
const libs = loadPackageLibs();

test('tkinter: у каталозі 27 уроків, ідентифікатори пронумеровані підряд 01…27', () => {
    assert.equal(LESSONS.length, 27);
    LESSONS.forEach((l, i) => assert.ok(l.id.startsWith('tkinter-' + String(i + 1).padStart(2, '0') + '-'), l.id + ': порядок/номер'));
    assert.equal(new Set(LESSONS.map(l => l.id)).size, LESSONS.length, 'дублі id');
    LESSONS.forEach((l, i) => assert.ok(l.title.uk.startsWith((i + 1) + '. ') && l.title.en.startsWith((i + 1) + '. '), l.id + ': номер у назві'));
});

for (const l of LESSONS) {
    test('tkinter: програма уроку ' + l.id + ' запускається без помилок', async () => {
        const code = fs.readFileSync(path.join(root, 'examples/lessons-src', l.id, 'lesson.py'), 'utf8');
        const c = await run(code);
        try { await c.ready(); assert.ok(!c.err, l.id + ': ' + String(c.err)); } finally { await c.end(); }
    });

    test('tkinter: теорія ' + l.id + ' — однакові розділи в uk/en, усі зображення в пакеті', () => {
        const pkg = libs.LessonPackage.read(new Uint8Array(fs.readFileSync(path.join(root, l.file))));
        const T = { uk: pkg.theory.uk.body, en: pkg.theory.en.body };
        const head = md => (md.match(/^## .*$/gm) || []).length;
        assert.equal(head(T.uk), head(T.en), l.id + ': різна кількість розділів');
        assert.ok(/^## Завдання/m.test(T.uk) && /^## Tasks/m.test(T.en), l.id + ': немає розділу завдань');
        assert.ok(!/схематичн|schematic/i.test(T.uk + T.en), l.id + ': лишився текст про «схематичний перегляд»');
        for (const lang of ['uk', 'en']) {
            const imgs = [...T[lang].matchAll(/!\[[^\]]*\]\((assets\/[^)]+)\)/g)].map(m => m[1]);
            for (const f of imgs) assert.ok(pkg.assets && pkg.assets[f], l.id + ' ' + lang + ': немає ' + f);
            assert.ok(!/data:image/.test(T[lang]), l.id + ' ' + lang + ': inline-зображення замість assets/');
        }
    });
}

test('блоки Tkinter: імена віджетів і параметри pack не губляться при Код → Блоки', () => {
    const env = createSandbox({ locale: true, enabled: { tkinter: true }, registerAs: 'tkinter', extensions: ['js/extensions/tkinter.js'], extra: { requestAnimationFrame: f => f() } });
    const code = 'import tkinter as tk\nroot = tk.Tk()\nlbl = tk.Label(root, text="a")\nlbl.pack(pady=5)\nscale_r = tk.Scale(root, from_=0, to=255)\nscale_r.pack(fill="x", padx=20)\nroot.mainloop()\n';
    const xml = env.sb.pythonToBlocklyXml(code);
    const ws = new env.w.Blockly.Workspace();
    env.w.Blockly.Xml.domToWorkspace(env.w.Blockly.utils.xml.textToDom(xml), ws);
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += env.sb.chainToCode(b);
    assert.equal(out, code);
    // підпис на блоці = збережене ім'я, а не запасне label1
    const texts = ws.getAllBlocks(false).filter(b => b.type === 'tk_pack').map(b => b.getField('VAR').getText());
    assert.deepEqual(Array.from(texts), ['lbl']);
});
