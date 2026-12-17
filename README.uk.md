# uPyth

[English](README.md) · **Українська**

[![CI](https://github.com/kseryi/uPyth/actions/workflows/ci.yml/badge.svg)](https://github.com/kseryi/uPyth/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Навчальне середовище для вивчення Python через блоки (Blockly) з
підтримкою Turtle-графіки, Tkinter-подібного GUI та плат Raspberry Pi Pico / Pico W,
ESP32, ESP8266, ESP-01 і BBC micro:bit (MicroPython). Код і робочу область можна редагувати в обидва боки —
зміна блоків оновлює текст Python, і навпаки.

## Документація (версія 0.2.0, 1 грудня 2026)

- Українською: [docs/uk/README.md](docs/uk/README.md)
- English: [docs/en/README.md](docs/en/README.md)

Посібник користувача, плати і прошивка, посібник вчителя, створення уроків, посібник розробника, реліз і обмеження.

## Стек

- [Blockly](https://github.com/google/blockly) — редактор блоків (vendored, `js/blockly.min.js`)
- [Skulpt](https://skulpt.org/) — виконання Python у браузері (vendored, `js/vendor/skulpt/`)
- Чистий JavaScript (ES2017+), без фреймворків і без збірки — відкривається напряму в браузері

Обидві бібліотеки (Blockly, Skulpt) — **vendored, не CDN**: середовище
працює повністю офлайн, без інтернету, одразу після завантаження файлів
проєкту. Це принципово для цільової аудиторії (шкільні комп'ютери з
нестабільним або відсутнім інтернетом).

## Швидкий старт

Збірка не потрібна. Будь-який локальний HTTP-сервер підійде
(`file://` не працює через CORS-обмеження на завантаження модулів):

```bash
python3 -m http.server 8000
# або
npx serve .
```

Відкрити `http://localhost:8000/index.htm`.

## Структура проєкту

```
index.htm              Головна сторінка, toolbox (перелік блоків)
style.css               Стилі інтерфейсу
src/core/                Логіка середовища (колишній app.js, розбитий за відповідальністю)
  generator.js            Ядро генератора Python (PY, valueToCode, statementToCode)
  blocks-turtle.js         Визначення "core"-блоків + модуль Turtle
  workspace.js              Синхронізація workspace↔код, запуск, збереження/завантаження
  ui.js                      Панелі, меню, кнопки, редактор коду
js/
  extensions.js            Реєстр модулів, що вмикаються користувачем (Tkinter, Pico, ESP)
  extensions/                Самі модулі (tkinter.js, pico.js, esp32.js, esp-profiles.js, pico_libraries.js)
  languages.js              Реєстр мов інтерфейсу + логіка перемикання
  locales/                   Словники перекладу (uk.js, en.js)
  lessons.js                Каталог уроків/прикладів
  lesson-panel.js           Панель теорії до уроку (праворуч) і її модель
  theory-editor.js          Редактор теорії (Markdown, зображення, код Python)
  theory-markdown.js        Безпечний рендер теорії (підмножина Markdown)
libraries/                Реальний код MicroPython-бібліотек для Pico (див. libraries/README.md)
lessons/                  каталог (catalog.js + lessons/<категорія>/catalog.js) і пакети уроків .zip з теорією uk/en (див. lessons/README.md)
assets/icons/             Іконки
assets/boards/            Зображення плат
docs/uk, docs/en         Документація (українською та англійською)
```

## Тести

Юніт-тести (генератор Python `PY[...]`, парсер Python → блоки, теорія
уроків, ділення на ціле) — без npm-залежностей у самих тестах, на вбудованому
`node:test` (Node ≥ 18). CI на GitHub запускає `npm test` і `npm run lint`:

```bash
npm test
```

Тести завантажують `generator.js`/`blocks-turtle.js` в ізольованому
`vm`-контексті з мінімальною заглушкою `Blockly`/`t()` — реальний
браузер не потрібен. Деталі підходу — у
[`tests/helpers/load-generator.js`](tests/helpers/load-generator.js).

## Лінтер

```bash
npm install   # одноразово, підтягує eslint + globals
npm run lint       # перевірка
npm run lint:fix   # авто-виправлення того, що можна виправити автоматично
```

Конфіг — [`eslint.config.js`](eslint.config.js) (flat config, ESLint ≥ 9).
Проєкт — набір класичних `<script src="...">` без модулів/бандлера,
тому `no-undef` навмисно вимкнено для `src/core/**` і `js/*.js` —
причина розписана коментарем на початку конфіг-файлу. Крос-файлові
регресії ловлять тести (`npm test`), лінтер — мертвий код, дублікати й
стиль у межах одного файлу.

## Відомі обмеження

- **Підключення до плат (Raspberry Pi Pico, ESP32, ESP8266, ESP-01, micro:bit) працює лише в
  Chrome/Edge** — з'єднання з платою йде через Web Serial API, якого
  немає у Firefox і Safari. Решта середовища (блоки, Turtle, Tkinter)
  від браузера не залежить. Деталі й запланований шлях вирішення
  (локальний Python-агент як міст для будь-якого браузера) — у
  [`NOTICE.md`](NOTICE.md).

## Документація

- [`HOW_TO_ADD_BLOCKS.md`](HOW_TO_ADD_BLOCKS.md) — покроково, як додати новий блок
- [`CHANGELOG.uk.md`](CHANGELOG.uk.md) — історія змін (англійською: [`CHANGELOG.md`](CHANGELOG.md))
- [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md) — усі сторонні компоненти й ліцензії; тексти — у [`LICENSES/`](LICENSES/README.md)
- [`NOTICE.md`](NOTICE.md) — посилання на ліцензії та обмеження браузерів для Pico
- [`libraries/README.md`](libraries/README.md) — джерела бібліотек для Pico
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — як долучитись до розробки
- [`SECURITY.md`](SECURITY.md) — як повідомити про вразливість
- [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) — кодекс поведінки учасників
- [`AUTHORS.md`](AUTHORS.md) — автор і подяки

## Ліцензія

uPyth поширюється за **двома ліцензіями**, залежно від виду матеріалу:

| Матеріал | Ліцензія | Текст |
|---|---|---|
| Програма: середовище, блоки, інтерпретатор, інтерфейс, власні бібліотеки для Pico | **MIT** | [`LICENSE`](LICENSE) |
| Навчальний контент: тексти уроків, завдання, скриншоти й малюнки | **CC BY-NC-SA 4.0** (авторство, некомерційно, однакові умови) | [`LICENSE-CONTENT.md`](LICENSE-CONTENT.md) |
| Сторонній код, шрифти й бібліотеки | власні ліцензії (MIT, Apache 2.0, SIL OFL 1.1, …) | [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md), [`NOTICE.md`](NOTICE.md) |

Уроки можна переробляти для власних занять, якщо вказати автора й не використовувати їх комерційно.
Код програм усередині уроків можна вільно використовувати за умовами MIT.
