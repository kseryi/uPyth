/* global window */
/* lessons/esp01/catalog.js — уроки модуля «esp01». Додавайте записи сюди; порядок записів = порядок плиток.
 * Формат запису і поля описані у lessons/catalog.js. */
(window.LESSON_PARTS = window.LESSON_PARTS || {}).esp01 = [
    {
        id: 'esp01-01-dht11-console',
        category: 'esp01',
        status: 'draft',
        title: { uk: "1. ESP-01 + DHT11: вивід у консоль", en: "1. ESP-01 + DHT11: output to the console" },
        description: { uk: "ESP-01 — найменша плата на чипі ESP8266 із Wi-Fi.", en: "The ESP-01 is the smallest board based on the ESP8266 chip with Wi-Fi." },
        file: 'lessons/esp01/esp01-01-dht11-console.zip',
    },
    {
        id: 'esp01-02-sensor-relay',
        category: 'esp01',
        status: 'draft',
        title: { uk: "2. ESP-01 + датчик + реле", en: "2. ESP-01 + sensor + relay" },
        description: { uk: "Реле — це електромагнітний вимикач, яким мікроконтролер вмикає потужні пристрої: вентилятор, нагрівач, насос.", en: "A relay is an electromagnetic switch with which a microcontroller turns on powerful devices: a fan, a heater, a pump." },
        file: 'lessons/esp01/esp01-02-sensor-relay.zip',
    },
    {
        id: 'esp01-03-esp32-web',
        category: 'esp01',
        status: 'draft',
        title: { uk: "3. ESP-01: з'єднання з ESP32 через веб", en: "3. ESP-01: connecting to an ESP32 over the web" },
        description: { uk: "Дві плати можуть «розмовляти» між собою через Wi-Fi, як браузер із сервером.", en: "Two boards can \"talk\" to each other over Wi-Fi, like a browser and a server." },
        file: 'lessons/esp01/esp01-03-esp32-web.zip',
    },
    {
        id: 'esp01-relay',
        category: 'esp01',
        status: 'draft',
        title: { uk: "1А. Реле по Wi‑Fi: ESP‑01 (виконавець)", en: "1A. Relay over Wi-Fi: ESP-01 (actuator)" },
        description: { uk: "ESP‑01 з реле стає веб-сервером: адреси /on, /off, /state.", en: "ESP-01 with a relay becomes a web server: /on, /off, /state." },
        file: 'lessons/esp01/esp01-relay.zip',
    },
    {
        id: 'esp01-dht11-sender',
        category: 'esp01',
        status: 'draft',
        title: { uk: "2А. Температура і вологість: ESP‑01 з DHT11 (передавач)", en: "2A. Temperature and humidity: ESP-01 with DHT11 (sender)" },
        description: { uk: "ESP‑01 вимірює DHT11 і раз на 10 секунд надсилає дані на ESP32.", en: "ESP-01 reads a DHT11 and sends the data to the ESP32 every 10 seconds." },
        file: 'lessons/esp01/esp01-dht11-sender.zip',
    },
    {
        id: 'esp01-ds18b20-sender',
        category: 'esp01',
        status: 'draft',
        title: { uk: "3А. Температура: ESP‑01 з DS18B20 (передавач)", en: "3A. Temperature: ESP-01 with DS18B20 (sender)" },
        description: { uk: "Цифровий датчик DS18B20 на ESP‑01 передає температуру на ESP32.", en: "A DS18B20 digital sensor on the ESP-01 sends the temperature to the ESP32." },
        file: 'lessons/esp01/esp01-ds18b20-sender.zip',
    },
];
