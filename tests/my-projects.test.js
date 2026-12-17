'use strict';
// «Мої проєкти» (js/my-projects.js): логіка сховища на пам'яті + перевірка підключення в застосунок.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

function loadApi() {
    const sandbox = { window: {}, console };
    vm.createContext(sandbox);
    vm.runInContext(read('js/my-projects.js'), sandbox); // без document: підключається лише логіка
    return sandbox.window.UpyProjects;
}
function makeStore(clock) {
    const api = loadApi();
    let tick = 1000;
    return { api, store: api.createStore(api.memoryAdapter(), { now: clock || (() => (tick += 10)) }) };
}
const st = (xml, blocks = 1, hasTheory = false) => ({ xml, blocks, hasTheory });

test('автоімʼя «Проєкт N» бере наступний вільний номер, імена унікальні без урахування регістру', async () => {
    const { store } = makeStore();
    assert.equal(await store.autoName('Проєкт'), 'Проєкт 1');
    await store.create('Проєкт 1', st('<xml a/>'), 'new');
    await store.create('проєкт 3', st('<xml b/>'), 'new');
    assert.equal(await store.autoName('Проєкт'), 'Проєкт 4');
    const second = await store.create('ПРОЄКТ 1', st('<xml c/>'), 'new');
    assert.equal(second.name, 'ПРОЄКТ 1 (2)');
});

test('автозбереження: без активного проєкту і порожнього полотна нічого не створюється; з блоками — створюється', async () => {
    const { store } = makeStore();
    assert.equal(await store.saveActive(st('<xml/>', 0, false), 'P'), null);
    assert.equal((await store.list()).length, 0);
    const rec = await store.saveActive(st('<xml><block/></xml>'), () => 'Проєкт 1');
    assert.equal(rec.name, 'Проєкт 1');
    assert.equal(store.activeId(), rec.id);
    assert.equal((await store.list()).length, 1);
});

test('автозбереження не перезаписує нічого, якщо вміст не змінився (дата зміни стабільна)', async () => {
    const { store } = makeStore();
    const a = await store.saveActive(st('<x1/>'), 'P');
    const b = await store.saveActive(st('<x1/>'), 'P');
    assert.equal(b.updated, a.updated);
    const c = await store.saveActive(st('<x2/>'), 'P');
    assert.ok(c.updated > a.updated);
});

test('стани файлу: не збережено → збережено → змінено → повернення до експортованого стану знову «збережено»', async () => {
    const { store } = makeStore();
    await store.saveActive(st('<v1/>'), 'P');
    assert.equal((await store.list())[0].state, 'unexported');
    await store.markExported(st('<v1/>'));
    let p = (await store.list())[0];
    assert.equal(p.state, 'clean');
    assert.ok(p.exportedAt);
    await store.saveActive(st('<v2/>'), 'P');
    assert.equal((await store.list())[0].state, 'modified');
    await store.saveActive(st('<v1/>'), 'P'); // скасували зміни
    assert.equal((await store.list())[0].state, 'clean');
});

test('rebase: «чистий» проєкт лишається чистим після повторної серіалізації, дата не змінюється; змінений — ні', async () => {
    const { store } = makeStore();
    const created = await store.saveActive(st('<v1 a="1"/>'), 'P');
    await store.markExported(st('<v1 a="1"/>'));
    const r = await store.rebase(st('<v1 a="1" extra="x"/>'));
    assert.equal(r.state, 'clean');
    assert.equal(r.updated, created.updated);
    await store.saveActive(st('<v2/>'), 'P'); // проєкт змінено користувачем
    const r2 = await store.rebase(st('<v2 z="1"/>'));
    assert.equal(r2.state, 'modified');
});

test('урок/файл відкривається «чистим» і pristine; після зміни — рахується в ліміті, а заміна наступним уроком не відбувається', async () => {
    const { store } = makeStore();
    await store.create('Урок', st('<lesson/>'), 'lesson');
    assert.equal((await store.list())[0].state, 'clean');
    assert.equal(await store.activeIsReplaceable(st('<lesson/>')), true);
    await store.saveActive(st('<lesson changed/>'), 'P');
    assert.equal(await store.activeIsReplaceable(st('<lesson changed/>')), false);
    assert.equal((await store.list())[0].counted, true);
});

