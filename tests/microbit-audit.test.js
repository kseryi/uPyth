// Аудит блоків бібліотек micro:bit: кожен блок (з усіма варіантами списків) → код → той самий блок, без запасних py_/raw_.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('./helpers/sandbox.js');
const stub = () => ({ addEventListener() {}, style: {}, classList: { add() {}, remove() {} }, appendChild() {}, append() {}, remove() {}, value: '', textContent: '', setAttribute() {} });
const { sb, w } = createSandbox({ locale: true, enabled: { microbit: true }, registerAs: 'microbit', extensions: ['js/extensions/microbit-libs.js', 'js/extensions/microbit.js'],
  extra: { UPY_CURRENT_MCU: () => 'microbit', document: { getElementById: stub, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: stub, body: { appendChild() {} }, head: { appendChild() {} } } } });
const target = {}; (sb.MicrobitLibModules || w.MicrobitLibModules)(target);
const B = w.Blockly;


let bad = 0, total = 0;
function gen(xml) { const ws = new B.Workspace(); B.Xml.domToWorkspace(B.utils.xml.textToDom('<xml>' + xml + '</xml>'), ws); let c = ''; for (const t of ws.getTopBlocks(true)) c += sb.chainToCode(t); return c; }
for (const id of Object.keys(target)) {
  const cx = target[id].categoryXml;
  const dom = B.utils.xml.textToDom('<xml>' + cx + '</xml>');
  const first = dom.querySelector('category > block');
  const createXml = new w.XMLSerializer().serializeToString(first);
  const createCode = gen(createXml);
  for (const blk of dom.querySelectorAll('category > block')) {
    const type = blk.getAttribute('type');
    const xml0 = new w.XMLSerializer().serializeToString(blk);
    // знайти поля-списки на пробному блоці
    const probe = new B.Workspace(); const pb = probe.newBlock(type);
    const dds = []; for (const inp of pb.inputList) for (const f of inp.fieldRow) if (f.getOptions && f.name && f.name !== 'VAR') dds.push([f.name, f.getOptions(false).map(o => o[1])]);
    const combos = [{}];
    for (const [name, vals] of dds) { const n = []; for (const c of combos) for (const v of vals) n.push(Object.assign({}, c, { [name]: v })); combos.length = 0; combos.push(...n); }
    for (const combo of combos.slice(0, 80)) {
      total++;
      const dom1 = B.utils.xml.textToDom('<xml>' + xml0 + '</xml>');
      const top = dom1.querySelector('block');
      for (const [k, v] of Object.entries(combo)) { const f = [...top.querySelectorAll(':scope > field')].find(x => x.getAttribute('name') === k); if (f) f.textContent = v; else { const nf = dom1.ownerDocument.createElement('field'); nf.setAttribute('name', k); nf.textContent = v; top.insertBefore(nf, top.firstChild); } }
      const xml = new w.XMLSerializer().serializeToString(top);
      const p2 = new B.Workspace(); B.Xml.domToWorkspace(B.utils.xml.textToDom('<xml>' + xml + '</xml>'), p2);
      const isValue = !!p2.getTopBlocks(true)[0].outputConnection;
      const wrapped = isValue ? '<block type="variables_set"><field name="VAR">x</field><value name="VALUE">' + xml + '</value></block>' : xml;
      const code = gen(wrapped);
      const imp = id === 'mb_neopixel' ? 'import neopixel\n' : id === 'maqueen' ? 'from maqueen import Maqueen\n' : '';
      const back = sb.pythonToBlocklyXml('from microbit import *\n' + imp + (type === first.getAttribute('type') ? '' : createCode) + code);
      const types = [...back.matchAll(/type="([a-z_0-9]+)"/g)].map(m => m[1]);
      let ok = types.includes(type) && !types.some(x => /^(py_|raw_)/.test(x));
      // і значення випадних списків мають повернутися
      if (ok) for (const [k, v] of Object.entries(combo)) if (!new RegExp('<field name="' + k + '">' + String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</field>').test(back)) { ok = false; }
      if (!ok) { bad++; if (process.env.AUDIT_VERBOSE) console.log('✗', id, type, JSON.stringify(combo), '\n   code:', JSON.stringify(code), '\n   back:', types.join(',')); }
    }
  }
}
test('блоки бібліотек micro:bit ↔ команди', () => { assert.ok(total > 150); assert.equal(bad, 0); });
