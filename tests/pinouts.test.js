// Вікно «Розпіновка плати»: каталог SVG, підключення в index.htm, поведінка вікна (jsdom).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const IDS = ['pico', 'pico-w', 'pico2', 'pico2-w', 'esp32-38', 'esp32-30', 'esp8266', 'esp01', 'microbit'];

function boot() {
    const dom = new JSDOM('<!doctype html><body><div class="pico-panel" data-board="pico"><img class="board-img" src="x.svg"></div></body>',
        { runScripts: 'outside-only', url: 'http://localhost/' });
    const w = dom.window;
    w.t = k => k;
    w.eval(read('js/pinouts.js'));
    return w;
}

test('каталог: SVG усіх 9 плат існують і є коректним XML без власного фону і заголовка', () => {
    for (const id of IDS) {
        const f = 'assets/pinouts/' + id + '.svg';
        assert.ok(fs.existsSync(path.join(root, f)), 'немає ' + f);
        const svg = read(f);
        const doc = new JSDOM(svg, { contentType: 'image/svg+xml' }).window.document;
        assert.equal(doc.documentElement.localName, 'svg', id);
        assert.ok(!/class="h"/.test(svg), id + ': заголовок має бути прибраний');
        assert.ok(!/rx="10" fill="#ffffff"/.test(svg), id + ': фон має бути прибраний');
        assert.ok(doc.querySelectorAll('g.pin').length >= 8 || /class="pin /.test(svg), id + ': немає груп виводів');
        assert.ok(!/inkscape|sodipodi/i.test(svg), id + ': залишки редактора');
    }
});

test('кожна SVG містить групи виводів з data-атрибутами для майбутніх підказок', () => {
    for (const id of IDS) {
        const svg = read('assets/pinouts/' + id + '.svg');
        const n = (svg.match(/<g class="pin pin-/g) || []).length;
        assert.ok(n >= 8, id + ': виводів ' + n);
        assert.ok(/<g class="pin pin-[a-z0-9]+"[^>]* data-name="[^"]+"/.test(svg), id);
    }
});

test('ESP8266 NodeMCU: виводи 2–3 зліва — GND і VU (5 В), GPIO16 без PWM', () => {
    const svg = read('assets/pinouts/esp8266.svg');
    const group = (name, n) => svg.split('<g class="pin ').filter(g => g.includes('data-name="' + name + '"'))[n || 0];
    assert.ok(!svg.includes('Reserved'), 'RSV більше немає на LoLin V3');
    assert.match(svg, />VU<\/text>/);
    const gpio16 = svg.split('<g class="pin ').find(g => /data-name="GPIO16"/.test(g));
    assert.ok(gpio16, 'є GPIO16');
    assert.ok(!/>PWM<\/text>/.test(gpio16), 'GPIO16 без PWM');
    const gpio5 = svg.split('<g class="pin ').find(g => /data-name="GPIO5"/.test(g));
    assert.ok(/>PWM<\/text>/.test(gpio5), 'решта GPIO із PWM');
    assert.ok(group('GND', 0));
});

test('підключення: index.htm містить css, locale і js; панель плати дає title; ключі є в uk і en', () => {
    const idx = read('index.htm');
    for (const s of ['css/pinouts.css', 'js/pinouts.js']) assert.ok(idx.includes(s), s);
    assert.match(read('js/extensions/pico-board-panel.js'), /class="board-img"[^>]*title="\$\{t\('pinout_open'\)\}"/);
    const keys = [...read('js/pinouts.js').matchAll(/t\('(pinout_[a-z_]+)'\)/g)].map(m => m[1])
        .concat(['pinout_bg_standard', 'pinout_bg_light', 'pinout_open']);
    for (const lang of ['uk', 'en']) {
        const loc = read('js/locales/' + lang + '.js');
        for (const k of new Set(keys)) assert.ok(new RegExp('^    ' + k + ':', 'm').test(loc), lang + ': ' + k);
    }
});

test('вибір схеми за панеллю плати (Pico W визначається за варіантом)', () => {
    const w = boot();
    const f = w.UpyPinouts.boardForPanel;
    assert.equal(f('pico', 'pico'), 'pico');
    assert.equal(f('pico', 'picow'), 'pico-w');
    assert.equal(f('esp32'), 'esp32-38');
    assert.equal(f('esp8266'), 'esp8266');
    assert.equal(f('esp01'), 'esp01');
    assert.equal(f('nope'), null);
});

function panelWith(w, id) {
    const d = w.document;
    const old = d.querySelector('.pico-panel');
    if (old) old.remove();
    d.body.insertAdjacentHTML('afterbegin', '<div class="pico-panel" data-board="' + id + '"><img class="board-img" src="x.svg"></div>');
    return d.querySelector('.board-img');
}
const shown = d => [...d.querySelectorAll('.pinout-seg-btn[data-board]')].filter(b => !b.hidden).map(b => b.dataset.board);

test('клік по зображенню плати відкриває вікно лише з платами модуля; перемикач, фон, стрілки, Esc', () => {
    const w = boot();
    const d = w.document;
    d.querySelector('.board-img').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    const ov = d.querySelector('.pinout-overlay');
    assert.ok(ov && ov.style.display === 'flex', 'вікно відкрите');
    assert.deepEqual(shown(d), ['pico', 'pico-w', 'pico2', 'pico2-w'], 'для Pico — 4 плати');
    assert.match(d.querySelector('.pinout-img').getAttribute('src'), /assets\/pinouts\/pico\.svg$/);
    d.querySelector('[data-board="pico2-w"]').click();
    assert.match(d.querySelector('.pinout-img').getAttribute('src'), /pico2-w\.svg$/);
    assert.ok(d.querySelector('[data-board="pico2-w"]').classList.contains('is-active'));
    assert.ok(!d.querySelector('[data-board="pico"]').classList.contains('is-active'));
    assert.match(d.querySelector('.pinout-title').textContent, /Raspberry Pi Pico 2 W/);
    assert.equal(d.querySelectorAll('.pinout-bg-btn').length, 2, 'лише стандартний і світлий фон');
    d.querySelector('[data-bg="light"]').click();
    assert.equal(d.querySelector('.pinout-stage').dataset.bg, 'light');
    assert.equal(w.localStorage.getItem('uPyth.pinoutBg'), 'light');
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight' }));
    assert.match(d.querySelector('.pinout-img').getAttribute('src'), /pico\.svg$/, 'стрілки циклічні в межах модуля');
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
    assert.equal(ov.style.display, 'none');
});

test('ESP32 — 2 плати; ESP8266 і ESP-01 — по одній, без перемикача плат', () => {
    const w = boot();
    const d = w.document;
    panelWith(w, 'esp32').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    assert.deepEqual(shown(d), ['esp32-38', 'esp32-30']);
    assert.equal(d.querySelector('.pinout-groups').hidden, false);
    w.UpyPinouts.close();
    panelWith(w, 'esp8266').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    assert.deepEqual(shown(d), ['esp8266']);
    assert.equal(d.querySelector('.pinout-groups').hidden, true, 'одна плата — без перемикача');
    assert.match(d.querySelector('.pinout-img').getAttribute('src'), /esp8266\.svg$/);
    w.UpyPinouts.close();
    panelWith(w, 'esp01').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    assert.deepEqual(shown(d), ['esp01']);
});

test('кнопка «Усі плати» розкриває всі 9 плат, стан запам’ятовується, стрілки йдуть по всіх', () => {
    const w = boot();
    const d = w.document;
    panelWith(w, 'esp8266').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    const btn = d.querySelector('.pinout-all-btn');
    assert.equal(btn.textContent, 'pinout_all');
    btn.click();
    assert.equal(shown(d).length, 9);
    assert.equal(d.querySelector('.pinout-groups').hidden, false);
    assert.equal(btn.textContent, 'pinout_module_only');
    assert.equal(w.localStorage.getItem('uPyth.pinoutAll'), '1');
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight' }));
    assert.match(d.querySelector('.pinout-img').getAttribute('src'), /esp01\.svg$/);
    btn.click();
    assert.deepEqual(shown(d), ['esp8266'], 'повернення до плат модуля');
    assert.match(d.querySelector('.pinout-img').getAttribute('src'), /esp8266\.svg$/, 'плата поза модулем більше не показана');
    assert.equal(w.localStorage.getItem('uPyth.pinoutAll'), '0');
});

test('масштаб: старт 100% (за розміром вікна), крок 25%, межі 25%–300%, кнопки блокуються, клавіші +/−', () => {
    const w = boot();
    const d = w.document;
    d.querySelector('.board-img').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    const out = d.querySelector('.pinout-zoom-btn:first-child'), inn = d.querySelector('.pinout-zoom-btn:last-child');
    const val = () => d.querySelector('.pinout-zoom-val').textContent;
    assert.equal(val(), '100%');
    assert.equal(out.disabled, false);
    inn.click();
    assert.equal(val(), '125%');
    for (let i = 0; i < 20; i++) inn.click();
    assert.equal(val(), '300%');
    assert.equal(inn.disabled, true, 'більше 300% не збільшити');
    out.click();
    assert.equal(val(), '275%');
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: '-' }));
    assert.equal(val(), '250%');
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: '+' }));
    assert.equal(val(), '275%');
    for (let i = 0; i < 20; i++) out.click();
    assert.equal(val(), '25%', 'мінімум 25%');
    assert.equal(out.disabled, true, 'менше 25% не зменшити');
    assert.equal(inn.disabled, false);
    w.UpyPinouts.setZoom(137);
    assert.equal(w.UpyPinouts.getZoom(), 125, 'масштаб округлюється до кроку 25');
    w.UpyPinouts.close();
    w.document.querySelector('.board-img').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    assert.equal(val(), '100%', 'при повторному відкритті масштаб — за розміром вікна');
});

test('розкладка сторінки A4: орієнтація і поля', () => {
    const w = boot();
    const a = w.UpyPinouts.pageFit(2600, 2000, 8);
    assert.equal(a.landscape, true);
    assert.ok(a.w <= 297 - 16 + 1e-6 && a.h <= 210 - 16 + 1e-6);
    const b = w.UpyPinouts.pageFit(1200, 2600, 8);
    assert.equal(b.landscape, false);
    assert.ok(b.w <= 210 - 16 + 1e-6 && b.h <= 297 - 16 + 1e-6);
});

test('збережений раніше «темний» фон не ламає вікно: повертається стандартний', () => {
    const dom = new JSDOM('<!doctype html><body><div class="pico-panel" data-board="pico"><img class="board-img"></div></body>',
        { runScripts: 'outside-only', url: 'http://localhost/' });
    const w = dom.window;
    w.localStorage.setItem('uPyth.pinoutBg', 'dark');
    w.t = k => k;
    w.eval(read('js/pinouts.js'));
    w.document.querySelector('.board-img').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    assert.equal(w.document.querySelector('.pinout-stage').dataset.bg, 'standard');
});
