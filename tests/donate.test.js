// Кнопка підтримки і сторінка реквізитів.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('кнопка Підтримати тимчасово закоментована (не відображається)', () => {
    const html = read('index.htm');
    const start = html.indexOf('<!-- Кнопка «Підтримати» тимчасово прихована');
    assert.ok(start !== -1, 'коментар із поясненням відсутній');
    const end = html.indexOf('-->', start);
    assert.ok(end !== -1 && html.indexOf('id="donateBtn"') > start && html.indexOf('id="donateBtn"') < end,
        'donateBtn має бути всередині HTML-коментаря');
    const beforeComment = html.slice(0, start);
    assert.ok(!/id="donateBtn"/.test(beforeComment), 'donateBtn не має бути поза коментарем');
});

test('права група кнопок: «Мої проєкти» з margin-left auto, «Уроки» стоїть одразу за нею (Donate прихована)', () => {
    const css = read('style.css');
    assert.match(css, /#myProjectsBtn \{ margin-left: auto; \}/);
    assert.ok(!/^#lessonsBtn \{ margin-left: auto; \}/m.test(css), 'другу «пружину» не повертати: кнопки розійдуться');
    const html = read('index.htm');
    assert.ok(html.indexOf('id="myProjectsBtn"') < html.indexOf('id="lessonsBtn"'));
    assert.ok(html.indexOf('id="lessonsBtn"') - html.indexOf('id="myProjectsBtn"') < 400, 'кнопки мають стояти поруч у розмітці');
});

test('сторінка donate.html містить реквізити і завантажує переклади', () => {
    const d = read('donate.html');
    for (const k of ['donate_privat', 'donate_mono', 'donate_fop1', 'donate_fop2', 'donate_paypal']) {
        assert.match(d, new RegExp('data-i18n="' + k + '"'), k);
    }
    assert.match(d, /js\/locales\/uk\.js/);
    assert.match(d, /js\/locales\/en\.js/);
});

test('ключі підтримки є в uk і en', () => {
    const keys = ['btn_donate','title_donate','donate_page_title','donate_back','donate_title','donate_intro',
        'donate_privat','donate_mono','donate_fop1','donate_fop2','donate_paypal','donate_soon','donate_card_label',
        'donate_iban_label','donate_recipient_label','donate_recipient_placeholder'];
    for (const lang of ['uk','en']) {
        const src = read('js/locales/' + lang + '.js');
        for (const k of keys) assert.match(src, new RegExp('\\n {4}' + k + ':'), lang + ' ' + k);
    }
});