test('порожній активний проєкт можна замінювати; replaceActive зберігає id і оновлює назву та базові відбитки', async () => {
    const { store } = makeStore();
    const created = await store.create('Проєкт 1', st('<e/>', 0, false), 'new');
    assert.equal(await store.activeIsReplaceable(st('<e/>', 0, false)), true);
    const replaced = await store.replaceActive('Урок 2', st('<l2/>'), 'lesson');
    assert.equal(replaced.id, created.id);
    assert.equal(replaced.name, 'Урок 2');
    assert.equal(replaced.state, 'clean');
    assert.equal((await store.list()).length, 1);
});

test('ліміт: у ньому лише непорожні проєкти без актуального файлу; збережені у файл і порожні не рахуються', async () => {
    const { store, api } = makeStore();
    const max = api.LIMITS.unexported;
    for (let i = 0; i < max; i++) await store.create('P' + i, st('<x' + i + '/>'), 'new');
    const gate = await store.canAdd();
    assert.equal(gate.ok, false);
    assert.equal(gate.reason, 'unexported');
    // експорт одного проєкту звільняє «слот»
    await store.setActive((await store.list())[0].id);
    await store.markExported(st((await store.rawList()).find(r => r.id === store.activeId()).xml));
    // слот «без файлу» вільний, але загальна межа (121) уже досягнута — треба видалити зайвий проєкт
    assert.equal((await store.canAdd()).reason, 'total');
    await store.remove((await store.list())[5].id);
    assert.equal((await store.canAdd()).ok, true);
});

test('порожній проєкт не рахується в ліміті', async () => {
    const { store, api } = makeStore();
    for (let i = 0; i < 20; i++) await store.create('E' + i, st('<e' + i + '/>', 0, false), 'new');
    assert.equal((await store.canAdd()).ok, true);
});

test('загальна межа кількості проєктів', async () => {
    const { store, api } = makeStore();
    for (let i = 0; i < api.LIMITS.total; i++) await store.create('F' + i, st('<f' + i + '/>', 1, false), 'file');
    const gate = await store.canAdd();
    assert.equal(gate.ok, false);
    assert.equal(gate.reason, 'total');
});

test('перейменування: порожня й зайнята назви відхиляються, звичайна приймається', async () => {
    const { store } = makeStore();
    const a = await store.create('A', st('<a/>'), 'new');
    await store.create('B', st('<b/>'), 'new');
    assert.equal((await store.rename(a.id, '  ')).reason, 'empty');
    assert.equal((await store.rename(a.id, 'b')).reason, 'taken');
    const ok = await store.rename(a.id, '  Нова   назва ');
    assert.equal(ok.ok, true);
    assert.equal(ok.name, 'Нова назва');
});

test('видалення активного проєкту скидає активний; очищення стирає все', async () => {
    const { store } = makeStore();
    const a = await store.create('A', st('<a/>'), 'new');
    const b = await store.create('B', st('<b/>'), 'new');
    assert.equal(store.activeId(), b.id);
    assert.equal((await store.remove(a.id)).wasActive, false);
    assert.equal((await store.remove(b.id)).wasActive, true);
    assert.equal(store.activeId(), null);
    await store.create('C', st('<c/>'), 'new');
    await store.clearAll();
    assert.equal((await store.list()).length, 0);
    assert.equal(store.activeId(), null);
});

test('після «перезапуску» (новий store на тому ж сховищі) активний проєкт відновлюється з його текстом', async () => {
    const api = loadApi();
    const adapter = api.memoryAdapter();
    const s1 = api.createStore(adapter);
    const rec = await s1.saveActive(st('<saved/>'), 'Проєкт 1');
    const s2 = api.createStore(adapter);
    assert.equal(await s2.load(), rec.id);
    assert.equal((await s2.activeRecord()).xml, '<saved/>');
});

test('відновлення активного проєкту не губиться, якщо запис видалено: activeId = null', async () => {
    const api = loadApi();
    const adapter = api.memoryAdapter();
    const s1 = api.createStore(adapter);
    const rec = await s1.create('A', st('<a/>'), 'new');
    await adapter.remove(rec.id);
    assert.equal(await api.createStore(adapter).load(), null);
});

