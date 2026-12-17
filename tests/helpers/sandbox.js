// Спільна «пісочниця» для тестів: завантажує ядро (генератор, воркспейс, блоки Turtle)
// і потрібні розширення в ізольований контекст, як у застосунку. Один модуль замість
// копій setup() у кожному тестовому файлі.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// opts: extensions — файли розширень (порядок важливий), enabled — увімкнені модулі,
// locale — завантажити переклади uk, extra — додаткові властивості глобального об'єкта,
// registerAs — id розширення, яке реєструється як в застосунку (з контекстом генератора),
// afterLoad(sb) — виклик після завантаження розширення (наприклад, MachineImport.define).
function createSandbox(opts) {
    const o = Object.assign({ extensions: [], enabled: {}, locale: false, extra: {}, registerAs: null, afterLoad: null }, opts || {});
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true });
    const w = dom.window;
    w.eval(read('js/blockly.min.js'));
    const stub = () => ({ addEventListener() {}, style: {}, classList: { add() {}, remove() {} }, appendChild() {}, remove() {}, value: '', textContent: '', setAttribute() {} });
    const sb = Object.assign({
        console, setTimeout,
        document: { getElementById: stub, addEventListener() {}, createElement: stub, body: { appendChild() {} } },
        Blockly: w.Blockly,
        localStorage: { getItem: () => null, setItem() {} },
        
        UPY_PANEL_PROVIDERS: {},
        UPY_EXTENSIONS_ENABLED: o.enabled,
        setStatus() {}, outf() {}, loadExtensionScript: () => Promise.resolve(),
    }, o.extra);
    sb.window = sb;
    sb.UPY_LOCALES = {}; sb.UPY_LANGUAGES = [];
    sb.registerLanguage = (c, n, d) => { sb.UPY_LOCALES[c] = Object.assign({}, sb.UPY_LOCALES[c] || {}, d || {}); };
    vm.createContext(sb);
    if (o.locale) vm.runInContext(read('js/locales/uk.js'), sb, { filename: 'uk.js' });
    sb.t = o.locale ? (k => (sb.UPY_LOCALES.uk || {})[k] ?? k) : (k => k);
    vm.runInContext(read('src/core/generator.js'), sb, { filename: 'generator.js' });
    vm.runInContext(read('src/core/hooks.js'), sb, { filename: 'hooks.js' });
    ['src/core/workspace.js', 'src/core/py-parser.js', 'src/core/run-code.js', 'src/core/project-io.js', 'src/core/panels.js']
        .forEach(f => vm.runInContext(read(f), sb, { filename: f.split('/').pop() }));
    vm.runInContext(read('src/core/blocks-turtle.js'), sb, { filename: 'blocks-turtle.js' });
    vm.runInContext('defineBlocksAndGenerators();', sb);
    if (o.registerAs) {
        sb.registerExtension = (id, fn) => {
            if (id !== o.registerAs) return;
            sb.__registered = sb.__registered || {};
            sb.__registered[id] = fn({ PY: sb.PY, valueToCode: sb.valueToCode, toIdentifier: sb.toIdentifier, escapeXml: sb.escapeXml, t: sb.t });
        };
    }
    o.extensions.forEach(f => vm.runInContext(read(f), sb, { filename: path.basename(f) }));
    if (o.afterLoad) o.afterLoad(sb);
    return { w, sb };
}

module.exports = { createSandbox, read };
