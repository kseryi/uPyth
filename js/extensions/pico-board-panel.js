// Позначка плати в журналі консолі: та сама логіка вибору плати, що в pico.js (activeBoard)
function boardLogName() {
    const en = window.UPY_EXTENSIONS_ENABLED || {};
    if (en.microbit) return 'micro:bit';
    if (en.esp01) return 'ESP-01';
    if (en.esp8266) return 'ESP8266';
    if (en.esp32) return 'ESP32';
    return window.PICO_VARIANT && window.PICO_VARIANT.variant === 'picow' ? 'Pico W' : 'Pico';
}
// Переклад із підстановкою {board} — назви активної плати (замість жорсткого «Pico» у локалях)
window.tfb = function tfb(key, vars) { return tf(key, Object.assign({ board: boardLogName() }, vars)); };
/* global t, tf, tfb, outf, applyCodeToBlocks, UpyHooks */
// js/extensions/pico-board-panel.js — панель плати Raspberry Pi Pico / ESP32 (з'єднання, файли, код).
// Залежності передаються явно (deps). Завантажується ДО pico.js (index.htm).
(function (root) {
    function render(container, cfg, force, deps) {
        const { PICO_BOARD, picoSerial, syncLibrariesToDevice } = deps;
        cfg = cfg || PICO_BOARD;
        // Контейнер спільний для панелей Pico і ESP32: вважаємо змонтованою лише панель ЦІЄЇ плати
        // micro:bit: власна проста панель (одна кнопка «Завантажити код»), без файлів і Web Serial
        if (cfg.id === 'microbit' && root.MicrobitPanel) return root.MicrobitPanel.render(container, cfg, force);
        const mounted = container.querySelector('.pico-panel');
        if (!force && mounted && mounted.dataset.board === cfg.id) return;

        container.innerHTML = `
        <div class="pico-panel" data-board="${cfg.id}">
            <div class="pico-board"><img class="board-img" src="${cfg.img}" alt="${cfg.name}" title="${t('pinout_open')}"></div>
            <div class="pico-toolbar">
                <button id="picoBoardToggle" class="pico-board-toggle" title="${t('pico_board_toggle_title')}">🖼 ${t('pico_board_toggle')}</button>
                <button id="picoConnectBtn">🔌 ${t('pico_connect')}</button>
                ${cfg.flash ? (cfg.id === 'pico'
                    ? `<button id="picoUf2Btn">⚡ ${t('pico_uf2_btn')}</button>`
                    : `<button id="picoFlashBtn">⚡ ${t('esp32_flash_btn')}</button>`) : ''}
                <span id="picoStatus" class="pico-status">${t('pico_status_disconnected')}</span>
                <span class="pico-hint pico-hint--push-right">${t('pico_libraries_hint')}</span>
            </div>
            <div class="pico-toolbar">
                <input type="text" id="picoFilename" value="main.py" title="${t('pico_filename_title')}" />
                <button id="picoUploadBtn">⬆ ${t('pico_upload')}</button>
                <button id="picoRefreshBtn">🔄 ${t('pico_refresh')}</button>
                <button id="picoInterruptBtn" title="${t('pico_interrupt_title')}">⏹ ${t('pico_interrupt')}</button>
            </div>
            <div class="pico-hint">${t('pico_run_hint')}</div>
            <div class="pico-files" id="picoFiles"><div class="pico-hint">${t('pico_connect_first_hint')}</div></div>
            <div class="pico-hint">${t('pico_protocol_hint')}</div>
        </div>`;

        // Фото плати: ховається/показується, вибір запам'ятовується
        const boardEl = container.querySelector('.pico-board');
        const boardToggle = container.querySelector('#picoBoardToggle');
        const BOARD_KEY = 'upy_' + cfg.id + '_board_hidden';
        let boardHidden = false;
        try { boardHidden = localStorage.getItem(BOARD_KEY) === '1'; } catch (_) { /* ignore */ }
        const applyBoard = () => {
            boardEl.classList.toggle('pico-board--hidden', boardHidden);
            boardToggle.classList.toggle('is-active', !boardHidden);
        };
        boardToggle.addEventListener('click', () => {
            boardHidden = !boardHidden;
            try { localStorage.setItem(BOARD_KEY, boardHidden ? '1' : '0'); } catch (_) { /* ignore */ }
            applyBoard();
        });
        applyBoard();

        const statusEl = container.querySelector('#picoStatus');
        const filesEl = container.querySelector('#picoFiles');
        const connectBtn = container.querySelector('#picoConnectBtn');
        const uf2Btn = container.querySelector('#picoUf2Btn');
        // Chrome/Edge: запис .uf2 на диск RPI-RP2; інші браузери (без showDirectoryPicker) — інструкція в журналі
        if (uf2Btn) uf2Btn.addEventListener('click', () => {
            if (window.PicoUf2 && typeof window.showDirectoryPicker === 'function') window.PicoUf2.open();
            else showUf2Instructions();
        });
        const uploadBtn = container.querySelector('#picoUploadBtn');
        const refreshBtn = container.querySelector('#picoRefreshBtn');
        const interruptBtn = container.querySelector('#picoInterruptBtn');
        const filenameInput = container.querySelector('#picoFilename');

        function setStatusConnected(connected) {
            statusEl.textContent = connected ? '🟢 ' + t('pico_status_connected') : t('pico_status_disconnected');
            statusEl.className = 'pico-status' + (connected ? ' connected' : '');
            connectBtn.textContent = connected ? '🔌 ' + t('pico_disconnect') : '🔌 ' + t('pico_connect');
        }
        // Якщо плату фізично від'єднали (USB-кабель, живлення) — не даємо
        // UI "зависнути" в стані "підключено": статус і кнопка одразу
        // повертаються до "не підключено".
        picoSerial.onDisconnect = () => {
            setStatusConnected(false);
            filesEl.innerHTML = '<div class="pico-hint">' + t('pico_disconnected_hint') + '</div>';
            outf(tfb('pico_log_disconnected'));
        };

        // Стан береться з picoSerial, а не з DOM: після перемальовування (зміна мови)
        // статус, кнопка і список файлів відповідають поточному підключенню.
        setStatusConnected(picoSerial.connected);
        if (picoSerial.connected) refreshFileList();
        // Зміна мови перемальовує панель (ключ — за id плати, без дублів)
        window.registerI18nRefresh('pico-panel-' + cfg.id, () => {
            const root = container.querySelector('.pico-panel');
            if (!root || root.dataset.board !== cfg.id) return;   // панель іншої плати в цьому контейнері
            render(container, cfg, true, deps);
        });

        // Відкриває .py файл з плати в редакторі коду і розбирає його в блоки.
        async function openFileFromBoard(name) {
            if (!picoSerial.connected) return;
            // Сторінка (index.htm) відкривається в редакторі HTML для перегляду і ручного редагування
            if (/\.html?$/i.test(name)) {
                try {
                    const page = await picoSerial.readFile(name);
                    UpyHooks.call('openPage', name, page);
                } catch (e) {
                    outf('\n' + tfb('err_pico_prefix') + ' ' + explainError(e));
                }
                return;
            }
            if (!/\.py$/i.test(name)) { outf('\n[' + boardLogName() + '] ' + t('pico_open_only_py')); return; }
            const codeEl = document.getElementById('code');
            if (codeEl && codeEl.value.trim() && !confirm(t('pico_open_confirm'))) return;
            try {
                outf(tfb('pico_log_opening', { name: name }));
                const text = await picoSerial.readFile(name);
                codeEl.value = text;
                applyCodeToBlocks(text);
                outf('[' + boardLogName() + '] ' + name + t('pico_opened_suffix'));
            } catch (e) {
                outf('\n' + tfb('err_pico_prefix') + ' ' + explainError(e));
            }
        }

        async function refreshFileList() {
            if (!picoSerial.connected) return;
            filesEl.innerHTML = '<div class="pico-hint">' + t('pico_reading_files') + '</div>';
            try {
                const files = await picoSerial.listFiles();
                if (!files.length) { filesEl.innerHTML = '<div class="pico-hint">' + t('pico_no_files') + '</div>'; return; }
                filesEl.innerHTML = '';
                files.forEach(name => {
                    const row = document.createElement('div');
                    row.className = 'pico-file-row';
                    const label = document.createElement('span');
                    label.textContent = '📄 ' + name;
                    label.style.cursor = 'pointer';
                    label.title = t('pico_open_hint');
                    // Подвійний клік по імені: відкрити файл з плати в редакторі і розібрати в блоки
                    label.addEventListener('dblclick', () => openFileFromBoard(name));
                    const btns = document.createElement('span');

                    const runBtn = document.createElement('button');
                    runBtn.textContent = '▶ Run';
                    runBtn.title = t('pico_run_help');
                    runBtn.addEventListener('click', async () => {
                        outf(`${tfb('pico_log_run_start', { name: name })}`);
                        const code = `exec(open(${JSON.stringify(name)}).read(), {'__name__':'__main__'})\n`;
                        try {
                            let stderrStarted = false;
                            await picoSerial.runStreaming(code, (chunk, phase) => {
                                if (phase === 'stderr' && !stderrStarted && chunk.trim()) {
                                    outf('\n[stderr] ');
                                    stderrStarted = true;
                                }
                                outf(chunk);
                            });
                            outf(`${tfb('pico_log_run_done', { name: name })}`);
                        } catch (e) {
                            outf('\n[' + boardLogName() + '] ' + explainError(e));
                        }
                    });

                    const delBtn = document.createElement('button');
                    delBtn.textContent = '🗑';
                    delBtn.title = t('pico_delete_file');
                    delBtn.addEventListener('click', async () => {
                        if (!confirm(`${tf('pico_confirm_delete', { name: name })}`)) return;
                        try { await picoSerial.deleteFile(name); await refreshFileList(); }
                        catch (e) { outf('\n' + tfb('err_pico_prefix') + ' ' + explainError(e)); }
                    });

                    btns.appendChild(runBtn);
                    btns.appendChild(delBtn);
                    row.appendChild(label);
                    row.appendChild(btns);
                    filesEl.appendChild(row);
                });
            } catch (e) {
                filesEl.innerHTML = `<div class="pico-hint">${tf('pico_error_hint', { message: e.message })}</div>`;
            }
        }

        function explainError(e) {
            return window.PicoSerialLib.explainError(e);
        }

        interruptBtn.addEventListener('click', async () => {
            if (!picoSerial.connected) { outf(tfb('pico_log_connect_first')); return; }
            interruptBtn.disabled = true;
            try { await picoSerial.interrupt(); outf(tfb('pico_log_interrupted')); }
            catch (e) { outf('\n' + tfb('err_pico_prefix') + ' ' + explainError(e)); }
            finally { interruptBtn.disabled = false; }
        });

        connectBtn.addEventListener('click', async () => {
            connectBtn.disabled = true;
            try {
                if (picoSerial.connected) {
                    await picoSerial.disconnect();
                    setStatusConnected(false);
                    filesEl.innerHTML = '<div class="pico-hint">' + t('pico_connect_for_files') + '</div>';
                } else {
                    await picoSerial.connect();
                    setStatusConnected(true);
                    // Одразу перевіряємо прошивку — щоб попередити про
                    // CircuitPython ДО того, як користувач наштовхнеться
                    // на незрозумілий "Read-only filesystem" при завантаженні.
                    const firmware = await picoSerial.detectFirmware();
                    if (firmware && firmware !== 'micropython') {
                        statusEl.textContent = `${tf('pico_status_wrong_fw', { firmware: firmware })}`;
                        outf(`${tfb('pico_log_wrong_fw', { firmware: firmware })}`);
                    } else if (firmware === 'micropython') {
                        statusEl.textContent = t('pico_status_ok');
                    }
                    // Варіант плати (Pico або Pico W) — з os.uname(); Wi-Fi є лише у Pico W
                    const machine = await picoSerial.run("import os\nprint(os.uname().machine)\n").catch(() => '');
                    window.PICO_VARIANT = window.PicoVariant.fromMachine(machine);
                    const shownName = window.PICO_VARIANT.variant === 'unknown' ? (String(machine).trim() || boardLogName()) : window.PICO_VARIANT.name;
                    outf('\n[' + boardLogName() + '] ' + t('pico_variant_detected') + ': ' + shownName + '\n');
                    await refreshFileList();
                }
            } catch (e) {
                outf('\n' + tfb('err_pico_prefix') + ' ' + explainError(e));
                setStatusConnected(false);
            } finally {
                connectBtn.disabled = false;
            }
        });

        uploadBtn.addEventListener('click', async () => {
            if (!picoSerial.connected) { outf(tfb('pico_log_connect_first')); return; }
            const filename = (filenameInput.value || 'main.py').trim();
            const code = document.getElementById('code').value || '';
            uploadBtn.disabled = true;
            // "Захист від дурня": поки триває передача файлів на плату,
            // редактор (і блоковий, і текстовий) заблоковано — щоб
            // користувач не вносив зміни в код, який саме зараз читається
            // й відправляється по частинах.
            if (typeof window.setEditorLocked === 'function') window.setEditorLocked(true);
            try {
                await syncLibrariesToDevice();
                // Додаткові файли (сторінка index.htm з редактора HTML) записуються раніше за програму
                const extras = (await UpyHooks.call('extraUploads')) || [];
                for (const f of extras) {
                    outf(`${tfb('pico_log_upload', { filename: f.name })}`);
                    await picoSerial.writeFile(f.name, f.content);
                }
                outf(`${tfb('pico_log_upload', { filename: filename })}`);
                await picoSerial.writeFile(filename, code);
                outf(t('pico_done_sp'));
                await refreshFileList();
            } catch (e) {
                outf('\n' + tfb('err_pico_prefix') + ' ' + explainError(e));
            } finally {
                uploadBtn.disabled = false;
                if (typeof window.setEditorLocked === 'function') window.setEditorLocked(false);
            }
        });

        refreshBtn.addEventListener('click', refreshFileList);
    }
    root.PicoPanelLib = { render };
})(window);

// Pico: прошивка UF2 — покрокова інструкція в журналі (браузер не записує на диск RPI-RP2)
function showUf2Instructions() {
    outf('\n' + t('pico_uf2_title') + '\n' +
        [1, 2, 3, 4].map(n => n + '. ' + t('pico_uf2_step' + n)).join('\n') + '\n' + t('pico_uf2_link') + '\n');
}

