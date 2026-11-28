// =====================================================================
// blocks-turtle.js — визначення блоків (Start/Виведення/Змінні/Цикли/
// Логіка/Математика/Функції) та вбудованого модуля "Turtle"
// =====================================================================
// Другий з чотирьох файлів колишнього app.js. Реєструє модуль 'turtle'
// (window.registerModule — з js/extensions.js, тому має завантажуватись
// ПІСЛЯ нього) і визначає всі "core"-блоки середовища через
// defineBlocksAndGenerators(). Залежить від generator.js (PY,
// valueToCode, statementToCode, indentBlock, toIdentifier) — має
// завантажуватись ПІСЛЯ нього.
// =====================================================================

// ================= МОДУЛЬ "Turtle" (core) =================
// Turtle лишається "вбудованим" (блоки визначені нижче, в
// defineBlocksAndGenerators(), а не в окремому файлі-розширенні) — це
// набагато безпечніше за динамічне довантаження скрипту, бо уникає
// перегонів (race conditions) між "довантажити script.js" і "розкласти
// XML з цими типами блоків одразу". Але для КОРИСТУВАЧА це виглядає
// точнісінько як Tkinter/Pico: окремий пункт у списку "➕ Модулі",
// категорії Movement/Pen/Shapes зʼявляються лише після увімкнення, а
// import-блок отримує колір цього ж модуля (вимоги #2, #3, #5, #6).
// Дескриптор реєструється тут (замість, наприклад, у initializeWorkspace())
// навмисно — синхронно, одразу при завантаженні app.js, ДО DOMContentLoaded,
// щоб extensions.js встиг побачити його в своєму власному обробнику
// DOMContentLoaded (і той, і той обробник спрацьовують по порядку
// підключення скриптів — extensions.js підключений раніше).
if (window.registerModule) {
    window.registerModule('turtle', {
        core: true,
        colour: '#343BBA',
        categoryIds: ['movement', 'pen', 'shapes'],
        startBlocksXml:
            '<block type="import_turtle"></block>' +
            '<block type="create_turtle"><field name="NAME">t</field></block>' +
            '<block type="set_speed"><field name="NAME">t</field>' +
            '<value name="SPEED"><shadow type="math_number"><field name="NUM">5</field></shadow></value></block>' +
            '<block type="turtle_shape"></block>'
    });
}

function warnBlock(block, message) {
    if (block && typeof block.setWarningText === 'function') {
        block.setWarningText(message || null);
    }
}
// ================= ВЕКТОРНІ СПРАЙТИ ЧЕРЕПАШКИ =================
// IMPROVEMENT #6: додаткові форми черепашки як векторні полігони
// (turtle.register_shape), а не растрові картинки — це працює у Skulpt
// без завантаження зображень і легко масштабується/фарбується.
function polygonToPyTuple(points) {
    return '(' + points.map(p => `(${p[0]}, ${p[1]})`).join(', ') + ')';
}
// Форми-полігони мають ту саму орієнтацію, що й вбудовані (як у CPython turtle):
// «уперед» = +Y, +X = праворуч від напрямку руху. Тому при heading=0 (на схід)
// пащека pacman, верхівка зірки й голова пінгвіна дивляться туди, куди йде черепашка.
function r1(n) { return Math.round(n * 10) / 10; }
function pacmanPolygon() {
    const radius = 14, gapDeg = 70, steps = 20;
    const pts = [[0, 0]];
    const start = gapDeg / 2, end = 360 - gapDeg / 2;
    for (let i = 0; i <= steps; i++) {
        const a = (start + (end - start) * i / steps) * Math.PI / 180; // кут від осі +Y за годинниковою
        pts.push([r1(radius * Math.sin(a)), r1(radius * Math.cos(a))]);
    }
    return pts;
}
function starPolygon() {
    const outerR = 16, innerR = 6.5, pts = [];
    for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = Math.PI / 5 * i; // i=0 — верхівка на осі +Y
        pts.push([r1(r * Math.sin(a)), r1(r * Math.cos(a))]);
    }
    return pts;
}
function penguinPolygon() {
    // силует пінгвіна: дзьоб уперед (+Y), крильця вбік, лапки позаду
    const right = [[0, 19], [3, 18], [5, 14], [5, 10], [8, 6], [10, 0], [11, -7], [8, -6], [7, -10], [9, -13], [12, -17], [5, -16], [0, -14]];
    const left = right.slice(1, -1).reverse().map(p => [-p[0], p[1]]);
    return right.concat(left);
}
const VECTOR_SHAPES = { pacman: pacmanPolygon, star: starPolygon, penguin: penguinPolygon };
const ALLOWED_SHAPES = ['turtle', 'circle', 'arrow', 'classic', 'square', 'triangle', 'pacman', 'penguin', 'star'];

