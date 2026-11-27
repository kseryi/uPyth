// Табличні блоки: кожен рядок BLOCK_TABLE має визначення, генератор і працюючі приклади (роундтрип).
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('./helpers/sandbox.js');

const env = createSandbox({ locale: true });
const { sb, w } = env;
const TABLE = sb.BLOCK_TABLE;

test('таблиця містить рядки з обов’язковими полями', () => {
    assert.ok(Array.isArray(TABLE) && TABLE.length >= 3, 'таблиця порожня');
    for (const row of TABLE) {
        assert.ok(row.type && row.message && row.template && row.match && row.groups && row.samples && row.samples.length, row.type);
        assert.equal(row.groups.length, row.args.length, 'groups має збігатись з args: ' + row.type);
    }
});

for (const row of TABLE) {
    test('табличний блок ' + row.type + ': генератор і визначення', () => {
        assert.ok(sb.PY[row.type], 'немає генератора');
        assert.ok(w.Blockly.Blocks[row.type], 'немає визначення блока');
    });
    for (const sample of row.samples) {
        test('табличний блок ' + row.type + ': ' + sample.code.trim(), () => {
            const xml = sb.pythonToBlocklyXml(sample.code);
            assert.ok(xml.includes('<block type="' + row.type + '">'), xml);
            const ws = new w.Blockly.Workspace();
            w.Blockly.Xml.domToWorkspace(w.Blockly.utils.xml.textToDom(xml), ws);
            let out = '';
            for (const b of ws.getTopBlocks(true)) out += sb.chainToCode(b);
            assert.equal(out, sample.out);
        });
    }
}
