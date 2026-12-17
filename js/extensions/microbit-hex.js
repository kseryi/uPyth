/* global t, tf, outf */
// js/extensions/microbit-hex.js — завантаження програми на BBC micro:bit.
// micro:bit не приймає окремий .py: програма вкладається у файлову систему образу MicroPython. Тут: розбір
// Intel HEX / Universal Hex, збірка образу (вбудована прошивка + main.py + бібліотеки) через js/vendor/microbit-fs
// і ПРЯМЕ прошивання плати через WebUSB (js/vendor/microbit-connection; Chrome, Edge): кнопка «Підключити micro:bit»
// відкриває вікно вибору пристрою, «Завантажити код» прошиває обрану плату. Без WebUSB (Firefox, Safari)
// .hex зберігається як файл — його перетягують на диск MICROBIT. Чисті функції (inspectHex, buildHex) тестуються окремо.
(function (root) {
    // Ідентифікатори плат у Universal Hex і в серійному номері DAPLink: 0x9900/0x9901 — V1, 0x9903 і далі — V2
    function boardOfId(id) {
        if (id === 0x9900 || id === 0x9901) return 'V1';
        if (id >= 0x9903 && id <= 0x99ff) return 'V2';
        return null;
    }
    const FLASH_LIMIT = 0x10000000;   // дані вище (UICR, RAM) — не прошивка
    const V2_FROM = 0x40000;          // MicroPython для V1 вміщується в 256 КБ; образ для V2 більший

    // Розбір і перевірка Intel HEX. Повертає { ok:true, universal, boards, bytes, micropython, maxAddr } або { ok:false, error, line }.
    function inspectHex(text) {
        const src = String(text || '');
        if (!src.trim()) return { ok: false, error: 'empty' };
        const lines = src.split(/\r?\n/);
        let base = 0, maxAddr = 0, dataBytes = 0, sawEof = false, universal = false;
        const ids = new Set();
        const chunks = [];
        for (let n = 0; n < lines.length; n++) {
            const s = lines[n].trim();
            if (!s) continue;
            if (sawEof) break;
            if (s[0] !== ':' || s.length < 11 || s.length % 2 === 0 || !/^:[0-9A-Fa-f]+$/.test(s)) return { ok: false, error: 'format', line: n + 1 };
            const b = [];
            for (let i = 1; i < s.length; i += 2) b.push(parseInt(s.substr(i, 2), 16));
            const count = b[0];
            if (b.length !== count + 5) return { ok: false, error: 'format', line: n + 1 };
            let sum = 0;
            for (let i = 0; i < b.length; i++) sum += b[i];
            if ((sum & 0xff) !== 0) return { ok: false, error: 'checksum', line: n + 1 };
            const type = b[3];
            const addr = (b[1] << 8) | b[2];
            const data = b.slice(4, 4 + count);
            if (type === 0x00) {
                const abs = base + addr;
                if (abs < FLASH_LIMIT) { dataBytes += count; if (abs + count > maxAddr) maxAddr = abs + count; }
                let str = '';
                for (let i = 0; i < data.length; i++) str += data[i] >= 32 && data[i] < 127 ? String.fromCharCode(data[i]) : '\0';
                chunks.push(str);
            } else if (type === 0x01) {
                sawEof = true;
            } else if (type === 0x02 && count === 2) {
                base = ((data[0] << 8) | data[1]) * 16;
            } else if (type === 0x04 && count === 2) {
                base = ((data[0] << 8) | data[1]) * 65536;
            } else if (type === 0x0a && count >= 2) {
                universal = true;
                ids.add((data[0] << 8) | data[1]);
            }
        }
        if (!sawEof) return { ok: false, error: 'no_eof' };
        let boards = [];
        if (universal) {
            ids.forEach(id => { const bd = boardOfId(id); if (bd && boards.indexOf(bd) === -1) boards.push(bd); });
            boards.sort();
        } else {
            boards = [maxAddr >= V2_FROM ? 'V2' : 'V1'];   // за адресами: евристика, а не гарантія
        }
        const all = chunks.join('');
        return { ok: true, universal, boards, bytes: dataBytes, micropython: all.indexOf('MicroPython') !== -1, maxAddr };
    }

    // Перевіряє, що обрана папка — диск micro:bit: на ньому є DETAILS.TXT або MICROBIT.HTM.
    // Режим MAINTENANCE (оновлення прошивки інтерфейсу) для MicroPython не годиться.
    // Повертає { ok, board: 'V1'|'V2'|null } або { ok:false, error }.
    async function checkMicrobitDrive(dir) {
        let details = '', found = false;
        try {
            const fh = await dir.getFileHandle('DETAILS.TXT');
            details = await (await fh.getFile()).text();
            found = true;
        } catch { /* немає DETAILS.TXT */ }
        if (!found) {
            try { await dir.getFileHandle('MICROBIT.HTM'); found = true; } catch { /* немає MICROBIT.HTM */ }
        }
        if (!found) return { ok: false, error: 'not_microbit' };
        const mode = details.match(/Daplink Mode:\s*(\w+)/i);
        if ((mode && /bootloader/i.test(mode[1])) || dir.name === 'MAINTENANCE') return { ok: false, error: 'maintenance' };
        const id = details.match(/Unique ID:\s*([0-9A-Fa-f]{4})/);
        return { ok: true, board: id ? boardOfId(parseInt(id[1], 16)) : null };
    }

    // Записує .hex на диск. Після повного запису плата сама прошивається і диск зникає,
    // тому помилка закриття файлу ПІСЛЯ успішного запису — не збій.
    async function writeHex(dir, name, buffer, onProgress) {
        const fh = await dir.getFileHandle(name, { create: true });
        const w = await fh.createWritable();
        const CH = 64 * 1024;
        for (let off = 0; off < buffer.byteLength; off += CH) {
            await w.write(buffer.slice(off, Math.min(off + CH, buffer.byteLength)));
            if (onProgress) onProgress(Math.min(off + CH, buffer.byteLength), buffer.byteLength);
        }
        try { await w.close(); return { rebooted: false }; } catch { return { rebooted: true }; }
    }

    // ---------- Збірка .hex: прошивка + файли у файловій системі MicroPython ----------
    const BOARD_IDS = { V1: 0x9900, V2: 0x9903 };
    const enc = s => new TextEncoder().encode(String(s));

    // firmwareText — Intel HEX або Universal Hex із MicroPython; files — [{ name, content }];
    // board — 'V1' | 'V2' | null (за диском; null — зібрати для всіх плат образу).
    // Повертає { ok:true, hex, universal, boards } або { ok:false, error:'firmware'|'board'|'nospace'|'fs', need, free, message }.
    function buildHex(firmwareText, files, board, fsLib) {
        const lib = fsLib || root.MicrobitFs;
        if (!lib) return { ok: false, error: 'fs', message: 'microbit-fs' };
        const info = inspectHex(firmwareText);
        if (!info.ok || !info.micropython) return { ok: false, error: 'firmware' };
        let images;
        if (info.universal) images = lib.separateUniversalHex(firmwareText);
        else images = [{ hex: firmwareText, boardId: BOARD_IDS[info.boards[0]] }];
        if (board) {
            images = images.filter(im => boardOfId(im.boardId) === board);
            if (!images.length) return { ok: false, error: 'board', board, have: info.boards.join(' + ') };
        }
        try {
            const fs = new lib.MicropythonFsHex(images);
            const need = files.reduce((n, f) => n + enc(f.content).length, 0);
            const free = fs.getStorageRemaining();
            for (const f of files) fs.write(f.name, enc(f.content));
            // Один образ (плата відома або прошивка для однієї плати) — звичайний hex, інакше Universal Hex
            const single = images.length === 1;
            const hex = single ? fs.getIntelHex(images[0].boardId) : fs.getUniversalHex();
            return { ok: true, hex, universal: !single, boards: images.map(im => boardOfId(im.boardId)) };
        } catch (e) {
            const msg = (e && e.message) || String(e);
            if (/space|storage|full/i.test(msg)) return { ok: false, error: 'nospace', message: msg };
            return { ok: false, error: 'fs', message: msg };
        }
    }

    // ---------- Вбудована прошивка: Universal Hex (V1: MicroPython 1.9.2, V2: MicroPython 1.18) з assets/firmware/ ----------
    const BUILTIN_FW = 'assets/firmware/microbit-micropython.hex';
    let builtinCache = null;
    async function loadFirmware() {
        if (builtinCache) return builtinCache;
        if (typeof root.fetch !== 'function') return null;
        try {
            const resp = await root.fetch(BUILTIN_FW);
            if (!resp.ok) return null;
            const text = await resp.text();
            const r = inspectHex(text);
            if (!r.ok || !r.micropython) return null;
            builtinCache = { name: 'microbit-micropython.hex', text, boards: r.boards, universal: r.universal };
        } catch { return null; }
        return builtinCache;
    }

    function downloadHex(name, text) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' }));
        a.download = name;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }

    // ---------- Підключення по WebUSB ----------
    const log = s => { if (typeof outf === 'function') outf(s); };
    const tag = () => '[' + (root.boardLogName ? root.boardLogName() : 'micro:bit') + '] ';
    const usbSupported = () => !!(root.navigator && root.navigator.usb);
    let conn = null;
    let status = 'none';   // none | connecting | connected (USB) | drive (диск MICROBIT)
    let driveDir = null;
    let usbFailed = false;
    const listeners = [];
    function setStatus(s) { status = s; listeners.forEach(fn => { try { fn(s); } catch { /* слухач панелі */ } }); }
    async function loadLib() {
        if (!root.MicrobitConnection && typeof root.loadExtensionScript === 'function') await root.loadExtensionScript('js/vendor/microbit-connection/microbit-connection.min.js');
        if (!root.MicrobitFs && typeof root.loadExtensionScript === 'function') await root.loadExtensionScript('js/vendor/microbit-fs/microbit-fs.min.js');
        return root.MicrobitConnection;
    }
    function getConnection(lib) {
        if (conn) return conn;
        conn = lib.createUSBConnection({ deviceSelectionMode: lib.DeviceSelectionMode.AlwaysAsk });
        conn.addEventListener('status', e => {
            if (e.status === lib.ConnectionStatus.Connected) setStatus('connected');
            else if (e.status === lib.ConnectionStatus.Connecting) setStatus('connecting');
            else setStatus('none');
        });
        return conn;
    }
    function errText(e) {
        const code = e && e.code;
        if (code === 'no-device-selected' || code === 'aborted') return null;   // користувач закрив вікно
        const key = { unsupported: 'mb_usb_err_unsupported', 'device-in-use': 'mb_usb_err_busy', 'permission-denied': 'mb_usb_err_permission',
            'connection-error': 'mb_usb_err_connection', 'device-disconnected': 'mb_usb_err_disconnected', timeout: 'mb_usb_err_timeout',
            'not-connected': 'mb_usb_err_disconnected', 'firmware-update-required': 'mb_usb_err_interface' }[code];
        const base = key ? t(key) : tf('mb_usb_err_other', { message: (e && e.message) || String(e) });
        const why = [code, e && e.message, e && e.cause && (e.cause.name + ': ' + (e.cause.message || ''))].filter(Boolean).join(' — ');
        return base + (why ? ' [' + why + ']' : '');
    }
    // «Підключити micro:bit»: вікно вибору пристрою (потрібен жест користувача). Повертає true, якщо підключено.
    async function connect() {
        if (!usbSupported()) { log('\n' + tag() + t('mb_usb_err_unsupported') + '\n'); return false; }
        try {
            const lib = await loadLib();
            if (!lib) throw new Error('microbit-connection');
            await getConnection(lib).connect();
            usbFailed = false;
            log('\n' + tag() + t('mb_usb_connected') + '\n');
            return true;
        } catch (e) {
            const m = errText(e);
            if (m) { usbFailed = true; setStatus(status === 'drive' ? 'drive' : 'none'); }
            log('\n' + tag() + (m || t('mb_up_cancelled')) + (m ? '\n' + tag() + t('mb_usb_try_drive') : '') + '\n');
            return false;
        }
    }
    async function disconnect() {
        try { if (conn && status === 'connected') await conn.disconnect(); } catch { /* вже відключено */ }
        driveDir = null;
        setStatus('none');
    }
    // Запасний режим: Chrome копіює .hex на диск MICROBIT (File System Access API); потрібен дозвіл на папку диска.
    const driveSupported = () => typeof root.showDirectoryPicker === 'function';
    async function connectDrive() {
        if (!driveSupported()) { log('\n' + tag() + t('mb_up_err_nodrive') + '\n'); return false; }
        try {
            const dir = await root.showDirectoryPicker({ mode: 'readwrite' });
            const chk = await checkMicrobitDrive(dir);
            if (!chk.ok) { log('\n' + tag() + t('mb_up_err_' + chk.error) + '\n'); return false; }
            driveDir = { dir, board: chk.board };
            setStatus('drive');
            log('\n' + tag() + t('mb_drive_connected') + '\n');
            return true;
        } catch (e) {
            log('\n' + tag() + (e && e.name === 'AbortError' ? t('mb_up_cancelled') : tf('mb_up_err_write', { message: (e && e.message) || String(e) })) + '\n');
            return false;
        }
    }

    // ---------- Головна дія: «Завантажити код» ----------
    // opts.saveOnly — лише зберегти .hex як файл. Без WebUSB .hex теж зберігається як файл.
    async function uploadCode(opts) {
        opts = opts || {};
        const wantDrive = !opts.saveOnly && status === 'drive' && !!driveDir;
        const wantUsb = !opts.saveOnly && !wantDrive && usbSupported();
        // Вікно вибору пристрою треба відкривати одразу: жест користувача дійсний лише кілька секунд
        if (wantUsb && status !== 'connected' && !(await connect())) return { ok: false, error: 'notconnected' };
        const codeEl = document.getElementById('code');
        const code = codeEl ? codeEl.value || '' : '';
        const libs = root.UPY_LIBRARY_FILES ? await root.UPY_LIBRARY_FILES(code) : [];
        const files = [{ name: 'main.py', content: code }].concat(libs.map(l => ({ name: l.filename, content: l.content })));
        if (!root.MicrobitFs && typeof root.loadExtensionScript === 'function') await root.loadExtensionScript('js/vendor/microbit-fs/microbit-fs.min.js');
        const fw = await loadFirmware();
        if (!fw) { log('\n' + tag() + t('mb_up_err_nofw') + '\n'); return { ok: false, error: 'nofw' }; }
        const names = files.map(f => f.name).join(', ');
        const fail = r => {
            log(tag() + (r.error === 'nospace' ? t('mb_up_err_nospace') : r.error === 'firmware' ? t('mb_up_err_firmware') : tf('mb_up_err_build', { message: r.message || '' })) + '\n');
            return r;
        };
        let built = null, buildErr = null;
        try {
            log('\n' + tag() + tf('mb_up_log_build', { files: names }) + '\n');
            if (wantDrive) {
                const r = buildHex(fw.text, files, driveDir.board);
                if (!r.ok) return r.error === 'board' ? (log(tag() + tf('mb_up_err_board', { board: r.board, have: r.have }) + '\n'), r) : fail(r);
                await writeHex(driveDir.dir, 'uPyth-microbit.hex', new TextEncoder().encode(r.hex).buffer);
                log(tag() + t('mb_up_done') + '\n');
                return { ok: true, hex: r.hex };
            }
            if (!wantUsb) {
                const r = buildHex(fw.text, files, null);
                if (!r.ok) return fail(r);
                const name = 'uPyth-microbit.hex';
                downloadHex(name, r.hex);
                log(tag() + tf('mb_up_downloaded', { name }) + '\n');
                return { ok: true, hex: r.hex };
            }
            const lib = await loadLib();
            let lastPct = -10;
            await getConnection(lib).flash(async boardVersion => {
                const r = buildHex(fw.text, files, boardVersion);
                if (!r.ok) { buildErr = r; throw new Error('build'); }
                built = r;
                log(tag() + tf('mb_usb_flashing', { board: boardVersion }) + '\n');
                return r.hex;
            }, {
                partial: false,
                progress: (stage, pct) => {
                    const p = typeof stage === 'number' ? stage : pct;
                    if (typeof p === 'number' && p * 100 >= lastPct + 20) { lastPct = Math.floor(p * 100); log(tag() + lastPct + '%\n'); }
                },
            });
            log(tag() + t('mb_usb_done') + '\n');
            return { ok: true, hex: built && built.hex };
        } catch (e) {
            if (buildErr) return fail(buildErr);
            const m = errText(e);
            log(tag() + (m || t('mb_up_cancelled')) + '\n');
            return { ok: false, error: (e && e.code) || 'flash', message: e && e.message };
        }
    }

    root.MicrobitHex = {
        uploadCode, connect, connectDrive, disconnect, buildHex, inspectHex, boardOfId, loadFirmware, usbSupported, driveSupported, checkMicrobitDrive, writeHex,
        getStatus: () => status, usbFailed: () => usbFailed, onStatus: fn => { listeners.push(fn); },
    };
})(window);
