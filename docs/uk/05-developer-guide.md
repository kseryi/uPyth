# Посібник розробника

## 1. Стек

- Чистий JavaScript (ES2017+), без збірки: відкривається напряму з локального сервера.
- Blockly 12 (`js/blockly.min.js`), CodeMirror, Skulpt (виконання Python у браузері), esptool-js (прошивка ESP), jsPDF 2.5.2 (PDF).
- Усе вбудовано в проєкт (vendored) — працює офлайн.

## 2. Структура

```
index.htm            сторінка, toolbox
style.css            стилі
src/core/            ядро: generator.js, blocks-turtle.js (блоки і BLOCK_TABLE), workspace.js, ui.js
js/                  extensions.js (реєстр модулів), lessons.js, lesson-panel.js, lesson-package.js,
                     lesson-pdf.js, theory-*.js, svg-export.js, zip-lite.js, languages.js, version.js
js/extensions/       pico*.js, esp32.js, esp8266.js, esp01.js, esp-profiles.js, tkinter.js, wifi-blocks.js …
js/locales/          uk.js, en.js, whatsnew.js
lessons/             catalog.js і пакети уроків за категоріями
libraries/           код бібліотек MicroPython (збирається в pico_libraries.js)
examples/            corpus (програми для перевірки), lessons-src (джерела уроків)
tools/               скрипти збирання і перевірки
tests/               104 файли тестів
```

## 3. Як працює парсинг Python → блоки

`pythonToBlocklyXml` → `parseExpr`. Блоки, що розбираються за шаблоном, описані в таблиці `BLOCK_TABLE`
(тип, повідомлення, аргументи, шаблон коду, регулярний вираз `match`, групи, приклади `samples`).
Нерозпізнане стає «сирим» блоком-заглушкою. Кругова перевірка (roundtrip) гарантує, що блоки → код → блоки дають той самий результат.

## 4. Додавання блока

Три обовʼязкові частини: визначення, генератор, toolbox. Детально — [`HOW_TO_ADD_BLOCKS.md`](../../HOW_TO_ADD_BLOCKS.md).
Для плат родини ESP8266 блоки створюються з профілю (`esp-profiles.js`).

## 5. Додавання плати

1. Профіль: `id`, `tag`, `name`, `img`, `flashOffset`, `flashMB`, піни, `flashMode`, `eraseAll`, `flashSize`, `allowedLibraries`.
2. Тексти інтерфейсу — у `js/locales/uk.js` і `en.js` (ключі `esp32_*`, `blk_esp_*`).
3. Зображення плати — `assets/boards/`.
4. Каталог бібліотек — `js/extensions/pico-catalog.js` (поле `boards`).
5. Категорія в `lessons/catalog.js`.

## 6. Тести і лінтер

```bash
npm install
npm test         # node --test tests/*.test.js — станом на цей реліз 699 тестів, усі проходять
npm run lint     # eslint, 0 помилок
```

Тести працюють у Node (ізольований `vm`), без браузера: перевіряють логіку і текст коду.
Вигляд на екрані і поведінку з платою перевіряють вручну або скриптами Playwright (`tools/check-lessons-browser.js`).

## 7. Версія і «Що нового»

- Версія: `package.json` і `js/version.js` мають збігатися (тест `version.test.js`).
- Список змін для користувачів: `js/locales/whatsnew.js` (uk / en).
- Журнал розробки: `CHANGELOG.md`.

## 8. Відомий технічний борг

- Blockly 13 застарілі виклики (`getAllVariables`, `getVariableById`) дають попередження в консолі — міграція після релізу.
- Блоки кожної плати окремі (спільний набір з перефарбуванням не реалізовано).
- Розбір назад деяких форм блоків ESP-01 / ESP8266.

## 9. Ліцензії

Проєкт — MIT. Сторонні компоненти: Blockly (Apache 2.0), MicroPython (MIT), Skulpt (MIT), jsPDF (MIT),
Liberation Sans/Mono (SIL OFL 1.1); бібліотеки драйверів — за таблицею в `libraries/README.md`.
Тексти — `NOTICE.md`, `THIRD_PARTY_LICENSES.md`.
