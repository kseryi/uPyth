// Каталог уроків (lessons/catalog.js): кожен урок має категорію, файл за шляхом, назву і опис обома мовами.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const CAT = require('./helpers/load-catalog.js').loadCatalog();

test('каталог: є категорії і уроки; ідентифікатори унікальні', () => {
    assert.ok(Array.isArray(CAT.categories) && CAT.categories.length >= 1);
    assert.ok(Array.isArray(CAT.lessons) && CAT.lessons.length >= 1);
    const ids = CAT.lessons.map(l => l.id);
    assert.equal(new Set(ids).size, ids.length, 'повторюються id уроків');
    const cids = CAT.categories.map(c => c.id);
    assert.equal(new Set(cids).size, cids.length, 'повторюються id категорій');
});

test('кожен урок: категорія існує, файл існує за вказаним шляхом, назва і опис обома мовами', () => {
    const cids = new Set(CAT.categories.map(c => c.id));
    for (const l of CAT.lessons) {
        assert.ok(cids.has(l.category), l.id + ': немає категорії ' + l.category);
        assert.ok(fs.existsSync(path.join(root, l.file)), l.id + ': немає файлу ' + l.file);
        assert.ok(l.file.startsWith('lessons/' + l.category + '/'), l.id + ': файл має бути в папці категорії');
        for (const f of ['title', 'description']) {
            assert.ok(l[f] && l[f].uk && l[f].en, l.id + ': немає ' + f + ' (uk/en)');
        }
    }
});

test('категорії мають назву обома мовами', () => {
    for (const c of CAT.categories) assert.ok(c.title && c.title.uk && c.title.en, c.id);
});

test('lessons.js будує групи з каталогу; каталог підключено раніше за lessons.js', () => {
    const ls = read('js/lessons.js');
    assert.ok(ls.includes('function buildLessonGroups()'));
    assert.ok(ls.includes('window.LESSON_GROUPS = buildLessonGroups();'));
    const idx = read('index.htm');
    assert.ok(idx.indexOf('lessons/catalog.js') !== -1 && idx.indexOf('lessons/catalog.js') < idx.indexOf('js/lessons.js'));
});

test('категорія «Черепашка»: 25 уроків, джерела є, пакети зібрані з джерел (теорія uk і en, непорожній код)', () => {
    // лише уроки з джерелами (збираються tools/build-catalog-lessons.js); додані готовими пакетами перевіряє окремий тест нижче
    const turtle = CAT.lessons.filter(l => l.category === 'turtle' && fs.existsSync(path.join(root, 'examples/lessons-src', l.id)));
    assert.equal(turtle.length, 25, 'очікується 25 уроків Turtle з джерелами');
    for (const l of turtle) {
        const dir = 'examples/lessons-src/' + l.id;
        assert.ok(fs.existsSync(path.join(root, dir, 'lesson.py')), l.id + ': немає lesson.py');
        for (const lang of ['uk', 'en']) {
            const md = read(dir + '/theory/' + lang + '.md');
            assert.ok(/^# .+/.test(md) && md.length > 300, l.id + ': коротка або порожня теорія ' + lang);
        }
        assert.ok(/turtle\./.test(read(dir + '/lesson.py')), l.id + ': у коді немає turtle');
        assert.equal(JSON.parse(read(dir + '/meta.json')).id, l.id, l.id + ': id у meta.json не збігається');
    }
});

test('при file:// відкриття уроку показує пояснення (ключі локалей + гілка в lessons.js)', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const root = path.join(__dirname, '..');
    const src = fs.readFileSync(path.join(root, 'js/lessons.js'), 'utf8');
    assert.match(src, /protocol === 'file:'/);
    for (const lang of ['uk', 'en']) {
        const loc = fs.readFileSync(path.join(root, 'js/locales', lang + '.js'), 'utf8');
        assert.match(loc, /status_lesson_file_protocol:/);
        assert.match(loc, /lesson_file_protocol_hint:/);
    }
});

test('статус уроків: у кожного є явне поле status зі значенням published | draft | hidden', () => {
    const ok = new Set(['published', 'draft', 'hidden']);
    for (const l of CAT.lessons) assert.ok(ok.has(l.status), l.id + ': status має бути published, draft або hidden, а не ' + l.status);
});

test('статус уроків: показ залежить від статусу і від ?drafts=1 (невідоме значення — прихований)', () => {
    const ls = read('js/lessons.js');
    const start = ls.indexOf('function lessonStatus(l) {');
    const end = ls.indexOf('function buildLessonGroups() {');
    const make = search => new Function('window', ls.slice(start, end) + '\nreturn { lessonStatus, lessonVisible };')({ location: { search } });
    const plain = make(''), drafts = make('?drafts=1');
    assert.equal(plain.lessonVisible({ status: 'published' }), true);
    assert.equal(plain.lessonVisible({}), true, 'без поля — опубліковано');
    assert.equal(plain.lessonVisible({ status: 'draft' }), false);
    assert.equal(drafts.lessonVisible({ status: 'draft' }), true);
    assert.equal(plain.lessonVisible({ status: 'hidden' }), false);
    assert.equal(drafts.lessonVisible({ status: 'hidden' }), false, 'hidden не показується навіть за ?drafts=1');
    assert.equal(drafts.lessonVisible({ status: 'drafft' }), false, 'помилка в написанні — прихований');
    assert.equal(drafts.lessonStatus({ status: 'drafft' }), 'hidden');
});

test('icon уроку (якщо задано) існує; уроки категорії «Приклади» мають власну іконку', () => {
    for (const l of CAT.lessons) {
        if (l.icon) assert.ok(fs.existsSync(path.join(root, l.icon)), l.id + ': немає іконки ' + l.icon);
        if (l.category === 'examples') assert.ok(l.icon, l.id + ': у «Приклади» іконку задають вручну (поле icon)');
    }
});

test('lessons.js передає icon/iconWide уроку на плитку і показує board_*.svg широкими', () => {
    const ls = read('js/lessons.js');
    assert.match(ls, /icon: l\.icon, iconWide: !!l\.iconWide/);
    assert.match(ls, /icon\.src = lesson\.icon \|\| group\.icon/);
    assert.match(ls, /board_\[\^\/\]\*\\\.svg/);
});

test('каталог розділено за модулями: lessons/<категорія>/catalog.js містить лише уроки своєї категорії і підключений до index.htm перед lessons/catalog.js', () => {
    const { MODULES } = require('./helpers/load-catalog.js');
    assert.equal(JSON.stringify(MODULES), JSON.stringify(CAT.categories.map(c => c.id)), 'порядок модулів = порядок категорій');
    const idx = read('index.htm');
    for (const m of MODULES) {
        const part = { window: {} };
        vm.runInNewContext(read('lessons/' + m + '/catalog.js'), part);
        const items = part.window.LESSON_PARTS[m];
        assert.ok(Array.isArray(items), m + ': немає масиву уроків');
        for (const l of items) assert.equal(l.category, m, l.id + ': категорія не збігається з модулем');
        const tag = 'lessons/' + m + '/catalog.js';
        assert.ok(idx.includes(tag) && idx.indexOf(tag) < idx.indexOf('lessons/catalog.js'), m + ': не підключено до index.htm перед каталогом');
    }
});
