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
// Назва уроку для показу (каталог — title, старий формат — ключ перекладу)
window.lessonDisplayName = function lessonDisplayName(lesson) {
    return lesson.title ? lessonText(lesson.title) : t(lesson.nameKey);
};
function groupName(g) { return g.title ? lessonText(g.title) : t(g.titleKey); }
function lessonName(l) { return window.lessonDisplayName(l); }
function lessonDesc(l) { return l.description ? lessonText(l.description) : t(l.descKey); }
function lessonPath(l) { return l.path || ('lessons/' + l.xmlKey + '.xml'); }


// Кеш завантажених .xml (у пам'яті, на сесію) — щоб повторний вибір
// того самого уроку не робив зайвий мережевий запит.
const lessonXmlCache = {};

async function fetchLessonXml(path) {
    if (lessonXmlCache[path]) return lessonXmlCache[path];
    if (/\.zip$/i.test(path)) {
        // Урок-пакет: manifest.json + lesson.xml + theory/<мова>.md + assets/*
        const response = await fetch(path);
        if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + path);
        const pkg = window.LessonPackage.read(new Uint8Array(await response.arrayBuffer()));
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
        const xmlText = new XMLSerializer().serializeToString(doc);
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

        function rebuildBody() {
            body.innerHTML = '';
            window.LESSON_GROUPS.forEach(group => {
                const groupHeader = document.createElement('div');
                groupHeader.className = 'modal-group-header'; // той самий стиль заголовка секції, що й у "Бібліотеки"
                groupHeader.innerHTML = group.board
                    ? `<img src="${group.board}" height="24" style="width:auto;max-width:48px;object-fit:contain" alt=""/><span>${groupName(group)}</span>`
                    : `<img src="${group.icon}" width="24" height="24" alt=""/><span>${groupName(group)}</span>`;
                body.appendChild(groupHeader);

                if (!group.lessons.length) {
                    const soon = document.createElement('div');
                    soon.className = 'pico-hint';
                    soon.style.padding = '4px 4px 12px';
                    soon.textContent = t('lessons_coming_soon');
                    body.appendChild(soon);
                    return;
                }

                const grid = document.createElement('div');
                grid.className = 'tile-grid tile-grid-collapsed';
                grid.style.marginBottom = '14px';
                body.appendChild(grid);

                // Кнопка «⋯»: розгортає групу з одного ряду до всіх уроків (показується лише коли є що розгортати)
                const more = document.createElement('button');
                more.type = 'button';
                more.className = 'group-more-btn';
                more.textContent = '⋯';
                more.style.display = 'none';
                more.title = t('lessons_show_all');
                more.setAttribute('aria-expanded', 'false');
                more.addEventListener('click', () => {
                    const open = grid.classList.toggle('tile-grid-collapsed') === false;
                    more.setAttribute('aria-expanded', String(open));
                    more.title = open ? t('lessons_show_less') : t('lessons_show_all');
                    more.classList.toggle('active', open);
                });
                groupHeader.appendChild(more);
                grid.__more = more;

                group.lessons.forEach(lesson => {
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

                    grid.appendChild(tile);
                });
            });
        }
        // Кнопку «⋯» показуємо лише там, де уроки не вміщуються в один ряд (міряти можна тільки коли вікно видиме)
        function fitRows() {
            body.querySelectorAll('.tile-grid').forEach(grid => {
                if (!grid.__more) return;
                const wasCollapsed = grid.classList.contains('tile-grid-collapsed');
                const tiles = grid.children;
                let overflow = false;
                if (tiles.length > 1) {
                    const firstTop = tiles[0].offsetTop;
                    for (let i = 1; i < tiles.length; i++) if (tiles[i].offsetTop !== firstTop) { overflow = true; break; }
                }
                // у згорнутому стані зайві плитки мають нульову висоту, але offsetTop усе одно відрізняється
                grid.__more.style.display = overflow || !wasCollapsed ? '' : 'none';
            });
        }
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
