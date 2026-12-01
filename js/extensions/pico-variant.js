/* pico-variant.js — визначення плати (Pico, Pico W, ESP32, ESP8266) за os.uname().machine.
 * Одна плитка «Raspberry Pi Pico»: Pico і Pico W мають однакові піни й призначення, різниця — Wi-Fi.
 * Приклади рядка: "Raspberry Pi Pico with RP2040" (Pico), "Raspberry Pi Pico W with RP2040" (Pico W). */
(function (root) {
    function fromMachine(machine) {
        const s = String(machine || '');
        if (/ESP32/i.test(s)) return { variant: 'esp32', name: 'ESP32', wifi: true, tag: 'ESP32' };
        if (/ESP8266|ESP module/i.test(s)) return { variant: 'esp8266', name: 'ESP8266', wifi: true, tag: 'ESP8266' };
        if (/Pico\s*W\b/i.test(s)) return { variant: 'picow', name: 'Raspberry Pi Pico W', wifi: true, tag: 'Pico W' };
        if (/Pico\b/i.test(s)) return { variant: 'pico', name: 'Raspberry Pi Pico', wifi: false, tag: 'Pico' };
        return { variant: 'unknown', name: 'Raspberry Pi Pico', wifi: false, tag: 'Pico' };
    }
    root.PicoVariant = { fromMachine };
})(typeof window !== 'undefined' ? window : globalThis);
