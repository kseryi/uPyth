'use strict';
// «Мої уроки» (js/lesson-packs.js): розбір адрес, GitHub/папка/список файлів, сховище пакетів, підключення в інтерфейс.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

function makeEnv(fetchImpl) {
    const sandbox = { window: {}, console, URL, TextEncoder, TextDecoder, Uint8Array, fetch: fetchImpl };
    vm.createContext(sandbox);
    ['js/zip-lite.js', 'js/lesson-package.js', 'js/lesson-packs.js'].forEach(f => vm.runInContext(read(f), sandbox, { filename: f }));
    return sandbox.window;
}
function lessonZip(win, id, title) {
    return win.LessonPackage.build({ id, titles: { uk: title, en: title + ' EN' }, lessonXml: '<xml xmlns="https://developers.google.com/blockly/xml"></xml>', theory: { uk: { format: 'md', body: '# ' + title } } });
}
function resp(body, opts) {
    const o = opts || {};
    const status = o.status || 200;
    const hdr = o.headers || {};
    return {
        ok: status >= 200 && status < 300, status,
        headers: { get: k => (hdr[k.toLowerCase()] === undefined ? null : hdr[k.toLowerCase()]) },
        text: async () => (typeof body === 'string' ? body : Buffer.from(body).toString('utf8')),
        arrayBuffer: async () => (typeof body === 'string' ? Buffer.from(body) : Uint8Array.from(body).buffer),
    };
}

test('parseSource: GitHub у всіх запису, ZIP, список файлів; шлях на диску і сміття відхиляються', () => {
    const win = makeEnv();
    const P = win.UpyLessonPacks.parseSource;
    const a = P('kseryi/my-lessons');
    assert.equal(a.type, 'github'); assert.equal(a.owner, 'kseryi'); assert.equal(a.repo, 'my-lessons'); assert.equal(a.label, 'kseryi/my-lessons');
    const b = P('https://github.com/kseryi/my-lessons.git');
    assert.equal(b.repo, 'my-lessons'); assert.equal(b.key, a.key);
    const c = P('github.com/kseryi/my-lessons/tree/main/pack one/');
    assert.equal(c.ref, 'main'); assert.equal(c.path, 'pack one');
    assert.equal(c.label, 'kseryi/my-lessons/pack one');
    const d = P('https://github.com/kseryi/my-lessons/blob/main/a/b%20c.zip');
    assert.equal(d.type, 'url'); assert.equal(d.direct, true);
    assert.equal(d.url, 'https://raw.githubusercontent.com/kseryi/my-lessons/main/a/b%20c.zip');
    const e = P('https://example.org/files/lesson.zip');
    assert.equal(e.type, 'url'); assert.equal(e.direct, true);
    const f = P('http://localhost:8000/lessons');
    assert.equal(f.type, 'url'); assert.equal(f.direct, false); assert.ok(f.url.endsWith('/lessons/'));
    ['C:\\lessons', '\\\\server\\share', '/home/teacher/lessons', '~/lessons', './lessons', 'file:///tmp/x'].forEach(x => assert.equal(P(x).type, 'localpath', x));
    ['', '   ', 'ftp://x/y', 'just words', 'https://github.com/onlyowner'].forEach(x => assert.equal(P(x).type, 'invalid', x));
});

test('parseGithubTree: лише .zip у вказаній папці, природне сортування, ознака обрізання', () => {
    const win = makeEnv();
    const tree = { truncated: true, tree: [
        { type: 'blob', path: 'lessons/10 b.zip', sha: 'b', size: 5 },
        { type: 'blob', path: 'lessons/2 a.zip', sha: 'a', size: 5 },
        { type: 'blob', path: 'lessons/readme.md', sha: 'r' },
        { type: 'tree', path: 'lessons/sub', sha: 't' },
        { type: 'blob', path: 'other/x.zip', sha: 'x' },
        { type: 'blob', path: 'root.ZIP', sha: 'z' },
    ] };
    const inFolder = win.UpyLessonPacks.parseGithubTree(tree, { path: 'lessons' });
    assert.deepEqual(Array.from(inFolder.files.map(f => f.file)), ['2 a.zip', '10 b.zip']);
    assert.equal(inFolder.truncated, true);
    const all = win.UpyLessonPacks.parseGithubTree(tree, { path: '' });
    assert.equal(all.files.length, 4);
});

