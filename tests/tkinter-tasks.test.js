// 34 завдань практикуму Tkinter: кожен розв'язок запускається у Skulpt-імітації tkinter і «клікається».
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { run } = require('./helpers/tk-run.js');

const FX = path.join(__dirname, 'fixtures', 'tkinter-tasks');
const src = n => fs.readFileSync(path.join(FX, String(n).padStart(2, '0') + '.py'), 'utf8');

async function open(n, opts) {
    const c = await run(src(n), opts);
    await c.ready();
    assert.ok(!c.err, 'помилка запуску: ' + (c.err && String(c.err)));
    assert.ok(c.session.hadMainloop, 'програма не дійшла до mainloop()');
    c.btn = t => { const w = c.widgets().find(x => x.kind === 'button' && x.opts.text === t); assert.ok(w, 'немає кнопки ' + t); return w; };
    c.lbl = (i) => c.byKind('label')[i || 0];
    c.entry = (i) => c.byKind('entry')[i || 0];
    c.press = async t => c.click(c.btn(t));
    c.root = () => c.byKind('tk')[0];
    c.shownOf = x => x.txt ? x.txt.textContent : '';
    return c;
}
const J = x => JSON.parse(JSON.stringify(x));
const withTask = (n, name, fn, opts) => test(`завдання ${n}: ${name}`, async () => {
    const c = await open(n, opts);
    try { await fn(c); } finally { await c.end(); }
});

