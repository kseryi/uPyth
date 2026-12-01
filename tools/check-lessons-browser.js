#!/usr/bin/env node
/* global window, document */
// Перевірка уроків каталогу в живому застосунку (потрібен Playwright: npm i -D playwright або глобально).
// Для кожного уроку: «холодний» старт (чистий профіль), відкриття через ?drafts=1, перевірка плати, сірих блоків,
// помилок сторінки та двостороннього розбору (код → блоки → код). Звіт — у консоль і (за потреби) у JSON.
// Запуск: node tools/check-lessons-browser.js [--only=id1,id2] [--status=draft|published|all] [--out=report.json] [--jobs=4]
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : d; };
const only = arg('only', '') ? arg('only', '').split(',') : null;
const status = arg('status', 'all');
const jobs = Number(arg('jobs', '4'));
const out = arg('out', '');

const cat = {};
new Function('window', fs.readFileSync(path.join(root, 'lessons/catalog.js'), 'utf8'))(cat);
const lessons = cat.LESSON_CATALOG.lessons.filter(l => (!only || only.includes(l.id)) && (status === 'all' || (l.status || 'published') === status));

const MIME = { '.htm': 'text/html', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.zip': 'application/zip', '.png': 'image/png' };
const server = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.htm');
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end(); }
    res.setHeader('Content-Type', MIME[path.extname(p)] || 'application/octet-stream');
    fs.createReadStream(p).pipe(res);
});

async function checkOne(browser, port, l) {
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message.slice(0, 160)));
    page.on('dialog', d => d.accept());
    const r = { id: l.id, category: l.category, status: l.status || 'published' };
    try {
        await page.goto(`http://localhost:${port}/index.htm?drafts=1`);
        await page.waitForTimeout(1800);
        r.opened = await page.evaluate(id => window.openLessonById(id), l.id);
        await page.waitForTimeout(2800);
        Object.assign(r, await page.evaluate(() => {
            const ws = window.Blockly.getMainWorkspace();
            const all = ws.getAllBlocks(false);
            const code = document.getElementById('code').value;
            let back = '', parseError = '';
            try {
                const tmp = new window.Blockly.Workspace();
                window.Blockly.Xml.domToWorkspace(window.Blockly.utils.xml.textToDom(window.pythonToBlocklyXml(code)), tmp);
                back = tmp.getTopBlocks(true).map(b => window.chainToCode(b)).join('');
            } catch (e) { parseError = String(e.message || e).slice(0, 120); }
            return {
                mcu: window.UPY_CURRENT_MCU ? window.UPY_CURRENT_MCU() : null,
                blocks: all.length,
                raw: all.filter(b => /^raw_/.test(b.type)).map(b => b.type),
                codeLines: code.split('\n').length,
                roundtrip: !parseError && back.trim() === code.trim(),
                parseError,
            };
        }));
    } catch (e) { r.fatal = String(e.message || e).slice(0, 140); }
    r.errors = errors;
    await ctx.close();
    const board = ['pico', 'esp32', 'esp8266', 'esp01'].includes(l.category) ? l.category : null;
    r.ok = !r.fatal && r.opened === true && r.blocks > 0 && r.raw.length === 0 && r.roundtrip && !errors.length && (!board || r.mcu === board);
    return r;
}

(async () => {
    let chromium;
    try { ({ chromium } = require('playwright')); } catch { console.error('Потрібен пакет playwright'); process.exit(2); }
    await new Promise(r => server.listen(0, r));
    const port = server.address().port;
    const browser = await chromium.launch();
    const results = [];
    const queue = lessons.slice();
    await Promise.all(Array.from({ length: jobs }, async () => {
        while (queue.length) {
            const l = queue.shift();
            const r = await checkOne(browser, port, l);
            results.push(r);
            process.stdout.write((r.ok ? '.' : 'F'));
        }
    }));
    await browser.close(); server.close();
    results.sort((a, b) => a.id.localeCompare(b.id));
    const bad = results.filter(r => !r.ok);
    console.log(`\n\nПеревірено: ${results.length} | у порядку: ${results.length - bad.length} | з зауваженнями: ${bad.length}`);
    for (const r of bad) {
        const why = [];
        if (r.fatal) why.push('збій: ' + r.fatal);
        if (r.opened !== true) why.push('не відкрився');
        if (r.raw && r.raw.length) why.push('сірих блоків: ' + r.raw.length);
        if (r.roundtrip === false) why.push('код після розбору відрізняється' + (r.parseError ? ' (' + r.parseError + ')' : ''));
        if (r.errors && r.errors.length) why.push('помилки сторінки: ' + r.errors.slice(0, 2).join(' | '));
        if (r.mcu !== undefined && ['pico', 'esp32', 'esp8266', 'esp01'].includes(r.category) && r.mcu !== r.category) why.push('плата: ' + r.mcu);
        console.log(' - ' + r.id + ': ' + why.join('; '));
    }
    if (out) fs.writeFileSync(out, JSON.stringify(results, null, 1));
    process.exit(bad.length ? 1 : 0);
})();
