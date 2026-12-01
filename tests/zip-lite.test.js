// Власний ZIP (STORE): роундтрип, сумісність зі стандартним zipfile, відхилення небезпечних архівів.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { TextEncoder } = require('util');

const src = fs.readFileSync(path.join(__dirname, '..', 'js/zip-lite.js'), 'utf8');
const ZipLite = (() => { const root = {}; new Function('window', src)(root); return root.ZipLite; })();
const enc = new TextEncoder();

test('роундтрип: lesson.xml, theory/uk.md, manifest.json з кирилицею', () => {
    const files = [
        { name: 'manifest.json', data: enc.encode('{"id":"01","v":1}') },
        { name: 'lesson.xml', data: enc.encode('<xml>блоки</xml>') },
        { name: 'theory/uk.md', data: enc.encode('# Вивід\nТекст') },
    ];
    const back = ZipLite.read(ZipLite.build(files));
    assert.equal(back.length, 3);
    for (let i = 0; i < files.length; i++) {
        assert.equal(back[i].name, files[i].name);
        assert.deepEqual(Array.from(back[i].data), Array.from(files[i].data));
    }
});

test('архів, створений записувачем, читається стандартним zipfile (Python)', () => {
    const bytes = ZipLite.build([{ name: 'lesson.xml', data: enc.encode('<xml/>') }, { name: 'theory/en.md', data: enc.encode('Hi') }]);
    const tmp = path.join(require('os').tmpdir(), 'zl-' + process.pid + '.zip');
    fs.writeFileSync(tmp, Buffer.from(bytes));
    const script = `import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(sorted(z.namelist()))`;
    const r = spawnSync('python3', ['-c', script, tmp], { encoding: 'utf8' });
    fs.unlinkSync(tmp);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes('theory/en.md') && r.stdout.includes('lesson.xml'));
});

test('відхиляє небезпечні назви при записі і читанні', () => {
    for (const bad of ['../x.xml', '/abs.xml', 'a\\b.xml', 'C:/x', 'a/../b', '', 'a//b']) {
        assert.equal(ZipLite.safeName(bad), null, bad);
        assert.throws(() => ZipLite.build([{ name: bad, data: enc.encode('x') }]), /unsafe/, bad);
    }
    assert.equal(ZipLite.safeName('theory/uk.md'), 'theory/uk.md');
});

test('відхиляє пошкоджену контрольну суму', () => {
    const bytes = ZipLite.build([{ name: 'lesson.xml', data: enc.encode('<xml/>') }]);
    const corrupted = Uint8Array.from(bytes);
    corrupted[40] ^= 0xFF;   // байт даних (після локального заголовка 30 + назва 10)
    assert.throws(() => ZipLite.read(corrupted), /CRC|unsafe|corrupted/);
});

test('відхиляє архів без кінця каталогу і з забагато файлами', () => {
    assert.throws(() => ZipLite.read(new Uint8Array(40)), /end of central/);
    const many = Array.from({ length: ZipLite.LIMITS.MAX_ENTRIES + 1 }, (_, i) => ({ name: 'f' + i + '.txt', data: enc.encode('x') }));
    assert.throws(() => ZipLite.build(many), /file count/);
});

test('відхиляє файл завеликий для ліміту', () => {
    const big = new Uint8Array(ZipLite.LIMITS.MAX_ENTRY_BYTES + 1);
    assert.throws(() => ZipLite.build([{ name: 'big.bin', data: big }]), /too large/);
});
