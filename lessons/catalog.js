/* global window */
/* lessons/catalog.js — КАТАЛОГ УРОКІВ. Єдине місце, де додають уроки.
 *
 * Щоб додати урок:
 *   1) покласти пакет уроку (.zip) у папку категорії, наприклад lessons/turtle/мій-урок.zip;
 *   2) додати запис у lessons/<категорія>/catalog.js (кожен модуль має власний файл): назву (uk/en), опис, категорію і шлях до файлу.
 * Плитка з'явиться у вікні «Уроки» в потрібній категорії. Код програми змінювати не потрібно.
 *
 * Для категорій плат: board — зображення плати (плитки й заголовок), boardLabel — короткий підпис на плитці.
 *
 * Урок може мати needs: 'pico-w' — потрібна плата Pico W (плитка з її зображенням і позначкою; варіанти описані в variants категорії).
 *
 * icon — (необов'язково) власна іконка плитки уроку, шлях до svg/png, наприклад 'assets/icons/turtle.svg',
 *        'assets/icons/board_rpi_pico.svg' (іконки плат board_*.svg автоматично показуються широкими) або
 *        'assets/icons/sn_dht.svg'. Без icon плитка бере іконку категорії. Для категорії «Приклади»
 *        (examples) іконку задають вручну для кожного уроку — інакше всі плитки матимуть черепашку.
 *        Якщо іконка нестандартної пропорції (широка), додайте iconWide: true.
 *
 * status — стан уроку (обов'язкове поле):
 *   'published' — показується всім;
 *   'draft'     — лише за адресою index.htm?drafts=1, з позначкою «чернетка» (урок на перевірці);
 *   'hidden'    — не показується, але лишається в каталозі й перевіряється тестами.
 * Невідоме значення вважається 'hidden' (помилка в написанні не відкриє неготовий урок учням).
 */
window.LESSON_CATALOG = {
    categories: [
        { id: 'examples',      icon: 'assets/icons/turtle.svg', title: { uk: 'Приклади',         en: 'Examples' } },
        { id: 'python_basics', icon: 'assets/icons/code.svg',   title: { uk: 'Основи Python',    en: 'Python basics' } },
        { id: 'turtle',        icon: 'assets/icons/turtle.svg', title: { uk: 'Черепашка',        en: 'Turtle' } },
        { id: 'tkinter',       icon: 'assets/icons/tkinter.svg', title: { uk: 'Tkinter',         en: 'Tkinter' } },
        { id: 'pico',          icon: 'assets/icons/mcu.svg', board: 'assets/boards/rpi_pico.svg', boardLabel: 'Pico',
          variants: { 'pico-w': { board: 'assets/boards/pico_w.svg', label: { uk: 'Потрібна Pico W', en: 'Pico W required' } } },
          title: { uk: 'Raspberry Pi Pico / Pico W', en: 'Raspberry Pi Pico / Pico W' } },
        { id: 'esp32',         icon: 'assets/icons/mcu.svg', board: 'assets/boards/esp32.svg', boardLabel: 'ESP32',    title: { uk: 'ESP32',            en: 'ESP32' } },
        { id: 'esp8266',       icon: 'assets/icons/mcu.svg', board: 'assets/boards/esp8266.svg', boardLabel: 'ESP8266',    title: { uk: 'ESP8266 (NodeMCU)', en: 'ESP8266 (NodeMCU)' } },
        { id: 'esp01',         icon: 'assets/icons/mcu.svg', board: 'assets/boards/esp01s.svg', boardLabel: 'ESP-01',    title: { uk: 'ESP-01',           en: 'ESP-01' } },
        { id: 'microbit',      icon: 'assets/icons/mcu.svg', board: 'assets/boards/microbit.svg', boardLabel: 'micro:bit', title: { uk: 'BBC micro:bit',    en: 'BBC micro:bit' } },
    ],
    // Записи уроків лежать у lessons/<модуль>/catalog.js (підключаються в index.htm перед цим файлом).
    // Порядок модулів тут = порядок категорій.
    lessons: [].concat.apply([], [
        'examples', 'python_basics', 'turtle', 'tkinter', 'pico', 'esp32', 'esp8266', 'esp01', 'microbit'
    ].map(function (id) { return (window.LESSON_PARTS || {})[id] || []; })),
};
