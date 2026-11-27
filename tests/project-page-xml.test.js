// Проєкт у XML: HTML-сторінка зберігається разом з блоками і відкривається назад.
const test = require('node:test');
const { readWorkspaceSource } = require('./helpers/workspace-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const window = new JSDOM('').window;

test('XML: сторінка з символами < > & у CDATA переживає збереження і відкриття', () => {
    const page = '<!doctype html><html><body><button onclick="a && b">Go</button><p>1 < 2</p></body></html>';
    const doc = new window.DOMParser().parseFromString('<xml><block type="wifi_import"></block></xml>', 'text/xml');
    const el = doc.createElement('page');
    el.setAttribute('name', 'index.htm');
    el.appendChild(doc.createCDATASection(page));
    doc.documentElement.appendChild(el);
    const text = new window.XMLSerializer().serializeToString(doc);
    const back = new window.DOMParser().parseFromString(text, 'text/xml');
    const got = back.getElementsByTagName('page')[0];
    assert.equal(got.getAttribute('name'), 'index.htm');
    assert.equal(got.textContent, page);
    assert.equal(back.getElementsByTagName('block').length, 1, 'блоки мають лишитися');
});

test('збереження проєкту: сторінка додається через хуки, коли Wi-Fi увімкнено', () => {
    const ws = readWorkspaceSource();
    assert.ok(ws.includes("UpyHooks.emit('projectSave', dom)"), 'немає хуків збереження');
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(w.includes("if (!window.UPY_WIFI_ON) return;"), 'сторінка не залежить від Wi-Fi');
    assert.ok(w.includes("page.setAttribute('name', 'index.htm')"), 'немає елемента page');
});

test('відкриття проєкту: сторінка з XML повертається в редактор (файл, автозбереження, урок)', () => {
    const ws = readWorkspaceSource();
    const calls = ws.split('applyProjectExtrasFromXml(').length - 2;   // виклики без оголошення функції
    assert.ok(calls >= 3, 'викликів ' + calls);
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(w.includes("UpyHooks.on('projectLoad'"), 'немає хука відкриття');
    assert.ok(w.includes('docs.html = pendingPage !== null ? pendingPage : PAGE_TEMPLATE;'), 'відкладена сторінка не застосовується');
});

test('XML: хук збереження додає <page> і <style> у кореневий елемент (не у документ)', () => {
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(w.includes('const root = dom.documentElement || dom;'), 'елементи не в кореневому вузлі');
    assert.ok(w.includes("root.appendChild(page);") && w.includes("root.appendChild(st);"), 'немає додавання page/style');
    const ws = readWorkspaceSource();
    assert.ok(ws.includes("['page', 'style'].forEach(tag =>"), 'відкриття не читає стилі з XML');
});

test('XML: збереження не використовує CDATA (HTML-документ його не підтримує); текст екранується XML-ом', () => {
    const w = read('js/extensions/wifi-blocks.js');
    assert.ok(!w.includes('createCDATASection'), 'CDATA у хуку збереження');
    assert.ok(w.includes("doc.createElementNS(null, 'page')"), 'немає створення page без простору імен');
    const html = new (require('jsdom').JSDOM)('').window.document;   // HTML-документ, як у редакторі
    const page = html.createElementNS(null, 'page');
    const src = '<!doctype html><p>1 < 2 & x</p>';
    page.appendChild(html.createTextNode(src));
    const win = new (require('jsdom').JSDOM)('').window;
    const xml = new win.XMLSerializer().serializeToString(page);
    const back = new win.DOMParser().parseFromString(xml, 'text/xml');
    assert.equal(back.getElementsByTagName('page')[0].textContent, src);
});
