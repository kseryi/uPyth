// Тестовий урок «Сніжинка з паралелограмів»: архів збирається, читається, блоки відтворюють код без сірих рядків.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { buildLessonZip, loadPackageLibs } = require('../tools/build-lesson-zip.js');
const { createSandbox } = require('./helpers/sandbox.js');

const DIR = path.join(__dirname, '..', 'examples/lessons/snowflake');

test('тестовий урок: архів збирається і читається, теорія uk і en', () => {
    const r = buildLessonZip(DIR);
    const back = loadPackageLibs().LessonPackage.read(r.bytes);
    assert.equal(back.id, 'snowflake-nested-loops');
    assert.equal(back.titles.uk, 'Сніжинка з паралелограмів');
    assert.ok(back.theory.uk.body.includes('Вкладені цикли'));
    assert.ok(back.theory.en.body.includes('Nested loops'));
});

test('тестовий урок: блоки відтворюють код без сірих рядків (включно із заливкою і вкладеними циклами)', () => {
    const r = buildLessonZip(DIR);
    const back = loadPackageLibs().LessonPackage.read(r.bytes);
    const { sb, w } = createSandbox({ locale: true });
    const ws = new w.Blockly.Workspace();
    w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(back.lessonXml), ws);
    assert.equal(back.lessonXml.includes('raw_'), false, 'є сирі блоки');
    assert.ok(back.lessonXml.includes('t_begin_fill') && back.lessonXml.includes('t_end_fill'), 'немає заливки');
    let out = '';
    for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
    assert.ok(out.includes('for i in range(0, 6, 1)') || out.includes('for i in range(6)'), out);
    assert.ok(out.includes('for j in range(0, 2, 1)') || out.includes('for j in range(2)'), out);
});
