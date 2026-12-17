// Аудит блоків бібліотек micro:bit: кожен блок (з усіма варіантами списків) → код → той самий блок, без запасних py_/raw_.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('./helpers/sandbox.js');
const stub = () => ({ addEventListener() {}, style: {}, classList: { add() {}, remove() {} }, appendChild() {}, append() {}, remove() {}, value: '', textContent: '', setAttribute() {} });
const { sb, w } = createSandbox({ locale: true, enabled: { microbit: true }, registerAs: 'microbit', extensions: ['js/extensions/microbit-libs.js', 'js/extensions/microbit.js'],
  extra: { UPY_CURRENT_MCU: () => 'microbit', document: { getElementById: stub, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: stub, body: { appendChild() {} }, head: { appendChild() {} } } } });
const B = w.Blockly;
const ext = sb.__registered.microbit;

// Основний набір micro:bit: кожен блок (з усіма варіантами списків) → код → розбір → той самий блок → той самий код.
let bad = 0, total = 0; const report = [];
function gen(xml) { const ws = new B.Workspace(); B.Xml.domToWorkspace(B.utils.xml.textToDom('<xml>' + xml + '</xml>'), ws); let c = ''; for (const t of ws.getTopBlocks(true)) c += sb.chainToCode(t); return c; }
const dom = B.utils.xml.textToDom('<xml>' + ext.categoryXml + '</xml>');
for (const blk of [...dom.querySelectorAll('block')].filter(b => b.parentNode.nodeName === 'category')) {
  const type = blk.getAttribute('type');
  const xml0 = new w.XMLSerializer().serializeToString(blk);
  const pb = new B.Workspace().newBlock(type);
  const dds = []; for (const inp of pb.inputList) for (const f of inp.fieldRow) if (f.getOptions && f.name && f.name !== 'VAR') dds.push([f.name, f.getOptions(false).map(o => o[1])]);
  let combos = [{}];
  for (const [name, vals] of dds) { const n = []; for (const c of combos) for (const v of vals) n.push(Object.assign({}, c, { [name]: v })); combos = n; }
  for (const combo of combos.slice(0, 60)) {
    total++;
    const top = B.utils.xml.textToDom('<xml>' + xml0 + '</xml>').querySelector('block');
    for (const [k, v] of Object.entries(combo)) { const f = [...top.querySelectorAll(':scope > field')].find(x => x.getAttribute('name') === k); if (f) f.textContent = v; }
    const xml = new w.XMLSerializer().serializeToString(top);
    const p2 = new B.Workspace(); B.Xml.domToWorkspace(B.utils.xml.textToDom('<xml>' + xml + '</xml>'), p2);
    const isValue = !!p2.getTopBlocks(true)[0].outputConnection;
    const wrapped = isValue ? '<block type="variables_set"><field name="VAR">x</field><value name="VALUE">' + xml + '</value></block>' : xml;
    const code = gen(wrapped);
    const full = 'from microbit import *\n' + (/music\./.test(code) ? 'import music\n' : '') + (/radio\./.test(code) ? 'import radio\n' : '') + (/speech\./.test(code) ? 'import speech\n' : '') + (/audio\./.test(code) ? 'import audio\n' : '') + code;
    const back = sb.pythonToBlocklyXml(full);
    const types = [...back.matchAll(/type="([a-z_0-9]+)"/g)].map(m => m[1]);
    const ws3 = new B.Workspace(); B.Xml.domToWorkspace(B.utils.xml.textToDom(back), ws3);
    let code2 = ''; for (const t of ws3.getTopBlocks(true)) code2 += sb.chainToCode(t);
    const why = !types.includes(type) ? 'інший блок: ' + types.join(',') : types.some(x => /^(py_|raw_)/.test(x)) ? 'запасний блок' : code2.trim() !== full.trim() ? 'код змінився' : '';
    if (why) { bad++; report.push(type + ' ' + JSON.stringify(combo) + ' → ' + why + '\n     ' + JSON.stringify(code) + '\n     ' + JSON.stringify(code2.slice(-120))); }
  }
}
test('основні блоки micro:bit ↔ команди', () => { if (process.env.AUDIT_VERBOSE) console.log('перевірено', total); if (report.length) console.log(report.slice(0, 40).join('\n')); assert.ok(total > 100); assert.equal(bad, 0); });
