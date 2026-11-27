/* global outf, t, tf */
// js/extensions/pico-serial.js — протокол REPL MicroPython через Web Serial (клас PicoSerial).
// Без залежностей від замикання pico.js. Завантажується ДО pico.js (див. index.htm).
    class PicoSerial {
        constructor() { this.port = null; this.reader = null; this.writer = null; this.buf = ''; this.connected = false; this.onDisconnect = null; }

        async connect() {
            if (!('serial' in navigator)) throw new Error(t('err_pico_no_serial'));
            this.port = await navigator.serial.requestPort();
            await this.port.open({ baudRate: 115200 });
            // БАГФІКС: на деяких системах (особливо Linux) USB-CDC пристрій
            // не починає передавати дані, доки не виставлено сигнали
            // DTR/RTS — саме це часто спричиняє "порт відкрився, але плата
            // мовчить" (тайм-аут на першій же команді). Ігноруємо помилку,
            // якщо конкретний драйвер/пристрій не підтримує setSignals.
            try { await this.port.setSignals({ dataTerminalReady: true, requestToSend: true }); } catch (e) { /* не критично */ }
            this.writer = this.port.writable.getWriter();
            this.reader = this.port.readable.getReader();
            this.connected = true;
            this._readLoop();
        }
        async _readLoop() {
            const decoder = new TextDecoder();
            try {
                while (this.connected) {
                    const { value, done } = await this.reader.read();
                    if (done) break;
                    if (value) this.buf += decoder.decode(value, { stream: true });
                }
            } catch (e) { /* порт закрито — очікувано при disconnect() */ }
            // Цикл читання завершився сам (напр. плату фізично від'єднали) —
            // а не через наш власний disconnect(): повідомляємо UI, щоб
            // кнопка/статус не "зависали" у стані "підключено".
            if (this.connected) {
                this.connected = false;
                if (typeof this.onDisconnect === 'function') this.onDisconnect();
            }
        }
        async _write(str) { await this.writer.write(new TextEncoder().encode(str)); }
        async _waitFor(marker, timeoutMs) {
            const start = Date.now();
            timeoutMs = timeoutMs || 8000;
            while (true) {
                if (!this.connected) throw new Error(t('err_pico_lost_wait'));
                const idx = this.buf.indexOf(marker);
                if (idx !== -1) {
                    const before = this.buf.slice(0, idx);
                    this.buf = this.buf.slice(idx + marker.length);
                    return before;
                }
                if (Date.now() - start > timeoutMs) {
                    throw new Error(t('err_pico_timeout'));
                }
                await new Promise(r => setTimeout(r, 30));
            }
        }
        async _enterRawOnce() {
            this.buf = '';
            await this._write('\r\x03\x03'); // Ctrl-C x2 — перервати програму, що вже виконується
            await new Promise(r => setTimeout(r, 150));
            this.buf = '';
            await this._write('\r\x01'); // Ctrl-A — увійти в raw REPL
            await this._waitFor('raw REPL; CTRL-B to exit\r\n>', 4000);
        }
        async _enterRaw() {
            // БАГФІКС: перша спроба одразу після відкриття порту іноді не
            // встигає (плата ще "прокидається" після DTR/RTS чи щойно
            // втратила попередній Ctrl-C) — одна тиха повторна спроба
            // усуває більшість таких транзиторних тайм-аутів.
            try {
                await this._enterRawOnce();
            } catch (e) {
                await this._enterRawOnce();
            }
        }
        async _exitRaw() {
            await this._write('\x02'); // Ctrl-B — вийти з raw REPL
            await new Promise(r => setTimeout(r, 100));
        }
        async _execRaw(code) {
            await this._write(code);
            await this._write('\x04'); // Ctrl-D — виконати
            await this._waitFor('OK');
            const out = await this._waitFor('\x04');
            const err = await this._waitFor('\x04');
            if (err && err.trim()) throw new Error(err.trim());
            return out;
        }
        async run(code) {
            await this._enterRaw();
            try { return await this._execRaw(code); }
            finally { await this._exitRaw(); }
        }
        // Виконує код і ВІДРАЗУ передає onChunk(text, phase) щоразу, коли у
        // буфері з'являються нові байти — а не лише один раз наприкінці.
        // Web Serial і так отримує дані в реальному часі (readLoop() вище
        // накопичує їх у this.buf постійно) — раніше просто нічого не
        // "виглядало" назовні, поки не прийде фінальний маркер \x04.
        // Завершується або природно (другий \x04 — плата сама закінчила),
        // або коли interrupt() надішле Ctrl-C і плата видасть
        // KeyboardInterrupt-трасування, яке так само закінчується \x04\x04.
        async runStreaming(code, onChunk) {
            if (this.busy) throw new Error(t('err_pico_busy'));
            this.busy = true;
            try {
                await this._enterRaw();
                await this._write(code);
                await this._write('\x04');
                await this._waitFor('OK', 4000);
                let phase = 'stdout';
                const start = Date.now();
                while (true) {
                    if (!this.connected) throw new Error(t('err_pico_lost'));
                    const idx = this.buf.indexOf('\x04');
                    if (idx === -1) {
                        if (this.buf) { onChunk(this.buf, phase); this.buf = ''; }
                        if (Date.now() - start > 120000) throw new Error(t('err_pico_no_finish'));
                        await new Promise(r => setTimeout(r, 120));
                        continue;
                    }
                    const before = this.buf.slice(0, idx);
                    this.buf = this.buf.slice(idx + 1);
                    if (before) onChunk(before, phase);
                    if (phase === 'stdout') { phase = 'stderr'; continue; }
                    break; // другий \x04 — виконання дійсно завершилось
                }
            } finally {
                this.busy = false;
                await this._exitRaw();
            }
        }
        async detectFirmware() {
            // Діагностика: raw REPL підтримують і MicroPython, і
            // CircuitPython — сама наявність зв'язку ще не гарантує, що
            // блоки з категорії "Raspberry Pi Pico" (написані під
            // MicroPython, модуль machine) взагалі запрацюють. Найчастіша
            // причина помилки "OSError: Read-only filesystem" при спробі
            // записати файл — саме CircuitPython (там файлова система за
            // замовчуванням доступна для запису лише з боку USB-диска
            // CIRCUITPY, а не з коду через REPL).
            try {
                const out = await this.run("import sys\nprint(sys.implementation.name)\n");
                return out.trim();
            } catch (e) { return null; }
        }
        async listFiles() {
            const out = await this.run("import os\nprint(os.listdir())\n");
            const m = out.match(/\[([\s\S]*)\]/);
            if (!m) return [];
            return m[1].split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
        }
        // Читає файл з плати (для відкриття в редакторі). Повертає текст файлу.
        async readFile(filename) {
            return this.run(`print(open(${JSON.stringify(filename)}).read(), end='')\n`);
        }
        async writeFile(filename, content) {
            const CHUNK = 200;
            let code = '';
            // Бібліотеки на кшталт umqtt.simple лежать у підпапці
            // ("umqtt/simple.py") — MicroPython не створює проміжні теки
            // сам, тому створюємо її заздалегідь (ігноруючи помилку, якщо
            // вже існує).
            if (filename.indexOf('/') !== -1) {
                const dir = filename.slice(0, filename.lastIndexOf('/'));
                code += `import os\ntry:\n    os.mkdir(${JSON.stringify(dir)})\nexcept OSError:\n    pass\n`;
            }
            code += `f = open(${JSON.stringify(filename)}, 'w')\n`;
            for (let i = 0; i < content.length; i += CHUNK) {
                code += `f.write(${JSON.stringify(content.slice(i, i + CHUNK))})\n`;
            }
            code += `f.close()\n`;
            await this.run(code);
        }
        // Перевіряє наявність файлу за ПОВНИМ шляхом (на відміну від
        // listFiles(), яка бачить лише корінь) — потрібно для бібліотек у
        // підпапках (umqtt/simple.py) і для того, щоб НЕ перезаписувати
        // файл, якщо він уже є на платі (вимога: не копіювати повторно).
        async fileExists(path) {
            try {
                const out = await this.run(
                    `import os\ntry:\n    os.stat(${JSON.stringify(path)})\n    print(1)\nexcept OSError:\n    print(0)\n`
                );
                return out.trim().endsWith('1');
            } catch (e) { return false; }
        }
        async deleteFile(filename) {
            await this.run(`import os\nos.remove(${JSON.stringify(filename)})\n`);
        }
        // Перериває те, що зараз виконується на платі (напр. безкінечний
        // цикл миготіння) — Ctrl-C коректно обробляється навіть ПІД ЧАС
        // виконання коду (на відміну від інших керуючих символів, які
        // просто чекають у черзі, поки плата не звільниться). Безпечно
        // викликати як при простої платі, так і ПІД ЧАС активного
        // runStreaming() — інтерпретатор сам згенерує KeyboardInterrupt,
        // і runStreaming() природно завершиться, побачивши фінальні маркери.
        async interrupt() {
            await this._write('\x03\x03');
            await new Promise(r => setTimeout(r, 200));
        }
        async disconnect() {
            this.connected = false;
            try { if (this.reader) { await this.reader.cancel(); this.reader.releaseLock(); } } catch (e) { /* ignore */ }
            try { if (this.writer) { this.writer.releaseLock(); } } catch (e) { /* ignore */ }
            try { if (this.port) await this.port.close(); } catch (e) { /* ignore */ }
            this.port = null;
        }
    }

        function explainError(e) {
            const msg = e && e.message ? e.message : String(e);
            if (/Read-only filesystem/i.test(msg)) {
                return msg + t('pico_err_circuitpython');
            }
            if (/Тайм-аут/.test(msg)) {
                return msg + t('pico_err_infinite');
            }
            return msg;
        }

window.PicoSerialLib = { PicoSerial, explainError };
