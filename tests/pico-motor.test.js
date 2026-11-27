// Модуль «Мотори (Waveshare)»: каталог, видимість разом з Pico, імпорт у «Старті», бібліотека.
const test = require('node:test');
const { readPicoSource } = require('./helpers/pico-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('модуль pico_motor є в каталозі і вимагає Raspberry Pi Pico', () => {
    const ext = read('js/extensions.js');
    const i = ext.indexOf("id: 'pico_motor'");
    assert.ok(i !== -1, 'запису pico_motor немає в MODULE_CATALOG');
    const block = ext.slice(i, ext.indexOf('}', i) + 1);
    assert.match(block, /requires: 'pico'/);
    assert.match(block, /script: 'js\/extensions\/pico-motor\.js'/);
});

test('плитка мотора видима тільки коли увімкнено Pico', () => {
    const ext = read('js/extensions.js');
    assert.match(ext, /if \(cat\.requires && !window\.UPY_EXTENSIONS_ENABLED\[cat\.requires\]\) return;/);
});

test('вимкнення Pico вимикає мотори, увімкнення мотора вмикає Pico', () => {
    const ext = read('js/extensions.js');
    assert.match(ext, /MODULE_CATALOG\.filter\(c => c\.requires === id && window\.UPY_EXTENSIONS_ENABLED\[c\.id\]\)/);
    assert.match(ext, /if \(cat && cat\.requires && !window\.UPY_EXTENSIONS_ENABLED\[cat\.requires\]\) \{\s*await window\.enableModule\(cat\.requires, opts\);/);
});

test('розширення реєструється як pico_motor і дає імпорт у групі «Старт»', () => {
    const src = read('js/extensions/pico-motor.js');
    assert.match(src, /registerExtension\('pico_motor'/);
    assert.match(src, /startBlocksXml: '<block type="import_waveshare_md"><\/block>'/);
    assert.match(src, /<category name="Motors"/);
});

test('категорія «Мотори» містить усі чотири блоки керування', () => {
    const src = read('js/extensions/pico-motor.js');
    for (const t of ['motor_init', 'motor_set', 'motor_stop', 'motor_stop_all']) {
        assert.match(src, new RegExp('<block type="' + t + '"'), t);
    }
});

test('бібліотека waveshareMD вбудована в пакет і має каталожний запис', () => {
    assert.ok(fs.existsSync(path.join(root, 'libraries/waveshareMD.py')));
    assert.match(readPicoSource(), /id: 'waveshareMD'[^\n]*bundled: true/);
    assert.match(read('js/extensions/pico_libraries.js'), /"waveshareMD":/);
});

test('мотор показується в бібліотеках МК, а не в переліку модулів', () => {
    const ext = read('js/extensions.js');
    assert.match(ext, /if \(cat\.libraryId\) return;/);
    const pico = readPicoSource();
    const line = pico.split('\n').find(l => l.includes("id: 'waveshareMD'"));
    assert.ok(line, 'запису waveshareMD у бібліотеках немає');
    assert.match(line, /moduleId: 'pico_motor'/);
    assert.match(line, /hasBlocks: true/);
    assert.match(line, /nameKey: 'lib_waveshare_md_name'/);
    assert.match(line, /descKey: 'lib_waveshare_md_desc'/);
});

test('вибір плитки бібліотеки вмикає і вимикає модуль мотора', () => {
    const pico = readPicoSource();
    assert.match(pico, /selected \? window\.enableModule\(lib\.moduleId\) : window\.disableModule\(lib\.moduleId\)/);
    assert.match(pico, /function libIsOn\(lib, selected\)/);
});

test('назва і опис мотора є в uk і en', () => {
    for (const lang of ['uk', 'en']) {
        const d = read('js/locales/' + lang + '.js');
        assert.match(d, /lib_waveshare_md_name:/, lang);
        assert.match(d, /lib_waveshare_md_desc:/, lang);
    }
});

test('текст блоків мотора береться з перекладів, а не захардкоджений', () => {
    const src = read('js/extensions/pico-motor.js');
    assert.ok(!/message0: '[^']*[а-яіїєґ]/.test(src), 'у message0 лишився український текст');
    for (const k of ['blk_motor_init', 'blk_motor_set', 'blk_motor_stop', 'blk_motor_stop_all']) {
        assert.match(src, new RegExp("message0: t\\('" + k + "'\\)"), k);
    }
});

test('блоки мотора перевизначаються при зміні мови, без дублювання', () => {
    const src = read('js/extensions/pico-motor.js');
    assert.match(src, /UpyHooks\.on\('blockRedefiner', defineMotorBlocks\)/);
    assert.match(src, /indexOf\(defineMotorBlocks\) === -1/);
});

test('назва категорії «Мотори» перекладається через data-i18n-cat', () => {
    assert.match(read('js/extensions/pico-motor.js'), /data-i18n-cat="cat_motors"/);
});

test('усі ключі перекладу мотора є в uk і en', () => {
    const keys = ['cat_motors', 'blk_motor_init', 'blk_motor_set', 'blk_motor_stop', 'blk_motor_stop_all',
        'blktip_motor_import', 'blktip_motor_init', 'blktip_motor_set', 'blktip_motor_stop', 'blktip_motor_stop_all'];
    for (const lang of ['uk', 'en']) {
        const d = read('js/locales/' + lang + '.js');
        for (const k of keys) assert.match(d, new RegExp('\\n    ' + k + ':'), lang + ' ' + k);
    }
});

test('переклади блоків мотора мають однакову кількість аргументів %1..%n в uk і en', () => {
    const count = (lang, key) => {
        const m = read('js/locales/' + lang + '.js').match(new RegExp('\\n    ' + key + ": '([^']*)'"));
        assert.ok(m, lang + ' ' + key);
        return (m[1].match(/%\d/g) || []).length;
    };
    for (const key of ['blk_motor_init', 'blk_motor_set', 'blk_motor_stop', 'blk_motor_stop_all']) {
        assert.equal(count('uk', key), count('en', key), key);
    }
});

test('waveshareMD копіюється на плату лише коли програма його імпортує (і разом з pca9685)', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const pico = fs.readFileSync(path.join(__dirname, '..', 'js/extensions/pico.js'), 'utf8');
    const cat = fs.readFileSync(path.join(__dirname, '..', 'js/extensions/pico-catalog.js'), 'utf8');
    assert.match(cat, /id: 'waveshareMD'[^}]*requires: \['pca9685'\]/);
    assert.match(pico, /moduleLibsUsedInCode\(/);
    // застарілі id бібліотек з модулем у збереженому виборі ігноруються
    assert.match(pico, /filter\(id => !\(LIBRARY_BY_ID\[id\] && LIBRARY_BY_ID\[id\]\.moduleId\)\)/);
});
