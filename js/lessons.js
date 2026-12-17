// =====================================================================
// lessons.js — каталог уроків (5 груп) + модальне вікно вибору уроку.
// =====================================================================
// Кожен урок — один .xml файл у теці /lessons/<id>.xml. Теорія вбудована
// в той самий файл (вузли <theory>), блоки — звичайні Blockly-блоки.
// XML завантажується напряму через fetch() з реального файлу — файл
// НЕ дублюється в JS. Тому середовище обов'язково має бути відкрите
// через локальний HTTP-сервер (не file://), як і зазначено в README —
// це вже й так було вимогою проєкту через CORS-обмеження на інші ресурси
// (js/extensions/*.js, бібліотеки для Pico).
//
// СТРУКТУРА КАТАЛОГУ (LESSON_GROUPS): 5 груп. Наразі наповнена лише
// перша ("Приклади") — той приклад, що раніше був у спадному меню
// "💡 Приклад". Решта груп — заготовки під майбутній контент (модальне
// вікно чесно показує "незабаром", а не вигадані уроки).

// id групи -> {name/nameEn через t(), icon, lessons: [{id, name-ключ, desc-ключ, xmlKey}]}
// Резервний список (якщо lessons/catalog.js не підключено). Основне джерело — lessons/catalog.js.
const FALLBACK_LESSON_GROUPS = [
    {
        id: 'examples',
        icon: 'assets/icons/turtle.svg',
        titleKey: 'lessongrp_examples',
        lessons: [
            { id: 'turtle-square', nameKey: 'lesson_turtle_square_name', descKey: 'lesson_turtle_square_desc', xmlKey: 'turtle-square', icon: 'assets/icons/turtle.svg' }
        ]
    },
    { id: 'python_basics', icon: 'assets/icons/code.svg', titleKey: 'lessongrp_python_basics', lessons: [] },
    { id: 'turtle', icon: 'assets/icons/turtle.svg', titleKey: 'lessongrp_turtle', lessons: [] },
    { id: 'tkinter', icon: 'assets/icons/tkinter.svg', titleKey: 'lessongrp_tkinter', lessons: [] },
    { id: 'pico', icon: 'assets/icons/mcu.svg', titleKey: 'lessongrp_pico', lessons: [] }
];

// Мова для назв уроків з каталогу (uk/en), запасна — uk
function lessonLangCode() {
    try { return (typeof currentLang === 'function' && currentLang()) || 'uk'; } catch { return 'uk'; }
}
function lessonText(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    const code = lessonLangCode();
    return obj[code] || obj.uk || obj.en || '';
}
// Групи з каталогу: категорії → уроки (назва, опис, шлях до файлу)
// Стан уроку з каталогу: published (за замовчуванням) | draft | hidden; невідоме значення — hidden
function lessonStatus(l) {
    const st = l && l.status === undefined ? 'published' : l && l.status;
    return st === 'published' || st === 'draft' ? st : 'hidden';
}
// Чернетки показуємо лише за адресою ?drafts=1
function draftsEnabled() {
    try { return /(?:^|[?&])drafts=1(?:&|$)/.test(String((window.location && window.location.search) || '')); } catch { return false; }
}
function lessonVisible(l) {
    const st = lessonStatus(l);
    return st === 'published' || (st === 'draft' && draftsEnabled());
}

