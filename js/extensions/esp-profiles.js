/* esp-profiles.js — профілі плат родини ESP8266: адреса прошивки, дозволені піни, позначка в журналі.
 * ESP8266 (NodeMCU, D1 mini): 4 МБ, повний образ з адреси 0x0. GPIO 6–11 зайняті флешем — не використовуємо.
 * ESP-01: 1 МБ, лише GPIO0 і GPIO2 доступні для користувача (GPIO1/GPIO3 — UART, GPIO1 — TX). */
(function (root) {
    const PROFILES = {
        esp8266: {
            id: 'esp8266', tag: 'ESP8266', name: 'ESP8266 (NodeMCU)', img: 'assets/boards/esp8266.svg', flashOffset: '0x0', flashMB: 4, adc: true,
            // Як у Thonny: режим dout (сумісний з більшістю клонів NodeMCU), стирання flash перед записом і розмір flash.
            // Розмір задано явно: автовизначення esptool-js на ESP8266 помиляється (Flash ID читається неправильно), хоча esptool.py знаходить 4 МБ.
            flashMode: 'dout', eraseAll: true, flashSize: '4MB',
            pins: [0, 1, 2, 3, 4, 5, 12, 13, 14, 15, 16],
        },
        esp01: {
            id: 'esp01', tag: 'ESP-01', name: 'ESP-01', img: 'assets/boards/esp01s.svg', flashOffset: '0x0', flashMB: 1,
            flashMode: 'dout', eraseAll: true, flashSize: '1MB',
            pins: [0, 2],
            // Два піни (GPIO0, GPIO2) — піни початкового завантаження (strapping): I2C-підтяжки конфліктують із запуском
            // Дозволено DHT, DS18B20 і webserver (без пінів): модуль підключається до датчика DHT або DS18B20
            // + webserver: Wi-Fi і веб-сервер не займають жодного піна (датчик-вузол, що шле дані на ESP32)
            allowedLibraries: ['dht', 'ds18b20', 'webserver'],
        },
    };
    function validPin(profile, pin) {
        return !!profile && Number.isInteger(pin) && profile.pins.indexOf(pin) !== -1;
    }
    function libraryAllowed(profile, libId) {
        if (profile && profile.allowedLibraries) return profile.allowedLibraries.indexOf(libId) !== -1;
        return true;
    }

    // Набір блоків для профілю: піни — лише з дозволених профілю; ADC — лише там, де він є (ESP8266 A0)
    function defineBlocks(ctx, profile, colour) {
        const pre = profile.id + '_';
        const pinOpts = profile.pins.map(n => [String(n), String(n)]);
        const PY = ctx.PY, valueToCode = ctx.valueToCode;
        const blocks = [
            { type: pre + 'pin_setup', message0: t('blk_esp_pin_setup'), colour,
              args0: [{ type: 'field_input', name: 'VAR', text: 'led' },
                      { type: 'field_dropdown', name: 'PIN', options: pinOpts },
                      { type: 'field_dropdown', name: 'MODE', options: [['OUT', 'OUT'], ['IN', 'IN']] },
                      { type: 'field_dropdown', name: 'PULL', options: [[t('blkopt_pull_none'), 'NONE'], [t('blkopt_pull_up'), 'PULL_UP'], [t('blkopt_pull_down'), 'PULL_DOWN']] }],
              previousStatement: null, nextStatement: null, tooltip: 'machine.Pin(pin, mode, pull)' },
            { type: pre + 'pin_value_set', message0: '%1 .value( %2 )', colour,
              args0: [{ type: 'field_input', name: 'VAR', text: 'led' },
                      { type: 'field_dropdown', name: 'VALUE', options: [['1', '1'], ['0', '0']] }],
              previousStatement: null, nextStatement: null, tooltip: 'pin.value(1 or 0)' },
            { type: pre + 'pin_toggle', message0: '%1 .toggle()', colour,
              args0: [{ type: 'field_input', name: 'VAR', text: 'led' }],
              previousStatement: null, nextStatement: null, tooltip: 'pin.toggle()' },
            { type: pre + 'pin_value_get', message0: '%1 .value()', colour,
              args0: [{ type: 'field_input', name: 'VAR', text: 'button' }],
              output: null, tooltip: 'pin.value()' },
            { type: pre + 'sleep', message0: t('blk_esp_sleep'), colour,
              args0: [{ type: 'input_value', name: 'SECONDS', check: 'Number' }],
              previousStatement: null, nextStatement: null, tooltip: 'time.sleep(seconds)' },
        ];
        const cat = ['pin_setup', 'pin_value_set', 'pin_toggle', 'pin_value_get', 'sleep'];
        if (profile.adc) {
            blocks.push({ type: pre + 'adc_read', message0: t('blk_esp_adc'), colour,
                args0: [], output: null, tooltip: 'machine.ADC(0).read()' });
            cat.push('adc_read');
        }
        Blockly.defineBlocksWithJsonArray(blocks);
        // Розпізнавач рядків коду: працює лише коли ця плата вибрана і лише для пінів її профілю
        if (window.UpyHooks && !window['__espRec_' + profile.id]) {
            window['__espRec_' + profile.id] = true;
            window.UpyHooks.on('lineRecognizer', function (text, idx) {
                if (!window.UPY_CURRENT_MCU || window.UPY_CURRENT_MCU() !== profile.id) return null;
                const s = String(text).trim();
                let m = s.match(/^(\w+)\s*=\s*(?:machine\.)?Pin\((\d+)(?:\s*,\s*(?:machine\.)?Pin\.(OUT|IN)(?:\s*,\s*(?:pull\s*=\s*)?(?:machine\.)?Pin\.(PULL_UP|PULL_DOWN))?)?\)$/);
                if (m && validPin(profile, Number(m[2]))) {
                    return { xml: `<block type="${pre}pin_setup"><field name="VAR">${m[1]}</field><field name="PIN">${m[2]}</field><field name="MODE">${m[3] || 'OUT'}</field><field name="PULL">${m[4] || 'NONE'}</field></block>`, nextIdx: idx + 1 };
                }
                m = s.match(/^(\w+)\.value\((0|1)\)$/);
                if (m) return { xml: `<block type="${pre}pin_value_set"><field name="VAR">${m[1]}</field><field name="VALUE">${m[2]}</field></block>`, nextIdx: idx + 1 };
                m = s.match(/^(\w+)\.toggle\(\)$/);
                if (m) return { xml: `<block type="${pre}pin_toggle"><field name="VAR">${m[1]}</field></block>`, nextIdx: idx + 1 };
                // time.sleep(...) — окремий блок плати (інакше виходив загальний «виклик методу»)
                m = s.match(/^time\.sleep\((.+)\)$/);
                if (m && typeof parseExpr === 'function') {
                    return { xml: `<block type="${pre}sleep"><value name="SECONDS">${parseExpr(m[1])}</value></block>`, nextIdx: idx + 1 };
                }
                return null;
            });
            // Блоки-значення: button.value() і machine.ADC(0).read()
            window.UpyHooks.on('exprRecognizer', function (text) {
                if (!window.UPY_CURRENT_MCU || window.UPY_CURRENT_MCU() !== profile.id) return null;
                const s = String(text).trim();
                const m = s.match(/^(\w+)\.value\(\)$/);
                if (m) return `<block type="${pre}pin_value_get"><field name="VAR">${m[1]}</field></block>`;
                if (profile.adc && /^machine\.ADC\(0\)\.read\(\)$/.test(s)) return `<block type="${pre}adc_read"></block>`;
                return null;
            });
        }
        PY[pre + 'pin_setup'] = b => `${b.getFieldValue('VAR') || 'led'} = machine.Pin(${b.getFieldValue('PIN') || 0}, machine.Pin.${b.getFieldValue('MODE') || 'OUT'}${(b.getFieldValue('PULL') && b.getFieldValue('PULL') !== 'NONE' ? ', machine.Pin.' + b.getFieldValue('PULL') : '')})\n`;
        PY[pre + 'pin_value_set'] = b => `${b.getFieldValue('VAR') || 'led'}.value(${b.getFieldValue('VALUE') || 0})\n`;
        PY[pre + 'pin_toggle'] = b => `${b.getFieldValue('VAR') || 'led'}.toggle()\n`;
        PY[pre + 'pin_value_get'] = b => [`${b.getFieldValue('VAR') || 'button'}.value()`, 0];
        PY[pre + 'sleep'] = b => `time.sleep(${valueToCode(b, 'SECONDS', '1')})\n`;
        if (profile.adc) PY[pre + 'adc_read'] = () => ['machine.ADC(0).read()', 0];
        return `<category name="${profile.tag}" colour="${colour}">` +
            cat.map(k => `<block type="${pre + k}"></block>`).join('') + (window.PwmBlocks ? window.PwmBlocks.blocksXml() : '') + '</category>';
    }


    // Панель плати для плитки родини ESP8266: зображення, назва, кнопка Flash (через спільний esptool-drawer)
    function makePanel(profile) {
        let base = null;
        async function ensureBase() {
            if (!window.PicoBoardPanel) await loadExtensionScript('js/extensions/pico.js');
            if (!base) base = window.PicoBoardPanel.make({ id: profile.id, img: profile.img, name: profile.name, flash: true });
            return base;
        }
        return {
            mount(container) {
                ensureBase().then(b => {
                    b.mount(container);
                    return loadExtensionScript('js/extensions/esp32.js').then(() => {
                        if (window.Esp32FlashWire) window.Esp32FlashWire(container, profile);
                    });
                }).catch(e => console.error('ESP panel failed:', e));
            },
        };
    }

    root.EspProfiles = { PROFILES, validPin, libraryAllowed, defineBlocks, makePanel };
})(typeof window !== 'undefined' ? window : globalThis);
