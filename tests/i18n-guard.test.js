// =====================================================================
// tests/i18n-guard.test.js — страж багатомовності (обов'язковий для CI).
// =====================================================================
// Українські (кириличні) рядки поза файлами локалізації заборонені:
// текст у коді — лише через t() або data-i18n-*. Коментарі дозволені.
// Коментарі й рядки в коді не рахуються, консольні повідомлення — англійською.
// Винятки — tests/i18n-allowlist.json: список того, що ще не перекладено.
// Запис у списку, який більше не відповідає коду, теж є помилкою (список не застаріває).
// Оновити список після перекладу: I18N_UPDATE=1 npm test
// =====================================================================
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ALLOW_FILE = path.join(__dirname, 'i18n-allowlist.json');
const CYR = /[А-Яа-яІіЇїЄєҐґ]/;

// Чи може «/» тут бути початком регулярного виразу (а не діленням)
function regexAllowed(src, i) {
    let j = i - 1;
    while (j >= 0 && (src[j] === ' ' || src[j] === '\t')) j--;
    if (j < 0) return true;
    return /[(,=:[!&|?{};+\-*%<>~^\n]/.test(src[j]) || /(return|typeof|case|else)$/.test(src.slice(Math.max(0, j - 8), j + 1));
}

// Прибирає коментарі JS, зберігаючи рядки (з вмістом). Повертає масив {line, text}.
function jsStringLiterals(src) {
    const out = [];
    let i = 0, line = 1;
    const n = src.length;
    while (i < n) {
        const c = src[i];
        if (c === '\n') { line++; i++; continue; }
        if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
        if (c === '/' && src[i + 1] === '*') {
            const end = src.indexOf('*/', i + 2);
            const stop = end < 0 ? n : end + 2;
            line += src.slice(i, stop).split('\n').length - 1;
            i = stop; continue;
        }
        // Регулярний вираз /.../ (не рядок): пропускаємо, щоб його «`» чи «'» не сприймались як початок рядка
        if (c === '/' && regexAllowed(src, i)) {
            let j = i + 1, inClass = false;
            while (j < n && src[j] !== '\n') {
                if (src[j] === '\\') { j += 2; continue; }
                if (src[j] === '[') inClass = true;
                else if (src[j] === ']') inClass = false;
                else if (src[j] === '/' && !inClass) break;
                j++;
            }
            i = j + 1; continue;
        }
        if (c === "'" || c === '"' || c === '`') {
            const q = c; const startLine = line; let buf = ''; i++;
            while (i < n && src[i] !== q) {
                if (src[i] === '\\' && i + 1 < n) { buf += src[i] + src[i + 1]; if (src[i + 1] === '\n') line++; i += 2; continue; }
                if (src[i] === '\n') { if (q !== '`') break; line++; }
                buf += src[i]; i++;
            }
            i++;
            out.push({ line: startLine, text: buf });
            continue;
        }
        i++;
    }
    return out;
}

// Текстові вузли та значення атрибутів index.htm (без коментарів <!-- -->).
function htmlTexts(src) {
    const out = [];
    const noComments = src.replace(/<!--[\s\S]*?-->/g, m => '\n'.repeat(m.split('\n').length - 1));
    const lines = noComments.split('\n');
    lines.forEach((l, idx) => {
        for (const m of l.matchAll(/\s(title|placeholder|aria-label|alt)="([^"]*)"/g)) {
            if (CYR.test(m[2])) out.push({ line: idx + 1, text: m[2] });
        }
        const txt = l.replace(/<[^>]+>/g, '|');
        for (const part of txt.split('|')) {
            const t = part.trim();
            if (t && CYR.test(t)) out.push({ line: idx + 1, text: t });
        }
    });
    return out;
}

function sourceFiles() {
    const files = [];
    const walk = dir => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, e.name);
            if (e.isDirectory()) { if (!/^(vendor|locales|node_modules|tests|\.git)$/.test(e.name)) walk(p); }
            else if (/\.js$/.test(e.name) && !/\.min\.js$/.test(e.name)) files.push(p);
        }
    };
    walk(path.join(ROOT, 'js'));
    walk(path.join(ROOT, 'src'));
    return files;
}

function findings() {
    const res = [];
    for (const f of sourceFiles()) {
        const rel = path.relative(ROOT, f).split(path.sep).join('/');
        for (const s of jsStringLiterals(fs.readFileSync(f, 'utf8'))) {
            if (CYR.test(s.text)) res.push({ file: rel, line: s.line, text: s.text.slice(0, 120) });
        }
    }
    const html = fs.readFileSync(path.join(ROOT, 'index.htm'), 'utf8');
    for (const h of htmlTexts(html)) res.push({ file: 'index.htm', line: h.line, text: h.text.slice(0, 120) });
    const donate = fs.readFileSync(path.join(ROOT, 'donate.html'), 'utf8');
    for (const h of htmlTexts(donate)) res.push({ file: 'donate.html', line: h.line, text: h.text.slice(0, 120) });
    return res;
}

function allowlist() {
    if (!fs.existsSync(ALLOW_FILE)) return [];
    return JSON.parse(fs.readFileSync(ALLOW_FILE, 'utf8'));
}

if (process.env.I18N_UPDATE === '1') {
    // Оновлення списку винятків після перекладу (не для CI)
    const f = findings().map(x => ({ file: x.file, text: x.text }));
    fs.writeFileSync(ALLOW_FILE, JSON.stringify(f, null, 1) + '\n', 'utf8');
}

test('немає українських рядків поза локалізацією (крім занесених у список винятків)', () => {
    const allow = allowlist();
    const key = e => e.file + '\u0000' + e.text;
    const allowed = new Set(allow.map(key));
    const found = findings();
    const unexpected = found.filter(x => !allowed.has(key(x)));
    assert.deepEqual(unexpected.map(x => `${x.file}:${x.line}: ${x.text}`), [],
        'нові українські рядки поза локалізацією — перекладіть через t() або data-i18n-*');
});

test('список винятків не застарів (кожен запис ще відповідає коду)', () => {
    const present = new Set(findings().map(x => x.file + '\u0000' + x.text));
    const stale = allowlist().filter(e => !present.has(e.file + '\u0000' + e.text));
    assert.deepEqual(stale.map(e => `${e.file}: ${e.text}`), [],
        'цей запис уже перекладено — видаліть його зі списку (I18N_UPDATE=1 npm test)');
});

test('консольні повідомлення не містять кирилиці', () => {
    const bad = [];
    for (const f of sourceFiles()) {
        const rel = path.relative(ROOT, f).split(path.sep).join('/');
        const lines = fs.readFileSync(f, 'utf8').split('\n');
        lines.forEach((l, i) => { if (/console\.(log|info|warn|error|debug)\(/.test(l) && CYR.test(l)) bad.push(`${rel}:${i + 1}`); });
    }
    assert.deepEqual(bad, [], 'консольні повідомлення мають бути англійською');
});
