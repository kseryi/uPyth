// Спільний контекст модуля Pico (PicoCtx): публікація імен і їх оголошення в pico.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'js/extensions/pico.js'), 'utf8');
const EXPECTED = ['PY', 'COLOUR', 'picoSerial', 'PICO_BOARD', 'valueToCode', 'escapeXml', 'ident', 'activeBoard',
    'renderPicoPanel', 'ensurePicoLibrariesBundleLoaded', 'LIBRARY_CATALOG', 'LIBRARY_BY_ID', 'BOARD_NAMES', 'libBoards',
    'selectedKeyFor', 'LIB_SOURCE_KEY_PREFIX', 'LIB_MODULES', 'defineLibraryBlocks', 'toggleLibraryBlocks',
    'getSelectedLibraryIds', 'syncLibrariesToDevice', 'definePicoCoreBlocks'];
// makePinDropdown оголошена всередині definePicoCoreBlocks — поза PicoCtx (інакше ReferenceError при реєстрації)

test('PicoCtx публікує всі 22 спільні імена (без вкладених)', () => {
    const m = src.match(/window\.PicoCtx = \{([\s\S]*?)\};/);
    assert.ok(m, 'немає window.PicoCtx');
    const names = m[1].split(',').map(x => x.trim()).filter(Boolean);
    assert.deepEqual(names, EXPECTED);
});

test('кожне ім\'я з PicoCtx оголошене в pico.js (або береться з ctx)', () => {
    for (const n of EXPECTED) {
        const decl = new RegExp('^\\s*(const|let|var|function|async function)\\s+' + n + '\\b', 'm');
        const fromCtx = new RegExp('const\\s+' + n + '\\s*=\\s*ctx\\.');
        assert.ok(decl.test(src) || fromCtx.test(src), 'не оголошено: ' + n);
    }
});

test('публікація стоїть після оголошень (до дескриптора модуля)', () => {
    assert.ok(src.indexOf('window.PicoCtx = {') < src.indexOf('// ---------- Дескриптор модуля ----------'));
});