// ================= BLOCKS & GENERATORS =================
// ---------- ТАБЛИЧНА АРХІТЕКТУРА БЛОКІВ ----------
// Один рядок BLOCK_TABLE описує блок: входи, шаблон коду, розбір назад і приклади.
// З рядка автоматично виходять: визначення блока, генератор, розпізнавач і тести.
// Нові прості блоки-значення додаються саме сюди. Складні (з необов'язковими входами, мутатором)
// поки пишуться окремо.
// Модулі, які можна імпортувати загальним блоком import (вибір зі списку, без вільного тексту)
// Винятки, які можна обрати в блоці try/except (вибір зі списку)
const TRY_EXCEPTIONS = ['OSError', 'ValueError', 'KeyError', 'ZeroDivisionError', 'Exception'];
const IMPORT_MODULES = ['machine', 'time', 'neopixel', 'webserver', 'dht', 'hcsr04', 'servo', 'ssd1306', 'lcd1602', 'network', 'urequests', 'socket', 'onewire', 'ds18x20'];
const BLOCK_TABLE = [
    {
        type: 'seq_contains', message: '%1 in %2', tooltip: 'x in t',
        args: [{ name: 'X', kind: 'value' }, { name: 'T', kind: 'value' }],
        template: '({X} in {T})', stripParens: true,
        match: /^(\S+)\s+in\s+(\S+)$/, groups: ['X', 'T'],
        samples: [{ code: 'ok = x in t\n', out: 'ok = (x in t)\n' }]
    },
    {
        type: 'seq_count', message: '%1 .count( %2 )', tooltip: 't.count(x)',
        args: [{ name: 'T', kind: 'value' }, { name: 'X', kind: 'value' }],
        template: '{T}.count({X})',
        match: /^(\S+?)\.count\((.+)\)$/, groups: ['T', 'X'],
        samples: [{ code: 'n = t.count(x)\n', out: 'n = t.count(x)\n' }]
    },
    {
        type: 'seq_convert', message: '%1 ( %2 )', tooltip: 'tuple(x) or list(x)',
        args: [{ name: 'TYPE', kind: 'dropdown', options: ['tuple', 'list'] }, { name: 'LIST', kind: 'value' }],
        template: '{TYPE}({LIST})',
        match: /^(tuple|list)\((.+)\)$/, groups: ['TYPE', 'LIST'],
        samples: [{ code: 'u = tuple(lst)\n', out: 'u = tuple(lst)\n' }, { code: 'u = list(t)\n', out: 'u = list(t)\n' }]
    },
    // range(...) як значення (для list(range(5)), for x in range(...) усередині виразів): три форми за кількістю аргументів.
    // Аргумент — без коми та дужок або з однорівневими дужками (len(a), abs(x)); складніше лишається сірим виразом.
    {
        type: 'seq_range3', message: 'range ( %1 , %2 , %3 )', tooltip: 'range(start, stop, step)',
        args: [{ name: 'A', kind: 'value' }, { name: 'B', kind: 'value' }, { name: 'C', kind: 'value' }],
        template: 'range({A}, {B}, {C})',
        match: /^range\(((?:[^,()]|\([^()]*\))+),((?:[^,()]|\([^()]*\))+),((?:[^,()]|\([^()]*\))+)\)$/, groups: ['A', 'B', 'C'],
        samples: [{ code: 'r = range(10, 0, -2)\n', out: 'r = range(10, 0, -2)\n' }]
    },
    {
        type: 'seq_range2', message: 'range ( %1 , %2 )', tooltip: 'range(start, stop)',
        args: [{ name: 'A', kind: 'value' }, { name: 'B', kind: 'value' }],
        template: 'range({A}, {B})',
        match: /^range\(((?:[^,()]|\([^()]*\))+),((?:[^,()]|\([^()]*\))+)\)$/, groups: ['A', 'B'],
        samples: [{ code: 'r = range(1, 6)\n', out: 'r = range(1, 6)\n' }]
    },
    {
        type: 'seq_range', message: 'range ( %1 )', tooltip: 'range(stop)',
        args: [{ name: 'A', kind: 'value' }],
        template: 'range({A})',
        match: /^range\(((?:[^,()]|\([^()]*\))+)\)$/, groups: ['A'],
        samples: [{ code: 'r = range(5)\n', out: 'r = range(5)\n' }, { code: 'r = range(len(a))\n', out: 'r = range(len(a))\n' }]
    },
    {
        type: 'seq_index', message: '%1 [ %2 ]', tooltip: 't[i] (0-based, variable index)',
        args: [{ name: 'T', kind: 'value' }, { name: 'I', kind: 'value' }],
        template: '{T}[{I}]',
        match: /^([A-Za-z_][\w.]*)\[([A-Za-z_(][^[\]:]*)\]$/, groups: ['T', 'I'],
        samples: [{ code: 'v = t[i]\n', out: 'v = t[i]\n' }, { code: 'v = t[i + 1]\n', out: 'v = t[(i + 1)]\n' }]
    }
];

// Розбір назад за таблицею: повертає XML або null
function tableParse(s) {
    for (const row of BLOCK_TABLE) {
        const tb = row.stripParens && s[0] === '(' && s[s.length - 1] === ')' ? tupleInner(s) : null;
        const text = tb !== null ? tb.trim() : s;
        const m = text.match(row.match);
        if (!m) continue;
        const parts = row.groups.map((name, i) => {
            const a = row.args.find(x => x.name === name);
            const v = m[i + 1];
            return a && a.kind === 'dropdown'
                ? `<field name="${name}">${escapeXml(v)}</field>`
                : `<value name="${name}">${parseExpr(v.trim())}</value>`;
        }).join('');
        return `<block type="${row.type}">${parts}</block>`;
    }
    return null;
}
window.tableParse = tableParse;
window.BLOCK_TABLE = BLOCK_TABLE;

function defineBlocksAndGenerators() {
    Blockly.defineBlocksWithJsonArray([
        // "🏁 Start" — блок-відсилка до зеленого прапорця Scratch: єдиний
        // справжній "hat"-блок категорії Start. Код, який він генерує —
        // ЛИШЕ коментар (програма не потребує явного "точки входу" в
        // Python, це суто дидактичний маркер "звідси починається сценарій").
        { type: "flag_start", message0: "🏁 " + t('blk_flag_start'), previousStatement: null, nextStatement: null, colour: '#4CAF50', tooltip: t('blktip_flag_start'), hat: "cap" },
        { type: "import_turtle", message0: "import turtle", previousStatement: null, nextStatement: null, colour: '#343BBA', tooltip: t('blktip_import_turtle') },
        { type: "create_turtle", message0: t('blk_create_turtle'), args0: [{ type: "field_input", name: "NAME", text: "t" }], previousStatement: null, nextStatement: null, colour: '#e8b202', tooltip: t('blktip_create_turtle') },
        { type: "set_speed", message0: t('blk_set_speed'), args0: [{ type: "field_input", name: "NAME", text: "t" }, { type: "input_value", name: "SPEED", check: "Number" }], previousStatement: null, nextStatement: null, colour: '#e8b202' },
        { type: "t_forward", message0: t('blk_t_forward'), args0: [{ type: "input_value", name: "DIST", check: "Number" }], previousStatement: null, nextStatement: null, colour: '#343BBA' },
        { type: "t_backward", message0: t('blk_t_backward'), args0: [{ type: "input_value", name: "DIST", check: "Number" }], previousStatement: null, nextStatement: null, colour: '#343BBA' },
        { type: "t_left", message0: t('blk_t_left'), args0: [{ type: "input_value", name: "ANGLE", check: "Number" }], previousStatement: null, nextStatement: null, colour: '#343BBA' },
        { type: "t_right", message0: t('blk_t_right'), args0: [{ type: "input_value", name: "ANGLE", check: "Number" }], previousStatement: null, nextStatement: null, colour: '#343BBA' },
        { type: "t_goto", message0: t('blk_t_goto'), args0: [{ type: "input_value", name: "X", check: "Number" }, { type: "input_value", name: "Y", check: "Number" }], inputsInline: true, previousStatement: null, nextStatement: null, colour: '#343BBA' },
        { type: "t_setx", message0: t('blk_t_setx'), args0: [{ type: "input_value", name: "X", check: "Number" }], previousStatement: null, nextStatement: null, colour: '#343BBA' },
        { type: "t_sety", message0: t('blk_t_sety'), args0: [{ type: "input_value", name: "Y", check: "Number" }], previousStatement: null, nextStatement: null, colour: '#343BBA' },
        { type: "t_home", message0: t('blk_t_home'), previousStatement: null, nextStatement: null, colour: '#343BBA' },
        { type: "t_xcor", message0: t('blk_t_xcor'), output: "Number", colour: '#343BBA' },
        { type: "t_ycor", message0: t('blk_t_ycor'), output: "Number", colour: '#343BBA' },
        { type: "t_pos", message0: t('blk_t_pos'), output: null, colour: '#343BBA' },
        { type: "t_penup", message0: t('blk_t_penup'), previousStatement: null, nextStatement: null, colour: "#22c55e" },
        { type: "t_pendown", message0: t('blk_t_pendown'), previousStatement: null, nextStatement: null, colour: "#22c55e" },
        { type: "t_pensize", message0: t('blk_t_pensize'), args0: [{ type: "input_value", name: "SIZE", check: "Number" }], previousStatement: null, nextStatement: null, colour: "#22c55e" },
        { type: "t_color", message0: t('blk_t_color'), args0: [{ type: "input_value", name: "COLOR", check: "String" }], previousStatement: null, nextStatement: null, colour: "#22c55e" },
        { type: "t_square", message0: t('blk_t_square'), args0: [{ type: "input_value", name: "A", check: "Number" }], previousStatement: null, nextStatement: null, colour: 230 },
        { type: "t_circle", message0: t('blk_t_circle'), args0: [{ type: "input_value", name: "R", check: "Number" }], previousStatement: null, nextStatement: null, colour: 230 },

        {
          type: "define_function",
          message0: t('blk_define_function'),
          style: "procedure_blocks",
          inputsInline: false,
          args0: [
            { type: "field_input", name: "FUNC_NAME", text: "myfunc" },
            { type: "field_input", name: "PARAMS", text: "" },
            { type: "input_statement", name: "BODY" }
          ],
          previousStatement: null,
          nextStatement: null,
          tooltip: t('blktip_define_function')
        },

        // call_function.FUNC та function_parameter.PARAM_NAME НАВМИСНО НЕ
        // тут (нижче — окремі Blockly.Blocks[...] з ДИНАМІЧНИМ
        // FieldDropdown; див. коментар і причину біля них).

        { type: "t_fillcolor_manual", message0: t('blk_t_fillcolor_manual'), args0: [{ type: "input_value", name: "COLOR", check: "String" }], previousStatement: null, nextStatement: null, colour: "#22c55e", tooltip: t('blktip_t_fillcolor_manual') },
        { type: "t_fillcolor_list", message0: t('blk_t_fillcolor_list'), args0: [{ type: "field_dropdown", name: "COLOR", options: [
            ["red", "red"], ["blue", "blue"], ["green", "green"], ["yellow", "yellow"], ["orange", "orange"],
            ["purple", "purple"], ["pink", "pink"], ["brown", "brown"], ["black", "black"], ["white", "white"],
            ["gray", "gray"], ["cyan", "cyan"], ["magenta", "magenta"], ["gold", "gold"], ["silver", "silver"],
            ["lime", "lime"], ["navy", "navy"], ["maroon", "maroon"], ["olive", "olive"], ["teal", "teal"]
        ]}], previousStatement: null, nextStatement: null, colour: "#22c55e", tooltip: t('blktip_t_fillcolor_list') },
        { type: "t_begin_fill", message0: t('blk_t_begin_fill'), previousStatement: null, nextStatement: null, colour: "#22c55e", tooltip: t('blktip_t_begin_fill') },
        { type: "t_end_fill", message0: t('blk_t_end_fill'), previousStatement: null, nextStatement: null, colour: "#22c55e", tooltip: t('blktip_t_end_fill') },

        // ===== IMPROVEMENT #5: додаткові блоки для початківців =====
        // (variables_get/set, controls_for, math_change, text_join,
        // text_length, math_single, math_round, math_modulo,
        // controls_flow_statements) — це вбудовані типи блоків Blockly,
        // але генератор для них написано власний, нижче (PY[...]), а не
        // покладено на CDN — див. пояснення далі.

        // ===== "Втечу-блоки" (fallback) для двостороннього зв'язку код↔блоки =====
        { type: "raw_python_line", message0: "🐍 %1", args0: [{ type: "field_input", name: "CODE", text: "" }], previousStatement: null, nextStatement: null, colour: "#64748b", tooltip: t('blktip_raw_python_line') },
        { type: "raw_python_block", message0: "🐍 " + t('blk_raw_python_block_prefix') + " %1", args0: [{ type: "field_input", name: "CODE", text: "" }], previousStatement: null, nextStatement: null, colour: "#475569", tooltip: t('blktip_raw_python_block') },
        { type: "raw_python_expr", message0: "🐍 %1", args0: [{ type: "field_input", name: "CODE", text: "" }], output: null, colour: "#64748b", tooltip: t('blktip_raw_python_expr') }
    ]);

    // FIX (round-trip bug): call_function.FUNC і function_parameter.PARAM_NAME
    // РАНІШЕ були оголошені в JSON-масиві вище як ЗВИЧАЙНІ field_dropdown зі
    // СТАТИЧНИМ (фіксованим при реєстрації блоку) списком options — лише
    // один пункт-заглушка [[none, ""]]. Через це, коли Blockly завантажував
    // блок із збереженого XML і одразу намагався виставити поле в те
    // значення, що там записано (напр. FUNC="greet"), стандартна
    // ВБУДОВАНА валідація FieldDropdown ("Cannot set the dropdown's value
    // to an unavailable option") миттєво ВІДКИДАЛА його — адже "greet" не
    // входив до статичного списку з JSON. Це відбувалось СИНХРОННО під
    // час створення блоку, тобто ДО того, як встигав спрацювати
    // registerFunctionBlockWatcher()-слухач нижче — той міг лише (запізно)
    // намагатись полагодити вже втрачене значення.
    //
    // РІШЕННЯ (той самий підхід, що й для tk_create_button.ONCLICK у
    // js/extensions/tkinter.js): переозначаємо обидва блоки з ДИНАМІЧНИМ
    // Blockly.FieldDropdown(optionsFn) — функція-генератор опцій
    // викликається "на льоту" й ЗАВЖДИ включає ПОТОЧНЕ значення поля,
    // тому Blockly ніколи не відкидає щойно прочитане з XML значення,
    // навіть якщо відповідний define_function ще не встиг
    // "прописатись" у workspace на цю мілісекунду.
    Blockly.Blocks['call_function'] = {
        init: function () {
            const dropdown = new Blockly.FieldDropdown(function () {
                const block = this.getSourceBlock ? this.getSourceBlock() : this.sourceBlock_;
                const ws = block && block.workspace;
                const names = (ws && typeof ws.getAllBlocks === 'function')
                    ? ws.getAllBlocks(false)
                        .filter(b => b.type === 'define_function')
                        .map(b => b.getFieldValue('FUNC_NAME'))
                        .filter(Boolean)
                    : [];
                const currentValue = this.getValue ? this.getValue() : null;
                if (currentValue && !names.includes(currentValue)) names.push(currentValue);
                return names.length ? names.map(n => [n, n]) : [[t('blkopt_none'), '']];
            });
            this.appendDummyInput()
                .appendField(dropdown, 'FUNC')
                .appendField(new Blockly.FieldTextInput(''), 'ARGS');
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#a855f7');
            this.setTooltip(t('blktip_call_function'));
        }
    };
    Blockly.Blocks['function_parameter'] = {
        init: function () {
            const dropdown = new Blockly.FieldDropdown(function () {
                const block = this.getSourceBlock ? this.getSourceBlock() : this.sourceBlock_;
                let parentFunc = block && block.getParent ? block.getParent() : null;
                while (parentFunc && parentFunc.type !== 'define_function') {
                    parentFunc = parentFunc.getParent ? parentFunc.getParent() : null;
                }
                const params = parentFunc
                    ? (parentFunc.getFieldValue('PARAMS') || '').split(',').map(p => p.trim()).filter(Boolean)
                    : [];
                const currentValue = this.getValue ? this.getValue() : null;
                if (currentValue && !params.includes(currentValue)) params.push(currentValue);
                return params.length ? params.map(p => [p, p]) : [[t('blkopt_no_params'), '']];
            });
            this.appendDummyInput().appendField(dropdown, 'PARAM_NAME');
            this.setOutput(true, null);
            this.setColour('#a855f7');
            this.setTooltip(t('blktip_function_parameter'));
        }
    };

    // Генератор PY, valueToCode, statementToCode тощо тепер визначені
    // ГЛОБАЛЬНО (на початку файлу) — щоб розширення (окремі js-файли,
    // напр. js/extensions/tkinter.js) теж могли додавати власні PY[...]
    // генератори та користуватись тими самими helper-функціями.

    // ---------- Start / flag ----------
    PY['flag_start'] = () => `# ${t('flag_start_comment')}\n`;

    // ---------- Turtle basic commands ----------
    PY['import_turtle'] = () => 'import turtle\n';
    PY['create_turtle'] = block => {
        const name = toIdentifier(block.getFieldValue('NAME'), 't');
        warnBlock(block, name === block.getFieldValue('NAME').trim() ? null : t('block_warn_bad_name'));
        currentTurtleName = name;
        return `${currentTurtleName} = turtle.Turtle()\n`;
    };
    PY['set_speed'] = block => {
        const name = toIdentifier(block.getFieldValue('NAME'), currentTurtleName);
        return `${name}.speed(${valueToCode(block, 'SPEED', '0')})\n`;
    };
    PY['t_forward'] = block => `${currentTurtleName}.forward(${valueToCode(block, 'DIST', '0')})\n`;
    PY['t_backward'] = block => `${currentTurtleName}.backward(${valueToCode(block, 'DIST', '0')})\n`;
    PY['t_left'] = block => `${currentTurtleName}.left(${valueToCode(block, 'ANGLE', '0')})\n`;
    PY['t_right'] = block => `${currentTurtleName}.right(${valueToCode(block, 'ANGLE', '0')})\n`;
    PY['t_goto'] = block => `${currentTurtleName}.goto(${valueToCode(block, 'X', '0')}, ${valueToCode(block, 'Y', '0')})\n`;
    PY['t_setx'] = block => `${currentTurtleName}.setx(${valueToCode(block, 'X', '0')})\n`;
    PY['t_sety'] = block => `${currentTurtleName}.sety(${valueToCode(block, 'Y', '0')})\n`;
    PY['t_home'] = () => `${currentTurtleName}.home()\n`;
    PY['t_xcor'] = () => [`${currentTurtleName}.xcor()`, 0];
    PY['t_ycor'] = () => [`${currentTurtleName}.ycor()`, 0];
    // Канонічна назва — pos(): position() від учня стає pos() після синхронізації
    PY['t_pos'] = () => [`${currentTurtleName}.pos()`, 0];
    PY['t_penup'] = () => `${currentTurtleName}.penup()\n`;
    PY['t_pendown'] = () => `${currentTurtleName}.pendown()\n`;
    PY['t_pensize'] = block => `${currentTurtleName}.pensize(${valueToCode(block, 'SIZE', '1')})\n`;
    PY['t_color'] = block => {
        const v = valueToCode(block, 'COLOR', '"black"');
        const quoted = (/^['"]/.test(v) ? v : `"${v}"`);
        return `${currentTurtleName}.pencolor(${quoted})\n`;
    };
    PY['t_square'] = block => {
        const a = valueToCode(block, 'A', '50');
        return `for _ in range(4):\n    ${currentTurtleName}.forward(${a})\n    ${currentTurtleName}.right(90)\n`;
    };
    PY['t_circle'] = block => `${currentTurtleName}.circle(${valueToCode(block, 'R', '50')})\n`;

    PY['t_fillcolor_manual'] = function(block) {
        const v = valueToCode(block, 'COLOR', '"black"');
        const quoted = (/^['"]/.test(v) ? v : `"${v}"`);
        return `${currentTurtleName}.fillcolor(${quoted})\n`;
    };
    PY['t_fillcolor_list'] = function(block) {
        return `${currentTurtleName}.fillcolor("${block.getFieldValue('COLOR')}")\n`;
    };
    PY['t_begin_fill'] = () => `${currentTurtleName}.begin_fill()\n`;
    PY['t_end_fill'] = () => `${currentTurtleName}.end_fill()\n`;

    // ---------- "Втечу"-генератори (для round-trip код↔блоки) ----------
    PY['raw_python_line'] = block => (block.getFieldValue('CODE') || '') + '\n';
    PY['raw_python_block'] = block => (block.getFieldValue('CODE') || '').split('\u21B5').join('\n') + '\n';
    PY['raw_python_expr'] = block => [block.getFieldValue('CODE') || '', 0];

    // Import blocks
    // Кольори import_random / import_math навмисно збігаються з кольором
    // категорій, чиї команди цей модуль "підтягує" (вимога #6: "блоки
    // import... мати колір своїх груп"): random використовується в Масивах
    // (випадковий елемент) і Math (випадкове число) — теплий помаранчевий,
    // як категорія "Масиви"; math — колір категорії "Math".
    Blockly.Blocks['import_random'] = {
        init: function() {
            this.appendDummyInput().appendField("import random");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#f97316');
            this.setTooltip(t('blktip_import_random'));
        }
    };
    PY['import_random'] = () => "import random\n";

    Blockly.Blocks['import_math'] = {
        init: function() {
            this.appendDummyInput().appendField("import math");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#10b981');
            this.setTooltip(t('blktip_import_math'));
        }
    };
    PY['import_math'] = () => "import math\n";

    // Turtle shape (векторні спрайти: pacman / penguin / star)
    Blockly.Blocks['turtle_shape'] = {
        init: function() {
            this.appendDummyInput()
                .appendField(t('blk_turtle_shape'))
                .appendField(new Blockly.FieldDropdown([
                    ["turtle", "turtle"],
                    ["circle", "circle"],
                    ["arrow", "arrow"],
                    ["classic", "classic"],
                    ["square", "square"],
                    ["triangle", "triangle"],
                    ["🟡 pacman", "pacman"],
                    ["🐧 penguin", "penguin"],
                    ["⭐ star", "star"]
                ]), "SHAPE");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#e8b202');
            this.setTooltip(t('blktip_turtle_shape'));
        }
    };
    PY['turtle_shape'] = block => {
        const shape = block.getFieldValue('SHAPE');
        if (VECTOR_SHAPES[shape]) {
            const tuple = polygonToPyTuple(VECTOR_SHAPES[shape]());
            return `turtle.register_shape("${shape}", ${tuple})\n${currentTurtleName}.shape("${shape}")\n`;
        }
        return `${currentTurtleName}.shape("${shape}")\n`;
    };

    // Print and text
    Blockly.Blocks['print'] = {
        init: function() {
            this.appendValueInput("VALUE").setCheck(null).appendField("print");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#8059ff');
            this.setTooltip(t('blktip_print'));
        }
    };
    PY['print'] = block => `print(${valueToCode(block, 'VALUE', '""')})\n`;

    Blockly.Blocks['text_literal'] = {
        init: function() {
            this.appendDummyInput().appendField(new Blockly.FieldTextInput(t('blk_text_literal_default')), "TEXT");
            this.setOutput(true, "String");
            this.setColour('#22c55e');
            this.setTooltip(t('blktip_text_literal'));
        }
    };
    PY['text_literal'] = block => {
        const text = block.getFieldValue('TEXT') || "";
        const safe = text.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        return [`"${safe}"`, 0];
    };
    // FIX: стандартний вбудований блок Blockly "text" (використовується
    // у shadow-полях toolbox/прикладу) — окремий тип від нашого
    // text_literal, і без цього генератора його значення просто губилось.
    PY['text'] = block => {
        const text = block.getFieldValue('TEXT') || "";
        const safe = text.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        return [`"${safe}"`, 0];
    };

    // Math blocks
    PY['math_number'] = block => block.getFieldValue('NUM');
    PY['math_arithmetic'] = block => {
        const OPERATORS = { ADD: '+', MINUS: '-', MULTIPLY: '*', DIVIDE: '/', POWER: '**' };
        const op = OPERATORS[block.getFieldValue('OP')];
        const arg0 = valueToCode(block, 'A', '0');
        const arg1 = valueToCode(block, 'B', '0');
        return [`(${arg0} ${op} ${arg1})`, 0];
    };
    PY['math_random_int'] = block => {
        const from = valueToCode(block, 'FROM', '0');
        const to = valueToCode(block, 'TO', '10');
        return [`random.randint(${from}, ${to})`, 0];
    };
    PY['math_change'] = block => {
        const varName = block.getField('VAR') ? block.getField('VAR').getText() : 'x';
        const delta = valueToCode(block, 'DELTA', '1');
        return `${varName} = ${varName} + ${delta}\n`;
    };
    PY['text_join'] = block => {
        const parts = [];
        let i = 0;
        while (block.getInput('ADD' + i)) {
            parts.push(`str(${valueToCode(block, 'ADD' + i, '""')})`);
            i++;
        }
        return [parts.length ? parts.join(' + ') : '""', 0];
    };
    PY['text_length'] = block => [`len(${valueToCode(block, 'VALUE', '""')})`, 0];

    // ---------- Група "Введення/Input" (бузковий колір, овальна форма) ----------
    // Усі 4 блоки — value-блоки (setOutput, без previous/next statement),
    // тому в рендерері 'zelos' (див. initializeWorkspace) вони автоматично
    // малюються як заокруглені "репортери" (овальна форма), так само як
    // text_literal вище — без previous/next Blockly не додає "плоских"
    // країв блоку команди.
    const INPUT_GROUP_COLOUR = '#c8a2c8'; // бузковий (лілова)

    Blockly.Blocks['input_value'] = {
        init: function() {
            this.appendValueInput('PROMPT').setCheck(null).appendField('input');
            this.setOutput(true, 'String');
            this.setColour(INPUT_GROUP_COLOUR);
            this.setTooltip(t('blktip_input_value'));
        }
    };
    PY['input_value'] = block => [`input(${valueToCode(block, 'PROMPT', '""')})`, 0];

    Blockly.Blocks['to_int'] = {
        init: function() {
            this.appendValueInput('VALUE').setCheck(null).appendField('int');
            this.setOutput(true, 'Number');
            this.setColour(INPUT_GROUP_COLOUR);
            this.setTooltip(t('blktip_to_int'));
        }
    };
    PY['to_int'] = block => [`int(${valueToCode(block, 'VALUE', '0')})`, 0];

    Blockly.Blocks['to_float'] = {
        init: function() {
            this.appendValueInput('VALUE').setCheck(null).appendField('float');
            this.setOutput(true, 'Number');
            this.setColour(INPUT_GROUP_COLOUR);
            this.setTooltip(t('blktip_to_float'));
        }
    };
    PY['to_float'] = block => [`float(${valueToCode(block, 'VALUE', '0')})`, 0];

    Blockly.Blocks['to_str'] = {
        init: function() {
            this.appendValueInput('VALUE').setCheck(null).appendField('str');
            this.setOutput(true, 'String');
            this.setColour(INPUT_GROUP_COLOUR);
            this.setTooltip(t('blktip_to_str'));
        }
    };
    PY['to_str'] = block => [`str(${valueToCode(block, 'VALUE', '0')})`, 0];
    PY['math_modulo'] = block => [`(${valueToCode(block, 'DIVIDEND', '0')} % ${valueToCode(block, 'DIVISOR', '1')})`, 0];
    // Ділення на ціле (floor division): a // b. Тулбокс і парсер — як у math_modulo.
    Blockly.Blocks['math_floordiv'] = {
        init: function() {
            // Порядок: "Ціле ділення" [A] // [B] — як у категорії Math (зелений).
            this.appendValueInput('DIVIDEND').setCheck('Number').appendField(t('blk_math_floordiv'));
            this.appendValueInput('DIVISOR').setCheck('Number').appendField('//');
            this.setInputsInline(true);
            this.setOutput(true, 'Number');
            this.setColour('#10b981');
            this.setTooltip(t('blktip_math_floordiv'));
        }
    };
    PY['math_floordiv'] = block => [`(${valueToCode(block, 'DIVIDEND', '0')} // ${valueToCode(block, 'DIVISOR', '1')})`, 0];
    PY['math_round'] = block => {
        const op = block.getFieldValue('OP');
        const v = valueToCode(block, 'NUM', '0');
        if (op === 'ROUNDUP') return [`math.ceil(${v})`, 0];
        if (op === 'ROUNDDOWN') return [`math.floor(${v})`, 0];
        return [`round(${v})`, 0];
    };
    PY['math_single'] = block => {
        const op = block.getFieldValue('OP');
        const v = valueToCode(block, 'NUM', '0');
        const OPS = {
            ROOT: x => `math.sqrt(${x})`, ABS: x => `abs(${x})`, NEG: x => `-(${x})`,
            LN: x => `math.log(${x})`, LOG10: x => `math.log10(${x})`, EXP: x => `math.exp(${x})`,
            POW10: x => `(10 ** (${x}))`, SIN: x => `math.sin(math.radians(${x}))`,
            COS: x => `math.cos(math.radians(${x}))`, TAN: x => `math.tan(math.radians(${x}))`
        };
        return [(OPS[op] || (x => x))(v), 0];
    };
    // colour_picker прибрано: у цій збірці Blockly немає модуля "colour"
    // (Blockly.Blocks['colour_picker'] не існує), спроба відрендерити цей
    // тип у toolbox кидала "Invalid block definition for type: colour_picker",
    // що ламало внутрішній стан flyout — після цього блоки категорій
    // переставали відображатись. Якщо колись треба буде повернути візуальний
    // вибір кольору, доведеться підключити повний build Blockly з модулем
    // colour або написати власне поле-колірпікер.
    PY['variables_get'] = block => [block.getField('VAR') ? block.getField('VAR').getText() : 'x', 0];
    // Множинне присвоєння: a, b, c = x, y, z — блок з мутатором (від 2 до 6 змінних, за замовчуванням 3)
    const VAR_MIN = 2, VAR_MAX = 6;
    const VAR_DEFAULTS = ['a', 'b', 'c', 'd', 'e', 'f'];
    Blockly.Blocks['var_assign_container'] = {
        init: function () {
            this.setColour('#2563eb');
            this.appendDummyInput().appendField(t('blk_va_container'));
            this.appendStatementInput('STACK');
        }
    };
    Blockly.Blocks['var_assign_item'] = {
        init: function () {
            this.setColour('#2563eb');
            this.appendDummyInput().appendField(t('blk_va_item'));
            this.setPreviousStatement(true);
            this.setNextStatement(true);
        }
    };
    Blockly.Blocks['var_assign_n'] = {
        init: function () {
            this.itemCount_ = 3;
            this.mode_ = 'VALUES';
            this.setColour('#2563eb');
            this.setPreviousStatement(true);
            this.setNextStatement(true);
            this.setInputsInline(true);
            this.setMutator(new Blockly.icons.MutatorIcon(['var_assign_item'], this));
            this.updateShape_();
        },
        mutationToDom: function () {
            const m = Blockly.utils.xml.createElement('mutation');
            m.setAttribute('items', String(this.itemCount_));
            m.setAttribute('mode', this.mode_);
            return m;
        },
        domToMutation: function (xmlElement) {
            const n = parseInt(xmlElement.getAttribute('items'), 10);
            if (!isNaN(n)) this.itemCount_ = Math.max(VAR_MIN, Math.min(VAR_MAX, n));
            this.mode_ = xmlElement.getAttribute('mode') === 'UNPACK' ? 'UNPACK' : 'VALUES';
            this.updateShape_();
        },
        decompose: function (workspace) {
            const container = workspace.newBlock('var_assign_container');
            if (workspace.rendered) container.initSvg();
            let conn = container.getInput('STACK').connection;
            for (let i = 0; i < this.itemCount_; i++) {
                const item = workspace.newBlock('var_assign_item');
                if (workspace.rendered) item.initSvg();
                conn.connect(item.previousConnection);
                conn = item.nextConnection;
            }
            return container;
        },
        compose: function (containerBlock) {
            let n = 0;
            let item = containerBlock.getInputTargetBlock('STACK');
            while (item) { n++; item = item.nextConnection && item.nextConnection.targetBlock(); }
            this.itemCount_ = Math.max(VAR_MIN, Math.min(VAR_MAX, n));
            this.updateShape_();
        },
        setMode_: function (mode) {
            if (mode === this.mode_) return;
            this.mode_ = mode;
            this.updateShape_();
        },
        // Перебудова входів: імена змінних і підключені значення зберігаються
        updateShape_: function () {
            const names = [];
            const kept = [];
            for (let i = 0; i < VAR_MAX; i++) {
                const f = this.getField('VAR' + i);
                names.push(f ? f.getText() : null);
                const target = this.getInputTargetBlock('V' + i);
                kept.push(target);
                if (target) target.unplug();
            }
            this.inputList.slice().forEach(inp => this.removeInput(inp.name, true));
            const head = this.appendDummyInput('HEAD');
            for (let i = 0; i < this.itemCount_; i++) {
                if (i > 0) head.appendField(',');
                head.appendField(new Blockly.FieldVariable(names[i] || VAR_DEFAULTS[i]), 'VAR' + i);
            }
            head.appendField('=');
            head.appendField(new Blockly.FieldDropdown([
                [t('blk_va_values'), 'VALUES'],
                [t('blk_va_unpack'), 'UNPACK']
            ], function (v) { this.getSourceBlock().setMode_(v); }), 'MODE');
            this.getField('MODE').setValue(this.mode_);
            const count = this.mode_ === 'UNPACK' ? 1 : this.itemCount_;
            for (let i = 0; i < count; i++) {
                const input = this.appendValueInput('V' + i);
                if (i > 0) input.appendField(',');
                if (kept[i] && kept[i].outputConnection) input.connection.connect(kept[i].outputConnection);
            }
        }
    };
    PY['var_assign_n'] = block => {
        const names = [];
        for (let i = 0; i < block.itemCount_; i++) {
            const f = block.getField('VAR' + i);
            names.push(f ? f.getText() : 'x');
        }
        if (block.mode_ === 'UNPACK') return `${names.join(', ')} = ${valueToCode(block, 'V0', '0')}\n`;
        const vals = [];
        for (let i = 0; i < block.itemCount_; i++) vals.push(valueToCode(block, 'V' + i, '0'));
        return `${names.join(', ')} = ${vals.join(', ')}\n`;
    };
    // Кортеж (a, b, …): блок з мутатором, як у списку (від 0 до 8 елементів, за замовчуванням 2)
    // Зріз t[a:b] — окремо: входи A і B необов'язкові
    Blockly.defineBlocksWithJsonArray([{ type: 'seq_slice', message0: '%1 [ %2 : %3 ]', args0: [
        { type: 'input_value', name: 'T' }, { type: 'input_value', name: 'A' }, { type: 'input_value', name: 'B' }
    ], output: null, colour: '#64748b', inputsInline: true, tooltip: 't[a:b]' }]);
    PY['seq_slice'] = block => {
        const a = block.getInputTargetBlock('A') ? valueToCode(block, 'A', '0') : '';
        const b = block.getInputTargetBlock('B') ? valueToCode(block, 'B', '0') : '';
        return [`${valueToCode(block, 'T', '()')}[${a}:${b}]`, 0];
    };
    // Визначення блоків з таблиці (JSON для Blockly) і генератори
    BLOCK_TABLE.forEach(row => {
        const args0 = row.args.map(a => (a.kind === 'value'
            ? { type: 'input_value', name: a.name }
            : { type: 'field_dropdown', name: a.name, options: a.options.map(o => [o, o]) }));
        Blockly.defineBlocksWithJsonArray([{ type: row.type, message0: row.message, args0,
            output: null, colour: '#64748b', inputsInline: true, tooltip: row.tooltip }]);
        PY[row.type] = block => {
            const code = row.template.replace(/\{(\w+)\}/g, (_, name) => {
                const a = row.args.find(x => x.name === name);
                if (a && a.kind === 'dropdown') return block.getFieldValue(name);
                return valueToCode(block, name, '0');
            });
            return [code, 0];
        };
    });
    const TUP_MIN = 0, TUP_MAX = 8;
    Blockly.Blocks['tuple_container'] = {
        init: function () {
            this.setColour('#64748b');
            this.appendDummyInput().appendField(t('blk_tup_container'));
            this.appendStatementInput('STACK');
        }
    };
    Blockly.Blocks['tuple_item'] = {
        init: function () {
            this.setColour('#64748b');
            this.appendDummyInput().appendField(t('blk_tup_item'));
            this.setPreviousStatement(true);
            this.setNextStatement(true);
        }
    };
    Blockly.Blocks['py_tuple'] = {
        init: function () {
            this.itemCount_ = 2;
            this.setColour('#64748b');
            this.setOutput(true, null);
            this.setInputsInline(true);
            this.setMutator(new Blockly.icons.MutatorIcon(['tuple_item'], this));
            this.updateShape_();
        },
        mutationToDom: function () {
            const m = Blockly.utils.xml.createElement('mutation');
            m.setAttribute('items', String(this.itemCount_));
            return m;
        },
        domToMutation: function (xmlElement) {
            const n = parseInt(xmlElement.getAttribute('items'), 10);
            if (!isNaN(n)) this.itemCount_ = Math.max(TUP_MIN, Math.min(TUP_MAX, n));
            this.updateShape_();
        },
        decompose: function (workspace) {
            const container = workspace.newBlock('tuple_container');
            if (workspace.rendered) container.initSvg();
            let conn = container.getInput('STACK').connection;
            for (let i = 0; i < this.itemCount_; i++) {
                const item = workspace.newBlock('tuple_item');
                if (workspace.rendered) item.initSvg();
                conn.connect(item.previousConnection);
                conn = item.nextConnection;
            }
            return container;
        },
        compose: function (containerBlock) {
            let n = 0;
            let item = containerBlock.getInputTargetBlock('STACK');
            while (item) { n++; item = item.nextConnection && item.nextConnection.targetBlock(); }
            this.itemCount_ = Math.max(TUP_MIN, Math.min(TUP_MAX, n));
            this.updateShape_();
        },
        // Перебудова входів: підключені значення зберігаються
        updateShape_: function () {
            const kept = [];
            for (let i = 0; i < TUP_MAX; i++) {
                const target = this.getInputTargetBlock('T' + i);
                kept.push(target);
                if (target) target.unplug();
            }
            this.inputList.slice().forEach(inp => this.removeInput(inp.name, true));
            if (this.itemCount_ === 0) {
                this.appendDummyInput('EMPTY').appendField('()');
                return;
            }
            let last = null;
            for (let i = 0; i < this.itemCount_; i++) {
                const input = this.appendValueInput('T' + i);
                input.appendField(i === 0 ? '(' : ',');
                if (kept[i] && kept[i].outputConnection) input.connection.connect(kept[i].outputConnection);
                last = input;
            }
            last.appendField(this.itemCount_ === 1 ? ',)' : ')');
        }
    };
    PY['py_tuple'] = block => {
        const vals = [];
        for (let i = 0; i < block.itemCount_; i++) vals.push(valueToCode(block, 'T' + i, '0'));
        if (vals.length === 0) return ['()', 0];
        if (vals.length === 1) return [`(${vals[0]},)`, 0];
        return [`(${vals.join(', ')})`, 0];
    };
    PY['var_assign3'] = block => {
        const names = ['VAR1', 'VAR2', 'VAR3'].map(f => (block.getField(f) ? block.getField(f).getText() : 'x'));
        return `${names.join(', ')} = ${valueToCode(block, 'A', '0')}, ${valueToCode(block, 'B', '0')}, ${valueToCode(block, 'C', '0')}\n`;
    };
    PY['variables_set'] = block => {
        const varName = block.getField('VAR') ? block.getField('VAR').getText() : 'x';
        return `${varName} = ${valueToCode(block, 'VALUE', '0')}\n`;
    };
    PY['controls_flow_statements'] = block => (block.getFieldValue('FLOW') === 'BREAK' ? 'break\n' : 'continue\n');

    // ---------- Масиви / списки (Arrays / lists) ----------
    // lists_create_with — вбудований блок Blockly з mutator'ом (шестерня),
    // що дозволяє додавати/прибирати "комірки" (+/-) для елементів списку.
    // Це і є "блок з комірками та плюсиком" для формування списку.
    PY['lists_create_with'] = block => {
        const parts = [];
        let i = 0;
        while (block.getInput('ADD' + i)) {
            parts.push(valueToCode(block, 'ADD' + i, '0'));
            i++;
        }
        return [`[${parts.join(', ')}]`, 0];
    };
    PY['lists_length'] = block => [`len(${valueToCode(block, 'VALUE', '[]')})`, 0];
    PY['lists_isEmpty'] = block => [`(len(${valueToCode(block, 'VALUE', '[]')}) == 0)`, 0];
    PY['lists_indexOf'] = block => {
        const end = block.getFieldValue('END');
        const list = valueToCode(block, 'VALUE', '[]');
        const find = valueToCode(block, 'FIND', '0');
        if (end === 'LAST') {
            return [`(len(${list}) - ${list}[::-1].index(${find}) if ${find} in ${list} else 0)`, 0];
        }
        return [`((${list}.index(${find}) + 1) if ${find} in ${list} else 0)`, 0];
    };
    PY['lists_getIndex'] = block => {
        const mode = block.getFieldValue('MODE');   // GET / GET_REMOVE / REMOVE
        const where = block.getFieldValue('WHERE'); // FROM_START / FROM_END / FIRST / LAST / RANDOM
        const list = valueToCode(block, 'VALUE', '[]');
        const at = (where === 'FROM_START' || where === 'FROM_END') ? valueToCode(block, 'AT', '1') : null;
        const pyIndex = () => {
            if (where === 'FIRST') return `${list}.pop(0)`;
            if (where === 'LAST') return `${list}.pop()`;
            if (where === 'RANDOM') return `${list}.pop(random.randrange(len(${list})))`;
            if (where === 'FROM_END') return `${list}.pop(-(${at}))`;
            return `${list}.pop((${at}) - 1)`;
        };
        if (mode === 'REMOVE') return pyIndex() + '\n';
        if (mode === 'GET_REMOVE') return [pyIndex(), 0];
        if (where === 'FIRST') return [`${list}[0]`, 0];
        if (where === 'LAST') return [`${list}[-1]`, 0];
        if (where === 'RANDOM') return [`random.choice(${list})`, 0];
        if (where === 'FROM_END') return [`${list}[-(${at})]`, 0];
        return [`${list}[(${at}) - 1]`, 0];
    };
    PY['lists_setIndex'] = block => {
        const where = block.getFieldValue('WHERE');
        const list = valueToCode(block, 'LIST', '[]');
        const value = valueToCode(block, 'TO', '0');
        const at = (where === 'FROM_START' || where === 'FROM_END') ? valueToCode(block, 'AT', '1') : null;
        if (where === 'FIRST') return `${list}[0] = ${value}\n`;
        if (where === 'LAST') return `${list}[-1] = ${value}\n`;
        if (where === 'RANDOM') return `${list}[random.randrange(len(${list}))] = ${value}\n`;
        if (where === 'FROM_END') return `${list}[-(${at})] = ${value}\n`;
        return `${list}[(${at}) - 1] = ${value}\n`;
    };

    // Logic blocks
    PY['logic_compare'] = block => {
        const OPERATORS = { EQ: '==', NEQ: '!=', LT: '<', LTE: '<=', GT: '>', GTE: '>=' };
        const op = OPERATORS[block.getFieldValue('OP')];
        const arg0 = valueToCode(block, 'A', '0');
        const arg1 = valueToCode(block, 'B', '0');
        return [`(${arg0} ${op} ${arg1})`, 0];
    };
    PY['logic_boolean'] = block => [(block.getFieldValue('BOOL') === 'TRUE') ? 'True' : 'False', 0];

    // ===== Control structures (elseif/else через mutator) =====
    PY['controls_if'] = function(block) {
        let n = 0, code = '';
        do {
            const cond = valueToCode(block, 'IF' + n, 'False');
            const branch = statementToCode(block, 'DO' + n);
            code += (n === 0 ? 'if ' : 'elif ') + cond + ':\n' + branch;
            n++;
        } while (block.getInput('IF' + n));
        if (block.getInput('ELSE')) {
            code += 'else:\n' + statementToCode(block, 'ELSE');
        }
        return code;
    };
    PY['controls_ifelse'] = function(block) { return PY['controls_if'](block); };

    PY['controls_whileUntil'] = block => {
        const mode = block.getFieldValue('MODE');
        let cond = valueToCode(block, 'BOOL', 'False');
        if (mode === 'UNTIL') cond = `not (${cond})`;
        return `while ${cond}:\n${statementToCode(block, 'DO')}`;
    };

    PY['controls_repeat_ext'] = block => {
        const repeats = valueToCode(block, 'TIMES', '0');
        return `for _ in range(${repeats}):\n${statementToCode(block, 'DO')}`;
    };

    // Межа range() (ЕКСКЛЮЗИВНА) для TO-поля (ІНКЛЮЗИВНЕ). Виводимо ЧИСТІ
    // форми: range(n), range(a, b), range(a, b, c) — а не "range(0, n - 1 + 1, 1)".
    // Симетрично до rangeStopToBlockTo() у workspace.js, щоб код→блоки→код
    // не змінював цикл при кожній синхронізації.
    function forStopCode(block) {
        const toBlock = block.getInputTargetBlock('TO');
        if (!toBlock) return '11'; // дефолт TO=10 (включно) → 11 (виключно)
        if (toBlock.type === 'math_number') {
            const n = Number(toBlock.getFieldValue('NUM'));
            if (Number.isFinite(n)) return String(n + 1);
        }
        if (toBlock.type === 'math_arithmetic' && toBlock.getFieldValue('OP') === 'MINUS') {
            const b = toBlock.getInputTargetBlock('B');
            if (b && b.type === 'math_number' && Number(b.getFieldValue('NUM')) === 1) {
                return valueToCode(toBlock, 'A', '0');
            }
        }
        return `${valueToCode(block, 'TO', '10')} + 1`;
    }

    PY['controls_for'] = function(block) {
        const varField = block.getField('VAR');
        const varName = varField ? varField.getText() : 'i';
        // valueToCode для числа повертає число, тож порівнюємо рядки (String)
        const from = String(valueToCode(block, 'FROM', '0'));
        const by = String(valueToCode(block, 'BY', '1'));
        const stop = forStopCode(block);
        // Коротка форма, як у коді користувача: range(N), range(A, B) або range(A, B, C)
        let args;
        if (by === '1') args = from === '0' ? stop : `${from}, ${stop}`;
        else args = `${from}, ${stop}, ${by}`;
        return `for ${varName} in range(${args}):\n${statementToCode(block, 'DO')}`;
    };

    // Цикл по елементах: for x in t: (тіло — стандартна послідовність інструкцій)
    Blockly.defineBlocksWithJsonArray([{ type: 'loop_each', message0: 'for %1 in %2', args0: [
        { type: 'field_variable', name: 'VAR', variable: 'item' },
        { type: 'input_value', name: 'LIST' }
    ], message1: 'do %1', args1: [{ type: 'input_statement', name: 'DO' }],
    previousStatement: null, nextStatement: null, colour: '#f59e0b', tooltip: 'for x in t:' }]);
    // Виклик name(аргументи) з мутатором: позиційні і іменовані (name=) аргументи.
    // Два варіанти: py_call (оператор, напр. print) і py_callv (значення, напр. f(a, timeout=5)).
    Blockly.Blocks['kw_container'] = { init: function () {
        this.setColour('#8b5cf6');
        this.appendDummyInput().appendField(t('blk_kw_container'));
        this.appendStatementInput('STACK');
    } };
    Blockly.Blocks['kw_item'] = { init: function () {
        this.setColour('#8b5cf6');
        this.appendDummyInput().appendField(t('blk_kw_item')).appendField(new Blockly.FieldTextInput(''), 'NAME');
        this.setPreviousStatement(true);
        this.setNextStatement(true);
    } };
    const KW_MAX = 8;
    const callBlock = (type, isStatement) => {
        Blockly.Blocks[type] = {
            init: function () {
                this.argNames_ = [];
                this.setColour('#8b5cf6');
                if (isStatement) { this.setPreviousStatement(true); this.setNextStatement(true); }
                else this.setOutput(true, null);
                this.setInputsInline(true);
                this.setMutator(new Blockly.icons.MutatorIcon(['kw_item'], this));
                this.updateShape_();
            },
            mutationToDom: function () {
                const m = Blockly.utils.xml.createElement('mutation');
                m.setAttribute('args', String(this.argNames_.length));
                m.setAttribute('names', this.argNames_.join('|'));
                return m;
            },
            domToMutation: function (xmlElement) {
                const attr = xmlElement.getAttribute('names');
                let names = attr !== null ? attr.split('|') : [];
                const n = parseInt(xmlElement.getAttribute('args'), 10);
                if (!isNaN(n)) {
                    names = names.slice(0, n);
                    while (names.length < n) names.push('');
                } else if (attr === '') {
                    names = [];
                }
                this.argNames_ = names.slice(0, KW_MAX);
                this.updateShape_();
            },
            decompose: function (workspace) {
                const container = workspace.newBlock('kw_container');
                if (workspace.rendered) container.initSvg();
                let conn = container.getInput('STACK').connection;
                this.argNames_.forEach(name => {
                    const item = workspace.newBlock('kw_item');
                    if (workspace.rendered) item.initSvg();
                    item.setFieldValue(name, 'NAME');
                    conn.connect(item.previousConnection);
                    conn = item.nextConnection;
                });
                return container;
            },
            compose: function (containerBlock) {
                const names = [];
                let item = containerBlock.getInputTargetBlock('STACK');
                while (item && names.length < KW_MAX) {
                    names.push(String(item.getFieldValue('NAME') || '').trim().replace(/[^\w]/g, ''));
                    item = item.nextConnection && item.nextConnection.targetBlock();
                }
                this.argNames_ = names;
                this.updateShape_();
            },
            updateShape_: function () {
                // Назву функції беремо ДО перебудови: поле FUNC живе у HEAD, яке видаляється
                const fn = (this.getFieldValue && this.getFieldValue('FUNC')) || (isStatement ? 'print' : 'func');
                const kept = [];
                for (let i = 0; i < KW_MAX; i++) {
                    const target = this.getInputTargetBlock('ARG' + i);
                    kept.push(target);
                    if (target) target.unplug();
                }
                this.inputList.slice().forEach(inp => this.removeInput(inp.name, true));
                const head = this.appendDummyInput('HEAD');
                // Назва — нередагований напис на блоці (білий текст на кольоровому фоні), не поле введення
                head.appendField(new Blockly.FieldLabel(fn), 'FUNC');
                head.appendField('(');
                this.argNames_.forEach((name, i) => {
                    const input = this.appendValueInput('ARG' + i);
                    if (i > 0) input.appendField(',');
                    if (name) input.appendField(name + '=');
                    if (kept[i] && kept[i].outputConnection) input.connection.connect(kept[i].outputConnection);
                });
                this.appendDummyInput('TAIL').appendField(')');
            },
        };
    };
    callBlock('py_call', true);
    callBlock('py_callv', false);
    const kwCode = block => {
        const fn = String(block.getFieldValue('FUNC') || 'print').replace(/[^\w.]/g, '') || 'print';
        const parts = (block.argNames_ || []).map((name, i) => {
            const v = valueToCode(block, 'ARG' + i, 'None');
            return name ? name + '=' + v : v;
        });
        return `${fn}(${parts.join(', ')})`;
    };
    PY['py_call'] = block => kwCode(block) + '\n';
    PY['py_callv'] = block => [kwCode(block), 0];
    // Pin(n) як значення (пункт 2): MOD — префікс machine. або без нього (пункт 6: стиль імпорту)
    Blockly.defineBlocksWithJsonArray([{ type: 'py_pin', message0: '%1 Pin ( %2 )',
        args0: [
            { type: 'field_dropdown', name: 'MOD', options: [['', ''], ['machine.', 'machine.']] },
            { type: 'input_value', name: 'NUM' },
        ], output: null, colour: '#64748b', inputsInline: true, tooltip: 'Pin(number)' }]);
    PY['py_pin'] = block => [`${block.getFieldValue('MOD') || ''}Pin(${valueToCode(block, 'NUM', '0')})`, 0];
    // Рядок з підстановкою: "шаблон".format(a, b, c) (пункт 3)
    Blockly.defineBlocksWithJsonArray([{ type: 'py_format', message0: '%1 .format( %2 , %3 , %4 )',
        args0: [
            { type: 'input_value', name: 'TEXT' },
            { type: 'input_value', name: 'A1' },
            { type: 'input_value', name: 'A2' },
            { type: 'input_value', name: 'A3' },
        ], output: null, colour: '#64748b', inputsInline: true, tooltip: '"text".format(a, b, c)' }]);
    PY['py_format'] = block => {
        const args = ['A1', 'A2', 'A3'].filter(n => block.getInputTargetBlock(n)).map(n => valueToCode(block, n, '0'));
        return [`${valueToCode(block, 'TEXT', '""')}.format(${args.join(', ')})`, 0];
    };
    // from модуль import назви (пункт 4)
    Blockly.defineBlocksWithJsonArray([{ type: 'py_from_import', message0: 'from %1 import %2',
        args0: [
            { type: 'field_input', name: 'MODULE', text: 'machine' },
            { type: 'field_input', name: 'NAMES', text: 'Pin' },
        ], previousStatement: null, nextStatement: null, colour: '#16a34a', tooltip: 'from module import names' }]);
    PY['py_from_import'] = block => {
        const mod = String(block.getFieldValue('MODULE') || 'module').replace(/[^\w.]/g, '');
        const names = String(block.getFieldValue('NAMES') || '').split(',').map(x => x.trim().replace(/[^\w]/g, '')).filter(Boolean).join(', ');
        return `from ${mod} import ${names || '*'}\n`;
    };
    // Шина I2C / SoftI2C з іменованими аргументами scl=, sda=, freq= (і номером шини для I2C)
    Blockly.defineBlocksWithJsonArray([{ type: 'py_i2c', message0: '%1 %2 ( %3 scl= %4 sda= %5 freq= %6 )',
        args0: [
            { type: 'field_dropdown', name: 'MOD', options: [['', ''], ['machine.', 'machine.']] },
            { type: 'field_dropdown', name: 'KIND', options: [['I2C', 'I2C'], ['SoftI2C', 'SoftI2C']] },
            { type: 'field_input', name: 'BUS', text: '0' },
            { type: 'input_value', name: 'SCL' },
            { type: 'input_value', name: 'SDA' },
            { type: 'input_value', name: 'FREQ' },
        ],
        output: null, colour: '#64748b', inputsInline: true, tooltip: 'I2C(bus, scl=, sda=, freq=) / SoftI2C(scl=, sda=)' }]);
    PY['py_i2c'] = block => {
        const mod = block.getFieldValue('MOD') || '';
        const kind = block.getFieldValue('KIND');
        const args = [];
        if (kind === 'I2C') args.push(String(block.getFieldValue('BUS') || '0').trim());
        args.push('scl=' + valueToCode(block, 'SCL', 'Pin(22)'));
        args.push('sda=' + valueToCode(block, 'SDA', 'Pin(21)'));
        if (block.getInputTargetBlock('FREQ')) args.push('freq=' + valueToCode(block, 'FREQ', '400000'));
        return [`${mod}${kind}(${args.join(', ')})`, 0];
    };
    // try / except — конструкція обробки помилок (розділ «Логіка»)
    Blockly.defineBlocksWithJsonArray([{ type: 'py_try', message0: 'try', message1: 'do %1',
        args1: [{ type: 'input_statement', name: 'TRY' }],
        message2: 'except %1 as %2', args2: [{ type: 'field_dropdown', name: 'EXC',
            options: [['(any)', ''], ...TRY_EXCEPTIONS.map(e => [e, e])] }, { type: 'field_input', name: 'AS', text: '' }],
        message3: 'do %1', args3: [{ type: 'input_statement', name: 'EXCEPT' }],
        previousStatement: null, nextStatement: null, colour: '#eab308', tooltip: 'try: ... except: ...' }]);
    PY['py_try'] = block => {
        const ex = block.getFieldValue('EXC');
        const body = s => s || '    pass\n';
        // «as e» додається лише коли вказано ім'я; без вибраного винятку беремо Exception (except as e — не Python)
        const asName = (block.getFieldValue('AS') || '').trim().replace(/[^A-Za-z0-9_]/g, '_');
        const head = asName ? `except ${ex || 'Exception'} as ${asName}` : `except${ex ? ' ' + ex : ''}`;
        return `try:\n${body(statementToCode(block, 'TRY'))}${head}:\n${body(statementToCode(block, 'EXCEPT'))}`;
    };
    PY['loop_each'] = block => {
        const v = block.getField('VAR') ? block.getField('VAR').getText() : 'item';
        return `for ${v} in ${valueToCode(block, 'LIST', '[]')}:\n${statementToCode(block, 'DO')}`;
    };

    // Оператор import X — модуль текстом (machine, neopixel, time, webserver …)
    Blockly.defineBlocksWithJsonArray([{ type: 'py_import', message0: 'import %1', args0: [
        { type: 'field_dropdown', name: 'MODULE', options: IMPORT_MODULES.map(m => [m, m]) }
    ], previousStatement: null, nextStatement: null, colour: '#16a34a', tooltip: 'import module' }]);
    PY['py_import'] = block => `import ${block.getFieldValue('MODULE')}\n`;
    // Виклик методу як оператор: obj.method(args). Аргументи — текстом (точний роундтрип);
    // окремі комірки для аргументів з'являться разом з мутатором.
    Blockly.defineBlocksWithJsonArray([{ type: 'py_method_call', message0: '%1 . %2 ( %3 )', args0: [
        { type: 'field_input', name: 'OBJ', text: 'obj' },
        { type: 'field_input', name: 'METHOD', text: 'method' },
        { type: 'field_input', name: 'ARGS', text: '' }
    ], previousStatement: null, nextStatement: null, colour: '#8b5cf6', tooltip: 'obj.method(args)' }]);
    PY['py_method_call'] = block => `${block.getFieldValue('OBJ')}.${block.getFieldValue('METHOD')}(${(block.getFieldValue('ARGS') || '').trim()})\n`;
    // Виклик функції або методу як значення: machine.Pin(2, machine.Pin.OUT). Аргументи — текстом.
    Blockly.defineBlocksWithJsonArray([{ type: 'py_call_value', message0: '%1 . %2 ( %3 )', args0: [
        { type: 'field_input', name: 'OBJ', text: 'machine' },
        { type: 'field_input', name: 'METHOD', text: 'Pin' },
        { type: 'field_input', name: 'ARGS', text: '' }
    ], output: null, colour: '#8b5cf6', inputsInline: true, tooltip: 'obj.method(args) as a value' }]);
    // Властивість об'єкта: r.text, sensor.value (без дужок)
    Blockly.defineBlocksWithJsonArray([{ type: 'py_attr', message0: '%1 . %2', args0: [
        { type: 'field_input', name: 'OBJ', text: 'r' }, { type: 'field_input', name: 'ATTR', text: 'text' }
    ], output: null, colour: '#a855f7', tooltip: 'object.attribute' }]);
    PY['py_attr'] = block => [`${(block.getFieldValue('OBJ') || 'r').trim()}.${(block.getFieldValue('ATTR') || 'text').trim()}`, 0];
    PY['py_call_value'] = block => [`${block.getFieldValue('OBJ')}.${block.getFieldValue('METHOD')}(${(block.getFieldValue('ARGS') || '').trim()})`, 0];
    // Умовний вираз як значення: A if C else B (дужки в коді — завжди, як для арифметики)
    Blockly.defineBlocksWithJsonArray([{ type: 'py_ifexp', message0: '%1 if %2 else %3', args0: [
        { type: 'input_value', name: 'A' }, { type: 'input_value', name: 'C' }, { type: 'input_value', name: 'B' }
    ], output: null, colour: '#64748b', inputsInline: true, tooltip: 'a if c else b' }]);
    PY['py_ifexp'] = block => [`(${valueToCode(block, 'A', '0')} if ${valueToCode(block, 'C', 'False')} else ${valueToCode(block, 'B', '0')})`, 0];
    // Оператор return: return <вираз>
    Blockly.defineBlocksWithJsonArray([{ type: 'py_return', message0: 'return %1', args0: [
        { type: 'input_value', name: 'VALUE' }
    ], previousStatement: null, nextStatement: null, colour: '#a855f7', tooltip: 'return value' }]);
    PY['py_return'] = block => `return ${valueToCode(block, 'VALUE', 'None')}\n`;

    // global x, y — оголошення глобальних змінних усередині функції
    Blockly.defineBlocksWithJsonArray([{ type: 'py_global', message0: 'global %1', args0: [
        { type: 'field_input', name: 'NAMES', text: 'x' }
    ], previousStatement: null, nextStatement: null, colour: '#a855f7', tooltip: 'global x' }]);
    PY['py_global'] = block => `global ${(block.getFieldValue('NAMES') || 'x').trim()}\n`;

    // Логічні блоки «і», «або», «не» (ядро Blockly): вирази з дужками, як і в інших бінарних блоках
    PY['logic_operation'] = block => {
        const op = block.getFieldValue('OP') === 'OR' ? 'or' : 'and';
        return [`(${valueToCode(block, 'A', 'False')} ${op} ${valueToCode(block, 'B', 'False')})`, 0];
    };
    PY['logic_negate'] = block => [`(not ${valueToCode(block, 'BOOL', 'True')})`, 0];

    // Словник: {} або {ключ: значення, …}; пари додаються розбором коду (кількість — у mutation)
    Blockly.Blocks['py_dict_create'] = {
        init: function () {
            this.items_ = 0;
            this.setOutput(true, null);
            this.setColour('#f97316');
            this.setInputsInline(true);
            this.setTooltip('dict: {} / {key: value}');
            this.rebuild_(0);
        },
        mutationToDom: function () {
            const m = Blockly.utils.xml.createElement('mutation');
            m.setAttribute('items', String(this.items_));
            return m;
        },
        domToMutation: function (xml) { this.rebuild_(parseInt(xml.getAttribute('items'), 10) || 0); },
        rebuild_: function (n) {
            this.inputList.slice().forEach(i => this.removeInput(i.name));
            this.items_ = n;
            if (n === 0) this.appendDummyInput('EMPTY').appendField('{ }');
            for (let i = 0; i < n; i++) {
                this.appendValueInput('K' + i).appendField(i === 0 ? '{' : ',');
                this.appendValueInput('V' + i).appendField(':');
            }
            if (n > 0) this.appendDummyInput('END').appendField('}');
        }
    };
    PY['py_dict_create'] = block => {
        const pairs = [];
        for (let i = 0; i < (block.items_ || 0); i++) pairs.push(`${valueToCode(block, 'K' + i, 'None')}: ${valueToCode(block, 'V' + i, 'None')}`);
        return [`{${pairs.join(', ')}}`, 0];
    };
    Blockly.defineBlocksWithJsonArray([
        { type: 'py_dict_set', message0: '%1 [ %2 ] = %3', args0: [
            { type: 'input_value', name: 'DICT' }, { type: 'input_value', name: 'KEY' }, { type: 'input_value', name: 'VALUE' }
        ], inputsInline: true, previousStatement: null, nextStatement: null, colour: '#f97316', tooltip: 'd[key] = value' },
        { type: 'py_dict_get', message0: '%1 [ %2 ]', args0: [
            { type: 'input_value', name: 'DICT' }, { type: 'input_value', name: 'KEY' }
        ], inputsInline: true, output: null, colour: '#f97316', tooltip: 'd[key]' },
        { type: 'py_join', message0: '%1 . join( %2 )', args0: [
            { type: 'input_value', name: 'SEP' }, { type: 'input_value', name: 'LIST' }
        ], inputsInline: true, output: null, colour: '#f97316', tooltip: '"sep".join(list)' }
    ]);
    PY['py_dict_set'] = block => `${valueToCode(block, 'DICT', 'd')}[${valueToCode(block, 'KEY', '""')}] = ${valueToCode(block, 'VALUE', 'None')}\n`;
    PY['py_dict_get'] = block => [`${valueToCode(block, 'DICT', 'd')}[${valueToCode(block, 'KEY', '""')}]`, 0];
    // Генератор/comprehension: вираз for змінні in джерело [if умова]; дужки: [ ], ( ) або без (аргумент виклику)
    Blockly.Blocks['py_genexpr'] = {
        init: function () {
            this.hasCond_ = false;
            this.setOutput(true, null);
            this.setColour('#f97316');
            this.setInputsInline(true);
            this.setTooltip('[expr for x in items if cond]');
            this.rebuild_(false);
        },
        mutationToDom: function () {
            const m = Blockly.utils.xml.createElement('mutation');
            m.setAttribute('cond', this.hasCond_ ? '1' : '0');
            return m;
        },
        domToMutation: function (xml) { this.rebuild_(xml.getAttribute('cond') === '1'); },
        rebuild_: function (hasCond) {
            this.inputList.slice().forEach(i => this.removeInput(i.name));
            this.hasCond_ = hasCond;
            this.appendValueInput('ITEM')
                .appendField(new Blockly.FieldDropdown([['[ ]', '[]'], ['( )', '()'], ['—', '']]), 'BR');
            this.appendValueInput('SRC').appendField('for')
                .appendField(new Blockly.FieldTextInput('x'), 'VARS').appendField('in');
            if (hasCond) this.appendValueInput('COND').appendField('if');
        }
    };
    PY['py_genexpr'] = block => {
        const br = block.getFieldValue('BR') || '';
        const vars = (block.getFieldValue('VARS') || 'x').trim().replace(/[^\w,\s()]/g, '') || 'x';
        let body = `${valueToCode(block, 'ITEM', 'x')} for ${vars} in ${valueToCode(block, 'SRC', '[]')}`;
        if (block.hasCond_) body += ` if ${valueToCode(block, 'COND', 'True')}`;
        return [br ? br[0] + body + br[1] : body, 0];
    };
    PY['py_join'] = block => [`${valueToCode(block, 'SEP', '""')}.join(${valueToCode(block, 'LIST', '[]')})`, 0];

    // Function blocks
    PY['define_function'] = function(block) {
        const func = toIdentifier(block.getFieldValue('FUNC_NAME'), 'myfunc');
        warnBlock(block, func === block.getFieldValue('FUNC_NAME').trim() ? null : t('block_warn_bad_func'));
        const rawParams = block.getFieldValue('PARAMS') || '';
        const cleanParams = rawParams.split(',').map(p => p.trim()).filter(p => p !== '').join(', ');
        return `def ${func}(${cleanParams}):\n${statementToCode(block, 'BODY')}`;
    };

    PY['call_function'] = function(block) {
        const func = block.getFieldValue('FUNC');
        const args = block.getFieldValue('ARGS') || '';
        if (!func) return '';
        const cleanArgs = args.split(',').map(a => a.trim()).filter(a => a !== '').join(', ');
        return `${func}(${cleanArgs})\n`;
    };

    PY['function_parameter'] = function(block) {
        return [block.getFieldValue('PARAM_NAME'), 0];
    };

    // ==== Допоміжні функції для функцій (define_function/call_function) ====
    function getDefinedFunctionNames() {
        if (!workspace) return [];
        return workspace.getAllBlocks(false)
            .filter(b => b.type === "define_function")
            .map(b => b.getFieldValue("FUNC_NAME"))
            .filter(n => n);
    }
    function getFunctionParameters(funcBlock) {
        if (funcBlock.type !== 'define_function') return [];
        const params = funcBlock.getFieldValue('PARAMS') || '';
        return params.split(',').map(p => p.trim()).filter(p => p !== "").map(p => [p, p]);
    }
    function findParentFunction(block) {
        let current = block.getParent();
        while (current) {
            if (current.type === 'define_function') return current;
            current = current.getParent();
        }
        return null;
    }

    // FIX: ці допоміжні функції потрібні registerFunctionBlockWatcher() поза цим замиканням
    window.getDefinedFunctionNames = getDefinedFunctionNames;
    window.getFunctionParameters = getFunctionParameters;
    window.findParentFunction = findParentFunction;

    // Однократна реєстрація слухача (винесена окремо — див.
    // registerFunctionBlockWatcher() нижче) відбувається з initializeWorkspace().
}

// Стежить за списком визначених функцій/параметрів і оновлює випадні
// списки блоків call_function/function_parameter. РЕЄСТРУЄТЬСЯ ОДИН РАЗ
// (не входить у defineBlocksAndGenerators(), яку безпечно перевикликати
// при зміні мови — інакше кожен виклик додавав би ще один дублікат
// того самого обробника).
// FIX (round-trip bug): раніше цей слухач ("workspace.addChangeListener")
// спрацьовував БЕЗУМОВНО на КОЖНУ подію зміни воркспейсу — зокрема й на
// проміжні події, що летять одна за одною під час масового
// Blockly.Xml.domToWorkspace() при завантаженні збереженого .xml
// (handleProjectFileUpload/loadLessonXml/applyCodeToBlocks/початкове
// відновлення сесії — усі 5 місць виклику domToWorkspace()). У момент,
// коли БЛОК call_function/function_parameter вже створений, а сусідній
// define_function ще не встиг повністю "прописати" своє поле
// FUNC_NAME/PARAMS (блоки завантажуються ПО ОДНОМУ), getDefinedFunctionNames()/
// getFunctionParameters() повертали неповний/порожній список — і рядок
// "if (!menu...includes(...)) field.setValue(menu[0][1])" МИТТЄВО стирав
// щойно прочитане з XML значення (FUNC="greet" → "", PARAM_NAME="name" → "").
// Той самий гандж — і для tk_create_button.ONCLICK (js/extensions/tkinter.js),
// який своїм окремим слухачем підв'язаний до того самого патерну.
//
// РІШЕННЯ: під час масового domToWorkspace() виставляти
// suppressFunctionFieldSync=true (генератор.js) — слухач тоді лише
// ОНОВЛЮЄ menuGenerator_ (щоб дропдаун показував актуальні опції), але
// НЕ чіпає збережене значення поля. Один ФІНАЛЬНИЙ прохід (уже з
// повністю завантаженим деревом блоків) виконується явно, одноразово,
// одразу після завершення завантаження — саме тоді й відкидаються
// СПРАВДІ недійсні значення (напр. виклик функції, якої більше нема).
function registerFunctionBlockWatcher() {
    function syncFunctionFields(forceReset) {
        const blocks = workspace.getAllBlocks(false);
        blocks.forEach(b => {
            if (b.type === "call_function") {
                const field = b.getField("FUNC");
                const names = getDefinedFunctionNames();
                const menu = names.length ? names.map(n => [n, n]) : [["(none)", ""]];
                field.menuGenerator_ = menu;
                if (forceReset && !menu.map(m => m[1]).includes(field.getValue())) field.setValue(menu[0][1]);
            }
            if (b.type === "function_parameter") {
                const field = b.getField("PARAM_NAME");
                const parentFunc = findParentFunction(b);
                const params = parentFunc ? getFunctionParameters(parentFunc) : [["(no params)", ""]];
                field.menuGenerator_ = params;
                if (forceReset && !params.map(p => p[1]).includes(field.getValue())) field.setValue(params[0] ? params[0][1] : "");
            }
        });
    }
    workspace.addChangeListener(() => {
        syncFunctionFields(!suppressFunctionFieldSync);
    });
    // Дає змогу викликати ОДИН фінальний, "справжній" прохід (з
    // forceReset=true) одразу після масового domToWorkspace() — з
    // місць, перелічених у коментарі вище.
    window.__syncFunctionFields = () => syncFunctionFields(true);
}