function buildLessonGroups() {
    const cat = window.LESSON_CATALOG;
    if (!cat || !Array.isArray(cat.categories)) return FALLBACK_LESSON_GROUPS;
    const lessons = Array.isArray(cat.lessons) ? cat.lessons : [];
    return cat.categories.map(c => ({
        id: c.id,
        icon: c.icon,
        board: c.board || null,
        boardLabel: c.boardLabel || '',
        variants: c.variants || {},
        title: c.title,
        lessons: lessons.filter(l => l.category === c.id && lessonVisible(l)).map(l => ({
            id: l.id, title: l.title, description: l.description, path: l.file, icon: l.icon, iconWide: !!l.iconWide, needs: l.needs || '', status: lessonStatus(l),
        })),
    }));
}
window.LESSON_GROUPS = buildLessonGroups();
// «Мої уроки» (пакети користувача, js/lesson-packs.js) — остання група; наповнюється після читання сховища
if (window.UpyLessonPacks && typeof window.UpyLessonPacks.refreshGroup === 'function') window.UpyLessonPacks.refreshGroup();
// Назва уроку для показу (каталог — title, старий формат — ключ перекладу)
window.lessonDisplayName = function lessonDisplayName(lesson) {
    return lesson.title ? lessonText(lesson.title) : t(lesson.nameKey);
};
// Вікно «Уроки»: окремі розділи («Мої уроки», «Приклади») звертаються/розгортаються, а категорії — плитки.
// Обидва стани зберігаються між запусками браузера.
const CATEGORY_KEY = 'uPyth.lessonCategory';
const SECTIONS_KEY = 'uPyth.lessonSections';
function isSection(group) { return group.id === 'examples' || !!group.custom; }
function readCategory() {
    try { return localStorage.getItem(CATEGORY_KEY) || ''; } catch { return ''; }
}
function saveCategory(id) {
    try { localStorage.setItem(CATEGORY_KEY, id || ''); } catch { /* сховище недоступне — працюємо без збереження */ }
}
function readSections() {
    try { const v = JSON.parse(localStorage.getItem(SECTIONS_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
function saveSection(id, open) {
    try { const v = readSections(); v[id] = !!open; localStorage.setItem(SECTIONS_KEY, JSON.stringify(v)); } catch { /* без збереження */ }
}
// Перший запуск: розділи розгорнуті, активна категорія — «Основи Python»
function isSectionOpen(group, state) {
    return Object.prototype.hasOwnProperty.call(state, group.id) ? !!state[group.id] : true;
}
// Сумісність із модулем «Мої уроки»: save('custom', true) розгортає розділ
window.UpyLessonGroupState = { read: readSections, save: saveSection };

function groupName(g) { return g.title ? lessonText(g.title) : t(g.titleKey); }
function lessonName(l) { return window.lessonDisplayName(l); }
function lessonDesc(l) { return l.description ? lessonText(l.description) : t(l.descKey); }
function lessonPath(l) { return l.path || ('lessons/' + l.xmlKey + '.xml'); }


// Кеш завантажених .xml (у пам'яті, на сесію) — щоб повторний вибір
// того самого уроку не робив зайвий мережевий запит.
const lessonXmlCache = {};

// ZIP-урок (байти) → XML з вбудованою теорією
function lessonXmlFromZipBytes(bytes) {
    // Урок-пакет: manifest.json + lesson.xml + theory/<мова>.md + assets/*
    const pkg = window.LessonPackage.read(bytes);
    const doc = new DOMParser().parseFromString(pkg.lessonXml, 'text/xml');
    const root = doc.documentElement;
    Array.from(doc.getElementsByTagName('theory')).forEach(n => n.parentNode.removeChild(n));
    Object.keys(pkg.theory).forEach(lang => {
        const th = doc.createElementNS(root.namespaceURI, 'theory');
        th.setAttribute('lang', lang);
        th.setAttribute('format', 'md');
        th.textContent = window.LessonPackage.resolveAssets(pkg.theory[lang].body, pkg.assets);
        root.appendChild(th);
    });
    return new XMLSerializer().serializeToString(doc);
}

async function fetchLessonXml(path) {
    // «Мої уроки»: ZIP лежить у пам'яті браузера (js/lesson-packs.js); кеш сесії не потрібен
    if (/^pack:\/\//.test(path)) {
        const bytes = window.UpyLessonPacks ? await window.UpyLessonPacks.readBytesByPath(path) : null;
        if (!bytes) throw new Error('Lesson package is missing in browser storage: ' + path);
        return lessonXmlFromZipBytes(bytes);
    }
    if (lessonXmlCache[path]) return lessonXmlCache[path];
    if (/\.zip$/i.test(path)) {
        const response = await fetch(path);
        if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + path);
        const xmlText = lessonXmlFromZipBytes(new Uint8Array(await response.arrayBuffer()));
        lessonXmlCache[path] = xmlText;
        return xmlText;
    }
    const response = await fetch(path);
    if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + path);
    const xmlText = await response.text();
    lessonXmlCache[path] = xmlText;
    return xmlText;
}

// Єдиний шлях відкриття уроку: завантажує блоки, потім показує теорію.
// Використовують плитки каталогу, стрілки панелі теорії та інші виклики.
window.openLessonById = async function openLessonById(id) {
    const lesson = (window.LESSON_GROUPS || []).flatMap(g => g.lessons || []).find(l => l.id === id);
    if (!lesson || typeof window.loadLessonXml !== 'function') return false;
    try {
        const xmlText = await fetchLessonXml(lessonPath(lesson));
        const loaded = await window.loadLessonXml(xmlText, lessonName(lesson));
        if (loaded === false) return false;          // користувач скасував заміну блоків
        // Панель отримує назву рядком (з каталогу), щоб заголовок не був об'єктом
        if (typeof window.showLessonTheory === 'function') window.showLessonTheory(Object.assign({}, lesson, { title: lessonName(lesson), nameKey: undefined }), xmlText);
        // «Мої проєкти»: базовий стан урока (разом з теорією) — щоб незмінений урок не мав позначки «є зміни»
        if (window.UpyProjects && typeof window.UpyProjects.rebaseAfterLoad === 'function') await window.UpyProjects.rebaseAfterLoad();
        return true;
    } catch (err) {
        console.error('Failed to load the lesson', lessonPath(lesson), err);
        const onFile = window.location && window.location.protocol === 'file:';
        if (typeof setStatus === 'function') setStatus(t(onFile ? 'status_lesson_file_protocol' : 'status_lesson_load_failed'), 'error');
        // При відкритті з file:// браузер забороняє fetch() — пояснюємо явно (один раз за сесію)
        if (onFile && !window.__lessonFileHintShown) {
            window.__lessonFileHintShown = true;
            try { window.alert(t('lesson_file_protocol_hint')); } catch { /* ignore */ }
        }
        return false;
    }
};

(function initLessonsUI() {
    function buildModal() {
        const overlay = document.createElement('div');
        overlay.id = 'lessonsModal';
        overlay.className = 'big-modal-overlay';
        overlay.style.display = 'none';

        const box = document.createElement('div');
        box.className = 'big-modal-box';
        overlay.appendChild(box);

        const header = document.createElement('div');
        header.className = 'big-modal-header';
        const title = document.createElement('h3');
        title.textContent = t('lessons_title');
        const closeBtn = document.createElement('button');
        closeBtn.className = 'big-modal-close';
        closeBtn.textContent = '✕';
        closeBtn.addEventListener('click', () => { overlay.style.display = 'none'; });
        header.appendChild(title);
        header.appendChild(closeBtn);
        box.appendChild(header);

        const body = document.createElement('div');
        body.className = 'big-modal-body';
        box.appendChild(body);

        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.style.display = 'none'; });

        // Плитка одного уроку (каталог і «Мої уроки»)
        function makeTile(group, lesson) {
                    const tile = document.createElement('button');
                    tile.type = 'button';
                    tile.className = 'tile-card';

                    if (group.board) {
                        // плитка мікроконтролера: зменшене зображення плати і підпис, щоб плати не плутались
                        const pic = document.createElement('div');
                        pic.className = 'tile-board';
                        const img = document.createElement('img');
                        const variant = lesson.needs && group.variants[lesson.needs];
                        img.src = variant ? variant.board : group.board; img.alt = ''; img.height = 32;
                        pic.appendChild(img);
                        const lab = document.createElement('span');
                        lab.className = 'tile-board-label';
                        lab.textContent = variant ? lessonText(variant.label) : (group.boardLabel || groupName(group));
                        if (variant) lab.classList.add('tile-board-label-need');
                        pic.appendChild(lab);
                        tile.appendChild(pic);
                    } else {
                        const icon = document.createElement('img');
                        icon.className = 'tile-icon';
                        icon.src = lesson.icon || group.icon;
                        // іконки плат (board_*.svg) ширші за квадрат — показуємо їх без обрізання
                        const wide = lesson.iconWide || /\/board_[^/]*\.svg$/.test(icon.src);
                        if (wide) icon.classList.add('tile-icon-board');
                        icon.width = wide ? 84 : 48; icon.height = 48;
                        icon.alt = '';
                        tile.appendChild(icon);
                    }

                    const name = document.createElement('div');
                    name.className = 'tile-name';
                    name.textContent = lessonName(lesson);
                    if (lesson.status === 'draft') {
                        tile.classList.add('tile-draft');
                        const badge = document.createElement('span');
                        badge.className = 'tile-badge';
                        badge.textContent = t('lesson_draft_badge');
                        tile.appendChild(badge);
                    }
                    tile.appendChild(name);

                    const desc = document.createElement('div');
                    desc.className = 'tile-desc';
                    desc.textContent = lessonDesc(lesson);
                    tile.appendChild(desc);

                    tile.addEventListener('click', async () => {
                        overlay.style.display = 'none';
                        await window.openLessonById(lesson.id);
                    });

            if (lesson.tooltip) tile.title = lesson.tooltip;
            return tile;
        }

        function rebuildBody(scrollTop) {
            body.innerHTML = '';
            // «Мої уроки»: панель додавання пакета (завжди нагорі); сама група з'являється, коли пакет додано
            if (window.UpyLessonPacks) window.UpyLessonPacks.renderAddRow(body, { rebuild: top => { rebuildBody(top); if (overlay.__fitRows) overlay.__fitRows(); } });
            const groups = window.LESSON_GROUPS;
            const countOf = group => group.custom && window.UpyLessonPacks
                ? window.UpyLessonPacks.packs().reduce((n, p) => n + p.lessons.length, 0)
                : group.lessons.length;
            const headerHtml = group => group.board
                ? `<img src="${group.board}" height="24" style="width:auto;max-width:48px;object-fit:contain" alt=""/><span>${groupName(group)}</span>`
                : `<img src="${group.icon}" width="24" height="24" alt=""/><span>${groupName(group)}</span>`;
            const fillLessons = (container, group) => {
                if (group.custom && window.UpyLessonPacks) {
                    window.UpyLessonPacks.renderGroup(container, { makeTile: lesson => makeTile(group, lesson), rebuild: top => { rebuildBody(top); } });
                } else if (!group.lessons.length) {
                    const soon = document.createElement('div');
                    soon.className = 'pico-hint';
                    soon.style.padding = '4px 4px 12px';
                    soon.textContent = t('lessons_coming_soon');
                    container.appendChild(soon);
                } else {
                    const grid = document.createElement('div');
                    grid.className = 'tile-grid';
                    grid.style.marginBottom = '14px';
                    container.appendChild(grid);
                    group.lessons.forEach(lesson => grid.appendChild(makeTile(group, lesson)));
                }
            };

            // 1) Окремі розділи: «Мої уроки» (лише коли є пакет) і «Приклади» — звертаються й розгортаються
            const sectionState = readSections();
            groups.filter(isSection).forEach(group => {
                const head = document.createElement('div');
                head.className = 'modal-group-header group-toggle';
                head.innerHTML = headerHtml(group);
                const badge = document.createElement('span');
                badge.className = 'group-count';
                badge.textContent = String(countOf(group));
                badge.title = t('lessons_group_count');
                head.appendChild(badge);
                body.appendChild(head);
                const content = document.createElement('div');
                content.className = 'group-content';
                body.appendChild(content);
                fillLessons(content, group);
                const more = document.createElement('button');
                more.type = 'button';
                more.className = 'group-more-btn';
                more.textContent = '⋯';
                head.appendChild(more);
                const apply = open => {
                    content.hidden = !open;
                    more.setAttribute('aria-expanded', String(open));
                    more.title = open ? t('lessons_show_less') : t('lessons_show_all');
                    more.classList.toggle('active', open);
                };
                apply(isSectionOpen(group, sectionState));
                head.addEventListener('click', () => {
                    const open = content.hidden;
                    apply(open);
                    saveSection(group.id, open);
                });
            });

            // 2) Категорії — плитки в один рядок (гортається коліщатком або пальцем); завжди активна рівно одна категорія
            const cats = groups.filter(g => !isSection(g));
            const catTitle = document.createElement('div');
            catTitle.className = 'cat-section-title';
            catTitle.textContent = t('lessons_categories');
            body.appendChild(catTitle);
            if (!cats.length) { if (scrollTop) body.scrollTop = 0; return; }
            const stored = readCategory();
            let selected = (cats.find(g => g.id === stored) || cats.find(g => g.id === 'python_basics') || cats[0]).id;

            const scroller = document.createElement('div');
            scroller.className = 'cat-scroll';
            const line = document.createElement('div');
            line.className = 'cat-line';
            const lessonsBox = document.createElement('div');
            lessonsBox.className = 'cat-lessons';
            const tiles = new Map();

            const renderLessons = () => {
                lessonsBox.textContent = '';
                const group = cats.find(g => g.id === selected);
                const head = document.createElement('div');
                head.className = 'modal-group-header cat-lessons-head';
                head.innerHTML = headerHtml(group);
                lessonsBox.appendChild(head);
                fillLessons(lessonsBox, group);
            };
            cats.forEach(group => {
                const tile = document.createElement('button');
                tile.type = 'button';
                tile.className = 'tile-card cat-tile';
                const icon = document.createElement('img');
                icon.className = 'tile-icon' + (group.board ? ' tile-icon-board' : '');
                icon.src = group.board || group.icon;
                icon.width = group.board ? 84 : 48; icon.height = 48;
                icon.alt = '';
                tile.appendChild(icon);
                const name = document.createElement('div');
                name.className = 'tile-name';
                name.textContent = groupName(group);
                tile.appendChild(name);
                const desc = document.createElement('div');
                desc.className = 'tile-desc';
                desc.textContent = tf('lessons_count', { n: countOf(group) });
                tile.appendChild(desc);
                tile.addEventListener('click', () => {
                    if (group.id === selected) return; // категорію не звертаємо — лише обираємо іншу
                    selected = group.id;
                    saveCategory(selected);
                    tiles.forEach((el, id) => { el.classList.toggle('cat-active', id === selected); el.setAttribute('aria-pressed', String(id === selected)); });
                    renderLessons(); // рядок плиток не перебудовуємо — положення прокрутки зберігається
                });
                tiles.set(group.id, tile);
                scroller.appendChild(tile);
            });
            tiles.forEach((el, id) => { el.classList.toggle('cat-active', id === selected); el.setAttribute('aria-pressed', String(id === selected)); });

            // Рядок не переноситься: коліщатко миші гортає його вбік, на сенсорному екрані — пальцем
            scroller.addEventListener('wheel', e => {
                const max = scroller.scrollWidth - scroller.clientWidth;
                if (max <= 0 || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
                if ((e.deltaY < 0 && scroller.scrollLeft <= 0) || (e.deltaY > 0 && scroller.scrollLeft >= max - 1)) return;
                e.preventDefault();
                scroller.scrollLeft += e.deltaY;
            }, { passive: false });
            const updateEdges = () => {
                const max = scroller.scrollWidth - scroller.clientWidth;
                scroller.classList.toggle('fade-left', max > 1 && scroller.scrollLeft > 1);
                scroller.classList.toggle('fade-right', max > 1 && scroller.scrollLeft < max - 1);
            };
            scroller.addEventListener('scroll', updateEdges, { passive: true });
            // Після показу вікна та зміни розміру: активна плитка має бути видимою, краї показують, що є куди гортати
            overlay.__catFit = () => {
                const tile = tiles.get(selected);
                if (tile && scroller.clientWidth) {
                    const left = tile.offsetLeft, right = left + tile.offsetWidth;
                    if (left < scroller.scrollLeft) scroller.scrollLeft = left - 8;
                    else if (right > scroller.scrollLeft + scroller.clientWidth) scroller.scrollLeft = right - scroller.clientWidth + 8;
                }
                updateEdges();
            };
            body.appendChild(scroller);
            body.appendChild(line);
            body.appendChild(lessonsBox);
            renderLessons();
            if (scrollTop) body.scrollTop = 0;
        }
        // Після показу вікна й зміни розміру підлаштовуємо рядок плиток-категорій
        function fitRows() { if (overlay.__catFit) overlay.__catFit(); }
        overlay.__fitRows = fitRows;
        rebuildBody();
        overlay.__rebuildBody = rebuildBody;
        document.body.appendChild(overlay);
        return overlay;
    }

    function attach() {
        const btn = document.getElementById('lessonsBtn');
        if (!btn) return;
        let modal = buildModal();
        // Сховище пакетів прочиталося або змінилося — оновлюємо вікно, якщо воно відкрите
        if (window.UpyLessonPacks) window.UpyLessonPacks.onChange = () => { if (modal.style.display !== 'none' && modal.__rebuildBody) modal.__rebuildBody(); };

        const previousOnLanguageChanged = window.onLanguageChanged;
        window.onLanguageChanged = function (code) {
            if (typeof previousOnLanguageChanged === 'function') previousOnLanguageChanged(code);
            const wasOpen = modal.style.display !== 'none';
            modal.remove();
            modal = buildModal();
            modal.style.display = wasOpen ? 'flex' : 'none';
        };

        btn.addEventListener('click', () => {
            if (modal.__rebuildBody) modal.__rebuildBody();
            modal.style.display = 'flex';
            if (modal.__fitRows) modal.__fitRows();
        });
        window.addEventListener('resize', () => { if (modal.style.display !== 'none' && modal.__fitRows) modal.__fitRows(); });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', attach);
    } else {
        attach();
    }
})();
