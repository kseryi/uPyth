/* lesson-package.js — формат архіву одного уроку (ZIP): manifest.json, lesson.xml, theory/<мова>.md.
 * Чиста логіка без браузерних залежностей (використовує ZipLite). Перевірки: id, мови, версія, наявність файлів. */
(function (root) {
    const FORMAT = 'uPyth-lesson';
    const VERSION = 1;
    const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
    const LANG_RE = /^[a-z]{2}$/;
    const BOARDS = ['pico', 'esp32', 'esp8266', 'esp01', 'microbit'];
    const ASSET_RE = /^assets\/[A-Za-z0-9_.-]+\.(png|svg|jpe?g|gif)$/i;

    function fail(msg) { throw new Error('lesson package: ' + msg); }

    // pkg: {id, titles:{lang:str}, lessonXml:str, theory:{lang:{format:'md', body:str}}} → Uint8Array (ZIP)
    function build(pkg) {
        if (!pkg || !ID_RE.test(pkg.id)) fail('invalid id');
        if (typeof pkg.lessonXml !== 'string' || pkg.lessonXml.length === 0) fail('missing lesson.xml');
        const theory = pkg.theory || {};
        const langs = Object.keys(theory);
        langs.forEach(l => {
            if (!LANG_RE.test(l)) fail('invalid language ' + l);
            if (typeof theory[l].body !== 'string') fail('invalid theory ' + l);
        });
        const titles = {};
        Object.keys(pkg.titles || {}).forEach(l => {
            if (LANG_RE.test(l) && typeof pkg.titles[l] === 'string') titles[l] = pkg.titles[l].slice(0, 200);
        });
        const manifest = { format: FORMAT, version: VERSION, id: pkg.id, titles, theoryLangs: langs };
        if (pkg.board && BOARDS.indexOf(pkg.board) !== -1) manifest.board = pkg.board;
        const enc = new TextEncoder();
        const files = [
            { name: 'manifest.json', data: enc.encode(JSON.stringify(manifest, null, 2)) },
            { name: 'lesson.xml', data: enc.encode(pkg.lessonXml) },
        ];
        langs.forEach(l => files.push({ name: 'theory/' + l + '.md', data: enc.encode(theory[l].body) }));
        // Зображення уроку: assets/<назва>.png|svg|jpg|gif
        Object.keys(pkg.assets || {}).forEach(name => {
            if (!ASSET_RE.test(name)) fail('invalid asset name ' + name);
            files.push({ name, data: pkg.assets[name] });
        });
        return root.ZipLite.build(files);
    }

    // bytes → {id, titles, lessonXml, theory:{lang:{format:'md', body}}}; відхиляє неправильні архіви
    function read(bytes) {
        const entries = root.ZipLite.read(bytes);
        const byName = {};
        entries.forEach(e => { byName[e.name] = e.data; });
        if (!byName['manifest.json']) fail('no manifest.json');
        if (!byName['lesson.xml']) fail('no lesson.xml');
        const dec = new TextDecoder('utf-8', { fatal: true });
        let manifest;
        try { manifest = JSON.parse(dec.decode(byName['manifest.json'])); } catch { fail("invalid manifest.json"); }
        if (!manifest || manifest.format !== FORMAT) fail('not a uPyth lesson');
        if (manifest.version !== VERSION) fail('unsupported version ' + manifest.version);
        if (!ID_RE.test(manifest.id)) fail('invalid id');
        const langs = Array.isArray(manifest.theoryLangs) ? manifest.theoryLangs : [];
        const theory = {};
        langs.forEach(l => {
            if (!LANG_RE.test(l)) fail('invalid language ' + l);
            const f = byName['theory/' + l + '.md'];
            if (!f) fail('missing theory/' + l + '.md');
            theory[l] = { format: 'md', body: dec.decode(f) };
        });
        const titles = {};
        Object.keys(manifest.titles || {}).forEach(l => {
            if (LANG_RE.test(l) && typeof manifest.titles[l] === 'string') titles[l] = manifest.titles[l];
        });
        const board = BOARDS.indexOf(manifest.board) !== -1 ? manifest.board : null;
        const assets = {};
        Object.keys(byName).forEach(name => { if (ASSET_RE.test(name)) assets[name] = byName[name]; });
        return { id: manifest.id, titles, lessonXml: dec.decode(byName['lesson.xml']), theory, board, assets };
    }

    // Зображення пакета → data URL (теорія приймає лише https або data:image/…;base64)
    function mimeOf(name) {
        const ext = String(name).split('.').pop().toLowerCase();
        return ext === 'svg' ? 'image/svg+xml' : ext === 'gif' ? 'image/gif' : (ext === 'jpg' || ext === 'jpeg') ? 'image/jpeg' : 'image/png';
    }
    function toDataUrl(name, bytes) {
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return 'data:' + mimeOf(name) + ';base64,' + btoa(bin);
    }
    // ![опис](assets/x.png) → ![опис](data:image/png;base64,…); невідомі шляхи лишаються як є
    function resolveAssets(markdown, assets) {
        return String(markdown || '').replace(/\]\((assets\/[A-Za-z0-9_.-]+\.(?:png|svg|jpe?g|gif))\)/gi, (m, p) =>
            assets && assets[p] ? '](' + toDataUrl(p, assets[p]) + ')' : m);
    }
    root.LessonPackage = { build, read, FORMAT, VERSION, toDataUrl, resolveAssets };
})(typeof window !== 'undefined' ? window : globalThis);
