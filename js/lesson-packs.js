/* global t, tf, setStatus */
// =====================================================================
// lesson-packs.js — «Мої уроки»: пакети уроків (ZIP), які додає сам користувач.
// =====================================================================
// Вчитель вказує джерело, середовище знаходить усі ZIP-уроки uPyth і зберігає їх
// у пам'яті браузера (IndexedDB, окрема база uPythPacks) до видалення пакета або
// очищення даних сайту — тобто між перезавантаженнями, на відміну від кеша сесії.
//
// Джерела:
//   1) GitHub: owner/repo, https://github.com/owner/repo або .../tree/<гілка>/<папка>
//      (одне звернення до GitHub API + завантаження файлів із raw.githubusercontent.com);
//   2) пряме посилання на .zip;
//   3) адреса сторінки зі списком файлів (autoindex: python -m http.server, nginx тощо);
//   4) папка на цьому комп'ютері — кнопка 📁 (браузер НЕ дозволяє відкрити папку за
//      написаним шляхом, тому шлях у полі пояснюється і пропонується кнопка вибору).
// Посилання вигляду  index.htm?pack=owner/repo  додає пакет автоматично (з підтвердженням) —
// так учням не потрібно вводити адресу самим.
//
// Шари: 1) чиста логіка (розбір адрес, дерево GitHub, сховище, імпорт) — працює без DOM
// і тестується; 2) інтерфейс групи «Мої уроки» у вікні «Уроки» (js/lessons.js викликає renderGroup).
(function (root) {
    'use strict';

    const LIMITS = {
        zipBytes: 16 * 1024 * 1024,      // один ZIP (так само, як у zip-lite)
        perPack: 300,                    // уроків у пакеті
        packBytes: 150 * 1024 * 1024,    // розмір пакета
        parallel: 4,                     // одночасних завантажень
    };
    const DB_NAME = 'uPythPacks';
    const DB_VERSION = 1;
    const S_PACKS = 'packs';
    const S_FILES = 'files';
    const BOX_ICON = 'assets/icons/lesson_box.svg';
    const PACK_PREFIX = 'pack://';

    function hashString(str) {
        let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
        for (let i = 0; i < str.length; i++) {
            const ch = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
    }
    function naturalCompare(a, b) { return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' }); }
    function baseName(file) { return String(file).split('/').pop().replace(/\.zip$/i, ''); }
    function fail(code, extra) { const e = new Error('lesson packs: ' + code); e.code = code; if (extra) Object.assign(e, extra); return e; }

    // ---------------------------------------------------------------
    // Шар 1a. Розбір адреси джерела
    // ---------------------------------------------------------------
    // → { type: 'github'|'url'|'localpath'|'invalid', key, label, input, ... }
    function parseSource(input) {
        const raw = String(input === undefined || input === null ? '' : input).trim();
        if (!raw) return { type: 'invalid' };
        // шлях на диску: браузер не може відкрити його за текстом
        if (/^(?:[A-Za-z]:[\\/]|\\\\|file:|~[\\/]|\.{1,2}[\\/]|\/(?!\/))/.test(raw)) return { type: 'localpath' };
        const short = /^([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100})$/.exec(raw);
        if (short) return githubSource(short[1], short[2].replace(/\.git$/i, ''), '', '', raw);
        let candidate = raw;
        if (/^(?:www\.)?github\.com\//i.test(candidate)) candidate = 'https://' + candidate;
        let url;
        try { url = new URL(candidate); } catch { return { type: 'invalid' }; }
        if (url.protocol !== 'https:' && url.protocol !== 'http:') return { type: 'invalid' };
        const host = url.hostname.toLowerCase();
        if (host === 'github.com' || host === 'www.github.com') {
            const parts = url.pathname.split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p); } catch { return p; } });
            if (parts.length < 2) return { type: 'invalid' };
            const owner = parts[0];
            const repo = parts[1].replace(/\.git$/i, '');
            if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(owner) || !/^[A-Za-z0-9._-]{1,100}$/.test(repo)) return { type: 'invalid' };
            if (parts[2] === 'blob' && parts.length >= 5 && /\.zip$/i.test(parts[parts.length - 1])) {
                const rawUrl = 'https://raw.githubusercontent.com/' + [owner, repo, parts[3]].concat(parts.slice(4)).map(encodeURIComponent).join('/');
                return urlSource(rawUrl, true, raw);
            }
            if (parts[2] === 'tree' && parts.length >= 4) return githubSource(owner, repo, parts[3], parts.slice(4).join('/'), raw);
            return githubSource(owner, repo, '', '', raw);
        }
        return urlSource(url.href, /\.zip$/i.test(url.pathname), raw);
    }
    function githubSource(owner, repo, ref, path, input) {
        const cleanPath = String(path || '').replace(/^\/+|\/+$/g, '');
        return {
            type: 'github', owner, repo, ref: ref || '', path: cleanPath, input,
            key: ('gh:' + owner + '/' + repo + '@' + (ref || '') + '/' + cleanPath).toLowerCase(),
            label: owner + '/' + repo + (cleanPath ? '/' + cleanPath : ''),
        };
    }
    function urlSource(href, direct, input) {
        const u = new URL(href);
        if (!direct && !/\/$/.test(u.pathname)) u.pathname += '/';
        return {
            type: 'url', url: u.href, direct: !!direct, input,
            key: 'url:' + u.href,
            label: u.hostname + (direct ? decodeSafe(u.pathname) : decodeSafe(u.pathname).replace(/\/$/, '')),
        };
    }
    function decodeSafe(s) { try { return decodeURIComponent(s); } catch { return s; } }
    function folderSource(dirName) {
        return { type: 'folder', key: 'folder:' + dirName.toLowerCase(), label: dirName, input: '' };
    }

    // Дерево GitHub (git/trees?recursive=1) → ZIP-файли у вказаній папці
    function parseGithubTree(json, source) {
        const tree = json && Array.isArray(json.tree) ? json.tree : [];
        const prefix = source && source.path ? source.path.replace(/\/+$/, '') + '/' : '';
        const files = tree
            .filter(e => e && e.type === 'blob' && typeof e.path === 'string' && /\.zip$/i.test(e.path) && e.path.indexOf(prefix) === 0)
            .map(e => ({ path: e.path, file: e.path.slice(prefix.length), sha: e.sha || '', size: Number(e.size) || 0 }))
            .sort((a, b) => naturalCompare(a.file, b.file));
        return { files, truncated: !!(json && json.truncated) };
    }
    // Сторінка зі списком файлів → посилання на .zip у цій самій теці
    function parseDirListing(html, baseUrl) {
        const base = new URL(baseUrl);
        const seen = new Set();
        const out = [];
        const re = /href\s*=\s*["']([^"'#?]+?\.zip)["']/gi;
        let m;
        while ((m = re.exec(String(html))) !== null) {
            let u;
            try { u = new URL(m[1], base); } catch { continue; }
            if (u.origin !== base.origin || u.pathname.indexOf(base.pathname) !== 0) continue;
            if (seen.has(u.href)) continue;
            seen.add(u.href);
            out.push({ url: u.href, file: decodeSafe(u.pathname.slice(base.pathname.length)) });
        }
        return out.sort((a, b) => naturalCompare(a.file, b.file));
    }

    // Метадані уроку з байтів ZIP; кидає виняток, якщо це не урок uPyth
    function lessonInfo(bytes) {
        const pkg = root.LessonPackage.read(bytes);
        return { id: pkg.id, titles: pkg.titles || {}, board: pkg.board || null };
    }
    function lessonTitleObject(titles, file) {
        const vals = Object.keys(titles || {}).map(k => titles[k]).filter(Boolean);
        const base = (titles && (titles.uk || titles.en)) || vals[0] || baseName(file);
        return Object.assign({}, titles, { uk: (titles && titles.uk) || base, en: (titles && titles.en) || base });
    }

    // ---------------------------------------------------------------
    // Шар 1b. Сховище пакетів
    // ---------------------------------------------------------------
    function memoryAdapter() {
        const packs = new Map();
        const files = new Map();
        return {
            getAllPacks: async () => Array.from(packs.values()),
            getPack: async id => packs.get(id),
            putPack: async p => { packs.set(p.id, p); },
            deletePack: async id => { packs.delete(id); },
            putFiles: async arr => { arr.forEach(f => files.set(f.key, f)); },
            deleteFiles: async id => { Array.from(files.keys()).forEach(k => { if (k.indexOf(id + '\n') === 0) files.delete(k); }); },
            getFile: async key => files.get(key),
            clear: async () => { packs.clear(); files.clear(); },
        };
    }
    function idbAdapter() {
        let dbp = null;
        function open() {
            if (dbp) return dbp;
            dbp = new Promise((resolve, reject) => {
                let req;
                try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { reject(e); return; }
                req.onupgradeneeded = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains(S_PACKS)) db.createObjectStore(S_PACKS, { keyPath: 'id' });
                    if (!db.objectStoreNames.contains(S_FILES)) db.createObjectStore(S_FILES, { keyPath: 'key' });
                };
                req.onsuccess = () => { const db = req.result; db.onversionchange = () => { db.close(); dbp = null; }; resolve(db); };
                req.onerror = () => reject(req.error);
                req.onblocked = () => reject(new Error('IndexedDB is blocked'));
            });
            return dbp;
        }
        // fn(stores) → запит або null; усі операції в одній транзакції
        function run(names, mode, fn) {
            return open().then(db => new Promise((resolve, reject) => {
                let out;
                const tx = db.transaction(names, mode);
                const stores = {};
                names.forEach(n => { stores[n] = tx.objectStore(n); });
                const r = fn(stores);
                if (r) r.onsuccess = () => { out = r.result; };
                tx.oncomplete = () => resolve(out);
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
            }));
        }
        return {
            getAllPacks: () => run([S_PACKS], 'readonly', s => s[S_PACKS].getAll()),
            getPack: id => run([S_PACKS], 'readonly', s => s[S_PACKS].get(id)),
            putPack: p => run([S_PACKS], 'readwrite', s => s[S_PACKS].put(p)),
            deletePack: id => run([S_PACKS], 'readwrite', s => s[S_PACKS].delete(id)),
            putFiles: arr => run([S_FILES], 'readwrite', s => { arr.forEach(f => s[S_FILES].put(f)); return null; }),
            deleteFiles: id => run([S_FILES], 'readwrite', s => s[S_FILES].delete(IDBKeyRange.bound(id + '\n', id + '\n￿'))),
            getFile: key => run([S_FILES], 'readonly', s => s[S_FILES].get(key)),
            clear: () => run([S_PACKS, S_FILES], 'readwrite', s => { s[S_FILES].clear(); return s[S_PACKS].clear(); }),
        };
    }

    function createPackStore(adapter) {
        const fileKey = (packId, file) => packId + '\n' + file;
        return {
            async list() {
                const all = await adapter.getAllPacks();
                return all.sort((a, b) => (a.added || 0) - (b.added || 0));
            },
            async get(id) { return adapter.getPack(id); },
            // Замінює пакет цілком: спершу дані, потім опис (незавершений запис не показується)
            async save(pack, files) {
                await adapter.deleteFiles(pack.id);
                try {
                    await adapter.putFiles(files.map(f => ({ key: fileKey(pack.id, f.file), packId: pack.id, file: f.file, data: f.data })));
                    await adapter.putPack(pack);
                } catch (e) {
                    try { await adapter.deleteFiles(pack.id); await adapter.deletePack(pack.id); } catch { /* ignore */ }
                    throw e;
                }
            },
            async readFile(packId, file) {
                const rec = await adapter.getFile(fileKey(packId, file));
                return rec ? rec.data : null;
            },
            async remove(packId) { await adapter.deleteFiles(packId); await adapter.deletePack(packId); },
            async clearAll() { await adapter.clear(); },
        };
    }

    // ---------------------------------------------------------------
    // Шар 1c. Імпорт: джерело → список ZIP → перевірка → готовий пакет
    // ---------------------------------------------------------------
    async function fetchChecked(url, asText) {
        let r;
        try { r = await fetch(url); } catch { throw fail('network'); }
        if (!r.ok) {
            const remaining = r.headers && r.headers.get ? r.headers.get('x-ratelimit-remaining') : null;
            if ((r.status === 403 || r.status === 429) && remaining === '0') {
                const reset = Number(r.headers.get('x-ratelimit-reset')) || 0;
                throw fail('ratelimit', { resetAt: reset ? reset * 1000 : 0 });
            }
            if (r.status === 404) throw fail('notfound');
            throw fail('network', { status: r.status });
        }
        if (asText) return r.text();
        const len = Number(r.headers && r.headers.get ? r.headers.get('content-length') : 0);
        if (len > LIMITS.zipBytes) throw fail('toobig');
        const buf = new Uint8Array(await r.arrayBuffer());
        if (buf.length > LIMITS.zipBytes) throw fail('toobig');
        return buf;
    }
    function rawGithubUrl(source, path) {
        return 'https://raw.githubusercontent.com/' + encodeURIComponent(source.owner) + '/' + encodeURIComponent(source.repo) +
            '/' + encodeURIComponent(source.ref || 'HEAD') + '/' + path.split('/').map(encodeURIComponent).join('/');
    }
    async function pool(items, limit, worker) {
        let next = 0;
        const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
            while (next < items.length) { const i = next++; await worker(items[i], i); }
        });
        await Promise.all(runners);
    }

    // Повертає перелік ZIP-елементів {file, sha?, size?, load():Promise<Uint8Array>} для джерела
    async function listEntries(source, ctx) {
        if (source.type === 'github') {
            const api = 'https://api.github.com/repos/' + encodeURIComponent(source.owner) + '/' + encodeURIComponent(source.repo) +
                '/git/trees/' + encodeURIComponent(source.ref || 'HEAD') + '?recursive=1';
            let json;
            try { json = JSON.parse(await fetchChecked(api, true)); } catch (e) { if (e instanceof SyntaxError) throw fail('network'); throw e; }
            const parsed = parseGithubTree(json, source);
            if (parsed.truncated && !source.path) throw fail('truncated');
            return parsed.files.map(f => ({ file: f.file, sha: f.sha, size: f.size, url: rawGithubUrl(source, f.path) }));
        }
        if (source.type === 'url') {
            if (source.direct) {
                const file = decodeSafe(new URL(source.url).pathname.split('/').pop());
                return [{ file, sha: '', size: 0, url: source.url }];
            }
            const html = await fetchChecked(source.url, true);
            return parseDirListing(html, source.url).map(f => ({ file: f.file, sha: '', size: 0, url: f.url }));
        }
        if (source.type === 'folder') {
            return (ctx.files || []).map(f => ({ file: f.relPath, sha: '', size: f.file.size, readLocal: () => f.file.arrayBuffer().then(b => new Uint8Array(b)) }));
        }
        throw fail('invalid');
    }

    // Головна функція імпорту. opts: { files (для папки), existing (пакет для повторного використання), onProgress(done,total) }
    // Повертає { pack, files:[{file,data}], skipped:[имена] }; нічого не записує в сховище.
    async function importSource(source, opts) {
        const o = opts || {};
        const entries = await listEntries(source, o);
        if (!entries.length) throw fail('none');
        if (entries.length > LIMITS.perPack) throw fail('toomany', { max: LIMITS.perPack });
        const existing = o.existing || null;
        const lessons = new Array(entries.length);
        const files = new Array(entries.length);
        const skipped = [];
        let done = 0;
        if (o.onProgress) o.onProgress(0, entries.length);
        await pool(entries, LIMITS.parallel, async (entry, i) => {
            let data = null;
            if (existing && entry.sha) {
                const old = (existing.lessons || []).find(l => l.file === entry.file && l.sha === entry.sha);
                if (old && o.readExisting) data = await o.readExisting(entry.file);
            }
            if (!data) {
                data = entry.readLocal ? await entry.readLocal() : await fetchChecked(entry.url, false);
            }
            try {
                if (data.length > LIMITS.zipBytes) throw fail('toobig');
                const info = lessonInfo(data);
                lessons[i] = { file: entry.file, id: info.id, titles: info.titles, size: data.length, sha: entry.sha || '' };
                files[i] = { file: entry.file, data };
            } catch {
                skipped.push(entry.file);
            }
            done++;
            if (o.onProgress) o.onProgress(done, entries.length);
        });
        const okLessons = lessons.filter(Boolean);
        const okFiles = files.filter(Boolean);
        if (!okLessons.length) throw fail('none', { skipped: skipped.length });
        const total = okFiles.reduce((s, f) => s + f.data.length, 0);
        if (total > LIMITS.packBytes) throw fail('toobig', { packLimit: true, maxMb: Math.round(LIMITS.packBytes / 1048576) });
        const order = okLessons.map((l, idx) => idx).sort((a, b) => naturalCompare(okLessons[a].file, okLessons[b].file));
        const now = Date.now();
        const pack = {
            id: hashString(source.key),
            source: { type: source.type, key: source.key, label: source.label, input: source.input || '' },
            name: source.label,
            added: existing ? existing.added : now,
            updated: now,
            skipped: skipped.length,
            lessons: order.map(i => okLessons[i]),
        };
        return { pack, files: order.map(i => okFiles[i]), skipped };
    }

    // Урок із пакета → опис для плитки та openLessonById
    function lessonEntry(pack, l) {
        return {
            id: 'pack:' + pack.id + ':' + l.file,
            title: lessonTitleObject(l.titles, l.file),
            description: { uk: pack.name, en: pack.name },
            path: PACK_PREFIX + pack.id + '/' + l.file,
            icon: BOX_ICON,
            status: 'published',
            tooltip: l.file,
            custom: true,
        };
    }
    function parsePackPath(path) {
        if (typeof path !== 'string' || path.indexOf(PACK_PREFIX) !== 0) return null;
        const rest = path.slice(PACK_PREFIX.length);
        const i = rest.indexOf('/');
        if (i < 1) return null;
        return { packId: rest.slice(0, i), file: rest.slice(i + 1) };
    }

    const api = {
        LIMITS, BOX_ICON, parseSource, folderSource, parseGithubTree, parseDirListing, lessonInfo, lessonEntry,
        parsePackPath, createPackStore, memoryAdapter, idbAdapter, importSource, hashString, naturalCompare,
    };
    root.UpyLessonPacks = api;
    if (typeof root.document === 'undefined') return; // тести логіки без DOM

    // ---------------------------------------------------------------
    // Шар 2. Стан і інтерфейс
    // ---------------------------------------------------------------
    let store = null;
    let memoryOnly = false;
    let packs = [];
    let ready = null;
    let busy = false;
    const listeners = [];
    api.onChange = null;

    function tr(key, vars) { return vars && typeof tf === 'function' ? tf(key, vars) : t(key); }
    function notify() { refreshGroup(); if (typeof api.onChange === 'function') api.onChange(); listeners.forEach(fn => fn()); }

    function buildGroup() {
        return {
            id: 'custom', custom: true, icon: BOX_ICON, titleKey: 'lessongrp_custom', board: null,
            lessons: packs.reduce((acc, p) => acc.concat(p.lessons.map(l => lessonEntry(p, l))), []),
            packs,
        };
    }
    // Група «Мої уроки» існує, лише коли є хоча б один пакет, і стоїть найпершою у вікні
    function refreshGroup() {
        const groups = (root.LESSON_GROUPS || []).filter(g => !g.custom);
        if (packs.length) groups.unshift(buildGroup());
        root.LESSON_GROUPS = groups;
    }
    api.refreshGroup = refreshGroup;

    api.init = function init() {
        if (ready) return ready;
        ready = (async () => {
            try {
                if (typeof indexedDB === 'undefined') throw new Error('IndexedDB is not available');
                store = createPackStore(idbAdapter());
                packs = await store.list();
            } catch (e) {
                console.warn('Lesson packs: browser storage is unavailable, packs live until reload:', e);
                memoryOnly = true;
                store = createPackStore(memoryAdapter());
                packs = [];
            }
            notify();
        })();
        // автододавання за ?pack= — окремо від ready: addSource() сам чекає на init(), інакше вийде взаємне очікування
        ready.then(autoAddFromUrl);
        return ready;
    };
    api.readBytesByPath = async function readBytesByPath(path) {
        const p = parsePackPath(path);
        if (!p) return null;
        await api.init();
        return store.readFile(p.packId, p.file);
    };

    // Додає/оновлює пакет із джерела. ctx.onProgress для показу ходу роботи.
    async function addSource(source, ctx) {
        if (busy) return null;
        busy = true;
        try {
            await api.init();
            const existing = await store.get(hashString(source.key));
            const result = await importSource(source, {
                files: ctx && ctx.files,
                existing,
                readExisting: existing ? (file => store.readFile(existing.id, file)) : null,
                onProgress: ctx && ctx.onProgress,
            });
            await store.save(result.pack, result.files);
            packs = await store.list();
            notify();
            return result;
        } finally { busy = false; }
    }
    api.addSource = addSource;
    api.addFromInput = function addFromInput(text, ctx) {
        const src = parseSource(text);
        if (src.type === 'localpath' || src.type === 'invalid') return Promise.reject(fail(src.type));
        return addSource(src, ctx);
    };
    api.removePack = async function removePack(id) {
        await api.init();
        await store.remove(id);
        packs = await store.list();
        notify();
    };
    api.clearAll = async function clearAll() {
        await api.init();
        await store.clearAll();
        packs = [];
        notify();
    };
    api.packs = () => packs.slice();
    api.isMemoryOnly = () => memoryOnly;

    // Посилання вигляду ?pack=... додає пакет після підтвердження
    async function autoAddFromUrl() {
        let param = null;
        try { param = new URLSearchParams(root.location.search).get('pack'); } catch { param = null; }
        if (!param) return;
        try {
            const url = new URL(root.location.href);
            url.searchParams.delete('pack');
            root.history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
        } catch { /* ignore */ }
        const src = parseSource(param);
        if (src.type !== 'github' && src.type !== 'url') return;
        if (packs.some(p => p.id === hashString(src.key))) return;      // уже додано раніше
        if (!root.confirm(tr('packs_confirm_autoadd', { source: src.label }))) return;
        try {
            if (typeof setStatus === 'function') setStatus(t('packs_scanning'), 'ready');
            const r = await addSource(src, { onProgress: (d, n) => { if (typeof setStatus === 'function') setStatus(tr('packs_loading', { done: d, total: n }), 'ready'); } });
            if (r && typeof setStatus === 'function') setStatus(tr('packs_added', { name: r.pack.name, n: r.pack.lessons.length }), 'done');
        } catch (e) {
            if (typeof setStatus === 'function') setStatus(errorText(e), 'error');
        }
    }

    function errorText(e) {
        const code = e && e.code;
        switch (code) {
            case 'localpath': return t('packs_local_path_error');
            case 'invalid': return t('packs_invalid_source');
            case 'notfound': return t('packs_err_notfound');
            case 'ratelimit': return tr('packs_err_ratelimit', { time: e.resetAt ? new Date(e.resetAt).toLocaleTimeString() : '—' });
            case 'toomany': return tr('packs_err_too_many', { max: e.max || LIMITS.perPack });
            case 'toobig': return tr('packs_err_too_big', { max: e.maxMb || Math.round(LIMITS.zipBytes / 1048576) });
            case 'truncated': return t('packs_err_truncated');
            case 'none': return t('packs_none_found');
            default:
                if (e && (e.name === 'QuotaExceededError' || /quota/i.test(String(e.message || '')))) return t('packs_err_quota');
                return t('packs_err_network');
        }
    }
    api.errorText = errorText;

    function el(tag, cls, text) {
        const e = root.document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined && text !== null) e.textContent = text;
        return e;
    }
    function shareLink(p) {
        const src = p.source || {};
        if (src.type !== 'github' && src.type !== 'url') return '';
        const loc = root.location;
        return loc.origin + loc.pathname + '?pack=' + encodeURIComponent(src.input || src.label);
    }

    // Спільний показ повідомлень: у рядку панелі додавання (якщо вона розгорнута) і в статусі застосунку
    let statusEl = null;
    function show(text, isError) {
        if (statusEl) { statusEl.textContent = text || ''; statusEl.classList.toggle('packs-error', !!isError); }
        if (text && typeof setStatus === 'function') setStatus(text, isError ? 'error' : 'ready');
    }
    const progress = (d, n) => show(tr('packs_loading', { done: d, total: n }));
    // Виконує додавання/оновлення; після успіху ctx.rebuild() перемальовує вікно (група з'являється зверху)
    async function runImport(factory, ctx, setBusy) {
        if (setBusy) setBusy(true);
        show(t('packs_scanning'));
        try {
            const r = await factory();
            if (!r) { if (setBusy) setBusy(false); return; }
            const note = r.pack.skipped ? ' ' + tr('packs_skipped', { n: r.pack.skipped }) : '';
            if (typeof setStatus === 'function') setStatus(tr('packs_added', { name: r.pack.name, n: r.pack.lessons.length }) + note, 'done');
            // щойно додану групу показуємо розгорнутою
            if (root.UpyLessonGroupState) root.UpyLessonGroupState.save('custom', true);
            if (ctx.rebuild) ctx.rebuild(true);
        } catch (e) {
            show(errorText(e), true);
            if (setBusy) setBusy(false);
        }
    }

    // Панель додавання пакета — завжди нагорі вікна «Уроки», згорнута до кнопки, щоб не заважати учням.
    // ctx: { rebuild(scrollTop) }
    api.renderAddRow = function renderAddRow(body, ctx) {
        const wrap = el('div', 'packs-add-wrap');
        const toggle = el('button', 'packs-toggle', t('packs_add_toggle'));
        toggle.type = 'button';
        toggle.setAttribute('aria-expanded', 'false');
        wrap.appendChild(toggle);
        const panel = el('div', 'packs-panel');
        panel.style.display = 'none';
        wrap.appendChild(panel);
        toggle.addEventListener('click', () => {
            const open = panel.style.display === 'none';
            panel.style.display = open ? '' : 'none';
            toggle.setAttribute('aria-expanded', String(open));
            if (open) input.focus();
        });

        panel.appendChild(el('p', 'pico-hint packs-hint', t('packs_hint')));
        if (memoryOnly) panel.appendChild(el('p', 'packs-status packs-error', t('packs_memory_only')));
        const row = el('div', 'packs-add');
        const input = el('input', 'packs-input');
        input.type = 'text';
        input.placeholder = t('packs_input_placeholder');
        input.setAttribute('aria-label', t('packs_input_placeholder'));
        const go = el('button', 'packs-icon-btn', '🔍');
        go.type = 'button'; go.title = t('packs_search_title');
        const folderBtn = el('button', 'packs-icon-btn', '📁');
        folderBtn.type = 'button'; folderBtn.title = t('packs_folder_title');
        const picker = el('input');
        picker.type = 'file'; picker.style.display = 'none';
        picker.setAttribute('webkitdirectory', ''); picker.setAttribute('multiple', '');
        row.appendChild(input); row.appendChild(go); row.appendChild(folderBtn); row.appendChild(picker);
        panel.appendChild(row);
        statusEl = el('div', 'packs-status');
        panel.appendChild(statusEl);
        body.appendChild(wrap);

        const setBusy = on => { go.disabled = on; folderBtn.disabled = on; input.disabled = on; };
        go.addEventListener('click', () => runImport(() => api.addFromInput(input.value, { onProgress: progress }), ctx, setBusy));
        input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go.click(); } });
        folderBtn.addEventListener('click', () => picker.click());
        picker.addEventListener('change', () => {
            const list = Array.from(picker.files || []).filter(f => /\.zip$/i.test(f.name));
            const first = picker.files && picker.files[0];
            const dirName = first && first.webkitRelativePath ? first.webkitRelativePath.split('/')[0] : 'folder';
            const files = list.map(f => ({ file: f, relPath: (f.webkitRelativePath || f.name).split('/').slice(1).join('/') || f.name }));
            picker.value = '';
            if (!files.length) { show(t('packs_none_found'), true); return; }
            runImport(() => addSource(folderSource(dirName), { files, onProgress: progress }), ctx, setBusy);
        });
    };

    // Вміст групи «Мої уроки»: пакети з плитками, оновлення, посилання, видалення.
    // ctx: { makeTile(lessonEntry) → Element, rebuild() }
    api.renderGroup = function renderGroup(body, ctx) {
        packs.forEach(p => {
            const head = el('div', 'packs-pack-head');
            head.appendChild(el('span', 'packs-pack-name', '📦 ' + p.name));
            head.appendChild(el('span', 'packs-meta', tr('packs_pack_count', { n: p.lessons.length }) + (p.skipped ? ' · ' + tr('packs_skipped', { n: p.skipped }) : '')));
            const actions = el('div', 'packs-pack-actions');
            const src = p.source || {};
            if (src.type === 'github' || src.type === 'url') {
                const upd = el('button', 'packs-small-btn', '🔄');
                upd.type = 'button'; upd.title = t('packs_update_pack');
                upd.addEventListener('click', () => runImport(() => api.addFromInput(src.input || src.label, { onProgress: progress }), ctx, on => { upd.disabled = on; }));
                const link = el('button', 'packs-small-btn', '🔗');
                link.type = 'button'; link.title = t('packs_copy_link');
                link.addEventListener('click', async () => {
                    const url = shareLink(p);
                    try { await root.navigator.clipboard.writeText(url); show(t('packs_link_copied')); }
                    catch { root.prompt(t('packs_copy_link'), url); }
                });
                actions.appendChild(upd); actions.appendChild(link);
            }
            const del = el('button', 'packs-small-btn packs-danger', '🗑');
            del.type = 'button'; del.title = t('packs_delete_pack');
            del.addEventListener('click', async () => {
                if (!root.confirm(tr('packs_confirm_delete', { name: p.name, n: p.lessons.length }))) return;
                await api.removePack(p.id);
                if (typeof setStatus === 'function') setStatus(t('packs_deleted'), 'ready');
                if (ctx.rebuild) ctx.rebuild();
            });
            actions.appendChild(del);
            head.appendChild(actions);
            body.appendChild(head);
            const grid = el('div', 'tile-grid');
            p.lessons.forEach(l => grid.appendChild(ctx.makeTile(lessonEntry(p, l))));
            body.appendChild(grid);
        });
        const clear = el('button', 'packs-clear-btn', t('packs_clear_all'));
        clear.type = 'button';
        clear.addEventListener('click', async () => {
            if (!root.confirm(t('packs_confirm_clear'))) return;
            await api.clearAll();
            if (typeof setStatus === 'function') setStatus(t('packs_cleared'), 'ready');
            if (ctx.rebuild) ctx.rebuild();
        });
        body.appendChild(clear);
    };

    // Запускаємо після завантаження сторінки, щоб підтвердження ?pack= не з'являлося до готового інтерфейсу
    if (root.document.readyState === 'complete') setTimeout(api.init, 0);
    else root.addEventListener('load', () => setTimeout(api.init, 0));
})(typeof window !== 'undefined' ? window : globalThis);