test('parseDirListing: знаходить .zip у цій теці, ігнорує чужі домени, батьківські теки та дублі', () => {
    const win = makeEnv();
    const html = '<a href="../">..</a><a href="02%20b.zip">b</a><a href="1 a.zip">a</a><a href="1 a.zip">dup</a>' +
        '<a href="https://evil.example/x.zip">x</a><a href="/other/y.zip">y</a><a href="notes.txt">n</a>';
    const out = win.UpyLessonPacks.parseDirListing(html, 'http://localhost:8000/lessons/');
    assert.deepEqual(Array.from(out.map(o => o.file)), ['1 a.zip', '02 b.zip']);
    assert.ok(out[0].url.startsWith('http://localhost:8000/lessons/'));
});

test('імпорт із GitHub: нормальні уроки додаються, чужі zip/сміття пропускаються, пакет має назву джерела', async () => {
    let win;
    const calls = [];
    const zips = {};
    const fetchImpl = async url => {
        calls.push(url);
        if (url.startsWith('https://api.github.com/repos/kseryi/my-lessons/git/trees/HEAD')) {
            return resp(JSON.stringify({ tree: [
                { type: 'blob', path: '02 b.zip', sha: 's2' }, { type: 'blob', path: '01 a.zip', sha: 's1' },
                { type: 'blob', path: 'not-a-lesson.zip', sha: 's3' }, { type: 'blob', path: 'readme.md', sha: 's4' },
            ] }));
        }
        const m = /raw\.githubusercontent\.com\/kseryi\/my-lessons\/HEAD\/(.+)$/.exec(url);
        if (m) return resp(zips[decodeURIComponent(m[1])] || '', { status: zips[decodeURIComponent(m[1])] ? 200 : 404 });
        return resp('', { status: 404 });
    };
    win = makeEnv(fetchImpl);
    zips['01 a.zip'] = lessonZip(win, 'a', 'Перший');
    zips['02 b.zip'] = lessonZip(win, 'b', 'Другий');
    zips['not-a-lesson.zip'] = Buffer.from('PK-not-a-real-zip');
    const src = win.UpyLessonPacks.parseSource('kseryi/my-lessons');
    const progress = [];
    const r = await win.UpyLessonPacks.importSource(src, { onProgress: (d, n) => progress.push(d + '/' + n) });
    assert.equal(r.pack.name, 'kseryi/my-lessons');
    assert.deepEqual(Array.from(r.pack.lessons.map(l => l.file)), ['01 a.zip', '02 b.zip']);
    assert.equal(r.pack.lessons[0].titles.uk, 'Перший');
    assert.equal(r.pack.skipped, 1);
    assert.equal(r.files.length, 2);
    assert.equal(progress[progress.length - 1], '3/3');
    assert.ok(calls[0].includes('recursive=1'));
});

test('повторне оновлення з GitHub не завантажує вдруге файли з тим самим sha', async () => {
    let win;
    let rawCalls = 0;
    const zipsByFile = {};
    const fetchImpl = async url => {
        if (url.startsWith('https://api.github.com')) return resp(JSON.stringify({ tree: [{ type: 'blob', path: 'a.zip', sha: 'same' }, { type: 'blob', path: 'b.zip', sha: 'new' }] }));
        rawCalls++;
        const f = decodeURIComponent(url.split('/').pop());
        return resp(zipsByFile[f]);
    };
    win = makeEnv(fetchImpl);
    zipsByFile['a.zip'] = lessonZip(win, 'a', 'A');
    zipsByFile['b.zip'] = lessonZip(win, 'b', 'B');
    const src = win.UpyLessonPacks.parseSource('o/r');
    const first = await win.UpyLessonPacks.importSource(src, {});
    assert.equal(rawCalls, 2);
    const existing = JSON.parse(JSON.stringify(first.pack));
    existing.lessons[1].sha = 'old'; // b змінився, a — ні
    const second = await win.UpyLessonPacks.importSource(src, { existing, readExisting: async file => (file === 'a.zip' ? zipsByFile['a.zip'] : null) });
    assert.equal(rawCalls, 3, 'завантажено лише змінений файл');
    assert.equal(second.pack.id, first.pack.id);
    assert.equal(second.pack.added, existing.added);
});

