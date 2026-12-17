# Уроки

Додавання уроку — у два кроки, без змін коду програми:

1. Покласти пакет уроку (`.zip`) у папку категорії, наприклад `lessons/turtle/мій-урок.zip`.
2. Додати запис у файл `lessons/<категорія>/catalog.js` (масив уроків цього модуля):

```js
{
    id: 'мій-урок',                 // унікальний ідентифікатор
    category: 'turtle',              // id категорії з categories
    title: { uk: 'Назва', en: 'Title' },
    description: { uk: 'Опис', en: 'Description' },
    file: 'lessons/turtle/мій-урок.zip',
},
```

Категорії (`categories` у catalog.js): `examples`, `python_basics`, `turtle`, `tkinter`, `pico`, `esp32`, `esp8266`, `esp01`, `microbit`.
Нову категорію додають туди ж: id, іконка, назва обома мовами.

Плитки уроків з'являються у вікні «Уроки» автоматично. Перевірка: `npm test` (тест `lessons-catalog`).

## Формат пакета уроку (.zip)

Урок — це ZIP-архів з такими файлами:

- `manifest.json` — формат, id, назви (uk/en), мови теорії, плата (`board`: pico, esp32, esp8266, esp01 або microbit);
- `lesson.xml` — блоки уроку;
- `theory/uk.md`, `theory/en.md` — теорія в markdown (по файлу на мову);
- `assets/*.png|svg|jpg|gif` — зображення (необов'язково). У теорії: `![опис](assets/малюнок.png)`.

Створити пакет зі старого XML: `node tools/xml-to-lesson-zip.js урок.xml урок.zip <id>`.

Старий формат (один `.xml` з блоками і `<theory>`) ще читається, але для нових уроків використовуйте `.zip`.

### Старий опис XML (для довідки)

```xml
<xml xmlns="https://developers.google.com/blockly/xml">
  <lesson id="мій-урок">
    <title lang="uk">Назва</title>
    <title lang="en">Title</title>
  </lesson>
  <theory lang="uk"><![CDATA[ <h2>…</h2> ]]></theory>
  <theory lang="en"><![CDATA[ <h2>…</h2> ]]></theory>
  <!-- звичайні блоки Blockly -->
</xml>
```

## Робочий процес: джерело → пакет → каталог

Уроки зручно писати з джерел у `examples/lessons-src/<id>/`:

- `meta.json` — `id`, `category`, `titles` (uk/en), `description` (uk/en);
- `lesson.py` — код уроку (канонічна форма редактора: дужки навколо виразів, наприклад `(x + y)`);
- `theory/uk.md`, `theory/en.md` — теорія.

Збирання: `node tools/build-catalog-lessons.js` — створює `lessons/<категорія>/<id>.zip` і перевіряє,
що блоки відтворюють код (без сирих конструкцій). Далі додати запис у `lessons/<категорія>/catalog.js`. Зображення теорії кладуть у `examples/lessons-src/<id>/assets/` і підключають як `![опис](assets/файл.png)`; для знімків вікон Tkinter поруч лежить `shots.json` (дії для кожного знімка).
Тести `lessons-end-to-end` перевіряють файл, завантаження, розпізнавання і побудову плиток.
