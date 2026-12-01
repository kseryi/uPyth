// Панель плати для ESP8266 і ESP-01 (зображення, назва, Flash) і жовта позначка «в розробці» на плитках.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('профілі ESP8266 і ESP-01 мають назву і зображення для панелі', () => {
    const p = read('js/extensions/esp-profiles.js');
    assert.ok(p.includes("name: 'ESP8266 (NodeMCU)'") && p.includes("name: 'ESP-01'"), 'немає назв');
    assert.ok(p.includes("img: 'assets/boards/esp8266.svg'") && p.includes("img: 'assets/boards/esp01s.svg'"), 'немає зображень');
});

test('плитки ESP8266 і ESP-01 повертають панель плати з кнопкою Flash', () => {
    for (const f of ['js/extensions/esp8266.js', 'js/extensions/esp01.js']) {
        assert.ok(read(f).includes('panel: window.EspProfiles.makePanel(profile)'), f + ': немає панелі');
    }
    const p = read('js/extensions/esp-profiles.js');
    assert.ok(p.includes("window.PicoBoardPanel.make({ id: profile.id, img: profile.img, name: profile.name, flash: true })"), 'панель без кнопки Flash');
    assert.ok(read('js/extensions/esp32.js').includes('window.Esp32FlashWire'), 'кнопка Flash не експортована');
});

test('жовта позначка «в розробці» на плитках ESP8266 і ESP-01', () => {
    const x = read('js/extensions.js');
    assert.ok(x.split("id: 'esp8266',")[1].split('},')[0].includes('devBadge: true'), 'немає позначки ESP8266');
    assert.ok(x.split("id: 'esp01',")[1].split('},')[0].includes('devBadge: true'), 'немає позначки ESP-01');
    assert.ok(x.includes("badge.className = 'tile-dev-badge';"), 'позначка не малюється');
    assert.ok(/\.tile-dev-badge \{[^}]*#facc15/.test(read('style.css')), 'стиль жовтої позначки відсутній');
    for (const lang of ['uk', 'en']) assert.ok(new RegExp('^\\s{4}mod_dev_badge:', 'm').test(read('js/locales/' + lang + '.js')), lang);
});