test('помилки джерела мають коди: не знайдено, ліміт GitHub, мережа, порожньо', async () => {
    const run = async impl => {
        const win = makeEnv(impl);
        try { await win.UpyLessonPacks.importSource(win.UpyLessonPacks.parseSource('o/r'), {}); return null; } catch (e) { return e; }
    };
    assert.equal((await run(async () => resp('', { status: 404 }))).code, 'notfound');
    const limited = await run(async () => resp('', { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1800000000' } }));
    assert.equal(limited.code, 'ratelimit'); assert.equal(limited.resetAt, 1800000000000);
    assert.equal((await run(async () => { throw new Error('offline'); })).code, 'network');
    assert.equal((await run(async () => resp('{"tree":[]}'))).code, 'none');
    assert.equal((await run(async () => resp(JSON.stringify({ truncated: true, tree: [{ type: 'blob', path: 'a.zip', sha: '1' }] })))).code, 'truncated');
});

test('імпорт папки з комп’ютера: беремо лише .zip-уроки, назва пакета — імʼя папки', async () => {
    const win = makeEnv();
    const good = lessonZip(win, 'g', 'Добрий');
    const fakeFile = (bytes) => ({ size: bytes.length, arrayBuffer: async () => Uint8Array.from(bytes).buffer });
    const src = win.UpyLessonPacks.folderSource('MyLessons');
    const r = await win.UpyLessonPacks.importSource(src, { files: [
        { file: fakeFile(good), relPath: 'sub/1 good.zip' },
        { file: fakeFile(Buffer.from('junk')), relPath: 'junk.zip' },
    ] });
    assert.equal(r.pack.name, 'MyLessons');
    assert.equal(r.pack.lessons.length, 1);
    assert.equal(r.pack.lessons[0].file, 'sub/1 good.zip');
    assert.equal(r.pack.skipped, 1);
});

test('сховище: зберігає, читає байти, замінює пакет цілком, видаляє один пакет і все', async () => {
    const win = makeEnv();
    const P = win.UpyLessonPacks;
    const store = P.createPackStore(P.memoryAdapter());
    const z1 = lessonZip(win, 'a', 'A'); const z2 = lessonZip(win, 'b', 'B');
    await store.save({ id: 'p1', name: 'one', added: 1, lessons: [{ file: 'a.zip' }] }, [{ file: 'a.zip', data: z1 }]);
    await store.save({ id: 'p2', name: 'two', added: 2, lessons: [{ file: 'b.zip' }] }, [{ file: 'b.zip', data: z2 }]);
    assert.deepEqual(Array.from((await store.list()).map(p => p.id)), ['p1', 'p2']);
    assert.equal((await store.readFile('p1', 'a.zip')).length, z1.length);
    // заміна пакета: старий файл зникає
    await store.save({ id: 'p1', name: 'one', added: 1, lessons: [{ file: 'c.zip' }] }, [{ file: 'c.zip', data: z2 }]);
    assert.equal(await store.readFile('p1', 'a.zip'), null);
    assert.ok(await store.readFile('p1', 'c.zip'));
    await store.remove('p1');
    assert.equal(await store.readFile('p1', 'c.zip'), null);
    assert.equal((await store.list()).length, 1);
    await store.clearAll();
    assert.equal((await store.list()).length, 0);
    assert.equal(await store.readFile('p2', 'b.zip'), null);
});

test('помилка запису не лишає напівготового пакета', async () => {
    const win = makeEnv();
    const P = win.UpyLessonPacks;
    const mem = P.memoryAdapter();
    let boom = false;
    const adapter = Object.assign({}, mem, { putPack: async p => { if (boom) throw new Error('quota'); return mem.putPack(p); } });
    const store = P.createPackStore(adapter);
    boom = true;
    await assert.rejects(store.save({ id: 'p', name: 'x', added: 1, lessons: [] }, [{ file: 'a.zip', data: lessonZip(win, 'a', 'A') }]));
    assert.equal(await store.readFile('p', 'a.zip'), null);
    assert.equal((await store.list()).length, 0);
});

test('lessonEntry: плитка з коробочкою, назва з manifest (запасна — імʼя файлу), опис — джерело; шлях pack://', () => {
    const win = makeEnv();
    const P = win.UpyLessonPacks;
    const pack = { id: 'abc', name: 'kseryi/my-lessons' };
    const e1 = P.lessonEntry(pack, { file: 'sub/1 sq.zip', titles: { uk: 'Квадрат' } });
    assert.equal(e1.icon, 'assets/icons/lesson_box.svg');
    assert.equal(e1.title.uk, 'Квадрат'); assert.equal(e1.title.en, 'Квадрат');
    assert.equal(e1.description.uk, 'kseryi/my-lessons');
    assert.equal(e1.path, 'pack://abc/sub/1 sq.zip');
    assert.equal(P.lessonEntry(pack, { file: 'x/my-lesson.zip', titles: {} }).title.uk, 'my-lesson');
    const p = P.parsePackPath(e1.path);
    assert.equal(p.packId, 'abc'); assert.equal(p.file, 'sub/1 sq.zip');
    assert.equal(P.parsePackPath('lessons/x.zip'), null);
});

test('іконка коробочки: файл існує, світло-коричневі кольори', () => {
    const svg = read('assets/icons/lesson_box.svg');
    assert.ok(svg.includes('viewBox="0 0 64 64"'));
    for (const c of ['#D2A86E', '#C09458', '#E9CFA0']) assert.ok(svg.includes(c), 'немає кольору ' + c);
});

test('підключення: скрипт перед lessons.js, група останньою, pack:// у fetchLessonXml, кнопки поля/лупи/папки', () => {
    const html = read('index.htm');
    assert.ok(html.indexOf('js/lesson-packs.js') > -1 && html.indexOf('js/lesson-packs.js') < html.indexOf('js/lessons.js'));
    const les = read('js/lessons.js');
    assert.ok(les.includes("/^pack:\\/\\//.test(path)") && les.includes('readBytesByPath'));
    assert.ok(les.includes('group.custom && window.UpyLessonPacks') && les.includes('refreshGroup()'));
    assert.ok(les.includes('UpyLessonPacks.renderAddRow(body'), 'панель додавання — завжди нагорі вікна');
    const src = read('js/lesson-packs.js');
    assert.ok(src.includes("'🔍'") && src.includes("'📁'") && src.includes("setAttribute('webkitdirectory'"));
    assert.ok(/if \(packs\.length\) groups\.unshift\(buildGroup\(\)\)/.test(src), 'група лише коли є пакети і стоїть першою');
    assert.ok(src.includes("DB_NAME = 'uPythPacks'"), 'окрема база: «Очистити все» у «Мої проєкти» не стирає пакети');
});

test('локалізація: усі ключі packs_* і lessongrp_custom є в uk та en', () => {
    const code = read('js/lesson-packs.js');
    const keys = new Set([...code.matchAll(/'((?:packs_|lessongrp_custom)[a-z_]*)'/g)].map(m => m[1]));
    assert.ok(keys.size > 25);
    for (const lang of ['uk', 'en']) {
        const loc = read('js/locales/' + lang + '.js');
        for (const k of keys) assert.ok(new RegExp('\\b' + k + ':').test(loc), lang + ': немає ключа ' + k);
    }
});
