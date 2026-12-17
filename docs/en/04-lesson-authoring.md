# Lesson authoring and translation

## 1. Lesson package (.zip)

A lesson is a ZIP archive, **uncompressed (STORE method)**; compressed archives cannot be read.

```
manifest.json     format, id, titles (uk/en), theory languages, board (pico | esp32 | esp8266 | esp01)
lesson.xml        Blockly blocks; <lesson id="…"> and <title lang="uk|en">
theory/uk.md      theory in Ukrainian (markdown)
theory/en.md      theory in English
assets/*          png / svg / jpg / gif images (optional)
```

Reference images in theory like this: `![description](assets/picture.svg)`. They are embedded as `data:` images when opened.

### What the theory renderer supports

Headings, paragraphs, **bold**, *italic*, bullet lists, images, code blocks (```python).
**There are no tables and no numbered lists** — use bullets.

## 2. Adding a lesson to the catalog

1. Put the `.zip` into `lessons/<category>/`.
2. Add an entry to `lessons/<category>/catalog.js` (every module has its own file; `lessons/catalog.js` just assembles them):

```js
{
  id: 'my-lesson',
  category: 'python_basics',
  status: 'draft',                       // draft → published after review
  title: { uk: 'Назва', en: 'Title' },
  description: { uk: 'Опис', en: 'Description' },
  file: 'lessons/python_basics/my-lesson.zip',
  needs: 'pico-w'                        // optional: Pico W required
}
```

Categories: `examples`, `python_basics`, `turtle`, `tkinter`, `pico`, `esp32`, `esp8266`, `esp01`.
A board category has `board` (image), `boardLabel` and optionally `variants`
(e.g. for `pico-w` — a different image and caption).

Tile icon: optional `icon` field in a lesson entry (`icon: 'assets/icons/board_rpi_pico.svg'`). Without it the tile
uses the category icon. In the `examples` category the icon is set by hand for each lesson (otherwise every tile gets
the turtle). Board icons `board_*.svg` are shown wide; for another wide icon add `iconWide: true`.

Tile order = order of entries in `lessons` in the catalog.

## 3. Tools

| Command | Purpose |
|---------|---------|
| `node tools/build-catalog-lessons.js` | build packages from `examples/lessons-src/<id>/` (meta.json, lesson.py, theory/*.md) and verify code roundtrip |
| `node tools/xml-to-lesson-zip.js lesson.xml lesson.zip <id>` | convert old XML into a package |
| `node tools/build-lesson-zip.js` | build a lesson package |
| `node tools/build-esp-lessons.js` | build lessons for ESP boards |
| `node tools/check-corpus.js` | check the program corpus (`examples/corpus`) |
| `node tools/check-lessons-browser.js` | review lessons in a real browser |

## 4. Review and translation workflow

1. The teacher reviews a draft and edits blocks and theory if needed.
2. The English translation is complete (`theory/en.md`, `<title lang="en">`, manifest, catalog description). Images are shared by both languages.
3. An SVG with Ukrainian text needs an English variant (`assets/name_en.svg`) referenced from `en.md`.
4. Repack the ZIP uncompressed, replace the file in `lessons/…`, update the catalog.
5. `npm test` — tests check the file, loading, code roundtrip, theory in both languages and tiles.
6. Change `status` to `published`.

## 5. Tips

- Lesson code uses the editor's canonical form: parentheses around expressions, e.g. `(x + y)`.
- Update cross-references to other lessons (e.g. "lesson 21") when renumbering.
- Do not change published lessons without need: they are already in use.

## 6. Your own lesson pack (“My lessons”)

Lessons made in the app (ZIP) can be collected into a pack and added to the “Lessons” window without changing any code:

1. Put the ZIP lessons into one folder (subfolders are fine) — on your computer or in a GitHub repository.
2. Open “📖 Lessons”, click **“+ Add your own lesson pack”** at the top of the window and give the source:
   - `owner/repo` or a GitHub repository link (`https://github.com/owner/repo`, also `…/tree/main/folder`) — click 🔍;
   - a direct `.zip` link or the address of a page that lists files (for example `python -m http.server`);
   - 📁 — choose a folder on this computer (a browser cannot open a folder by a typed path, so a path typed in the field does not work).
3. The app finds the uPyth lessons (files that are not lessons are skipped). As soon as a pack is added, the **My lessons** group with box 📦 tiles appears at the top of the window (there is no group before that). The pack is kept in the browser’s memory until you delete it (🗑) or clear the site data.
4. 🔄 updates the pack from the source, 🔗 copies a link like `…/index.htm?pack=owner/repo` — a student opens it, confirms, and the pack appears in their browser. “Delete all my lessons” clears the group.

Note: browser memory is separate on every computer and in every browser. “Add once” means once per computer (or give students the 🔗 link). GitHub limits requests (60 per hour per network) — at school pass the link around in turns or use the 📁 folder. Private repositories are not supported. Up to 300 lessons and 150 MB per pack.
