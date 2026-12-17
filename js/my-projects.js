/* global workspace, t, tf, setStatus, buildProjectXmlText, loadProjectXmlText, clearProjectWorkspace, resetProjectRuntime */
// =====================================================================
// my-projects.js — «Мої проєкти»: збереження кількох проєктів користувача
// в пам'яті браузера (IndexedDB), модальне вікно зі списком і керування.
// =====================================================================
// Три шари в одному файлі:
//   1) createStore(adapter) — чиста логіка сховища (записи, ліміти, стани «збережено у файл»).
//      Адаптер — IndexedDB у браузері або пам'ять у тестах.
//   2) Потік перемикання (flow): автозбереження в активний проєкт, відкриття, новий проєкт,
//      імпорт уроку/файлу як нового проєкту. Працює з глобальними функціями ядра
//      (buildProjectXmlText, loadProjectXmlText, clearProjectWorkspace …).
//   3) Інтерфейс: кнопка «🗂 Мої проєкти», назва активного проєкту в шапці, модальне вікно.
//
// Модель запису: { id, name, created, updated, xml, hash, size, blocks, hasTheory, origin,
//                  exportedHash, exportedAt, pristineHash }
//   hash          — відбиток поточного XML; exportedHash — відбиток у момент останнього експорту
//                   у файл (XML/ZIP). Стан проєкту: немає exportedHash → «не збережено у файл»;
//                   exportedHash ≠ hash → «є зміни після експорту»; рівні → «збережено у файл».
//   pristineHash  — відбиток урока/файлу в момент відкриття: поки проєкт не змінено, наступний
//                   урок замінює його, а не створює ще один.
// Дані лише в цьому браузері: це не заміна файлу, тому інтерфейс постійно про це нагадує.
(function () {
    'use strict';

    // Ліміти — в одному місці, щоб змінювати без правок логіки.
    const LIMITS = {
        unexported: 121,  // проєктів без актуального файлу (не порожніх), понад це нові не створюються
        total: 121,       // абсолютна межа кількості проєктів
        quotaWarn: 0.8,   // частка квоти браузера, з якої показуємо попередження
        nameMax: 60,
    };
    const DB_NAME = 'uPyth';
    const DB_VERSION = 1;
    const STORE = 'projects';
    const META = 'meta';
    const LEGACY_AUTOSAVE_KEY = 'uPy.autosave.xml';

    // Швидкий не криптографічний відбиток рядка (cyrb53) + довжина
    function hashString(str) {
        let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
        for (let i = 0; i < str.length; i++) {
            const ch = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36) + '.' + str.length;
    }

    // ---------------------------------------------------------------
    // Адаптери сховища
    // ---------------------------------------------------------------
    function memoryAdapter() {
        const projects = new Map();
        const meta = new Map();
        const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
        return {
            getAll: async () => Array.from(projects.values()).map(clone),
            get: async id => clone(projects.get(id)),
            put: async rec => { projects.set(rec.id, clone(rec)); },
            remove: async id => { projects.delete(id); },
            clear: async () => { projects.clear(); },
            getMeta: async k => clone(meta.get(k)),
            setMeta: async (k, v) => { meta.set(k, clone(v)); },
        };
    }

    function idbAdapter() {
        let dbPromise = null;
        function open() {
            if (dbPromise) return dbPromise;
            dbPromise = new Promise((resolve, reject) => {
                let req;
                try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { reject(e); return; }
                req.onupgradeneeded = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
                    if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
                };
                req.onsuccess = () => {
                    const db = req.result;
                    db.onversionchange = () => { db.close(); dbPromise = null; };
                    resolve(db);
                };
                req.onerror = () => reject(req.error);
                req.onblocked = () => reject(new Error('IndexedDB is blocked'));
            });
            return dbPromise;
        }
        function run(storeName, mode, fn) {
            return open().then(db => new Promise((resolve, reject) => {
                let out;
                const tx = db.transaction(storeName, mode);
                const r = fn(tx.objectStore(storeName));
                if (r) r.onsuccess = () => { out = r.result; };
                tx.oncomplete = () => resolve(out);
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
            }));
        }
        return {
            getAll: () => run(STORE, 'readonly', os => os.getAll()),
            get: id => run(STORE, 'readonly', os => os.get(id)),
            put: rec => run(STORE, 'readwrite', os => os.put(rec)),
            remove: id => run(STORE, 'readwrite', os => os.delete(id)),
            clear: () => run(STORE, 'readwrite', os => os.clear()),
            getMeta: k => run(META, 'readonly', os => os.get(k)),
            setMeta: (k, v) => run(META, 'readwrite', os => os.put(v, k)),
        };
    }

    // ---------------------------------------------------------------
    // Шар 1. Сховище: чиста логіка без доступу до DOM і Blockly
    // ---------------------------------------------------------------
    function createStore(adapter, options) {
        const opts = options || {};
        const now = opts.now || (() => Date.now());
        let activeId = null;

        function newId() {
            return 'p' + now().toString(36) + Math.random().toString(36).slice(2, 8);
        }
        function cleanName(name) {
            return String(name === null || name === undefined ? '' : name).replace(/\s+/g, ' ').trim().slice(0, LIMITS.nameMax);
        }
        function hasContent(rec) { return !!(rec && (rec.blocks > 0 || rec.hasTheory)); }
        function stateOf(rec) {
            if (!rec.exportedHash) return 'unexported';
            return rec.exportedHash === rec.hash ? 'clean' : 'modified';
        }
        // Проєкт «під загрозою» — не порожній і без актуального файлу: саме такі рахуються в ліміті.
        function isCounted(rec) { return hasContent(rec) && stateOf(rec) !== 'clean'; }
        function summarize(rec) {
            return {
                id: rec.id, name: rec.name, created: rec.created, updated: rec.updated,
                size: rec.size || 0, blocks: rec.blocks || 0, hasTheory: !!rec.hasTheory,
                origin: rec.origin || 'new', exportedAt: rec.exportedAt || null,
                state: stateOf(rec), counted: isCounted(rec), active: rec.id === activeId,
            };
        }
        // meta.titles — назви уроку різними мовами: поки користувач не перейменував проєкт, назва йде за мовою інтерфейсу
        function applyTitles(rec, meta) {
            const titles = meta && meta.titles && Object.keys(meta.titles).length ? meta.titles : null;
            rec.titles = titles; rec.autoTitle = !!titles;
        }
        function fillFromState(rec, state) {
            rec.xml = state.xml;
            rec.hash = hashString(state.xml);
            rec.size = state.xml.length;
            rec.blocks = state.blocks || 0;
            rec.hasTheory = !!state.hasTheory;
            rec.updated = now();
        }
        function uniqueNameIn(base, records, ignoreId) {
            const root = cleanName(base) || 'project';
            const taken = new Set(records.filter(r => r.id !== ignoreId).map(r => r.name.toLowerCase()));
            if (!taken.has(root.toLowerCase())) return root;
            for (let n = 2; n < 10000; n++) {
                const suffix = ' (' + n + ')';
                const cand = root.slice(0, LIMITS.nameMax - suffix.length) + suffix;
                if (!taken.has(cand.toLowerCase())) return cand;
            }
            return root + ' ' + newId();
        }

        async function setActive(id) {
            activeId = id || null;
            await adapter.setMeta('active', activeId);
        }

        return {
            LIMITS,
            hashString,
            async load() {
                const id = await adapter.getMeta('active');
                const rec = id ? await adapter.get(id) : null;
                activeId = rec ? rec.id : null;
                return activeId;
            },
            activeId: () => activeId,
            setActive,
            async getRecord(id) { return id ? adapter.get(id) : null; },
            async activeRecord() { return activeId ? adapter.get(activeId) : null; },
            async list() {
                const all = await adapter.getAll();
                return all.map(summarize).sort((a, b) => b.updated - a.updated);
            },
            async rawList() { return adapter.getAll(); },
            // Чи можна створити ще один проєкт; reason — ключ повідомлення
            async canAdd() {
                const all = await adapter.getAll();
                const counted = all.filter(isCounted).length;
                if (counted >= LIMITS.unexported) return { ok: false, reason: 'unexported', max: LIMITS.unexported, counted };
                if (all.length >= LIMITS.total) return { ok: false, reason: 'total', max: LIMITS.total };
                return { ok: true, counted };
            },
            async uniqueName(base, ignoreId) { return uniqueNameIn(base, await adapter.getAll(), ignoreId); },
            // «Проєкт N»: наступний вільний номер для заданого префікса
            async autoName(prefix) {
                const all = await adapter.getAll();
                const re = new RegExp('^' + prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' (\\d+)$', 'i');
                let max = 0;
                all.forEach(r => { const m = re.exec(r.name); if (m) max = Math.max(max, Number(m[1])); });
                return prefix + ' ' + (max + 1);
            },
            // Створює проєкт і робить його активним. origin: new | lesson | file.
            // Для lesson/file проєкт одразу «чистий» (його вихідник існує як урок чи файл) і pristine.
            async create(name, state, origin, meta) {
                const all = await adapter.getAll();
                const rec = { id: newId(), name: uniqueNameIn(name, all), created: now(), origin: origin || 'new', exportedHash: null, exportedAt: null, pristineHash: null };
                applyTitles(rec, meta);
                fillFromState(rec, state);
                if (origin === 'lesson' || origin === 'file') { rec.exportedHash = rec.hash; rec.pristineHash = rec.hash; }
                await adapter.put(rec);
                await setActive(rec.id);
                return summarize(rec);
            },
            // Замінює вміст активного проєкту (наступний урок поверх незміненого): та сама id, нова назва.
            async replaceActive(name, state, origin, meta) {
                const rec = await this.activeRecord();
                if (!rec) return this.create(name, state, origin, meta);
                applyTitles(rec, meta);
                const all = await adapter.getAll();
                rec.name = uniqueNameIn(name, all, rec.id);
                rec.origin = origin || 'new';
                fillFromState(rec, state);
                rec.exportedHash = null; rec.exportedAt = null; rec.pristineHash = null;
                if (origin === 'lesson' || origin === 'file') { rec.exportedHash = rec.hash; rec.pristineHash = rec.hash; }
                await adapter.put(rec);
                return summarize(rec);
            },
            // Автозбереження: оновлює активний проєкт; без активного створює новий, лише якщо є що зберігати.
            async saveActive(state, makeName) {
                const rec = await this.activeRecord();
                if (!rec) {
                    if (!(state.blocks > 0 || state.hasTheory)) return null;
                    const name = typeof makeName === 'function' ? await makeName() : makeName;
                    return this.create(name || 'project', state, 'new');
                }
                const hash = hashString(state.xml);
                if (rec.hash === hash) return summarize(rec);
                fillFromState(rec, state);
                await adapter.put(rec);
                return summarize(rec);
            },
            // Після завантаження проєкту (відкриття, відновлення): повторна серіалізація може дати інший текст
            // без змін від користувача. Для «чистих» проєктів зсуваємо базові відбитки, щоб не було хибного ⚠.
            async rebase(state) {
                const rec = await this.activeRecord();
                if (!rec) return null;
                const hash = hashString(state.xml);
                if (hash === rec.hash) return summarize(rec);
                const wasClean = rec.exportedHash && rec.exportedHash === rec.hash;
                const wasPristine = rec.pristineHash && rec.pristineHash === rec.hash;
                const keptUpdated = rec.updated;
                fillFromState(rec, state);
                rec.updated = keptUpdated; // дата не змінюється: це не редагування
                if (wasClean) rec.exportedHash = rec.hash;
                if (wasPristine) rec.pristineHash = rec.hash;
                await adapter.put(rec);
                return summarize(rec);
            },
            // Позначає активний проєкт як збережений у файл у поточному стані
            async markExported(state) {
                const rec = await this.activeRecord();
                if (!rec) return null;
                if (hashString(state.xml) !== rec.hash) fillFromState(rec, state);
                rec.exportedHash = rec.hash;
                rec.exportedAt = now();
                await adapter.put(rec);
                return summarize(rec);
            },
            // Чи активний проєкт порожній або ще не змінений після відкриття урока/файлу
            async activeIsReplaceable(state) {
                const rec = await this.activeRecord();
                if (!rec) return false;
                if (!hasContent({ blocks: state.blocks, hasTheory: state.hasTheory })) return true;
                return !!rec.pristineHash && rec.pristineHash === hashString(state.xml);
            },
            async rename(id, name) {
                const clean = cleanName(name);
                if (!clean) return { ok: false, reason: 'empty' };
                const all = await adapter.getAll();
                const rec = all.find(r => r.id === id);
                if (!rec) return { ok: false, reason: 'missing' };
                if (all.some(r => r.id !== id && r.name.toLowerCase() === clean.toLowerCase())) return { ok: false, reason: 'taken' };
                rec.name = clean;
                rec.autoTitle = false;   // назву змінив користувач — мова інтерфейсу її більше не змінює
                await adapter.put(rec);
                return { ok: true, name: clean };
            },
            // Урок, назва якого не змінювалась користувачем, отримує назву мовою інтерфейсу. Дата проєкту не змінюється.
            async retitle(langCode) {
                const all = await adapter.getAll();
                let changed = 0;
                for (const rec of all) {
                    if (!rec.autoTitle || !rec.titles) continue;
                    const want = cleanName(rec.titles[langCode] || rec.titles.uk || '');
                    if (!want || want === rec.name || want === rec.name.replace(/ \(\d+\)$/, '')) continue;
                    rec.name = uniqueNameIn(want, all, rec.id);
                    await adapter.put(rec);
                    changed++;
                }
                return changed;
            },
            async remove(id) {
                await adapter.remove(id);
                const wasActive = activeId === id;
                if (wasActive) await setActive(null);
                return { wasActive };
            },
            async clearAll() {
                await adapter.clear();
                await setActive(null);
            },
        };
    }

    // ---------------------------------------------------------------
    // Шар 2. Потік: зв'язок із ядром застосунку
    // ---------------------------------------------------------------
    const api = { createStore, hashString, memoryAdapter, idbAdapter, LIMITS };
    window.UpyProjects = api;
    if (typeof document === 'undefined' || typeof window.addEventListener !== 'function') return; // тести логіки без DOM

    let store = null;
    let state = 'pending';        // pending | ready | unavailable
    let restoring = true;         // поки відновлюється сесія, автозбереження вимкнене (щоб не затерти проєкт порожнім полотном)
    let suspended = 0;            // > 0 під час перемикання проєктів
    let initPromise = null;
    let queue = Promise.resolve();
    let saveFailed = false;
    let modal = null;
    let noticeKey = null;
    let noticeVars = null;

    api.mode = () => state;
    api.activeId = () => (store ? store.activeId() : null);
    api.isBusy = () => restoring || suspended > 0;

    function tr(key, vars) { return typeof tf === 'function' && vars ? tf(key, vars) : t(key); }
    function enqueue(fn) {
        const run = queue.then(fn, fn);
        queue = run.catch(() => {});
        return run;
    }
    function snapshot() {
        const xml = buildProjectXmlText();
        return {
            xml,
            blocks: workspace.getAllBlocks(false).length,
            hasTheory: /<theory[\s>]/.test(xml),
        };
    }

    api.init = function init() {
        if (initPromise) return initPromise;
        initPromise = (async () => {
            try {
                if (typeof indexedDB === 'undefined') throw new Error('IndexedDB is not available');
                store = createStore(idbAdapter());
                await store.load();
                await migrateLegacyAutosave();
                state = 'ready';
            } catch (e) {
                console.warn('My projects: storage is unavailable, single autosave is used:', e);
                state = 'unavailable';
                store = null;
            }
            updateChip();
            return state;
        })();
        return initPromise;
    };

    // Старе автозбереження одного проєкту (localStorage) переноситься в перший проєкт
    async function migrateLegacyAutosave() {
        let xml = null;
        try { xml = localStorage.getItem(LEGACY_AUTOSAVE_KEY); } catch { xml = null; }
        if (!xml || xml.indexOf('<block') === -1) return;
        const list = await store.list();
        if (list.length) return;
        const name = await store.autoName(t('projects_auto_name_prefix'));
        const hasTheory = /<theory[\s>]/.test(xml);
        await store.create(name, { xml, blocks: (xml.match(/<block /g) || []).length, hasTheory }, 'new');
        try { localStorage.removeItem(LEGACY_AUTOSAVE_KEY); } catch { /* ignore */ }
    }

    api.loadActiveXml = async function loadActiveXml() {
        if (state !== 'ready') return null;
        const rec = await store.activeRecord();
        return rec ? rec.xml : null;
    };
    api.endRestore = function endRestore() { restoring = false; updateChip(); };

    async function autosaveNow() {
        if (state !== 'ready') return null;
        return enqueue(async () => {
            if (api.isBusy()) return null;
            try {
                const snap = snapshot();
                const prefix = t('projects_auto_name_prefix');
                const rec = await store.saveActive(snap, () => store.autoName(prefix));
                if (saveFailed) { saveFailed = false; }
                updateChip();
                if (rec && modalOpen()) renderModal();
                return rec;
            } catch (e) {
                console.warn('My projects: autosave failed:', e);
                saveFailed = true;
                const quota = e && (e.name === 'QuotaExceededError' || /quota/i.test(String(e.message || '')));
                if (typeof setStatus === 'function') setStatus(t(quota ? 'projects_quota_exceeded' : 'projects_save_failed'), 'error');
                updateChip();
                return null;
            }
        });
    }
    api.autosave = function autosave() {
        if (state !== 'ready' || api.isBusy()) return Promise.resolve(null);
        return autosaveNow();
    };
    // Скидає незбережене в активний проєкт (перед перемиканням, експортом)
    async function flush() {
        if (state !== 'ready') return;
        const wasSuspended = suspended;
        suspended = 0;               // flush має записати поточний стан, навіть усередині відкладеного виклику
        try { await autosaveNow(); } finally { suspended = wasSuspended; }
    }
    api.flush = flush;

    api.rebaseAfterLoad = function rebaseAfterLoad() {
        if (state !== 'ready') return Promise.resolve(null);
        return enqueue(async () => {
            try { const r = await store.rebase(snapshot()); updateChip(); return r; } catch (e) { console.warn('My projects: rebase failed:', e); return null; }
        });
    };
    // Викликається після «Зберегти .xml» / «Зберегти урок (ZIP)»
    api.markExported = function markExported() {
        if (state !== 'ready') return Promise.resolve(null);
        return enqueue(async () => {
            try {
                const r = await store.markExported(snapshot());
                if (modalOpen()) renderModal();
                return r;
            } catch (e) { console.warn('My projects: markExported failed:', e); return null; }
        });
    };
    api.activeName = async function activeName() {
        if (state !== 'ready') return '';
        const rec = await store.activeRecord();
        return rec ? rec.name : '';
    };

    // Перемикач: скидає поточний, вимикає автозбереження на час зміни, потім знову вмикає
    async function switching(fn) {
        await flush();
        suspended++;
        try { return await fn(); }
        finally { suspended--; }
    }
    async function gate() {
        const g = await store.canAdd();
        if (!g.ok) {
            noticeKey = g.reason === 'total' ? 'projects_total_limit' : 'projects_limit_reached';
            noticeVars = { max: g.max };
            openModal();
            return false;
        }
        return true;
    }

    api.newProject = async function newProject() {
        if (state !== 'ready') return false;
        const snapNow = (await flush(), snapshot());
        const reuse = await store.activeIsReplaceable(snapNow) && !!(await store.activeRecord());
        if (!reuse && !(await gate())) return false;
        const prefix = t('projects_auto_name_prefix');
        await switching(async () => {
            clearProjectWorkspace();
            if (!reuse) await store.create(await store.autoName(prefix), snapshot(), 'new');
        });
        await autosaveNow();
        updateChip();
        if (typeof setStatus === 'function') setStatus(t('status_new_project'), 'ready');
        return true;
    };

    // Відкриває проєкт зі списку
    api.openProject = async function openProject(id) {
        if (state !== 'ready') return false;
        const rec = await store.getRecord(id);
        if (!rec) return false;
        if (store.activeId() === id) { closeModal(); return true; }
        await flush();
        const prev = await store.activeRecord();
        let ok = false;
        await switching(async () => {
            try {
                resetProjectRuntime();
                await loadProjectXmlText(rec.xml, {});
                await store.setActive(id);
                ok = true;
            } catch (e) {
                console.error('My projects: failed to open the project:', e);
                try {
                    if (prev) await loadProjectXmlText(prev.xml, { quiet: true });
                    else clearProjectWorkspace();
                } catch (e2) { console.error('My projects: rollback failed:', e2); }
                if (typeof setStatus === 'function') setStatus(t('status_invalid_xml'), 'error');
            }
        });
        if (ok) {
            await api.rebaseAfterLoad();
            if (typeof setStatus === 'function') setStatus(tr('projects_opened', { name: rec.name }), 'ready');
        }
        updateChip();
        if (ok) closeModal();
        return ok;
    };

    // Відкриває урок або файл як НОВИЙ проєкт (або заміняє порожній / ще не змінений).
    // loadFn завантажує блоки в полотно і кидає виняток при помилці. Повертає false, якщо відхилено лімітом.
    api.importAsNewProject = async function importAsNewProject(name, loadFn, origin, meta) {
        if (state !== 'ready') throw new Error('projects are not ready');
        await flush();
        const snapNow = snapshot();
        const reuse = await store.activeIsReplaceable(snapNow);
        if (!reuse && !(await gate())) return false;
        const prev = await store.activeRecord();
        let created = false;
        await switching(async () => {
            try {
                resetProjectRuntime();
                await loadFn();
                const snap = snapshot();
                const finalName = String(name || '').trim() || await store.autoName(t('projects_auto_name_prefix'));
                if (reuse) await store.replaceActive(finalName, snap, origin, meta);
                else await store.create(finalName, snap, origin, meta);
                created = true;
            } catch (e) {
                try {
                    if (prev) await loadProjectXmlText(prev.xml, { quiet: true });
                    else clearProjectWorkspace();
                } catch (e2) { console.error('My projects: rollback failed:', e2); }
                throw e;
            }
        });
        updateChip();
        if (modalOpen()) renderModal();
        return created;
    };
    api.autoName = function autoName() { return store ? store.autoName(t('projects_auto_name_prefix')) : Promise.resolve(t('projects_auto_name_prefix') + ' 1'); };

    api.renameProject = async function renameProject(id, name) {
        if (state !== 'ready') return { ok: false, reason: 'missing' };
        const r = await store.rename(id, name);
        updateChip();
        return r;
    };
    // Видалення/очищення: автозбереження вимикаємо ДО видалення запису, інакше воно відновить проєкт зі ще не очищеного полотна
    api.deleteProject = async function deleteProject(id) {
        if (state !== 'ready') return false;
        await flush();
        suspended++;
        try {
            const res = await store.remove(id);
            if (res.wasActive) { resetProjectRuntime(); clearProjectWorkspace(); }
        } finally { suspended--; }
        updateChip();
        return true;
    };
    api.clearAll = async function clearAll() {
        if (state !== 'ready') return false;
        await flush();
        suspended++;
        try {
            await store.clearAll();
            resetProjectRuntime();
            clearProjectWorkspace();
        } finally { suspended--; }
        updateChip();
        return true;
    };

    // ---------------------------------------------------------------
    // Шар 3. Інтерфейс
    // ---------------------------------------------------------------
    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined && text !== null) e.textContent = text;
        return e;
    }
    function lang() { return window.__currentLang || 'uk'; }
    function fmtDate(ts) {
        try { return new Date(ts).toLocaleString(lang(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
        catch { return String(ts); }
    }
    function fmtSize(chars) {
        const kb = chars / 1024;
        if (kb < 1024) return tr('projects_kb', { n: Math.max(1, Math.round(kb)) });
        const mb = kb / 1024;
        if (mb < 1024) return tr('projects_mb', { n: mb.toFixed(1) });
        return tr('projects_gb', { n: (mb / 1024).toFixed(1) });
    }

    let chip = null;
    function updateChip() {
        if (!chip) chip = document.getElementById('projectChip');
        const btn = document.getElementById('myProjectsBtn');
        if (btn) btn.title = t('title_my_projects');
        if (!chip) return;
        if (state !== 'ready' || !store) { chip.style.display = 'none'; return; }
        store.activeRecord().then(rec => {
            if (typeof window.setProjectFileBase === 'function') window.setProjectFileBase(rec ? rec.name : '');
            if (!rec) { chip.style.display = 'none'; return; }
            chip.style.display = '';
            chip.textContent = (saveFailed ? '⚠ ' : '') + rec.name;
            chip.title = saveFailed ? t('projects_save_failed') : t('title_project_chip');
            chip.classList.toggle('project-chip-error', saveFailed);
        }).catch(() => { chip.style.display = 'none'; });
    }

    function modalOpen() { return !!modal && modal.overlay.style.display !== 'none'; }
    function closeModal() { if (modal) modal.overlay.style.display = 'none'; noticeKey = null; }

    let helpOpen = false;
    function ensureModal() {
        if (modal) return modal;
        const overlay = el('div', 'big-modal-overlay');
        overlay.id = 'myProjectsModal';
        overlay.style.display = 'none';
        const box = el('div', 'big-modal-box myprj-box');
        overlay.appendChild(box);
        const header = el('div', 'big-modal-header');
        const title = el('h3', null, t('projects_title'));
        const close = el('button', 'big-modal-close', '✕');
        close.type = 'button';
        close.addEventListener('click', closeModal);
        const help = el('button', 'myprj-help-btn', '?');
        help.type = 'button';
        help.title = t('projects_help_title');
        help.setAttribute('aria-expanded', 'false');
        help.addEventListener('click', () => {
            helpOpen = !helpOpen;
            const panel = overlay.querySelector('.myprj-hint');
            if (panel) panel.hidden = !helpOpen;
            help.setAttribute('aria-expanded', helpOpen ? 'true' : 'false');
            help.classList.toggle('is-active', helpOpen);
        });
        header.appendChild(title); header.appendChild(help); header.appendChild(close);
        box.appendChild(header);
        const body = el('div', 'big-modal-body');
        box.appendChild(body);
        overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && modalOpen()) closeModal(); });
        document.body.appendChild(overlay);
        modal = { overlay, title, body, renaming: null };
        return modal;
    }

    async function renderModal() {
        const m = ensureModal();
        m.title.textContent = t('projects_title');
        const hb = m.overlay.querySelector('.myprj-help-btn');
        if (hb) hb.title = t('projects_help_title');
        const body = m.body;
        body.textContent = '';

        if (state !== 'ready') {
            body.appendChild(el('p', 'myprj-notice myprj-warn', t('projects_unavailable')));
            return;
        }
        let list = [];
        try { list = await store.list(); } catch (e) { console.warn('My projects: list failed:', e); }

        if (noticeKey) body.appendChild(el('p', 'myprj-notice myprj-warn', tr(noticeKey, noticeVars || {})));
        const hintEl = el('p', 'myprj-hint', t('projects_hint'));
        hintEl.hidden = !helpOpen;
        body.appendChild(hintEl);

        // Рядок стану: ліміт + пам'ять браузера
        const counted = list.filter(p => p.counted).length;
        const info = el('div', 'myprj-info');
        info.appendChild(el('span', null, tr('projects_usage', { n: counted, max: LIMITS.unexported })));
        const storageSpan = el('span', 'myprj-storage');
        info.appendChild(storageSpan);
        body.appendChild(info);
        const warn = el('p', 'myprj-notice myprj-warn');
        warn.style.display = 'none';
        body.appendChild(warn);
        estimateStorage().then(est => {
            if (!est) return;
            storageSpan.textContent = tr('projects_storage', { used: fmtSize(est.usage), quota: fmtSize(est.quota) });
            const ratio = est.quota ? est.usage / est.quota : 0;
            if (ratio >= LIMITS.quotaWarn) {
                warn.textContent = tr('projects_quota_warn', { percent: Math.round(ratio * 100) });
                warn.style.display = '';
            }
        });

        const bar = el('div', 'myprj-bar');
        const newBtn = el('button', 'myprj-btn myprj-btn-primary', t('projects_new'));
        newBtn.type = 'button';
        newBtn.addEventListener('click', async () => {
            noticeKey = null;
            const ok = await api.newProject();
            if (ok) closeModal(); else renderModal();
        });
        const clearBtn = el('button', 'myprj-btn myprj-btn-danger', t('projects_clear_all'));
        clearBtn.type = 'button';
        clearBtn.disabled = !list.length;
        clearBtn.addEventListener('click', async () => {
            if (!window.confirm(tr('projects_confirm_clear', { n: counted }))) return;
            await api.clearAll();
            noticeKey = null;
            if (typeof setStatus === 'function') setStatus(t('projects_cleared'), 'ready');
            renderModal();
        });
        bar.appendChild(newBtn); bar.appendChild(clearBtn);
        body.appendChild(bar);

        if (!list.length) { body.appendChild(el('p', 'myprj-empty', t('projects_empty'))); return; }

        const ul = el('div', 'myprj-list');
        list.forEach(p => ul.appendChild(projectRow(p, m)));
        body.appendChild(ul);
    }

    function stateLabel(p) {
        if (p.state === 'unexported') return { cls: 'myprj-st-warn', text: t('projects_state_unexported') };
        if (p.state === 'modified') return { cls: 'myprj-st-warn', text: tr('projects_state_modified', { time: p.exportedAt ? fmtDate(p.exportedAt) : '—' }) };
        return { cls: 'myprj-st-ok', text: p.exportedAt ? tr('projects_state_clean', { time: fmtDate(p.exportedAt) }) : t('projects_state_clean_origin') };
    }

    function projectRow(p, m) {
        const row = el('div', 'myprj-row' + (p.active ? ' myprj-row-active' : ''));
        const main = el('div', 'myprj-main');
        if (m.renaming === p.id) {
            const input = el('input', 'myprj-input');
            input.type = 'text'; input.value = p.name; input.maxLength = LIMITS.nameMax;
            const err = el('span', 'myprj-err');
            const commit = async () => {
                const r = await api.renameProject(p.id, input.value);
                if (r.ok) { m.renaming = null; renderModal(); return; }
                err.textContent = t(r.reason === 'taken' ? 'projects_name_taken' : 'projects_name_empty');
            };
            input.addEventListener('keydown', e => {
                if (e.key === 'Enter') { e.preventDefault(); commit(); }
                if (e.key === 'Escape') { e.stopPropagation(); m.renaming = null; renderModal(); }
            });
            const ok = el('button', 'myprj-btn', t('projects_save'));
            ok.type = 'button'; ok.addEventListener('click', commit);
            const cancel = el('button', 'myprj-btn', t('projects_cancel'));
            cancel.type = 'button'; cancel.addEventListener('click', () => { m.renaming = null; renderModal(); });
            const line = el('div', 'myprj-rename');
            line.appendChild(input); line.appendChild(ok); line.appendChild(cancel);
            main.appendChild(line); main.appendChild(err);
            setTimeout(() => { input.focus(); input.select(); }, 0);
        } else {
            const nameLine = el('div', 'myprj-name');
            nameLine.appendChild(el('span', null, p.name));
            if (p.active) nameLine.appendChild(el('span', 'myprj-badge', t('projects_active')));
            main.appendChild(nameLine);
        }
        const st = stateLabel(p);
        const meta = el('div', 'myprj-meta');
        meta.appendChild(el('span', null, fmtDate(p.updated)));
        meta.appendChild(el('span', null, fmtSize(p.size)));
        meta.appendChild(el('span', st.cls, st.text));
        main.appendChild(meta);
        row.appendChild(main);

        const actions = el('div', 'myprj-actions');
        const open = el('button', 'myprj-btn myprj-btn-primary', t('projects_open'));
        open.type = 'button'; open.disabled = p.active;
        open.addEventListener('click', () => api.openProject(p.id));
        const ren = el('button', 'myprj-btn', '✏');
        ren.type = 'button'; ren.title = t('projects_rename');
        ren.addEventListener('click', () => { m.renaming = p.id; renderModal(); });
        const del = el('button', 'myprj-btn myprj-btn-danger', '🗑');
        del.type = 'button'; del.title = t('projects_delete');
        del.addEventListener('click', async () => {
            const key = p.counted ? 'projects_confirm_delete_unsaved' : 'projects_confirm_delete';
            if (!window.confirm(tr(key, { name: p.name }))) return;
            await api.deleteProject(p.id);
            if (typeof setStatus === 'function') setStatus(t('projects_deleted'), 'ready');
            renderModal();
        });
        actions.appendChild(open); actions.appendChild(ren); actions.appendChild(del);
        row.appendChild(actions);
        return row;
    }

    async function estimateStorage() {
        try {
            if (navigator.storage && navigator.storage.estimate) {
                const e = await navigator.storage.estimate();
                if (e && e.quota) return { usage: e.usage || 0, quota: e.quota };
            }
        } catch { /* ignore */ }
        return null;
    }

    function openModal() {
        const m = ensureModal();
        m.renaming = null;
        m.overlay.style.display = 'flex';
        renderModal();
    }
    api.openModal = openModal;
    api.closeModal = closeModal;

    function initUI() {
        const btn = document.getElementById('myProjectsBtn');
        if (btn) btn.addEventListener('click', () => { noticeKey = null; openModal(); });
        chip = document.getElementById('projectChip');
        if (chip) chip.addEventListener('click', () => { noticeKey = null; openModal(); });
        if (typeof window.registerI18nRefresh === 'function') {
            window.registerI18nRefresh('my-projects', async () => {
                if (state === 'ready') { try { await store.retitle(lang()); } catch (e) { console.warn('My projects: retitle failed:', e); } }
                updateChip(); if (modalOpen()) renderModal();
            });
        }
        updateChip();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI);
    else initUI();
})();
