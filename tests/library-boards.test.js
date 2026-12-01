// Бібліотеки для мікроконтролера: окремо для Pico і ESP32.
const test = require('node:test');
const { readPicoSource } = require('./helpers/pico-source.js');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

function catalogLines() {
    // Каталог тепер у pico-catalog.js (дані); pico.js лише посилається на нього
    const src = read('js/extensions/pico-catalog.js');
    const a = src.indexOf('LIBRARY_CATALOG: [');
    const b = src.indexOf('] };', a);
    return src.slice(a, b).split('\n').filter(l => /\{ id: '/.test(l));
}

test('кожна бібліотека каталогу має поле boards', () => {
    const lines = catalogLines();
    assert.ok(lines.length >= 20, 'записів: ' + lines.length);
    for (const l of lines) assert.match(l, /boards: \[/, l.slice(0, 80));
});

test('waveshareMD доступний лише для Pico', () => {
    const line = catalogLines().find(l => l.includes("id: 'waveshareMD'"));
    assert.ok(line);
    assert.match(line, /boards: \['pico'\]/);
});

test('вибір бібліотек зберігається окремо для кожної плати; для Pico ключ старий', () => {
    const src = readPicoSource();
    assert.match(src, /function selectedKeyFor\(board\) \{ return 'uPy\.' \+ board \+ '\.selectedLibs'; \}/);
    assert.ok(!/LIB_SELECTED_KEY\b/.test(src), 'старий спільний ключ ще є');
});

test('секція бібліотек видима для Pico і ESP32 і показує назву плати', () => {
    const src = readPicoSource();
    assert.match(src, /window\.UPY_EXTENSIONS_ENABLED\.pico \|\| window\.UPY_EXTENSIONS_ENABLED\.esp32/);
    assert.match(src, /tf\('libs_section_title', \{ board: BOARD_NAMES\[activeBoard\(\)\] \}\)/);
});

test('плитки фільтруються за активною платою', () => {
    assert.match(readPicoSource(), /lib\.hasBlocks && libBoards\(lib\)\.includes\(activeBoard\(\)\)/);
});

test('ESP32 завантажує pico.js одразу, щоб секція бібліотек зареєструвалась', () => {
    assert.match(read('js/extensions/esp32.js'), /loadExtensionScript\(PICO_SRC\)\.catch/);
});

test('категорії бібліотек синхронізуються при зміні плати (лише обрані для активної плати)', () => {
    const src = readPicoSource();
    assert.match(src, /window\.syncLibraryCategories = function syncLibraryCategories\(\)/);
    assert.match(src, /const want = mcuOn && selected\.has\(lib\.id\) && libBoards\(lib\)\.includes\(board\);/);
    assert.match(src, /if \(want !== has\) toggleLibraryBlocks\(lib\.id, want\);/);
});

test('синхронізація викликається після зміни прапорця модуля (вимкнення і вмикання)', () => {
    const ext = read('js/extensions.js');
    const calls = ext.split('window.syncLibraryCategories()').length - 1;
    assert.ok(calls >= 2, 'викликів: ' + calls);
});

test('бібліотека LCD (lcd1602) вимагає lcd_api; встановлення додає залежності першими', () => {
    const src = readPicoSource();
    const line = src.split('\n').find(l => l.includes("id: 'lcd1602'"));
    assert.match(line, /requires: \['lcd_api', 'i2c'\]/);
    assert.match(line, /hasBlocks: true/);
    assert.match(line, /nameKey: 'lib_lcd_name'/);
    assert.match(src, /function withDependencies\(ids\)/);
});
