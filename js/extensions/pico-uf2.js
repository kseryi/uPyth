/* global t, tf, outf */
// js/extensions/pico-uf2.js — прошивка Raspberry Pi Pico: запис .uf2 на диск RPI-RP2 (режим BOOTSEL).
// Браузер не може писати в USB-завантажувач RP2040 напряму, але Chrome/Edge дозволяють записати файл
// у папку, яку користувач сам обрав (File System Access API). Тут: перевірка .uf2, перевірка, що обрано
// саме диск завантажувача, запис файлу. Чисті функції (inspectUf2, checkBootDrive, writeUf2) тестуються окремо.
(function (root) {
    const MAGIC0 = 0x0A324655, MAGIC1 = 0x9E5D5157, MAGIC_END = 0x0AB16F30;
    const FAMILIES = { 0xe48bff56: 'RP2040', 0xe48bff57: 'RP2350', 0xe48bff58: 'RP2350', 0xe48bff59: 'RP2350', 0xe48bff5a: 'RP2350' };

    // Розбір і перевірка UF2: кожен блок — 512 байт із трьома «магічними» числами
    function inspectUf2(buffer) {
        const len = buffer ? buffer.byteLength : 0;
        if (!len || len % 512 !== 0) return { ok: false, error: 'size' };
        const dv = new DataView(buffer);
        const blocks = len / 512;
        let family = null;
        for (let i = 0; i < blocks; i++) {
            const o = i * 512;
            if (dv.getUint32(o, true) !== MAGIC0 || dv.getUint32(o + 4, true) !== MAGIC1 || dv.getUint32(o + 508, true) !== MAGIC_END) {
                return { ok: false, error: 'magic' };
            }
            if (i === 0 && (dv.getUint32(o + 8, true) & 0x2000)) family = dv.getUint32(o + 28, true) >>> 0;
        }
        return { ok: true, blocks, family, chip: family === null ? null : (FAMILIES[family] || null), bytes: len };
    }

    // Перевіряє, що обрана папка — диск завантажувача: на ньому завжди є INFO_UF2.TXT.
    // Повертає { ok, chip, info } або { ok: false, error }.
    async function checkBootDrive(dir) {
        let text = '';
        try {
            const fh = await dir.getFileHandle('INFO_UF2.TXT');
            text = await (await fh.getFile()).text();
        } catch {
            return { ok: false, error: 'not_boot' };
        }
        const chip = /RP2350/i.test(text) ? 'RP2350' : (/RP2/i.test(text) ? 'RP2040' : null);
        return { ok: true, chip, info: text.split('\n')[0] || '' };
    }

    // Записує .uf2 на диск. Після повного запису плата сама перезавантажується і диск зникає,
    // тому помилка закриття файлу ПІСЛЯ успішного запису — не збій.
    async function writeUf2(dir, name, buffer, onProgress) {
        const fh = await dir.getFileHandle(name, { create: true });
        const w = await fh.createWritable();
        const CH = 64 * 1024;
        for (let off = 0; off < buffer.byteLength; off += CH) {
            await w.write(buffer.slice(off, Math.min(off + CH, buffer.byteLength)));
            if (onProgress) onProgress(Math.min(off + CH, buffer.byteLength), buffer.byteLength);
        }
        try { await w.close(); return { rebooted: false }; } catch { return { rebooted: true }; }
    }

    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }

    // Висувна панель праворуч — така сама, як «Прошивання ESP32» (ті самі стилі esp32-drawer)
    let drawer = null, refs = null, data = null, fileName = '', inspected = null;

    function fillSteps(ol) {
        ol.textContent = '';
        ['pico_uf2_w1', 'pico_uf2_w2', 'pico_uf2_w3', 'pico_uf2_w4'].forEach(k => ol.appendChild(el('li', '', t(k))));
    }

    function buildDrawer() {
        if (drawer) return drawer;
        drawer = el('aside', 'esp32-drawer');
        drawer.id = 'picoUf2Drawer';
        const head = el('div', 'esp32-drawer-head');
        const title = el('div', 'ext-name esp32-drawer-title', t('pico_uf2_drawer_title'));
        const closeBtn = el('button', 'lp-btn esp32-close', '✕');
        closeBtn.addEventListener('click', () => drawer.classList.remove('open'));
        head.append(title, closeBtn);
        const steps = el('ol', 'esp32-steps');
        fillSteps(steps);
        const link = el('a', 'esp32-link', t('pico_uf2_get'));
        link.href = 'https://micropython.org/download/RPI_PICO/';
        link.target = '_blank';
        link.rel = 'noopener';
        const note = el('div', 'esp32-note', t('pico_uf2_browser_note'));
        const warn = el('div', 'esp32-hint', t('pico_uf2_bootsel_first'));
        const pickLabel = el('div', 'esp32-row', t('pico_uf2_pick'));
        const fileInput = el('input');
        fileInput.type = 'file';
        fileInput.accept = '.uf2';
        const info = el('div', 'esp32-status', t('pico_uf2_no_file'));
        const flashBtn = el('button', 'lp-btn', '⚡ ' + t('pico_uf2_flash'));
        flashBtn.disabled = true;
        const status = el('div', 'esp32-status');
        refs = { title, closeBtn, steps, link, note, warn, pickLabel, info, flashBtn, status };

        fileInput.addEventListener('change', async () => {
            data = null; inspected = null; flashBtn.disabled = true; status.textContent = '';
            const f = fileInput.files[0];
            if (!f) { info.textContent = t('pico_uf2_no_file'); return; }
            if (!/\.uf2$/i.test(f.name)) { info.textContent = t('pico_uf2_err_ext'); return; }
            const buf = await f.arrayBuffer();
            inspected = inspectUf2(buf);
            if (!inspected.ok) { info.textContent = t(inspected.error === 'size' ? 'pico_uf2_err_size' : 'pico_uf2_err_magic'); return; }
            data = buf; fileName = f.name;
            info.textContent = tf('pico_uf2_file_ok', { name: f.name, kb: Math.round(inspected.bytes / 1024), chip: inspected.chip || '?' });
            flashBtn.disabled = false;
        });

        flashBtn.addEventListener('click', async () => {
            if (!data) return;
            flashBtn.disabled = true; status.textContent = '';
            const tag = () => '[' + (root.boardLogName ? root.boardLogName() : 'Pico') + '] ';
            try {
                const dir = await root.showDirectoryPicker({ mode: 'readwrite' });
                const drive = await checkBootDrive(dir);
                if (!drive.ok) { status.textContent = t('pico_uf2_err_not_boot'); return; }
                if (drive.chip && inspected.chip && drive.chip !== inspected.chip) {
                    status.textContent = tf('pico_uf2_err_chip', { board: drive.chip, file: inspected.chip });
                    return;
                }
                outf('\n' + tag() + tf('pico_uf2_log_start', { name: fileName }) + '\n');
                await writeUf2(dir, fileName, data, (done, total) => { status.textContent = t('pico_uf2_writing') + ' ' + Math.round(100 * done / total) + '%'; });
                status.textContent = t('pico_uf2_done');
                outf(tag() + t('pico_uf2_done') + '\n');
            } catch (e) {
                if (e && e.name === 'AbortError') status.textContent = t('pico_uf2_cancelled');
                else status.textContent = tf('pico_uf2_err_write', { message: (e && e.message) || String(e) });
            } finally { flashBtn.disabled = !data; }
        });

        drawer.append(head, steps, link, note, warn, pickLabel, fileInput, info, flashBtn, status);
        document.body.appendChild(drawer);
        if (typeof root.registerI18nRefresh === 'function') root.registerI18nRefresh('pico-uf2-drawer', refreshTexts);
        return drawer;
    }

    // Тексти за поточною мовою без перебудови (вибраний файл зберігається)
    function refreshTexts() {
        if (!refs) return;
        refs.title.textContent = t('pico_uf2_drawer_title');
        fillSteps(refs.steps);
        refs.link.textContent = t('pico_uf2_get');
        refs.note.textContent = t('pico_uf2_browser_note');
        refs.warn.textContent = t('pico_uf2_bootsel_first');
        refs.pickLabel.textContent = t('pico_uf2_pick');
        refs.flashBtn.textContent = '⚡ ' + t('pico_uf2_flash');
        if (!data) refs.info.textContent = t('pico_uf2_no_file');
    }

    function open() {
        buildDrawer().classList.add('open');
    }

    root.PicoUf2 = { open, inspectUf2, checkBootDrive, writeUf2 };
})(typeof window !== 'undefined' ? window : globalThis);