withTask(1, 'вікно 450x350, заголовок, фон, без зміни розмірів', async c => {
    const r = c.root();
    assert.equal(r.title, 'Мій проєкт'); assert.deepEqual(J(r.geomSize), [450, 350]); assert.deepEqual(J(r.resizable), [false, false]);
    assert.equal(r.opts.bg, '#f0f0f0');
    assert.equal(r.body.style.width, '450px'); assert.equal(r.body.style.height, '350px');
});
withTask(2, 'Label: шрифт, кольори, відступи', async c => {
    const l = c.lbl();
    assert.equal(l.opts.text, 'Вітаю у програмі!'); assert.deepEqual(J(l.opts.font), ['Verdana', 18, 'bold']);
    assert.equal(l.opts.fg, 'darkblue'); assert.equal(l.opts.bg, 'lightyellow');
    assert.ok(l.inner.style.color === 'darkblue' && l.inner.style.background === 'lightyellow');
    assert.ok(/bold/.test(l.el.style.font) && /Verdana/.test(l.el.style.font));
});
withTask(3, 'кнопка: колір, ширина 15, висота 2', async c => {
    const b = c.btn('Старт');
    assert.equal(b.opts.bg, 'green'); assert.equal(b.opts.fg, 'white'); assert.equal(b.opts.width, 15); assert.equal(b.opts.height, 2);
    const r = c.E().reqSize(b.id); assert.ok(r.w > 15 * 7 && r.h > 2 * 14, JSON.stringify(r));
});
withTask(4, 'клік змінює текст Label', async c => {
    assert.equal(c.lbl().opts.text, 'Очікування...');
    await c.press('Запустити'); assert.equal(c.lbl().opts.text, 'Програма працює!'); assert.equal(c.shownOf(c.lbl()), 'Програма працює!');
});
withTask(5, 'перемикач Увімкнути/Вимкнути', async c => {
    const b = c.byKind('button')[0];
    await c.click(b); assert.equal(b.opts.text, 'Вимкнути'); assert.equal(b.opts.bg, 'lightcoral');
    await c.click(b); assert.equal(b.opts.text, 'Увімкнути'); assert.equal(b.opts.bg, 'lightgreen');
});
withTask(6, 'кнопка фарбує себе', async c => { await c.press('Зміни мене'); const b = c.btn('Зміни мене'); assert.equal(b.opts.bg, 'orange'); assert.equal(b.opts.fg, 'white'); });
withTask(7, 'світлофор: фон вікна через lambda', async c => {
    for (const [t, col] of [['Червоний', 'red'], ['Жовтий', 'yellow'], ['Зелений', 'green']]) { await c.press(t); assert.equal(c.root().opts.bg, col); assert.ok(c.root().body.style.background); }
});
withTask(8, 'день і ніч', async c => {
    await c.press('Ніч'); assert.equal(c.root().opts.bg, '#2b2b2b'); assert.equal(c.lbl().opts.fg, 'white');
    await c.press('День'); assert.equal(c.root().opts.bg, 'white'); assert.equal(c.lbl().opts.fg, 'black');
});
withTask(9, 'pack_forget / pack повертає напис', async c => {
    const l = c.lbl(); assert.equal(l.mgr, 'pack');
    await c.press('Сховати'); assert.equal(l.mapped, false); assert.equal(l.el.style.display, 'none');
    await c.press('Показати'); assert.equal(l.mapped, true); assert.equal(l.mgr, 'pack'); assert.notEqual(l.el.style.display, 'none');
});
withTask(10, 'Entry → Label', async c => {
    await c.type(c.entry(), 'привіт світ'); await c.press('Показати');
    assert.equal(c.lbl().opts.text, 'привіт світ');
});
withTask(11, 'вітання за іменем', async c => {
    await c.press('Привітатися'); assert.equal(c.lbl().opts.text, "Введіть ім'я!"); assert.equal(c.lbl().opts.fg, 'red');
    await c.type(c.entry(), '  Олена '); await c.press('Привітатися'); assert.equal(c.lbl().opts.text, 'Привіт, Олена!'); assert.equal(c.lbl().opts.fg, 'green');
});
withTask(12, 'очищення поля', async c => {
    await c.type(c.entry(), 'Іван'); await c.press('Привітатися'); assert.equal(c.lbl().opts.text, 'Привіт, Іван!');
    await c.press('Очистити'); assert.equal(c.lbl().opts.text, ''); assert.equal(c.entry().input.value, '');
});
withTask(13, 'лічильник символів', async c => {
    await c.type(c.entry(), 'Python'); await c.press('Порахувати'); assert.equal(c.lbl().opts.text, 'Кількість символів: 6');
});
withTask(14, 'пароль: show="*", перевірка', async c => {
    assert.equal(c.entry().input.type, 'password'); assert.equal(c.entry().opts.show, '*');
    await c.type(c.entry(), '0000'); await c.press('Увійти'); assert.deepEqual([c.lbl().opts.text, c.lbl().opts.fg], ['Помилка', 'red']);
    await c.type(c.entry(), '1234'); await c.press('Увійти'); assert.deepEqual([c.lbl().opts.text, c.lbl().opts.fg], ['Доступ дозволено', 'green']);
});
withTask(15, 'регістр тексту через lambda', async c => {
    await c.type(c.entry(), 'Hello Світ'); await c.press('ВЕЛИКІ'); assert.equal(c.lbl().opts.text, 'HELLO СВІТ');
    await c.press('малі'); assert.equal(c.lbl().opts.text, 'hello світ');
});
withTask(16, 'одна функція для чотирьох кнопок', async c => {
    for (const f of ['Яблуко', 'Банан', 'Ківі', 'Груша']) { await c.press(f); assert.equal(c.lbl().opts.text, 'Ви обрали: ' + f); }
});
withTask(17, 'лічильник +1 / -1', async c => {
    await c.press('+1'); await c.press('+1'); await c.press('+1'); assert.equal(c.lbl().opts.text, '3');
    await c.press('-1'); assert.equal(c.lbl().opts.text, '2');
    for (let i = 0; i < 4; i++) await c.press('-1'); assert.equal(c.lbl().opts.text, '-2');
});
withTask(18, 'квадрат числа та try-except', async c => {
    await c.type(c.entry(), '7'); await c.press('Обчислити'); assert.equal(c.lbl().opts.text, 'Квадрат: 49.0');
    await c.type(c.entry(), '1.5'); await c.press('Обчислити'); assert.equal(c.lbl().opts.text, 'Квадрат: 2.25');
    await c.type(c.entry(), 'abc'); await c.press('Обчислити'); assert.equal(c.lbl().opts.text, 'Помилка: введіть число!'); assert.equal(c.lbl().opts.fg, 'red');
});
withTask(19, 'сума двох чисел', async c => {
    await c.type(c.entry(0), '2.5'); await c.type(c.entry(1), '4'); await c.press('Додати'); assert.equal(c.lbl().opts.text, 'Сума: 6.5');
    await c.type(c.entry(1), 'x'); await c.press('Додати'); assert.equal(c.lbl().opts.text, 'Введіть коректні числа!');
});
withTask(20, 'конвертер валют (форматування .2f)', async c => {
    await c.type(c.entry(), '830'); await c.press('Конвертувати');
    assert.equal(c.byKind('label')[1].opts.text, 'USD: 20.00 $ | EUR: 18.44 €');
    await c.type(c.entry(), 'ааа'); await c.press('Конвертувати'); assert.equal(c.byKind('label')[1].opts.text, 'Введіть суму числом!');
});
withTask(21, 'кубик: число 1..6', async c => {
    const seen = new Set();
    for (let i = 0; i < 40; i++) { await c.press('Кинути кубик'); const v = Number(c.lbl().opts.text); assert.ok(v >= 1 && v <= 6, 'поза 1..6: ' + v); seen.add(v); }
    assert.ok(seen.size >= 3, 'випадкові значення мають різнитися');
});
withTask(22, 'розмір шрифту А+ / А- у межах 8..36', async c => {
    assert.deepEqual(J(c.lbl().opts.font), ['Arial', 14]);
    await c.press('А+'); assert.deepEqual(J(c.lbl().opts.font), ['Arial', 16]);
    for (let i = 0; i < 20; i++) await c.press('А+'); assert.equal(c.lbl().opts.font[1], 36);
    for (let i = 0; i < 20; i++) await c.press('А-'); assert.equal(c.lbl().opts.font[1], 8);
});
withTask(23, 'прапорці піци', async c => {
    await c.press('Замовити'); assert.equal(c.lbl().opts.text, 'Ви нічого не обрали');
    const cbs = c.byKind('checkbutton'); await c.click(cbs[0]); await c.click(cbs[2]); await c.press('Замовити');
    assert.equal(c.lbl().opts.text, 'Ваша піца: Сир, Бекон');
    assert.ok(cbs[0].ind.className.includes('on') && !cbs[1].ind.className.includes('on'));
});
withTask(24, 'радіокнопки змінюють колір одразу', async c => {
    const rb = c.byKind('radiobutton'); await c.click(rb[1]); assert.equal(c.lbl().opts.fg, 'blue');
    await c.click(rb[0]); assert.equal(c.lbl().opts.fg, 'red'); assert.ok(rb[0].ind.className.includes('on') && !rb[1].ind.className.includes('on'));
});
withTask(25, 'Combobox: current(0), readonly, вибір міста', async c => {
    const cb = c.byKind('combobox')[0];
    assert.equal(cb.input.value, 'Київ'); assert.equal(cb.input.readOnly, true);
    await c.press('Дізнатися більше'); assert.equal(c.lbl().opts.text, 'Столиця України (індекс: 01001)');
    c.E().call(cb.id, 'current', [3]); await c.press('Дізнатися більше'); assert.equal(c.lbl().opts.text, 'Перлина біля моря (індекс: 65000)');
});
withTask(26, 'RGB-міксер: Scale → колір вікна', async c => {
    const [r, g, b] = c.byKind('scale');
    c.E().scaleSet(r, 255, true); await c.tick(30); assert.equal(c.root().opts.bg, '#ff0000');
    c.E().scaleSet(g, 128, true); await c.tick(30); c.E().scaleSet(b, 10, true); await c.tick(30);
    assert.equal(c.root().opts.bg, '#ff800a'); assert.equal(c.lbl().opts.text, '#ff800a');
});
withTask(27, 'askyesno: Так закриває вікно, Ні — ні', async c => {
    await c.press('Вихід'); assert.equal(c.dialogLog.length, 1);
    assert.deepEqual([c.dialogLog[0].kind, c.dialogLog[0].title, c.dialogLog[0].msg], ['askyesno', 'Підтвердження', 'Ви точно хочете вийти?']);
    await c.tick(50); assert.equal(c.widgets().length, 0, 'після destroy() вікон не лишилось');
}, { dialogs: [true] });
withTask(27, 'askyesno: відповідь Ні лишає вікно', async c => {
    await c.press('Вихід'); await c.tick(50); assert.equal(c.root().destroyed, false);
}, { dialogs: [false] });
withTask(28, 'сітка 3x3 (grid)', async c => {
    const bs = c.byKind('button'); assert.equal(bs.length, 9);
    bs.forEach((b, i) => { assert.equal(b.mgr, 'grid'); assert.equal(b.mo.row, Math.floor(i / 3)); assert.equal(b.mo.column, i % 3); assert.equal(b.opts.text, String(i + 1)); });
    const g = bs.map(b => b.geom); assert.ok(g[1].x > g[0].x && g[3].y > g[0].y && g[0].w > 0, JSON.stringify(g.slice(0, 2)));
});
withTask(29, 'цифри дописуються в Entry', async c => {
    for (const d of ['1', '5', '9']) await c.press(d);
    assert.equal(c.entry().input.value, '159'); assert.equal(c.entry().mo.columnspan, 3); assert.equal(c.entry().mo.sticky, 'we');
});
withTask(30, 'Backspace ←', async c => {
    for (const d of ['1', '2', '3']) await c.press(d); await c.press('←'); assert.equal(c.entry().input.value, '12');
    await c.press('←'); await c.press('←'); await c.press('←'); assert.equal(c.entry().input.value, '');
});
withTask(31, 'кнопки операцій', async c => {
    await c.press('7'); await c.press('+'); await c.press('3'); await c.press('*'); assert.equal(c.entry().input.value, '7+3*');
});
withTask(32, 'міні-калькулятор з eval', async c => {
    for (const s of ['7', '+', '3', '*', '2']) await c.press(s); await c.press('='); assert.equal(c.entry().input.value, '13');
    await c.press('C'); assert.equal(c.entry().input.value, '');
    for (const s of ['7', '/', '2']) await c.press(s); await c.press('='); assert.equal(c.entry().input.value, '3.5');
});
withTask(33, 'ділення на нуль та помилка', async c => {
    for (const s of ['5', '/', '0']) await c.press(s); await c.press('='); assert.equal(c.entry().input.value, 'Помилка');
    await c.press('4'); assert.equal(c.entry().input.value, '4');
    for (const s of ['+', '+']) await c.press(s); await c.press('='); assert.equal(c.entry().input.value, 'Помилка');
});
withTask(34, 'фінальний калькулятор: readonly, дужки, ←', async c => {
    const e = c.entry(); assert.equal(e.opts.state, 'readonly');
    for (const s of ['(', '2', '+', '3', ')', '*', '4']) await c.press(s); assert.equal(e.input.value, '(2+3)*4');
    await c.press('='); assert.equal(e.input.value, '20'); await c.press('←'); assert.equal(e.input.value, '2');
    await c.press('C'); assert.equal(e.input.value, '');
    for (const s of ['1', '.', '5', '+', '1']) await c.press(s); await c.press('='); assert.equal(e.input.value, '2.5');
    // readonly: користувач не може друкувати
    e.input.value = 'abc'; e.input.dispatchEvent(new c.w.Event('input')); assert.notEqual(c.E().call(e.id, 'get', []), 'abc');
});
