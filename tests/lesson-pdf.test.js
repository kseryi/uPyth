// Експорт уроку в PDF: розбір markdown, параметри сторінки і стилів, бібліотека з ліцензією, кнопка в панелі.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const win = {};
vm.runInNewContext(read('js/lesson-pdf.js'), { window: win, globalThis: win, document: {} });
const LP = win.LessonPdf;

test('розбір: заголовки 1 і 2 рівня, абзаци, марковані і нумеровані списки', () => {
    const b = LP.parseTheoryMarkdown('# Тема\n\nПерший абзац.\nПродовження.\n\n## Підтема\n\n- один\n- два\n\n1. крок\n2. крок\n');
    assert.deepEqual(JSON.parse(JSON.stringify(b.map(x => x.type))), ['h1', 'p', 'h2', 'ul', 'ol']);
    assert.equal(b[0].text, 'Тема');
    assert.equal(b[1].text, 'Перший абзац. Продовження.');
    assert.deepEqual(JSON.parse(JSON.stringify(b[3].items)), ['один', 'два']);
    assert.deepEqual(JSON.parse(JSON.stringify(b[4].items)), ['крок', 'крок']);
});

test('розбір: зображення (data URL) як окремий блок, з підписом', () => {
    const b = LP.parseTheoryMarkdown('Текст\n\n![Схема](data:image/png;base64,iVBORw0KGgo=)\n\nДалі');
    const img = b.find(x => x.type === 'img');
    assert.ok(img, 'зображення не розпізнано');
    assert.equal(img.alt, 'Схема');
    assert.ok(img.src.startsWith('data:image/png;base64,'));
});

test('прибирання розмітки: жирний, курсив, код, посилання', () => {
    assert.equal(LP.stripInline('**жирний** і *курсив* і `код` і [посилання](https://x)'), 'жирний і курсив і код і посилання');
});

test('параметри сторінки: A4, поля 20 мм (2 см), ширина тексту 170 мм', () => {
    assert.equal(LP.PAGE_W, 210);
    assert.equal(LP.PAGE_H, 297);
    assert.equal(LP.MARGIN, 20);
    assert.equal(LP.CONTENT_W, 170);
});

test('кольори і розміри з ТЗ: заголовки #1F3A68 (H1 16 pt, H2 14 pt жирні), основний текст 12 pt', () => {
    assert.deepEqual(JSON.parse(JSON.stringify(LP.HEADING_RGB)), [31, 58, 104]);
    const src = read('js/lesson-pdf.js');
    assert.ok(src.includes("text(b.text, 16, 'bold', HEADING_RGB)"), 'H1 не 16 pt жирний темно-синій');
    assert.ok(src.includes("text(b.text, 14, 'bold', HEADING_RGB)"), 'H2 не 14 pt жирний темно-синій');
    assert.ok(src.includes("text(b.text, 12, 'normal')") && src.includes('doc.setTextColor(0, 0, 0)'), 'текст не чорний 12 pt');
});

test('ім’я файлу — за назвою уроку: кирилиця зберігається, заборонені символи замінюються', () => {
    assert.equal(LP.fileNameFor('Квадрат черепашкою'), 'Квадрат черепашкою.pdf');
    assert.equal(LP.fileNameFor('a/b:c*d'), 'a-b-c-d.pdf');
    assert.equal(LP.fileNameFor(''), 'lesson.pdf');
    assert.equal(LP.safeFileBase('   '), 'lesson');
});

test('бібліотека jsPDF (MIT) з ліцензією в проєкті', () => {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'js/vendor/jspdf/jspdf.umd.min.js')));
    const lic = read('js/vendor/jspdf/LICENSE-jspdf.txt');
    assert.ok(lic.includes('Permission is hereby granted'), 'немає тексту ліцензії MIT');
});

test('шрифти PDF: звичайний і жирний Liberation Sans, з ліцензією OFL', () => {
    const f = read('js/fonts/liberation-pdf.js');
    assert.ok(f.includes('regular:') && f.includes('bold:'));
    assert.ok(read('js/fonts/LICENSE-LiberationSans.txt').includes('SIL'));
});

test('скрипти підключено в правильному порядку: jsPDF → шрифти → lesson-pdf → lesson-panel', () => {
    const idx = read('index.htm');
    const pos = s => idx.indexOf(s);
    assert.ok(pos('js/vendor/jspdf/jspdf.umd.min.js') !== -1);
    assert.ok(pos('js/vendor/jspdf/jspdf.umd.min.js') < pos('js/fonts/liberation-pdf.js'));
    assert.ok(pos('js/fonts/liberation-pdf.js') < pos('js/lesson-pdf.js'));
    assert.ok(pos('js/lesson-pdf.js') < pos('js/lesson-panel.js'));
});

test('кнопка «Зберегти PDF» поруч із редагуванням, зі стрілкою вниз і підказкою', () => {
    const p = read('js/lesson-panel.js');
    assert.ok(p.includes("pdfBtn = el('button', 'lp-btn lp-pdf');"));
    assert.ok(p.includes('M12 3v12m0 0l-5-5m5 5l5-5'), 'немає стрілки вниз');
    assert.ok(p.includes("head.append(prevBtn, titleEl, editBtn, pdfBtn, nextBtn, closeBtn);"));
    assert.ok(p.includes("pdfBtn.title = label('lp_save_pdf');"));
    for (const lang of ['uk', 'en']) assert.ok(new RegExp('^\\s{4}lp_save_pdf:', 'm').test(read('js/locales/' + lang + '.js')), lang);
});

test('PNG з даними вставляється як є (без перекодування): формат PNG, дані не змінюються', () => {
    const src = read('js/lesson-pdf.js');
    assert.ok(src.includes("if (fmt) { resolve({ dataUrl: src, format: fmt, w, h }); return; }"), 'PNG/JPEG мають іти без перекодування');
});

test('зображення, яке не можна растеризувати (CORS), пропускається, а експорт не зависає', () => {
    const src = read('js/lesson-pdf.js');
    assert.ok(src.includes("console.warn('Lesson PDF: image skipped'"), 'немає обробки помилки растеризації');
    assert.ok(src.includes('resolve(null);\n                }'), 'обробка має завершувати проміс');
});

test('код з огорожами ``` — окремий блок, рядки зберігаються як є (не зливаються в абзац)', () => {
    const b = LP.parseTheoryMarkdown('Текст перед кодом.\n\n```python\nx = 5\nfor i in range(3):\n    print(i)\n```\n\nТекст після коду.');
    const code = b.find(x => x.type === 'code');
    assert.ok(code, 'блок коду не розпізнано');
    assert.equal(code.lang, 'python');
    assert.deepEqual(JSON.parse(JSON.stringify(code.lines)), ['x = 5', 'for i in range(3):', '    print(i)']);
    assert.deepEqual(JSON.parse(JSON.stringify(b.map(x => x.type))), ['p', 'code', 'p']);
});

test('код: моноширинний шрифт, сірий фон блоку, шрифт підключено в наборі', () => {
    const src = read('js/lesson-pdf.js');
    assert.ok(src.includes("b.type === 'code'"), 'немає гілки малювання коду');
    assert.ok(src.includes('doc.setFillColor(243, 244, 246)'), 'немає сірого фону коду');
    assert.ok(src.includes("doc.addFont('LiberationMono-Regular.ttf', 'LiberationMono', 'normal')"), 'моноширинний шрифт не підключено');
    assert.ok(read('js/fonts/liberation-pdf.js').includes('mono:'), 'немає моноширинного шрифту в наборі');
});