test('hashString: різні тексти — різні відбитки, однакові — однакові', () => {
    const api = loadApi();
    assert.equal(api.hashString('abc'), api.hashString('abc'));
    assert.notEqual(api.hashString('abc'), api.hashString('abd'));
    assert.notEqual(api.hashString(''), api.hashString(' '));
});

test('підключення: кнопка, назва проєкту в шапці, скрипт перед ui.js; ядро використовує UpyProjects', () => {
    const html = read('index.htm');
    assert.ok(html.includes('id="myProjectsBtn"') && html.includes('id="projectChip"'));
    assert.ok(html.indexOf('js/my-projects.js') > -1 && html.indexOf('js/my-projects.js') < html.indexOf('src/core/ui.js'));
    const ws = read('src/core/workspace.js');
    assert.ok(ws.includes('function buildProjectXmlText()'));
    assert.ok(/UP\.autosave\(\)/.test(ws) && ws.includes('UP.endRestore()') && ws.includes('UP.rebaseAfterLoad()'));
    const io = read('src/core/project-io.js');
    assert.ok(io.includes('importAsNewProject(name'), 'файл відкривається як новий проєкт');
    assert.ok(io.includes("() => loadLessonXmlCore(xmlText), 'lesson', { titles }"));
    assert.ok(io.includes('UpyProjects.markExported()'), 'експорт XML позначається');
    assert.ok(read('js/lesson-panel.js').includes('UpyProjects.markExported()'), 'експорт ZIP позначається');
});

test('локалізація: усі ключі projects_* і кнопки є в uk та en', () => {
    const keys = [...read('js/my-projects.js').matchAll(/\b(?:t|tr)\('((?:projects_|title_my|title_project|btn_my)[a-z_]*)'/g)].map(m => m[1]);
    const extra = [...read('js/my-projects.js').matchAll(/'(projects_[a-z_]+)'/g)].map(m => m[1]);
    const all = new Set([...keys, ...extra, 'btn_my_projects', 'title_my_projects', 'title_project_chip']);
    assert.ok(all.size > 25);
    for (const lang of ['uk', 'en']) {
        const loc = read('js/locales/' + lang + '.js');
        for (const k of all) assert.ok(new RegExp('\\b' + k + ':').test(loc), lang + ': немає ключа ' + k);
    }
});

test('ліміт проєктів у браузері — 121', () => {
    const { api } = makeStore();
    assert.equal(api.LIMITS.unexported, 121);
    assert.equal(api.LIMITS.total, 121);
});

test('список за датою: змінений проєкт піднімається нагору, відкритий без змін — ні', async () => {
    const { store } = makeStore();
    const a = await store.create('A', st('<a/>'), 'new');
    const b = await store.create('B', st('<b/>'), 'new');
    const c = await store.create('C', st('<c/>'), 'new');
    assert.equal((await store.list()).map(p => p.name).join(), 'C,B,A');
    await store.setActive(a.id);
    await store.saveActive(st('<a/>'));                       // без змін
    assert.equal((await store.list()).map(p => p.name).join(), 'C,B,A');
    await store.saveActive(st('<a changed="1"/>'));           // зміни
    assert.equal((await store.list()).map(p => p.name).join(), 'A,C,B');
    await store.setActive(b.id);
    await store.saveActive(st('<b changed="1"/>'));
    assert.equal((await store.list()).map(p => p.name).join(), 'B,A,C');
    assert.ok(c);
});

test('назва уроку йде за мовою інтерфейсу, поки користувач не перейменував проєкт', async () => {
    const { store } = makeStore();
    const titles = { uk: 'Ультразвуковий датчик', en: 'Ultrasonic sensor' };
    const p = await store.create(titles.uk, st('<l/>'), 'lesson', { titles });
    assert.equal(await store.retitle('en'), 1);
    assert.equal((await store.list())[0].name, 'Ultrasonic sensor');
    assert.equal(await store.retitle('uk'), 1);
    assert.equal((await store.list())[0].name, 'Ультразвуковий датчик');
    assert.equal(await store.retitle('uk'), 0);
    await store.rename(p.id, 'Мій сонар');
    assert.equal(await store.retitle('en'), 0);
    assert.equal((await store.list())[0].name, 'Мій сонар');
    // звичайні проєкти мова не чіпає
    await store.create('Проєкт 1', st('<n/>'), 'new');
    assert.equal(await store.retitle('en'), 0);
});
