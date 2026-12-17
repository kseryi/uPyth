'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'lessons.js'), 'utf8');

test('вікно «Уроки»: «Приклади» і «Мої уроки» — окремі розділи, що звертаються; стан зберігається', () => {
    assert.ok(src.includes("SECTIONS_KEY = 'uPyth.lessonSections'"));
    assert.ok(src.includes("group.id === 'examples' || !!group.custom"), 'розділи — приклади і мої уроки');
    assert.ok(src.includes('saveSection(group.id, open)'));
});

test('вікно «Уроки»: категорії — плитки в один рядок, завжди активна одна, за замовчуванням «Основи Python»', () => {
    assert.ok(src.includes("CATEGORY_KEY = 'uPyth.lessonCategory'"));
    assert.ok(src.includes('groups.filter(g => !isSection(g))'));
    assert.ok(src.includes("cats.find(g => g.id === 'python_basics')"), 'перший запуск — Основи Python');
    assert.ok(src.includes('if (group.id === selected) return;'), 'категорію не можна звернути');
    assert.ok(src.includes("addEventListener('wheel'"), 'коліщатко гортає рядок вбік');
    assert.ok(src.includes('cat-line') && !src.includes('tile-grid-collapsed'));
});

test('стилі: рядок категорій не переноситься, є лінія з неоном і світло від активної плитки', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
    assert.ok(/\.cat-scroll \{[^}]*flex-wrap: nowrap[^}]*overflow-x: auto/.test(css));
    assert.ok(/\.cat-line \{[^}]*box-shadow/.test(css));
    assert.ok(/\.cat-tile\.cat-active::after/.test(css));
});

test('вікно «Уроки»: ключі кількості є в обох мовах', () => {
    for (const l of ['uk', 'en']) {
        const t = fs.readFileSync(path.join(__dirname, '..', 'js', 'locales', l + '.js'), 'utf8');
        assert.ok(t.includes('lessons_count:') && t.includes('lessons_categories:') && t.includes('lessons_group_count:'));
    }
});
