// Плитки ESP8266 і ESP-01: каталог, залежності, профілі плат (адреса, піни), переклади.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const win = {};
new Function('window', fs.readFileSync(path.join(__dirname, '..', 'js/extensions/esp-profiles.js'), 'utf8'))(win);
const EP = win.EspProfiles;
const win2 = win;
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('каталог: окремі плитки esp8266 і esp01 з власними сценаріями', () => {
    const cat = read('js/extensions.js');
    assert.match(cat, /id: 'esp8266'[\s\S]*?script: 'js\/extensions\/esp8266\.js'/);
    assert.match(cat, /id: 'esp01'[\s\S]*?script: 'js\/extensions\/esp01\.js'/);
    assert.ok(cat.includes("const MCU_MODULES = ['pico', 'esp32', 'esp8266', 'esp01', 'microbit'];"), 'MCU_MODULES не оновлено');
});

test('плитки незалежні: ESP8266 і ESP-01 не мають залежностей від ESP32 чи ESP8266', () => {
    const cat = read('js/extensions.js');
    const e8 = cat.split("id: 'esp8266'")[1].split('},')[0];
    const e1 = cat.split("id: 'esp01'")[1].split('},')[0];
    assert.ok(!e8.includes('requires'), 'ESP8266 досі залежить');
    assert.ok(!e1.includes('requires'), 'ESP-01 досі залежить');
});

test('ESP-01: дозволено DHT і webserver (без пінів); I2C-бібліотеки і решта — виключені (два піни завантаження)', () => {
    const ok = (lib) => win2.EspProfiles.libraryAllowed(win2.EspProfiles.PROFILES.esp01, lib);
    assert.equal(ok('ssd1306'), false);
    assert.equal(ok('lcd1602'), false);
    assert.equal(ok('i2c'), false);
    assert.equal(ok('dht'), true);
    assert.equal(ok('servo'), false, 'ESP-01 лише з DHT');
    assert.equal(ok('webserver'), true, 'webserver не займає пінів — дозволений для ESP-01');
    assert.equal(ok('urequests'), false);
});

test('профіль ESP8266: адреса 0x0, 4 МБ, піни без GPIO 6–11 (зайняті флешем)', () => {
    const p = EP.PROFILES.esp8266;
    assert.equal(p.flashOffset, '0x0');
    assert.equal(p.flashMB, 4);
    assert.ok(EP.validPin(p, 2) && EP.validPin(p, 16));
    for (const bad of [6, 7, 8, 9, 10, 11]) assert.ok(!EP.validPin(p, bad), 'GPIO ' + bad + ' має бути заборонений');
});

test('профіль ESP-01: 1 МБ, лише GPIO0 і GPIO2', () => {
    const p = EP.PROFILES.esp01;
    assert.equal(p.flashMB, 1);
    assert.ok(EP.validPin(p, 0) && EP.validPin(p, 2));
    for (const bad of [1, 3, 4, 5]) assert.ok(!EP.validPin(p, bad), 'GPIO ' + bad + ' має бути недоступний на ESP-01');
});

test('плитки мають описи в uk і en', () => {
    for (const lang of ['uk', 'en']) {
        const src = read('js/locales/' + lang + '.js');
        assert.ok(/^\s{4}mod_esp8266_desc:/m.test(src) && /^\s{4}mod_esp01_desc:/m.test(src), lang);
    }
});

test('зображення плат ESP8266 і ESP-01 є в assets/boards і підключені в профілях', () => {
    const fs2 = require('fs');
    assert.ok(EP.PROFILES.esp8266.img === 'assets/boards/esp8266.svg');
    assert.ok(EP.PROFILES.esp01.img === 'assets/boards/esp01s.svg');
    for (const f of ['esp8266.svg', 'esp01s.svg']) {
        const svg = fs2.readFileSync(path.join(__dirname, '..', 'assets/boards', f), 'utf8');
        assert.ok(svg.includes('<svg'), f + ' не є SVG');
    }
});
