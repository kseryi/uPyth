/* global t */
// js/extensions/microbit-panel.js — панель плати BBC micro:bit: «Підключити micro:bit» і «Завантажити код».
// micro:bit не приймає окремий .py, тому програма (і потрібні бібліотеки) вкладається в образ MicroPython
// і прошивається в плату по WebUSB одним образом (js/extensions/microbit-hex.js). Файлів на платі,
// послідовного порту й вибору прошивки тут немає: прошивка MicroPython вбудована в середовище.
(function (root) {
    function render(container, cfg, force) {
        const mounted = container.querySelector('.pico-panel');
        if (!force && mounted && mounted.dataset.board === cfg.id) return;
        container.innerHTML = `
        <div class="pico-panel" data-board="${cfg.id}">
            <div class="pico-board"><img class="board-img" src="${cfg.img}" alt="${cfg.name}" title="${t('pinout_open')}"></div>
            <div class="pico-toolbar">
                <button id="mbConnectBtn"></button>
                <button id="mbDriveBtn" title="${t('mb_drive_title')}"></button>
                <button id="mbUploadBtn" title="${t('mb_up_title')}">⬆ ${t('mb_up_btn')}</button>
                <button id="mbSaveBtn" title="${t('mb_up_save_title')}">💾 ${t('mb_up_save')}</button>
            </div>
            <div class="pico-status" id="mbStatus"></div>
            <div class="pico-hint">${t('mb_up_hint')}</div>
        </div>`;
        const H = () => root.MicrobitHex;
        const conn = container.querySelector('#mbConnectBtn');
        const drv = container.querySelector('#mbDriveBtn');
        const up = container.querySelector('#mbUploadBtn');
        const save = container.querySelector('#mbSaveBtn');
        const status = container.querySelector('#mbStatus');
        const supported = !!(H() && H().usbSupported());
        const paint = () => {
            const s = H() ? H().getStatus() : 'none';
            conn.textContent = s === 'connected' ? '⏏ ' + t('mb_usb_disconnect') : s === 'connecting' ? '… ' + t('mb_usb_connecting') : '🔌 ' + t('mb_usb_connect');
            conn.title = supported ? t('mb_usb_connect_title') : t('mb_usb_err_unsupported');
            conn.disabled = !supported || s === 'connecting';
            // Запасний режим (диск MICROBIT) — коли USB не вдався, не підтримується або диск уже підключено
            const showDrive = !!H() && H().driveSupported() && (!supported || H().usbFailed() || s === 'drive');
            drv.hidden = !showDrive;
            drv.textContent = '📁 ' + t(s === 'drive' ? 'mb_drive_off' : 'mb_drive_on');
            status.textContent = s === 'drive' ? t('mb_drive_status_on') : !supported ? t('mb_usb_status_nousb') : s === 'connected' ? t('mb_usb_status_on') : t('mb_usb_status_off');
            status.classList.toggle('connected', s === 'connected');
        };
        if (H()) H().onStatus(paint);
        conn.addEventListener('click', async () => {
            if (!H()) return;
            if (H().getStatus() === 'connected') await H().disconnect(); else await H().connect();
            paint();
        });
        drv.addEventListener('click', async () => {
            if (!H()) return;
            if (H().getStatus() === 'drive') await H().disconnect(); else await H().connectDrive();
            paint();
        });
        const run = (btn, opts) => async () => {
            if (!H()) return;
            btn.disabled = true;
            try { await H().uploadCode(opts); } finally { btn.disabled = false; paint(); }
        };
        up.addEventListener('click', run(up, {}));
        save.addEventListener('click', run(save, { saveOnly: true }));
        paint();
    }
    root.MicrobitPanel = { render };
})(window);
