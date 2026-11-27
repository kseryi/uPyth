// Парсинг не перемикає вибрану MCU-плату; вмикання модулів — до формування XML (без подвійного парсингу).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('ensureModulesForXmlText не вмикає другу MCU-плату, якщо одна вже вибрана', () => {
    const x = read('js/extensions.js');
    assert.ok(x.includes('const mcuChosen = MCU_MODULES.some(id => window.UPY_EXTENSIONS_ENABLED[id]);'), 'немає перевірки вибраної плати');
    assert.ok(x.includes('if (mcuChosen && MCU_MODULES.indexOf(cat.id) !== -1) continue;'), 'MCU перемикаються');
});

test('модулі вмикаються до формування XML; зміна модулів — повна перебудова', () => {
    const p = read('src/core/py-parser.js');
    const iEnsure = p.indexOf('await window.ensureModulesForXmlText(pythonToBlocklyXml(code));');
    const iGen = p.indexOf('const generatedXml = pythonToBlocklyXml(code);', iEnsure);
    assert.ok(iEnsure !== -1 && iGen > iEnsure, 'XML формується раніше за вмикання модулів');
    assert.ok(p.includes('done = (force || modulesChanged) ? false : syncIncremental(workspace, code);'), 'немає повної перебудови при зміні модулів');
});
