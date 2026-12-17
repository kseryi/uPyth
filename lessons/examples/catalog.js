/* global window */
/* lessons/examples/catalog.js — уроки модуля «examples». Додавайте записи сюди; порядок записів = порядок плиток.
 * Формат запису і поля описані у lessons/catalog.js. */
(window.LESSON_PARTS = window.LESSON_PARTS || {}).examples = [
    {
        id: 'turtle-square',
        category: 'examples',
        status: 'published',
        icon: 'assets/icons/turtle.svg',
        title: { uk: "Квадрат за допомогою черепашки", en: "Drawing a square with a turtle" },
        description: { uk: "Перший малюнок: квадрат і цикл.", en: "First drawing: a square and a loop." },
        file: 'lessons/examples/turtle-square.zip',
    },
    {
        id: 'pico-blink',
        category: 'examples',
        status: 'published',
        icon: 'assets/icons/board_rpi_pico.svg',
        title: { uk: "Світлодіод на Raspberry Pi Pico", en: "LED on Raspberry Pi Pico" },
        description: { uk: "Мигання вбудованого світлодіода.", en: "Blinking the onboard LED." },
        file: 'lessons/examples/pico-blink.zip',
    },
];
