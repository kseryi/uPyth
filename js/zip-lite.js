/* zip-lite.js — мінімальний читач і записувач ZIP без залежностей (тільки метод STORE, без стиснення).
 * Призначення: архів одного уроку (lesson.xml + theory/*.md + manifest.json).
 * Безпека: шляхи з '..', абсолютні шляхи і обратні слеші відхиляються; обмежені розміри. */
(function (root) {
    const MAX_ENTRIES = 64;
    const MAX_ENTRY_BYTES = 6 * 1024 * 1024;      // 6 МБ на файл (MD з картинкою 2 МБ у base64 ≈ 2,7 МБ)
    const MAX_TOTAL_BYTES = 16 * 1024 * 1024;     // 16 МБ на архів

    const CRC_TABLE = (() => {
        const t = new Uint32Array(256);
        for (let n = 0; n < 256; n++) {
            let c = n;
            for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            t[n] = c >>> 0;
        }
        return t;
    })();

    function crc32(bytes) {
        let c = 0xFFFFFFFF;
        for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
        return (c ^ 0xFFFFFFFF) >>> 0;
    }

    // Безпечна назва файлу в архіві: відносний шлях без '..', без '\\', без початкового '/'
    function safeName(name) {
        if (typeof name !== 'string' || name.length === 0 || name.length > 200) return null;
        if (name.includes('\\') || name.startsWith('/') || /^[A-Za-z]:/.test(name)) return null;
        const parts = name.split('/');
        if (parts.some(p => p === '..' || p === '.' || p === '')) return null;
        return name;
    }

    // Запис: files = [{name, data: Uint8Array}] → Uint8Array (ZIP з методом STORE)
    function build(files) {
        if (!Array.isArray(files) || files.length === 0 || files.length > MAX_ENTRIES) throw new Error('zip: invalid file count');
        const enc = new TextEncoder();
        const locals = [];
        const centrals = [];
        let offset = 0;
        let total = 0;
        for (const f of files) {
            const name = safeName(f.name);
            if (!name) throw new Error('zip: unsafe name ' + f.name);
            const data = f.data instanceof Uint8Array ? f.data : enc.encode(String(f.data));
            if (data.length > MAX_ENTRY_BYTES) throw new Error('zip: file too large ' + name);
            total += data.length;
            if (total > MAX_TOTAL_BYTES) throw new Error('zip: archive too large');
            const nameBytes = enc.encode(name);
            const crc = crc32(data);
            const local = new Uint8Array(30 + nameBytes.length + data.length);
            const lv = new DataView(local.buffer);
            lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true);
            lv.setUint16(8, 0, true); lv.setUint16(10, 0, true); lv.setUint16(12, 0x21, true);
            lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true);
            lv.setUint16(26, nameBytes.length, true); lv.setUint16(28, 0, true);
            local.set(nameBytes, 30); local.set(data, 30 + nameBytes.length);
            locals.push(local);
            const central = new Uint8Array(46 + nameBytes.length);
            const cv = new DataView(central.buffer);
            cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
            cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true); cv.setUint16(12, 0, true); cv.setUint16(14, 0x21, true);
            cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
            cv.setUint16(28, nameBytes.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
            cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true);
            central.set(nameBytes, 46);
            centrals.push(central);
            offset += local.length;
        }
        const centralSize = centrals.reduce((s, c) => s + c.length, 0);
        const end = new Uint8Array(22);
        const ev = new DataView(end.buffer);
        ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
        ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true);
        const out = new Uint8Array(offset + centralSize + 22);
        let p = 0;
        for (const l of locals) { out.set(l, p); p += l.length; }
        for (const c of centrals) { out.set(c, p); p += c.length; }
        out.set(end, p);
        return out;
    }

    // Читання: bytes (Uint8Array) → [{name, data: Uint8Array}]; відхиляє небезпечні або пошкоджені архіви
    function read(bytes) {
        if (!(bytes instanceof Uint8Array) || bytes.length > MAX_TOTAL_BYTES + 1024) throw new Error('zip: archive too large or wrong type');
        const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const dec = new TextDecoder('utf-8', { fatal: true });
        // знаходимо кінець центрального каталогу (EOCD)
        let eocd = -1;
        for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
            if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
        }
        if (eocd < 0) throw new Error('zip: end of central directory not found');
        const count = dv.getUint16(eocd + 10, true);
        const cdSize = dv.getUint32(eocd + 12, true);
        const cdOff = dv.getUint32(eocd + 16, true);
        if (count > MAX_ENTRIES) throw new Error('zip: too many files');
        if (cdOff + cdSize > bytes.length) throw new Error('zip: corrupted directory');
        const out = [];
        let p = cdOff;
        let total = 0;
        for (let i = 0; i < count; i++) {
            if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('zip: corrupted directory entry');
            const method = dv.getUint16(p + 10, true);
            if (method !== 0) throw new Error('zip: only STORE (no compression) is supported');
            const crc = dv.getUint32(p + 16, true);
            const size = dv.getUint32(p + 24, true);
            const nlen = dv.getUint16(p + 28, true);
            const xlen = dv.getUint16(p + 30, true);
            const clen = dv.getUint16(p + 32, true);
            const lho = dv.getUint32(p + 42, true);
            const name = dec.decode(bytes.subarray(p + 46, p + 46 + nlen));
            p += 46 + nlen + xlen + clen;
            const safe = safeName(name);
            if (!safe) throw new Error('zip: unsafe name in archive: ' + name);
            if (size > MAX_ENTRY_BYTES) throw new Error('zip: file too large: ' + name);
            total += size;
            if (total > MAX_TOTAL_BYTES) throw new Error('zip: archive too large');
            if (dv.getUint32(lho, true) !== 0x04034b50) throw new Error('zip: corrupted local header');
            const dataStart = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
            if (dataStart + size > bytes.length) throw new Error('zip: file exceeds archive bounds: ' + name);
            const data = bytes.slice(dataStart, dataStart + size);
            if (crc32(data) !== crc) throw new Error('zip: bad CRC: ' + name);
            out.push({ name: safe, data });
        }
        return out;
    }

    const api = { build, read, crc32, safeName, LIMITS: { MAX_ENTRIES, MAX_ENTRY_BYTES, MAX_TOTAL_BYTES } };
    root.ZipLite = api;
})(typeof window !== 'undefined' ? window : globalThis);
