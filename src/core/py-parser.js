/* Частина ядра (класичний скрипт браузера). Порядок підключення — index.htm. */
// py-parser.js — Підсвітка Python і розбір Python у блоки (код → блоки). Винесено з workspace.js.
// =====================================================================
// ПІДСВІТКА СИНТАКСИСУ PYTHON (вимога: "доцільно додати підсвітку тексту
// відповідно до кодування Python")
// =====================================================================
// Легкий власний підсвічувач (без зовнішніх бібліотек типу CodeMirror —
// щоб не залежати від CDN, який тут і так вже раз підводив, див. коментар
// на початку файлу). Техніка: під textarea (текст якої робимо прозорим,
// лишаючи лише каретку видимою) лежить <pre><code> з тим самим текстом,
// розфарбованим у <span>. Прокрутка й розміри синхронізуються вручну.
const PY_KEYWORDS_HL = new Set([
    'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'import', 'from',
    'as', 'break', 'continue', 'pass', 'True', 'False', 'None', 'and', 'or', 'not',
    'class', 'try', 'except', 'finally', 'with', 'lambda', 'yield', 'global', 'is'
]);
function escapeHtmlForCode(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function highlightPythonLine(line) {
    // Токенізація одного рядка: коментар / рядковий літерал / число /
    // ключове слово / виклик-функції(ідентифікатор перед "(") / інше.
    let out = '';
    let i = 0;
    const n = line.length;
    while (i < n) {
        const ch = line[i];
        if (ch === '#') {
            out += `<span class="hl-com">${escapeHtmlForCode(line.slice(i))}</span>`;
            break;
        }
        if (ch === '"' || ch === "'") {
            const quote = ch;
            let j = i + 1;
            while (j < n && line[j] !== quote) { if (line[j] === '\\') j++; j++; }
            j = Math.min(j + 1, n);
            out += `<span class="hl-str">${escapeHtmlForCode(line.slice(i, j))}</span>`;
            i = j;
            continue;
        }
        if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z_0-9]/.test(line[i - 1]))) {
            let j = i;
            while (j < n && /[0-9.]/.test(line[j])) j++;
            out += `<span class="hl-num">${escapeHtmlForCode(line.slice(i, j))}</span>`;
            i = j;
            continue;
        }
        if (/[A-Za-z_]/.test(ch)) {
            let j = i;
            while (j < n && /[A-Za-z0-9_]/.test(line[j])) j++;
            const word = line.slice(i, j);
            if (PY_KEYWORDS_HL.has(word)) {
                out += `<span class="hl-kw">${escapeHtmlForCode(word)}</span>`;
            } else if (line[j] === '(') {
                out += `<span class="hl-fn">${escapeHtmlForCode(word)}</span>`;
            } else {
                out += escapeHtmlForCode(word);
            }
            i = j;
            continue;
        }
        out += escapeHtmlForCode(ch);
        i++;
    }
    return out;
}
function highlightPython(code) {
    return code.split('\n').map(highlightPythonLine).join('\n');
}
function syncHighlightOverlay() {
    const codeEl = document.getElementById('code');
    const inner = document.getElementById('codeHighlightInner');
    if (!codeEl || !inner) return;
    // textarea завжди має закінчуватись символом нового рядка для того,
    // щоб висота <pre> збігалась (стандартний трюк цієї техніки).
    inner.innerHTML = highlightPython(codeEl.value) + '\n';
    const pre = document.getElementById('codeHighlight');
    if (pre) { pre.scrollTop = codeEl.scrollTop; pre.scrollLeft = codeEl.scrollLeft; }
}

// =====================================================================
// IMPROVEMENT #4: синхронізація Python → Blocks (двосторонній зв'язок)
// =====================================================================
// ЧЕСНО ПРО ОБМЕЖЕННЯ: довільний Python неможливо гарантовано розкласти
// назад на блоки — Blockly оперує фіксованим набором конструкцій, а
// текстовий Python необмежений. Тому нижче реалізовано розпізнавання
// саме того "бекграунд-словника" конструкцій, які вміють генерувати наші
// ж блоки (turtle-команди, if/elif/else, for/while, def, print, змінні,
// break/continue, прості вирази). Усе, що не впізнано, не губиться —
// загортається в сірий блок-заглушку "🐍 ..." зі збереженим вихідним
// текстом, щоб код і далі виконувався коректно.

function escapeXml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// БАГФІКС/ВИМОГА: коментарі в коді (як "рядок повністю коментар", так і
// "код #коментар в кінці рядка") НЕ повинні перетворюватись на блоки — їх
// просто відкидаємо ще до розпізнавання. Враховуємо рядкові літерали
// (символ "#" усередині "..."/'...' не є коментарем).
function stripInlineComment(line) {
    let inStr = null;
    for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (inStr) {
            if (c === '\\') { i++; continue; }
            if (c === inStr) inStr = null;
            continue;
        }
        if (c === '"' || c === "'") { inStr = c; continue; }
        if (c === '#') return line.slice(0, i);
    }
    return line;
}

// Рахує баланс дужок у рядку (поза рядковими літералами й коментарями) —
// потрібно, щоб зрозуміти, чи оператор ще "не закритий" і продовжується
// на наступному фізичному рядку (типово при вставці автоформатованого
// коду, де виклик функції розбито на кілька рядків, або коли дужку
// випадково перенесли на новий рядок).
function scanParenDelta(line) {
    let delta = 0, inStr = null;
    for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (inStr) {
            if (c === '\\') { i++; continue; }
            if (c === inStr) inStr = null;
            continue;
        }
        if (c === '"' || c === "'") { inStr = c; continue; }
        if (c === '(' || c === '[' || c === '{') delta++;
        if (c === ')' || c === ']' || c === '}') delta--;
    }
    return delta;
}

// Те саме, що scanParenDelta, але зберігає СТЕК відкритих дужок (а не
// лише число) — потрібно, щоб при автозакритті в кінці коду знати, ЯКІ
// саме дужки дописати і в якому порядку (вимога: "забув закрити дужку —
// дописати автоматично").
function scanBracketStack(line, stack) {
    let inStr = null;
    for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (inStr) {
            if (c === '\\') { i++; continue; }
            if (c === inStr) inStr = null;
            continue;
        }
        if (c === '"' || c === "'") { inStr = c; continue; }
        if (c === '(' || c === '[' || c === '{') stack.push(c);
        if (c === ')' || c === ']' || c === '}') stack.pop();
    }
    return stack;
}
const BRACKET_CLOSE_FOR = { '(': ')', '[': ']', '{': '}' };

// Схлопує ПОВТОРНІ пробіли всередині рядка (поза рядковими літералами) —
// вимога "недостатня/зайва кількість пробілів". Ніколи не чіпає вміст
// "..."/'...' — там пробіли можуть бути значущими.
function normalizeSpacing(text) {
    let out = '', inStr = null;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (inStr) {
            out += c;
            if (c === '\\' && i + 1 < text.length) { out += text[i + 1]; i++; continue; }
            if (c === inStr) inStr = null;
            continue;
        }
        if (c === '"' || c === "'") { inStr = c; out += c; continue; }
        if (c === ' ' && out.endsWith(' ')) continue;
        out += c;
    }
    return out;
}

// Прибирає пробіл(и) між назвою range та "(": "range (5)" → "range(5)".
// Поза рядковими літералами (вміст "..." / '...' не чіпаємо). Перевіряємо
// межу слова зліва, щоб не зачепити імена на кшталт "myrange (".
function removeSpaceBeforeRangeParen(text) {
    let out = '', inStr = null;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (inStr) {
            out += c;
            if (c === '\\' && i + 1 < text.length) { out += text[i + 1]; i++; continue; }
            if (c === inStr) inStr = null;
            continue;
        }
        if (c === '"' || c === "'") { inStr = c; out += c; continue; }
        const wordStart = i === 0 || !/\w/.test(text[i - 1]);
        if (wordStart && text.startsWith('range', i)) {
            let j = i + 5;
            while (j < text.length && text[j] === ' ') j++;
            if (j > i + 5 && text[j] === '(') {
                out += 'range(';
                i = j;
                continue;
            }
        }
        out += c;
    }
    return out;
}

// Розгортає складене присвоєння в явне: "k+=1" → "k = k + 1", "k *= n+1" → "k = k * (n+1)".
// Так код стає збіжним з канонічною формою генератора і розпізнається як
// math_change (для +) або variables_set (для інших операторів).
// Не чіпає "==", "<=", ">=", "!=", а також присвоєння за індексом (a[0] += 1).
function expandAugmentedAssignment(text) {
    const m = text.match(/^([A-Za-z_]\w*)\s*([+\-*/])=(?!=)\s*(.+)$/);
    if (!m) return text;
    const rhs = m[3].trim();
    const simple = /^[A-Za-z_0-9.]+$/.test(rhs);
    const operand = simple ? rhs : `(${rhs})`;
    return `${m[1]} = ${m[1]} ${m[2]} ${operand}`;
}

function tokenizeLines(code, quiet) {
    const rawLines = code.replace(/\t/g, '    ').split('\n')
        .map(l => l.replace(/\r$/, ''))
        .map(stripInlineComment);

    const autoFixes = []; // для спливаючого сповіщення в кутку екрана

    // БАГФІКС: рядок може бути "незавершеним" не лише через незакриту
    // дужку, а й через крапку/оператор у кінці (напр. користувач
    // випадково перейшов на новий рядок одразу після "neopixel." —
    // без жодної дужки, тому попередня перевірка стеку дужок сама по
    // собі не бачила проблеми і "губила" продовження команди).
    function endsWithContinuationToken(text) {
        const t = text.trimEnd();
        if (t === '') return false;
        if (/\bimport\s+\*$/.test(t)) return false; // "from math import *" — * тут не оператор
        if (/\.$/.test(t)) return true; // "neopixel."
        if (/(?:[+\-*/%,]|\*\*|==|!=|<=|>=|=)\s*$/.test(t)) return true; // "x =", "a +", "f(x,"
        if (/\b(and|or|not|in|is)$/.test(t)) return true;
        return false;
    }

    // КРОК 1: об'єднання рядків із незакритими дужками АБО обірваними на
    // крапці/операторі (вимога: "переніс дужки на новий рядок" — а також
    // будь-яке інше очевидно незавершене місце — автовиправлення).
    // Наприклад:
    //   btn = tk.Button(
    //       root, text="Click me"
    //   )
    // або
    //   np = neopixel.
    //   NeoPixel(machine.Pin(0), 8)
    // стають одним логічним рядком ще ДО розпізнавання команд.
    const parenMerged = [];
    const parenLine = [];   // фізичний номер першого рядка кожної логічної інструкції (для прикріплення коментарів)
    let buf = null, stack = [], bufLine = 0, rawNo = 0;
    for (const raw of rawLines) {
        rawNo++;
        if (buf === null) {
            if (raw.trim() === '') continue;
            buf = raw; bufLine = rawNo;
            stack = scanBracketStack(raw, []);
        } else {
            // Явний перенос рядка символом \ (Python line continuation):
            // прибираємо \ і приєднуємо наступний рядок.
            if (/\\\s*$/.test(buf)) buf = buf.replace(/\\\s*$/, '');
            // Якщо попередній рядок обірвався на "." — приєднуємо БЕЗ
            // пробілу (щоб лишилось "neopixel.NeoPixel(...)", а не
            // "neopixel. NeoPixel(...)" — друге теж технічно валідний
            // Python, але перше однозначно збігається з тим, що генерують
            // наші ж блоки, і його гарантовано розпізнають усі регулярки).
            buf += (/\.$/.test(buf.trimEnd()) ? '' : ' ') + raw.trim();
            scanBracketStack(raw, stack);
            autoFixes.push('merged_broken_line');
        }
        if (stack.length > 0 || endsWithContinuationToken(buf) || /\\\s*$/.test(buf)) continue; // ще не завершено — чекаємо продовження
        parenMerged.push(buf); parenLine.push(bufLine);
        buf = null; stack = [];
    }
    if (buf !== null) {
        // Дійшли до кінця коду, а дужка так і лишилась незакритою — це і є
        // "забув закрити дужку": дописуємо відповідні закривальні символи
        // автоматично (в правильному порядку) замість того, щоб залишити
        // оператор зламаним.
        if (stack.length > 0) {
            const closing = stack.slice().reverse().map(c => BRACKET_CLOSE_FOR[c]).join('');
            buf += closing;
            autoFixes.push('autoclosed_bracket');
        }
        parenMerged.push(buf); parenLine.push(bufLine);
    }

    // КРОК 2: захист від "розірваних" операторів на кшталт
    //   btn = tk.Button(root, text="Click me", command=myfunc)
    //   .pack()
    // Рядок, що починається з "." сам по собі НІКОЛИ не є валідним
    // окремим Python-оператором — тому завжди безпечно приєднати його до
    // попереднього (це не ловиться кроком 1, бо дужки там уже збалансовані
    // в першому рядку).
    const joined = [], joinedLine = [];
    for (let pi = 0; pi < parenMerged.length; pi++) {
        const line = parenMerged[pi];
        const trimmed = line.trim();
        if (trimmed.startsWith('.') && joined.length && joined[joined.length - 1].trim() !== '') {
            joined[joined.length - 1] += trimmed;
            autoFixes.push('joined_leading_dot');
        } else {
            joined.push(line); joinedLine.push(parenLine[pi]);
        }
    }

    // КРОК 3: індентація + нормалізація зайвих/недостатніх пробілів у
    // самому вмісті рядка (не в лідируючих відступах — вони визначають
    // структуру блоків і не чіпаються).
    // БАГФІКС ("через пробіли блок не відображається"): новий рівень вкладеності
    // створюємо ЛИШЕ після рядка-заголовка (той, що закінчується на ":").
    // Раніше будь-який зайвий пробіл (на початку коду, у тілі циклу чи перед
    // рядком після циклу) створював фіктивний рівень, і парсер мовчки
    // губив решту програми або ставив рядки не в той цикл.
    const indentStack = [0];
    const result = [];
    let prevOpensBlock = false;
    for (let ji = 0; ji < joined.length; ji++) {
        const line = joined[ji];
        const trimmed = line.trim();
        if (trimmed === '') continue;
        const width = (line.match(/^ */) || [''])[0].length;
        let normalized = normalizeSpacing(trimmed);
        if (normalized !== trimmed) autoFixes.push('normalized_spacing');
        // АВТОВИПРАВЛЕННЯ: "range (5)" → "range(5)" (пробіл між range і дужкою)
        const noRangeSpace = removeSpaceBeforeRangeParen(normalized);
        if (noRangeSpace !== normalized) {
            normalized = noRangeSpace;
            autoFixes.push('removed_space_before_paren');
        }
        // АВТОВИПРАВЛЕННЯ: складене присвоєння "k+=1" → "k = k + 1"
        const expanded = expandAugmentedAssignment(normalized);
        if (expanded !== normalized) {
            normalized = expanded;
            autoFixes.push('expanded_augmented_assignment');
        }
        while (indentStack.length > 1 && width < indentStack[indentStack.length - 1]) indentStack.pop();
        if (width > indentStack[indentStack.length - 1]) {
            if (prevOpensBlock) indentStack.push(width);
            else autoFixes.push('fixed_indentation'); // зайвий пробіл — не новий блок
        }
        result.push({ indent: indentStack.length - 1, text: normalized, line: joinedLine[ji] });
        prevOpensBlock = /:$/.test(normalized);
    }

    // Виправлення повертаємо разом з рядками: AST-шлях викликає tokenizeLines для кожної
    // інструкції, і сповіщення мають показатись один раз (див. tokenizeAst).
    Object.defineProperty(result, 'autoFixes', { value: Array.from(new Set(autoFixes)), enumerable: false });
    if (!quiet && autoFixes.length && typeof window.reportCodeAutoFixes === 'function') {
        window.reportCodeAutoFixes(Array.from(new Set(autoFixes)));
    }
    return result;
}

function splitTopLevel(str, delimiters, isComma) {
    let depth = 0, inStr = null;
    for (let i = 0; i < str.length; i++) {
        const c = str[i];
        if (inStr) { if (c === '\\') { i++; continue; } if (c === inStr) inStr = null; continue; }
        if (c === '"' || c === "'") { inStr = c; continue; }
        if (c === '(') { depth++; continue; }
        if (c === ')') { depth--; continue; }
        if (depth === 0) {
            if (isComma) {
                if (c === ',') return i;
            } else {
                for (const op of delimiters) {
                    if (str.startsWith(op, i) && str.slice(0, i).trim() !== '') return { i, op };
                }
            }
        }
    }
    return isComma ? -1 : null;
}

// FIX (round-trip bug, допоміжна функція для text_join): на відміну від
// splitTopLevel(), яка шукає лише ПЕРШЕ входження оператора, ця функція
// розбиває рядок по УСІХ top-level '+' одразу — потрібно, щоб розпізнати
// ланцюжок "str(A) + str(B) + str(C)" (2+ елементів) як ОДИН text_join,
// а не як вкладені попарні math_arithmetic(ADD).
function splitTopLevelPlus(str) {
    const parts = [];
    let depth = 0, inStr = null, start = 0;
    for (let i = 0; i < str.length; i++) {
        const c = str[i];
        if (inStr) { if (c === '\\') { i++; continue; } if (c === inStr) inStr = null; continue; }
        if (c === '"' || c === "'") { inStr = c; continue; }
        if (c === '(') { depth++; continue; }
        if (c === ')') { depth--; continue; }
        if (depth === 0 && c === '+' && str.slice(start, i).trim() !== '') {
            parts.push(str.slice(start, i).trim());
            start = i + 1;
        }
    }
    parts.push(str.slice(start).trim());
    return parts;
}

function splitTopLevelComma(str) {
    const parts = []; let rest = str;
    while (true) {
        const i = splitTopLevel(rest, null, true);
        if (i === -1) { parts.push(rest.trim()); break; }
        parts.push(rest.slice(0, i).trim());
        rest = rest.slice(i + 1);
    }
    return parts;
}

const CMP_OPS = { '==': 'EQ', '!=': 'NEQ', '<=': 'LTE', '>=': 'GTE', '<': 'LT', '>': 'GT' };
const ARITH_OPS = { '**': 'POWER', '+': 'ADD', '-': 'MINUS', '*': 'MULTIPLY', '/': 'DIVIDE' };
// Пріоритет операторів Python (від найнижчого до найвищого). Усередині групи
// оператори лівоасоціативні, крім ** (правоасоціативний).
const OP_PRECEDENCE = {
    '==': 0, '!=': 0, '<': 0, '<=': 0, '>': 0, '>=': 0,
    '+': 1, '-': 1,
    '*': 2, '/': 2, '//': 2, '%': 2,
    '**': 3,
};
// Довші оператори перевіряються першими: '//' раніше за '/', '**' раніше за '*', '<=' раніше за '<'.
const OP_ALL = Object.keys(OP_PRECEDENCE).sort((a, b) => b.length - a.length);

// Чи є знак у позиції i бінарним оператором: не унарний "-"/"+" після іншого
// оператора чи дужки і не експонента в літералі (1e-5).
function isBinaryOperatorAt(str, i, op) {
    const left = str.slice(0, i).trimEnd();
    if (left === '') return false;
    if (op === '+' || op === '-') {
        const last = left[left.length - 1];
        if ('+-*/%<>=!(,['.includes(last)) return false;
        if (/\d(\.\d*)?e$/i.test(left)) return false;
    }
    return true;
}

// Обирає оператор розбиття за пріоритетом: найнижчий рівень; серед однакових —
// останній (лівоасоціативність), для ** — перший. Так "a // b + 1" дає ADD(a//b, 1),
// а "a * b // c" дає (a*b)//c. Раніше splitTopLevel брав ПЕРШИЙ оператор зліва.
function splitByPrecedence(str) {
    const hits = [];
    let depth = 0, inStr = null;
    for (let i = 0; i < str.length; i++) {
        const c = str[i];
        if (inStr) { if (c === '\\') { i++; continue; } if (c === inStr) inStr = null; continue; }
        if (c === '"' || c === "'") { inStr = c; continue; }
        if (c === '(' || c === '[') { depth++; continue; }
        if (c === ')' || c === ']') { depth--; continue; }
        if (depth !== 0) continue;
        const op = OP_ALL.find(o => str.startsWith(o, i));
        if (!op) continue;
        if (isBinaryOperatorAt(str, i, op)) hits.push({ i, op, level: OP_PRECEDENCE[op] });
        i += op.length - 1;
    }
    if (hits.length === 0) return null;
    const minLevel = Math.min(...hits.map(h => h.level));
    const same = hits.filter(h => h.level === minLevel);
    return minLevel === OP_PRECEDENCE['**'] ? same[0] : same[same.length - 1];
}

function stripOuterParens(s) {
    s = s.trim();
    if (s[0] !== '(' || s[s.length - 1] !== ')') return s;
    let depth = 0;
    for (let i = 0; i < s.length; i++) {
        if (s[i] === '(') depth++;
        else if (s[i] === ')') { depth--; if (depth === 0 && i !== s.length - 1) return s; }
    }
    return s.slice(1, -1).trim();
}

const PY_KEYWORDS = new Set(['True', 'False', 'None', 'and', 'or', 'not', 'import']);

// Якщо рядок — один кортеж у дужках "(...)", повертає вміст; інакше null (враховує вкладені дужки і рядки)
function tupleInner(s) {
    if (s[0] !== '(' || s[s.length - 1] !== ')') return null;
    let depth = 0, quote = null;
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (quote) { if (c === quote) quote = null; continue; }
        if (c === '"' || c === "'") { quote = c; continue; }
        if (c === '(') depth++;
        else if (c === ')') { depth--; if (depth === 0 && i !== s.length - 1) return null; }
    }
    return s.slice(1, -1);
}

// Індекс першого входження слова kw (з пробілами навколо) на верхньому рівні (поза дужками і рядками); -1 якщо немає
function findTopLevelWord(s, kw, from) {
    let depth = 0, quote = null;
    for (let i = from || 0; i <= s.length - kw.length; i++) {
        const c = s[i];
        if (quote) { if (c === quote) quote = null; continue; }
        if (c === '"' || c === "'") { quote = c; continue; }
        if (c === '(' || c === '[' || c === '{') depth++;
        else if (c === ')' || c === ']' || c === '}') depth--;
        else if (depth === 0 && s.substr(i, kw.length) === kw) return i;
    }
    return -1;
}

// Остання позиція слова-оператора (напр. ' and ') поза дужками і рядками: ліва асоціативність
function findLastTopLevelWord(s, kw) {
    let last = -1, from = 0;
    while (true) {
        const i = findTopLevelWord(s, kw, from);
        if (i === -1) return last;
        last = i; from = i + 1;
    }
}
// Позиція закриття дужки, що відкрита в позиції open (рядки враховано); -1, якщо не закрито
function matchingClose(s, open) {
    const pairs = { '(': ')', '[': ']', '{': '}' };
    let depth = 0, quote = null;
    for (let i = open; i < s.length; i++) {
        const c = s[i];
        if (quote) { if (c === '\\') i++; else if (c === quote) quote = null; continue; }
        if (c === '"' || c === "'") { quote = c; continue; }
        if (c === '(' || c === '[' || c === '{') depth++;
        else if (c === ')' || c === ']' || c === '}') { depth--; if (depth === 0) return c === pairs[s[open]] ? i : -1; }
    }
    return -1;
}

// Розбір "вираз for змінні in джерело [if умова]" (без дужок) → XML блока py_genexpr або null
function parseGenBody(body, br) {
    const f = findTopLevelWord(body, ' for ');
    if (f <= 0) return null;
    const item = body.slice(0, f).trim();
    let rest = body.slice(f + 5);
    const inAt = findTopLevelWord(rest, ' in ');
    if (inAt <= 0) return null;
    const vars = rest.slice(0, inAt).trim();
    if (!/^[A-Za-z_(][\w\s,()]*$/.test(vars) || /\(\s*\)/.test(vars)) return null;
    rest = rest.slice(inAt + 4);
    let src = rest.trim(), cond = '';
    const ifAt = findTopLevelWord(rest, ' if ');
    if (ifAt > 0) { src = rest.slice(0, ifAt).trim(); cond = rest.slice(ifAt + 4).trim(); }
    // другий for, else у умові та інші складні форми залишаємо сірими
    if (!item || !src || findTopLevelWord(src, ' for ') !== -1 || findTopLevelWord(item, ' if ') !== -1 || findTopLevelWord(cond, ' for ') !== -1) return null;
    if (/^lambda\b/.test(item) || findTopLevelWord(src, ' else ') !== -1) return null;
    const condXml = cond ? '<value name="COND">' + parseExpr(cond) + '</value>' : '';
    return `<block type="py_genexpr"><mutation cond="${cond ? 1 : 0}"></mutation><field name="BR">${br}</field><field name="VARS">${escapeXml(vars)}</field>` +
        `<value name="ITEM">${parseExpr(item)}</value><value name="SRC">${parseExpr(src)}</value>${condXml}</block>`;
}

// Аргументи виклику: позиційні і name=значення. Повертає {names, values} або null (спершу позиційні).
function parseCallArgs(str) {
    const raw = str.trim();
    if (raw === '') return { names: [], values: [] };
    const parts = splitTopLevelComma(str).map(x => x.trim());
    if (parts.some(x => x === '')) return null;
    const names = [];
    const values = [];
    let seenKw = false;
    for (const part of parts) {
        const km = part.match(/^([A-Za-z_]\w*)\s*=(?!=)\s*(.+)$/);
        if (km) { seenKw = true; names.push(km[1]); values.push(km[2].trim()); }
        else { if (seenKw) return null; names.push(''); values.push(part); }
    }
    if (names.length > 8) return null;
    return { names, values };
}
// XML виклику: py_call (оператор) або py_callv (значення)
function callXml(fn, parsed, asStatement) {
    const type = asStatement ? 'py_call' : 'py_callv';
    const args = parsed.values.map((v, i) => `<value name="ARG${i}">${parseExpr(v)}</value>`).join('');
    return `<block type="${type}"><mutation args="${parsed.names.length}" names="${parsed.names.join('|')}"></mutation><field name="FUNC">${escapeXml(fn)}</field>${args}</block>`;
}

// ТЕКСТОВИЙ операнд арифметики: рядковий/байтовий літерал або вираз, що з нього починається ("%d" % x,
// "a" + b), та виклик str(...). Арифметичні блоки Blockly приймають лише числа, тож такий вираз не
// можна розкласти на math_arithmetic/math_modulo: текстові блоки не підключаються, лишаються
// «осиротілими», а код псується. Такі вирази лишаємо цілим сірим блоком (код не змінюється).
function isTextOperand(e) {
    const x = stripOuterParens(String(e).trim());
    return /^[bBuUrR]{0,2}["']/.test(x) || /^str\(/.test(x);
}
function rawExprXml(s) {
    return `<block type="raw_python_expr"><field name="CODE">${escapeXml(s)}</field></block>`;
}

function parseExpr(exprStrRaw) {
    const s = (exprStrRaw || '').trim();
    if (s === '') return `<block type="raw_python_expr"><field name="CODE"></field></block>`;
    if (/^-?\d+(\.\d+)?$/.test(s)) return `<block type="math_number"><field name="NUM">${s}</field></block>`;

    // Кортеж (a, b, …) → блок py_tuple: () і (a,) і (a, b, …) — від 0 до 8 елементів.
    // Один елемент без коми (a) — звичайні дужки, а не кортеж.
    const tupleBody = tupleInner(s);
    if (tupleBody !== null) {
        const raw = tupleBody.trim();
        const hasComma = /,\s*$/.test(raw);
        const items = raw === '' ? [] : splitTopLevelComma(tupleBody).map(x => x.trim());
        if (hasComma && items.length > 0 && items[items.length - 1] === '') items.pop();
        const isTuple = raw === '' || items.length >= 2 || (items.length === 1 && hasComma);
        if (isTuple && items.length <= 8 && items.every(x => x !== '')) {
            const vals = items.map((v, i) => `<value name="T${i}">${parseExpr(v)}</value>`).join('');
            return `<block type="py_tuple"><mutation items="${items.length}"></mutation>${vals}</block>`;
        }
    }

    // FIX (round-trip bug — раніше геть відсутній хук): на відміну від
    // ІНСТРУКЦІЙ (parseOneStatement), де розширення (tkinter.js/pico.js)
    // МОГЛИ зареєструвати власний розпізнавач через
    // window.UPY_LINE_RECOGNIZERS/registerLineRecognizer, для ВИРАЗІВ
    // (parseExpr) такого хука не існувало ВЗАГАЛІ — тому будь-який
    // "гетер" розширення, використаний як ЗНАЧЕННЯ (напр. print(entry1.get()),
    // print(button.value()), print(sensor.temperature())), не мав шансів
    // розпізнатись, хоч би що реєстрував сам extension. Додано дзеркальний
    // до UPY_LINE_RECOGNIZERS хук — window.UPY_EXPR_RECOGNIZERS
    // (реєструється через registerExprRecognizer(fn), js/extensions.js).
    // Перевіряємо РАНО (як і LINE-хуки), щоб спеціалізовані патерни
    // розширень мали пріоритет над загальним розбором нижче.
    for (const recognizer of (UpyHooks.list('exprRecognizer'))) {
        try {
            const r = recognizer(s);
            if (r) return r;
        } catch (e) { console.warn('Expression recognizer threw an error, skipping:', e); }
    }

    const strMatch = s.match(/^'([^'\\]*(?:\\.[^'\\]*)*)'$/) || s.match(/^"([^"\\]*(?:\\.[^"\\]*)*)"$/);
    if (strMatch) {
        const unescaped = strMatch[1].replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\\\/g, '\\');
        return `<block type="text_literal"><field name="TEXT">${escapeXml(unescaped)}</field></block>`;
    }
    if (s === 'True' || s === 'False') return `<block type="logic_boolean"><field name="BOOL">${s.toUpperCase()}</field></block>`;
    let m = s.match(/^random\.randint\((.+)\)$/);
    if (m) {
        const parts = splitTopLevelComma(m[1]);
        if (parts.length === 2) {
            return `<block type="math_random_int"><value name="FROM">${parseExpr(parts[0])}</value><value name="TO">${parseExpr(parts[1])}</value></block>`;
        }
    }

    // ---------- Реалізація зворотного розпізнавання для groups
    // "Введення" / математичних one-arg функцій / списків (специфікація —
    // tests/parser.test.js) — раніше все це падало у фолбек
    // raw_python_expr, хоча прямий генератор (blocks-turtle.js, PY[...])
    // ці ж патерни вже породжує. Кожен regex тут — дзеркальне відображення
    // відповідного PY['...'] вище по коду.

    // ---------- Група "Введення" ----------
    // FIX (round-trip bug, корінь помилки text_join): "funcname\((.+)\)$"
    // із ЖАДІБНИМ ".+" зіставляє до ОСТАННЬОЇ дужки в усьому рядку, а не
    // до дужки, що ЗАКРИВАЄ САМЕ ЦЕЙ виклик. Тому напр. для
    // str("Іван ") + str("Петренко") (так генерує text_join) старий
    // /^str\((.+)\)$/ хибно "проковтував" ВЕСЬ рядок і повертав побитий
    // m[1] = "Іван ") + str("Петренко" — ще до того, як міг спрацювати
    // окремий розпізнавач text_join нижче. matchWrappedCall() натомість
    // стежить за глибиною дужок і повертає вміст лише тоді, коли
    // ЗАКРИВНА дужка першого "(" дійсно збігається з ОСТАННІМ символом
    // рядка (тобто виклик дійсно обгортає ввесь вираз, а не лише його
    // частину).
    function matchWrappedCall(str, funcName) {
        const prefix = funcName + '(';
        if (!str.startsWith(prefix) || !str.endsWith(')')) return null;
        let depth = 0;
        for (let i = prefix.length - 1; i < str.length; i++) {
            const c = str[i];
            if (c === '(') depth++;
            else if (c === ')') {
                depth--;
                if (depth === 0) return i === str.length - 1 ? str.slice(prefix.length, -1) : null;
            }
        }
        return null;
    }
    m = s.match(/^input\((.*)\)$/);
    if (m) {
        const promptXml = m[1].trim() === '' ? '' : `<value name="PROMPT">${parseExpr(m[1])}</value>`;
        return `<block type="input_value">${promptXml}</block>`;
    }
    {
        const intInner = matchWrappedCall(s, 'int');
        if (intInner !== null) return `<block type="to_int"><value name="VALUE">${parseExpr(intInner)}</value></block>`;
        const floatInner = matchWrappedCall(s, 'float');
        if (floatInner !== null) return `<block type="to_float"><value name="VALUE">${parseExpr(floatInner)}</value></block>`;
        const strInner = matchWrappedCall(s, 'str');
        if (strInner !== null) return `<block type="to_str"><value name="VALUE">${parseExpr(strInner)}</value></block>`;
    }

    // Умовний вираз A if C else B → py_ifexp (найнижчий пріоритет: перед арифметикою)
    const sx = stripOuterParens(s);
    const ifAt = findTopLevelWord(sx, ' if ');
    if (ifAt > 0) {
        const elseAt = findTopLevelWord(sx, ' else ', ifAt + 4);
        if (elseAt > ifAt) {
            const A = sx.slice(0, ifAt).trim(), C = sx.slice(ifAt + 4, elseAt).trim(), B = sx.slice(elseAt + 6).trim();
            if (A && C && B) return `<block type="py_ifexp"><value name="A">${parseExpr(A)}</value><value name="C">${parseExpr(C)}</value><value name="B">${parseExpr(B)}</value></block>`;
        }
    }
    // Логічні вирази: or (найнижчий) < and < not; усе, що вище, — порівняння й арифметика
    {
        const lo = stripOuterParens(s);
        for (const [kw, op] of [[' or ', 'OR'], [' and ', 'AND']]) {
            const at = findLastTopLevelWord(lo, kw);
            if (at > 0) {
                const A = lo.slice(0, at).trim(), B = lo.slice(at + kw.length).trim();
                if (A && B) return `<block type="logic_operation"><field name="OP">${op}</field><value name="A">${parseExpr(A)}</value><value name="B">${parseExpr(B)}</value></block>`;
            }
        }
        const notM = lo.match(/^not\s+(.+)$/);
        if (notM) return `<block type="logic_negate"><value name="BOOL">${parseExpr(notM[1])}</value></block>`;
    }
    // Команди послідовностей: блоки з таблиці BLOCK_TABLE (blocks-turtle.js) + зріз окремо
    {
        const tbl = tableParse(s);
        if (tbl) return tbl;
        const mi = s.match(/^(\S+?)\[([^[\]:]*):([^[\]:]*)\]$/);
        if (mi) {
            const a = mi[2].trim() ? `<value name="A">${parseExpr(mi[2].trim())}</value>` : '';
            const b = mi[3].trim() ? `<value name="B">${parseExpr(mi[3].trim())}</value>` : '';
            return `<block type="seq_slice"><value name="T">${parseExpr(mi[1])}</value>${a}${b}</block>`;
        }
    }
    // ---------- Математика: %, one-arg функції, округлення ----------
    // FIX (round-trip bug): PY['math_modulo'] генерує "(A % B)" — З
    // ЗОВНІШНІМИ ДУЖКАМИ. splitTopLevel() рахує глибину дужок і тому НІКОЛИ
    // не бачить '%' на "верхньому рівні", якщо весь рядок — одна пара
    // дужок (глибина завжди >=1). Через це власний вивід math_modulo
    // ніколи не розпізнавався назад. Знімаємо зовнішні дужки ПЕРЕД
    // пошуком '%' (так само, як це вже робиться нижче для '+','-','*','/').
    const modCandidate = stripOuterParens(s);
    const modSplit = splitByPrecedence(modCandidate);
    if (modSplit && modSplit.op === '%' && modCandidate.slice(0, modSplit.i).trim() !== '' && modCandidate.slice(modSplit.i + 1).trim() !== '') {
        const dividend = modCandidate.slice(0, modSplit.i).trim();
        const divisor = modCandidate.slice(modSplit.i + 1).trim();
        if (isTextOperand(dividend) || isTextOperand(divisor)) return rawExprXml(s);   // "шаблон %d" % x — форматування тексту
        return `<block type="math_modulo"><value name="DIVIDEND">${parseExpr(dividend)}</value><value name="DIVISOR">${parseExpr(divisor)}</value></block>`;
    }
    // Координати як значення: pos() і position() — одна команда (канонічна pos)
    if (/^\w+\.xcor\(\)$/.test(s)) return `<block type="t_xcor"></block>`;
    if (/^\w+\.ycor\(\)$/.test(s)) return `<block type="t_ycor"></block>`;
    if (/^\w+\.(?:pos|position)\(\)$/.test(s)) return `<block type="t_pos"></block>`;
    const MATH_SINGLE_PATTERNS = [
        [/^abs\((.+)\)$/, 'ABS'],
        [/^math\.sqrt\((.+)\)$/, 'ROOT'],
        [/^math\.log10\((.+)\)$/, 'LOG10'],
        [/^math\.log\((.+)\)$/, 'LN'],
        [/^math\.exp\((.+)\)$/, 'EXP'],
        [/^math\.sin\(math\.radians\((.+)\)\)$/, 'SIN'],
        [/^math\.cos\(math\.radians\((.+)\)\)$/, 'COS'],
        [/^math\.tan\(math\.radians\((.+)\)\)$/, 'TAN'],
    ];
    for (const [re, op] of MATH_SINGLE_PATTERNS) {
        m = s.match(re);
        if (m) return `<block type="math_single"><field name="OP">${op}</field><value name="NUM">${parseExpr(m[1])}</value></block>`;
    }
    m = s.match(/^round\((.+)\)$/);
    if (m) return `<block type="math_round"><field name="OP">ROUND</field><value name="NUM">${parseExpr(m[1])}</value></block>`;
    m = s.match(/^math\.ceil\((.+)\)$/);
    if (m) return `<block type="math_round"><field name="OP">ROUNDUP</field><value name="NUM">${parseExpr(m[1])}</value></block>`;
    m = s.match(/^math\.floor\((.+)\)$/);
    if (m) return `<block type="math_round"><field name="OP">ROUNDDOWN</field><value name="NUM">${parseExpr(m[1])}</value></block>`;

    // ---------- Списки/масиви ----------
    // "(len(a) == 0)" (з опційними зовнішніми дужками) — ПЕРЕД плоским
    // len(x) нижче і ПЕРЕД загальним розбором "==" (інакше впало б у
    // звичайний logic_compare, а не в спеціалізований lists_isEmpty).
    m = s.match(/^\(?\s*len\((.+)\)\s*==\s*0\s*\)?$/);
    if (m) return `<block type="lists_isEmpty"><value name="VALUE">${parseExpr(m[1])}</value></block>`;
    m = s.match(/^len\((.+)\)$/);
    if (m) return `<block type="lists_length"><value name="VALUE">${parseExpr(m[1])}</value></block>`;
    // Список-літерал: [1, 2, 3] або порожній []
    m = s.match(/^\[(.*)\]$/);
    if (m && findTopLevelWord(m[1], ' for ') === -1) {
        const inner = m[1].trim();
        const items = inner === '' ? [] : splitTopLevelComma(inner);
        const valuesXml = items.map((item, i) => `<value name="ADD${i}">${parseExpr(item)}</value>`).join('');
        return `<block type="lists_create_with"><mutation items="${items.length}"></mutation>${valuesXml}</block>`;
    }
    // a.index(x) — спрощений патерн ручного коду (прямий генератор
    // натомість породжує довший вираз з "in ... else 0", але для
    // РОЗПІЗНАВАННЯ написаного вручну коду досить простого виклику).
    m = s.match(/^([A-Za-z_]\w*)\.index\((.+)\)$/);
    if (m) return `<block type="lists_indexOf"><field name="END">FIRST</field><value name="VALUE">${parseExpr(m[1])}</value><value name="FIND">${parseExpr(m[2])}</value></block>`;

    // FIX (round-trip bug): PY['lists_getIndex'] НІКОЛИ не породжує "голий"
    // числовий індекс list[N] — лише list[0] (FIRST), list[-1] (LAST),
    // list[-(AT)] (FROM_END) або list[(AT) - 1] (FROM_START). Старий
    // патерн нижче (тільки list[\d+]) не розпізнавав ЖОДЕН із них —
    // власний вивід блоку завжди падав у raw_python_expr. Додано по
    // одному дзеркальному патерну на кожен WHERE-режим, У ТОМУ Ж
    // ПОРЯДКУ, що й гілки в PY['lists_getIndex'] (щоб не переплутати
    // list[-1] з "загальним" list[-(AT)]).
    // FIX: значення сюди може прийти з ЗАЙВИМИ зовнішніми дужками (напр.
    // якщо це під-вираз усередині більшого виразу) — знімаємо їх перед
    // порівнянням, так само як для % і text_join вище.
    const getIndexCandidate = stripOuterParens(s);
    m = getIndexCandidate.match(/^([A-Za-z_]\w*)\[0\]$/);
    if (m) return `<block type="lists_getIndex"><mutation statement="false" at="false"></mutation><field name="MODE">GET</field><field name="WHERE">FIRST</field><value name="VALUE">${parseExpr(m[1])}</value></block>`;
    m = getIndexCandidate.match(/^([A-Za-z_]\w*)\[-1\]$/);
    if (m) return `<block type="lists_getIndex"><mutation statement="false" at="false"></mutation><field name="MODE">GET</field><field name="WHERE">LAST</field><value name="VALUE">${parseExpr(m[1])}</value></block>`;
    m = getIndexCandidate.match(/^([A-Za-z_]\w*)\[-\((.+)\)\]$/);
    if (m) return `<block type="lists_getIndex"><mutation statement="false" at="true"></mutation><field name="MODE">GET</field><field name="WHERE">FROM_END</field><value name="VALUE">${parseExpr(m[1])}</value><value name="AT">${parseExpr(m[2])}</value></block>`;
    m = getIndexCandidate.match(/^([A-Za-z_]\w*)\[\((.+)\)\s*-\s*1\]$/);
    if (m) return `<block type="lists_getIndex"><mutation statement="false" at="true"></mutation><field name="MODE">GET</field><field name="WHERE">FROM_START</field><value name="VALUE">${parseExpr(m[1])}</value><value name="AT">${parseExpr(m[2])}</value></block>`;
    // a[N] — запасний варіант ДЛЯ РУЧНОГО коду (0-based літерал, як у
    // Python) → FROM_START з 1-based AT. Лишається ОСТАННІМ у списку —
    // патерни вище точніше відображають те, що реально видає генератор.
    m = getIndexCandidate.match(/^([A-Za-z_]\w*)\[(\d+)\]$/);
    if (m) {
        const at = parseInt(m[2], 10) + 1;
        return `<block type="lists_getIndex"><mutation statement="false" at="true"></mutation><field name="MODE">GET</field><field name="WHERE">FROM_START</field><value name="VALUE">${parseExpr(m[1])}</value><value name="AT">${parseExpr(String(at))}</value></block>`;
    }

    // FIX (round-trip bug): PY['text_join'] генерує "str(A) + str(B) + ...",
    // без зовнішніх дужок (blocks-turtle.js: parts.join(' + ')). Раніше
    // зворотного патерна не було зовсім — весь вираз розбирався ЗАГАЛЬНИМ
    // '+'-спліттером нижче й ставав ВКЛАДЕНИМ math_arithmetic(ADD) із
    // to_str-блоками замість одного text_join. Перевіряємо ПЕРЕД
    // загальним розбором операторів, і лише якщо кожна(!) top-level
    // частина — саме "str(...)" (інакше не чіпаємо — нехай іде в
    // math_arithmetic, як і раніше, для звичайного "a + b").
    {
        const joinCandidate = stripOuterParens(s);
        const joinParts = splitTopLevelPlus(joinCandidate);
        if (joinParts.length >= 2 && joinParts.every(p => /^str\(.+\)$/.test(p))) {
            const valuesXml = joinParts.map((p, i) => {
                const inner = p.match(/^str\((.+)\)$/)[1];
                return `<value name="ADD${i}">${parseExpr(inner)}</value>`;
            }).join('');
            return `<block type="text_join"><mutation items="${joinParts.length}"></mutation>${valuesXml}</block>`;
        }
    }

    // [expr for x in y if c] і (expr for x in y)
    if ((s[0] === '[' || s[0] === '(') && matchingClose(s, 0) === s.length - 1 && findTopLevelWord(s.slice(1, -1), ' for ') > 0) {
        const gx = parseGenBody(s.slice(1, -1).trim(), s[0] === '[' ? '[]' : '()');
        if (gx) return gx;
    }
    // Словник {} / {k: v, …} (не множина і не comprehension)
    if (s[0] === '{' && matchingClose(s, 0) === s.length - 1) {
        const inner = s.slice(1, -1).trim();
        const items = inner === '' ? [] : splitTopLevelComma(inner).filter((x, i, a) => !(i === a.length - 1 && x === ''));
        const pairs = items.map(it => { const c = findTopLevelWord(it, ':'); return c > 0 ? [it.slice(0, c).trim(), it.slice(c + 1).trim()] : null; });
        if (pairs.every(pr => pr && pr[0] && pr[1]) && !/\sfor\s/.test(inner) && pairs.length <= 12) {
            const vals = pairs.map((pr, i) => `<value name="K${i}">${parseExpr(pr[0])}</value><value name="V${i}">${parseExpr(pr[1])}</value>`).join('');
            return `<block type="py_dict_create"><mutation items="${pairs.length}"></mutation>${vals}</block>`;
        }
    }
    // "роздільник".join(список)
    {
        const jm = s.match(/^("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\.join\(/);
        if (jm && matchingClose(s, jm[0].length - 1) === s.length - 1) {
            const arg = s.slice(jm[0].length, -1).trim();
            const gx = arg !== '' && findTopLevelWord(arg, ' for ') > 0 ? parseGenBody(arg, '') : null;
            if (gx) return `<block type="py_join"><value name="SEP">${parseExpr(jm[1])}</value><value name="LIST">${gx}</value></block>`;
            if (arg !== '') return `<block type="py_join"><value name="SEP">${parseExpr(jm[1])}</value><value name="LIST">${parseExpr(arg)}</value></block>`;
        }
    }
    // d[k] — елемент за ключем (словник, або список зі змінним індексом); числові індекси списків розібрані вище
    {
        const sub = stripOuterParens(s);
        const sm = sub.match(/^([A-Za-z_][\w.]*)\[/);
        if (sm && matchingClose(sub, sm[0].length - 1) === sub.length - 1) {
            const key = sub.slice(sm[0].length, -1).trim();
            if (key !== '' && findTopLevelWord(key, ':') === -1) return `<block type="py_dict_get"><value name="DICT">${parseExpr(sm[1])}</value><value name="KEY">${parseExpr(key)}</value></block>`;
        }
    }

    // об'єкт.властивість (без дужок), напр. r.text
    {
        const am = s.match(/^([A-Za-z_]\w*)\.([A-Za-z_]\w*)$/);
        if (am && !PY_KEYWORDS.has(am[1]) && !PY_KEYWORDS.has(am[2])) return `<block type="py_attr"><field name="OBJ">${am[1]}</field><field name="ATTR">${am[2]}</field></block>`;
    }
    if (/^[A-Za-z_]\w*$/.test(s) && !PY_KEYWORDS.has(s)) {
        return `<block type="variables_get"><field name="VAR">${escapeXml(s)}</field></block>`;
    }
    const stripped = stripOuterParens(s);
    const split = splitByPrecedence(stripped);
    if (split) {
        const left = stripped.slice(0, split.i).trim();
        const right = stripped.slice(split.i + split.op.length).trim();
        if (left !== '' && right !== '') {
            if (!CMP_OPS[split.op] && (isTextOperand(left) || isTextOperand(right))) return rawExprXml(s);   // текст у арифметиці
            if (CMP_OPS[split.op]) {
                return `<block type="logic_compare"><field name="OP">${CMP_OPS[split.op]}</field><value name="A">${parseExpr(left)}</value><value name="B">${parseExpr(right)}</value></block>`;
            }
            if (split.op === '//') return `<block type="math_floordiv"><value name="DIVIDEND">${parseExpr(left)}</value><value name="DIVISOR">${parseExpr(right)}</value></block>`;
            if (ARITH_OPS[split.op]) return `<block type="math_arithmetic"><field name="OP">${ARITH_OPS[split.op]}</field><value name="A">${parseExpr(left)}</value><value name="B">${parseExpr(right)}</value></block>`;
        }
    }
    // Pin(n) як значення → py_pin (пункт 2); до I2C і загального виклику
    const pinM = s.match(/^(machine\.)?Pin\(([^,()]+)\)$/);
    if (pinM) return `<block type="py_pin"><field name="MOD">${escapeXml(pinM[1] || '')}</field><value name="NUM">${parseExpr(pinM[2].trim())}</value></block>`;
    // "шаблон".format(a, b, c) → py_format (пункт 3): від 1 до 3 аргументів
    const fmtM = s.match(/^("(?:[^"\\]|\\.)*")\.format\((.*)\)$/);
    if (fmtM) {
        const fa = splitTopLevelComma(fmtM[2]).map(x => x.trim());
        if (fa.length >= 1 && fa.length <= 3 && fa.every(x => x !== '')) {
            const argXml = fa.map((x, i) => `<value name="A${i + 1}">${parseExpr(x)}</value>`).join('');
            return `<block type="py_format"><value name="TEXT">${parseExpr(fmtM[1])}</value>${argXml}</block>`;
        }
    }
    // I2C / SoftI2C з іменованими аргументами → py_i2c (до загального виклику як значення)
    const i2cM = s.match(/^(machine\.)?(I2C|SoftI2C)\((.*)\)$/);
    if (i2cM) {
        const kind = i2cM[2];
        const parts = splitTopLevelComma(i2cM[3]).map(x => x.trim()).filter(x => x !== '');
        const kw = {};
        let bus = null;
        let ok = true;
        parts.forEach((part, k) => {
            const km = part.match(/^(scl|sda|freq)=(.+)$/);
            if (km) kw[km[1]] = km[2].trim();
            else if (k === 0 && kind === 'I2C' && /^\d+$/.test(part)) bus = part;
            else ok = false;
        });
        const busOk = kind === 'I2C' ? bus !== null : bus === null;
        if (ok && busOk && kw.scl !== undefined && kw.sda !== undefined) {
            return `<block type="py_i2c"><field name="MOD">${escapeXml(i2cM[1] || '')}</field><field name="KIND">${kind}</field>` +
                (kind === 'I2C' ? `<field name="BUS">${bus}</field>` : '') +
                `<value name="SCL">${parseExpr(kw.scl)}</value><value name="SDA">${parseExpr(kw.sda)}</value>` +
                (kw.freq !== undefined ? `<value name="FREQ">${parseExpr(kw.freq)}</value>` : '') + '</block>';
        }
    }
    // Виклик з іменованим аргументом як значення → py_callv (напр. f(a, timeout=5))
    const kwValM = s.match(/^([A-Za-z_][\w.]*)\((.*)\)$/);
    if (kwValM && /(^|,)\s*[A-Za-z_]\w*\s*=(?!=)/.test(kwValM[2])) {
        const pa = parseCallArgs(kwValM[2]);
        if (pa && pa.names.some(n => n !== '')) return callXml(kwValM[1], pa, false);
    }
    // Виклик як значення: obj.method(args), напр. machine.Pin(2, machine.Pin.OUT) → py_call_value
    const valM = s.match(/^([A-Za-z_][\w.]*)\.([A-Za-z_]\w*)\((.*)\)$/);
    if (valM) return `<block type="py_call_value"><field name="OBJ">${escapeXml(valM[1])}</field><field name="METHOD">${escapeXml(valM[2])}</field><field name="ARGS">${escapeXml(valM[3].trim())}</field></block>`;
    return `<block type="raw_python_expr"><field name="CODE">${escapeXml(s)}</field></block>`;
}

function chainBlocks(blockXmls) {
    let result = '';
    for (let i = blockXmls.length - 1; i >= 0; i--) {
        const b = blockXmls[i];
        if (!b) continue;
        result = result === '' ? b : b.slice(0, -8) + `<next>${result}</next></block>`;
    }
    return result;
}

function fieldsXml(fields) {
    return Object.entries(fields || {}).map(([k, v]) => `<field name="${k}">${escapeXml(String(v))}</field>`).join('');
}
function leaf(type, fields, idx) {
    return { xml: `<block type="${type}">${fieldsXml(fields)}</block>`, nextIdx: idx + 1 };
}
// На micro:bit черепашки немає: x.forward()/x.left() — це методи інших об'єктів (робот тощо), а не блоки черепашки
function onMicrobit() { return !!(window.UPY_CURRENT_MCU && window.UPY_CURRENT_MCU() === 'microbit'); }
function leafWithValue(type, fields, values, idx) {
    const valuesXml = Object.entries(values).map(([k, expr]) => `<value name="${k}">${parseExpr(expr)}</value>`).join('');
    return { xml: `<block type="${type}">${fieldsXml(fields)}${valuesXml}</block>`, nextIdx: idx + 1 };
}
function rawLineXml(text) {
    return `<block type="raw_python_line"><field name="CODE">${escapeXml(text)}</field></block>`;
}

function parseBlockSequence(lines, idx, indent) {
    const blockXmls = [];
    while (idx < lines.length && lines[idx].indent === indent) {
        const result = parseOneStatement(lines, idx, indent);
        // Розпізнавачі розширень (напр. tkinter) можуть повернути ОДРАЗУ
        // кілька блоків з одного рядка коду (напр. "X = tk.Y(...).pack()"
        // → блок створення + окремий блок tk_pack) через result.xmls.
        if (result.xmls) blockXmls.push(...result.xmls);
        else blockXmls.push(result.xml);
        idx = result.nextIdx;
    }
    return { xml: chainBlocks(blockXmls), nextIdx: idx };
}

function parseRawCompound(lines, idx, indent) {
    const collected = [lines[idx].text];
    let j = idx + 1;
    while (j < lines.length && lines[j].indent > indent) {
        collected.push('    '.repeat(lines[j].indent - indent) + lines[j].text);
        j++;
    }
    return { xml: `<block type="raw_python_block"><field name="CODE">${escapeXml(collected.join('\u21B5'))}</field></block>`, nextIdx: j };
}

function parseIfChain(lines, idx, indent) {
    const branches = [];
    const m = lines[idx].text.match(/^if\s+(.+):$/);
    idx++;
    let body = parseBlockSequence(lines, idx, indent + 1);
    branches.push({ condXml: parseExpr(m[1]), bodyXml: body.xml });
    idx = body.nextIdx;
    while (idx < lines.length && lines[idx].indent === indent && /^elif\s+(.+):$/.test(lines[idx].text)) {
        const mm = lines[idx].text.match(/^elif\s+(.+):$/);
        idx++;
        body = parseBlockSequence(lines, idx, indent + 1);
        branches.push({ condXml: parseExpr(mm[1]), bodyXml: body.xml });
        idx = body.nextIdx;
    }
    let elseBodyXml = null;
    if (idx < lines.length && lines[idx].indent === indent && lines[idx].text === 'else:') {
        idx++;
        body = parseBlockSequence(lines, idx, indent + 1);
        elseBodyXml = body.xml;
        idx = body.nextIdx;
    }
    const elseifCount = branches.length - 1;
    const elseCount = elseBodyXml !== null ? 1 : 0;
    let xml = `<block type="controls_if"><mutation elseif="${elseifCount}" else="${elseCount}"></mutation>`;
    branches.forEach((b, i) => {
        xml += `<value name="IF${i}">${b.condXml}</value>`;
        if (b.bodyXml) xml += `<statement name="DO${i}">${b.bodyXml}</statement>`;
    });
    if (elseBodyXml) xml += `<statement name="ELSE">${elseBodyXml}</statement>`;
    xml += `</block>`;
    return { xml, nextIdx: idx };
}

function parseWhile(lines, idx, indent) {
    let condStr = lines[idx].text.match(/^while\s+(.+):$/)[1];
    let mode = 'WHILE';
    const untilMatch = condStr.match(/^not\s*\((.+)\)$/);
    if (untilMatch) { mode = 'UNTIL'; condStr = untilMatch[1]; }
    idx++;
    const body = parseBlockSequence(lines, idx, indent + 1);
    const stmt = body.xml ? `<statement name="DO">${body.xml}</statement>` : '';
    const xml = `<block type="controls_whileUntil"><field name="MODE">${mode}</field><value name="BOOL">${parseExpr(condStr)}</value>${stmt}</block>`;
    return { xml, nextIdx: body.nextIdx };
}

function parseForRepeat(lines, idx, indent) {
    const timesExpr = lines[idx].text.match(/^for _ in range\((.+)\):$/)[1];
    idx++;
    const body = parseBlockSequence(lines, idx, indent + 1);
    const stmt = body.xml ? `<statement name="DO">${body.xml}</statement>` : '';
    const xml = `<block type="controls_repeat_ext"><value name="TIMES">${parseExpr(timesExpr)}</value>${stmt}</block>`;
    return { xml, nextIdx: body.nextIdx };
}

// Обробник маршруту веб-сервера: @webserver.route("ім'я") + def route_ім'я(аргумент):
// Розпізнається лише точна форма (ім'я в декораторі і в def збігаються); інше лишається сирим кодом.
function parseRouteHandler(lines, idx, indent) {
    const dm = lines[idx].text.match(/^@webserver\.route\("(\w+)"\)$/);
    const fm = lines[idx + 1].text.match(/^def\s+(\w+)\s*\((\w+)\):$/);
    idx += 2;
    const body = parseBlockSequence(lines, idx, indent + 1);
    const stmt = body.xml ? `<statement name="BODY">${body.xml}</statement>` : '';
    // Ім'я функції не route_<маршрут> — запам'ятовуємо в data блоку, щоб код не змінювався
    const data = fm[1] === 'route_' + dm[1] ? '' : `<data>${escapeXml(fm[1])}</data>`;
    const xml = `<block type="wifi_route">${data}<field name="ROUTE">${escapeXml(dm[1])}</field><field name="PARAM">${escapeXml(fm[2])}</field>${stmt}</block>`;
    return { xml, nextIdx: body.nextIdx };
}

function isRouteHandlerAt(lines, idx, indent) {
    if (idx + 1 >= lines.length || lines[idx + 1].indent !== indent) return false;
    const dm = lines[idx].text.match(/^@webserver\.route\("(\w+)"\)$/);
    const fm = lines[idx + 1].text.match(/^def\s+(\w+)\s*\((\w+)\):$/);
    return !!(dm && fm);
}

function parseDef(lines, idx, indent) {
    const m = lines[idx].text.match(/^def\s+(\w+)\s*\((.*)\):$/);
    idx++;
    const body = parseBlockSequence(lines, idx, indent + 1);
    const stmt = body.xml ? `<statement name="BODY">${body.xml}</statement>` : '';
    const xml = `<block type="define_function"><field name="FUNC_NAME">${escapeXml(m[1])}</field><field name="PARAMS">${escapeXml(m[2])}</field>${stmt}</block>`;
    return { xml, nextIdx: body.nextIdx };
}

// Межа range() (ЕКСКЛЮЗИВНА) → значення TO-поля блоку controls_for
// (ІНКЛЮЗИВНЕ). Симетрично до PY['controls_for'] у blocks-turtle.js.
function rangeStopToBlockTo(raw) {
    const t = raw.trim();
    const plus = t.match(/^(.+?)\s\+\s1$/);
    if (plus) return plus[1].trim();
    if (/^-?\d+$/.test(t)) return String(Number(t) - 1);
    return `${t} - 1`;
}

// ЗАХИСТ: проста інструкція, що розклалась на «осиротілі» блоки (значення не підключилось до входу через
// невідповідність типів), замінюється сірим рядком Python з ТОЧНИМ текстом — код ніколи не псується мовчки.
window.__parseFallbacks = 0;
function xmlHasOrphans(xml) {
    if (typeof Blockly === 'undefined' || !Blockly.Workspace || typeof xmlTextToDom !== 'function') return false;
    let ws = null;
    try {
        ws = new Blockly.Workspace();
        Blockly.Xml.domToWorkspace(xmlTextToDom('<xml xmlns="https://developers.google.com/blockly/xml">' + xml + '</xml>'), ws);
        const top = ws.getTopBlocks(false);
        return top.length > 1 || top.some(b => b.outputConnection && !b.previousConnection);
    } catch {
        return false;   // невідомий блок (модуль ще не завантажено) — перевірити не можна, лишаємо як є
    } finally {
        if (ws) ws.dispose();
    }
}
function parseOneStatement(lines, idx, indent) {
    // коментарі, що стоять до цієї інструкції (і кінцевий у її рядку), прикріплюються до її першого блока
    let myComments = '';
    const pc = window.__pendingComments;
    const ln = lines[idx] && lines[idx].line;
    if (pc && pc.length && ln) {
        let k = 0;
        while (k < pc.length && pc[k].line <= ln) k++;
        if (k) myComments = pc.splice(0, k).map(c => c.text).join('\n');
    }
    const result = parseOneStatementCore(lines, idx, indent);
    if (myComments) {
        if (result.xmls && result.xmls.length) result.xmls[0] = xmlWithComment(result.xmls[0], myComments);
        else if (result.xml) result.xml = xmlWithComment(result.xml, myComments);
    }
    return checkStatementResult(lines, idx, result);
}
function checkStatementResult(lines, idx, result) {
    if (result.nextIdx === idx + 1 && !result.xmls && result.xml && result.xml.indexOf('<value name=') !== -1 && xmlHasOrphans(result.xml)) {
        window.__parseFallbacks++;
        return { xml: rawLineXml(lines[idx].text), nextIdx: idx + 1 };
    }
    return result;
}

function parseOneStatementCore(lines, idx, indent) {
    const text = lines[idx].text;
    let m;

    if (text === 'pass') return { xml: '', nextIdx: idx + 1 };
    if (text === 'import turtle') return leaf('import_turtle', {}, idx);
    if (text === 'import random') return leaf('import_random', {}, idx);
    if (text === 'import math') return leaf('import_math', {}, idx);
    if (text === 'break') return leaf('controls_flow_statements', { FLOW: 'BREAK' }, idx);
    if (text === 'continue') return leaf('controls_flow_statements', { FLOW: 'CONTINUE' }, idx);

    if ((m = text.match(/^(\w+)\s*=\s*turtle\.Turtle\(\)$/))) return leaf('create_turtle', { NAME: m[1] }, idx);
    if ((m = text.match(/^(\w+)\.speed\((.+)\)$/)) && !(window.UPY_SERVO_NAMES && window.UPY_SERVO_NAMES[m[1]])) { m = [m[0], m[2]]; return leafWithValue('set_speed', { NAME: currentTurtleName }, { SPEED: m[1] }, idx); }
    if ((m = text.match(/^(\w+)\.forward\((.+)\)$/)) && !(window.UPY_NON_TURTLE_NAMES && window.UPY_NON_TURTLE_NAMES[m[1]]) && !onMicrobit()) { m = [m[0], m[2]]; return leafWithValue('t_forward', {}, { DIST: m[1] }, idx); }
    if ((m = text.match(/^(\w+)\.backward\((.+)\)$/)) && !(window.UPY_NON_TURTLE_NAMES && window.UPY_NON_TURTLE_NAMES[m[1]]) && !onMicrobit()) { m = [m[0], m[2]]; return leafWithValue('t_backward', {}, { DIST: m[1] }, idx); }
    if (!onMicrobit() && (m = text.match(/^\w+\.left\((.+)\)$/))) return leafWithValue('t_left', {}, { ANGLE: m[1] }, idx);
    if (!onMicrobit() && (m = text.match(/^\w+\.right\((.+)\)$/))) return leafWithValue('t_right', {}, { ANGLE: m[1] }, idx);
    // Координати. Синоніми (setpos, setposition) розпізнаються як goto: після синхронізації
    // код переписується канонічно (goto, pos), тож учень бачить одну назву.
    if ((m = text.match(/^\w+\.(?:goto|setpos|setposition)\((.+)\)$/))) {
        const parts = splitTopLevelComma(m[1]);
        if (parts.length === 2) return leafWithValue('t_goto', {}, { X: parts[0].trim(), Y: parts[1].trim() }, idx);
    }
    if ((m = text.match(/^\w+\.setx\((.+)\)$/))) return leafWithValue('t_setx', {}, { X: m[1] }, idx);
    if ((m = text.match(/^\w+\.sety\((.+)\)$/))) return leafWithValue('t_sety', {}, { Y: m[1] }, idx);
    if (/^\w+\.home\(\)$/.test(text)) return leaf('t_home', {}, idx);
    if (/^\w+\.penup\(\)$/.test(text)) return leaf('t_penup', {}, idx);
    if (/^\w+\.pendown\(\)$/.test(text)) return leaf('t_pendown', {}, idx);
    if ((m = text.match(/^\w+\.pensize\((.+)\)$/))) return leafWithValue('t_pensize', {}, { SIZE: m[1] }, idx);
    if ((m = text.match(/^\w+\.pencolor\((.+)\)$/))) return leafWithValue('t_color', {}, { COLOR: m[1] }, idx);
    if ((m = text.match(/^\w+\.fillcolor\((.+)\)$/))) return leafWithValue('t_fillcolor_manual', {}, { COLOR: m[1] }, idx);
    if (/^\w+\.begin_fill\(\)$/.test(text)) return leaf('t_begin_fill', {}, idx);
    if (/^\w+\.end_fill\(\)$/.test(text)) return leaf('t_end_fill', {}, idx);
    if ((m = text.match(/^\w+\.circle\((.+)\)$/))) return leafWithValue('t_circle', {}, { R: m[1] }, idx);

    if (/^turtle\.register_shape\(/.test(text)) {
        const next = lines[idx + 1];
        if (next && next.indent === indent && /^\w+\.shape\("(\w+)"\)$/.test(next.text)) {
            return { xml: '', nextIdx: idx + 1 }; // register_shape буде відтворено автоматично разом із .shape()
        }
        return { xml: rawLineXml(text), nextIdx: idx + 1 };
    }
    if ((m = text.match(/^\w+\.shape\("(\w+)"\)$/))) {
        if (ALLOWED_SHAPES.includes(m[1])) return leaf('turtle_shape', { SHAPE: m[1] }, idx);
        return { xml: rawLineXml(text), nextIdx: idx + 1 };
    }

    // print(...) і виклики з іменованими аргументами → py_call (оператор, з мутатором)
    const stmtCall = text.match(/^([A-Za-z_]\w*)\((.*)\)$/);
    if (stmtCall) {
        const pa = parseCallArgs(stmtCall[2]);
        if (pa && (stmtCall[1] === 'print' || pa.names.some(n => n !== ''))) {
            return { xml: callXml(stmtCall[1], pa, true), nextIdx: idx + 1 };
        }
    }
    if ((m = text.match(/^print\((.*)\)$/))) return leafWithValue('print', {}, { VALUE: m[1] }, idx);

    // ХУК ДЛЯ РОЗШИРЕНЬ (вимога: "нехай кнопки/віджети не завжди
    // потрапляють у загальний 'set X to ...'"): tkinter.js/pico.js та інші
    // динамічні модулі можуть зареєструвати ВЛАСНІ розпізнавачі рядків
    // через window.UPY_LINE_RECOGNIZERS — щоб типовий/вставлений код на
    // кшталт "root = tk.Tk()" чи "btn = tk.Button(...)" ставав ПРАВИЛЬНИМ
    // спеціальним блоком (tk_create_root/tk_create_button), а не падав у
    // загальний "set X to [сирий вираз]" нижче. Перевіряємо ПЕРЕД
    // загальним fallback'ом — щоб розпізнані патерни мали пріоритет.
    for (const recognizer of (UpyHooks.list('lineRecognizer'))) {
        try {
            const r = recognizer(text, idx, indent, lines);
            if (r) return r;
        } catch (e) { console.warn('Line recognizer threw an error, skipping:', e); }
    }

    // NeoPixel: рядок, що починається з імені NeoPixel (np, np1 … np9), але не розпізнаний жодним
    // розпізнавачем вище, НЕ стає загальним блоком списку чи присвоєння (in list / встановити) — лишається сирим.
    if (/^np\d*\s*(\[|=|\.)/.test(text)) return { xml: rawLineXml(text), nextIdx: idx + 1 };

    // FIX (round-trip bug): math_change генерує РІВНО "VAR = VAR + DELTA"
    // (без дужок, blocks-turtle.js: PY['math_change']). Без цього патерна
    // рядок падав у ЗАГАЛЬНИЙ "VAR = ..." нижче й ставав variables_set +
    // math_arithmetic — семантично те саме, але вже НЕ math_change.
    // Перевіряємо ПЕРЕД загальним присвоєнням, аби мати пріоритет.
    if ((m = text.match(/^([A-Za-z_]\w*)\s*=\s*\1\s*\+\s*(.+)$/))) {
        return leafWithValue('math_change', { VAR: m[1] }, { DELTA: m[2] }, idx);
    }

    // FIX (round-trip bug): присвоєння за індексом списку — lists_setIndex
    // (blocks-turtle.js: PY['lists_setIndex']) генерує "list[0] = X",
    // "list[-1] = X", "list[-(AT)] = X" або "list[(AT) - 1] = X" залежно
    // від WHERE. Раніше жодного зворотного патерна не було зовсім — увесь
    // рядок падав у сирий raw_python_line. Перевіряємо ПЕРЕД загальним
    // "VAR = ..." (інакше воно туди й не потрапило б: LHS там — лише
    // "голий" ідентифікатор, без "[...]", тож конфлікту немає, але для
    // ясності тримаємо разом з іншими спеціалізованими патернами присвоєння).
    if ((m = text.match(/^([A-Za-z_]\w*)\[0\]\s*=\s*(.+)$/))) {
        return { xml: `<block type="lists_setIndex"><mutation at="false"></mutation><field name="WHERE">FIRST</field><value name="LIST">${parseExpr(m[1])}</value><value name="TO">${parseExpr(m[2])}</value></block>`, nextIdx: idx + 1 };
    }
    if ((m = text.match(/^([A-Za-z_]\w*)\[-1\]\s*=\s*(.+)$/))) {
        return { xml: `<block type="lists_setIndex"><mutation at="false"></mutation><field name="WHERE">LAST</field><value name="LIST">${parseExpr(m[1])}</value><value name="TO">${parseExpr(m[2])}</value></block>`, nextIdx: idx + 1 };
    }
    if ((m = text.match(/^([A-Za-z_]\w*)\[-\((.+)\)\]\s*=\s*(.+)$/))) {
        return { xml: `<block type="lists_setIndex"><mutation at="true"></mutation><field name="WHERE">FROM_END</field><value name="LIST">${parseExpr(m[1])}</value><value name="AT">${parseExpr(m[2])}</value><value name="TO">${parseExpr(m[3])}</value></block>`, nextIdx: idx + 1 };
    }
    if ((m = text.match(/^([A-Za-z_]\w*)\[\((.+)\)\s*-\s*1\]\s*=\s*(.+)$/))) {
        return { xml: `<block type="lists_setIndex"><mutation at="true"></mutation><field name="WHERE">FROM_START</field><value name="LIST">${parseExpr(m[1])}</value><value name="AT">${parseExpr(m[2])}</value><value name="TO">${parseExpr(m[3])}</value></block>`, nextIdx: idx + 1 };
    }

    // global x, y
    if ((m = text.match(/^global\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)$/))) {
        return { xml: `<block type="py_global"><field name="NAMES">${escapeXml(m[1])}</field></block>`, nextIdx: idx + 1 };
    }
    // d[k] = значення (словник; для списків числові індекси розібрані вище)
    if ((m = text.match(/^([A-Za-z_][\w.]*)\[/))) {
        const close = matchingClose(text, m[0].length - 1);
        const rest = close > 0 ? text.slice(close + 1).match(/^\s*=(?!=)\s*(.+)$/) : null;
        const key = close > 0 ? text.slice(m[0].length, close).trim() : '';
        if (rest && key !== '' && findTopLevelWord(key, ':') === -1) {
            return { xml: `<block type="py_dict_set"><value name="DICT">${parseExpr(m[1])}</value><value name="KEY">${parseExpr(key)}</value><value name="VALUE">${parseExpr(rest[1])}</value></block>`, nextIdx: idx + 1 };
        }
    }

    // Множинне присвоєння: a, b, c = x, y, z → var_assign_n (2–6 змінних, режим VALUES);
    // розпакування: r, g, b = color → той самий блок у режимі UNPACK (одне значення праворуч)
    if ((m = text.match(/^([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)+)\s*=\s*(.+)$/))) {
        const names = m[1].split(',').map(x => x.trim());
        const vals = splitTopLevelComma(m[2]).map(x => x.trim());
        if (names.length >= 2 && names.length <= 6) {
            const fields = names.map((n, i) => `<field name="VAR${i}">${escapeXml(n)}</field>`).join('');
            if (vals.length === names.length && vals.every(v => v !== '')) {
                const values = vals.map((v, i) => `<value name="V${i}">${parseExpr(v)}</value>`).join('');
                return { xml: `<block type="var_assign_n"><mutation items="${names.length}" mode="VALUES"></mutation><field name="MODE">VALUES</field>${fields}${values}</block>`, nextIdx: idx + 1 };
            }
            if (vals.length === 1 && vals[0] !== '') {
                return { xml: `<block type="var_assign_n"><mutation items="${names.length}" mode="UNPACK"></mutation><field name="MODE">UNPACK</field>${fields}<value name="V0">${parseExpr(vals[0])}</value></block>`, nextIdx: idx + 1 };
            }
        }
    }
    if ((m = text.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/))) {
        return { xml: `<block type="variables_set"><field name="VAR">${escapeXml(m[1])}</field><value name="VALUE">${parseExpr(m[2])}</value></block>`, nextIdx: idx + 1 };
    }
    if ((m = text.match(/^([A-Za-z_]\w*)\((.*)\)$/))) return leaf('call_function', { FUNC: m[1], ARGS: m[2] }, idx);

    // FIX (round-trip bug): controls_for генерує РІВНО
    // "for VAR in range(FROM, TO + 1, BY):" (blocks-turtle.js:
    // PY['controls_for']) — трьохаргументний range() з VAR, що НЕ "_".
    // Раніше зворотного розпізнавача не було ЗОВСІМ (грep по всьому файлу
    // не знаходив жодної згадки controls_for) — рядок завжди йшов у
    // raw_python_block. Перевіряємо ПЕРЕД parseForRepeat (controls_repeat_ext),
    // щоб не переплутати — той відрізняється кількістю аргументів range().
    // БАГФІКС (цикли): range(n), range(a, b) і range(a, b, c) раніше йшли у
    // raw_python_block — блок циклу з'являвся лише для трьохаргументного
    // форми, яку пише ТІЛЬКИ наш генератор. Тепер розпізнаємо всі три форми.
    // "for _ in range(N)" — це блок "повторити N разів" (controls_repeat_ext), не цикл з лічильником.
    if ((m = text.match(/^for\s+([A-Za-z_]\w*)\s+in\s+range\((.+)\):$/)) && m[1] !== '_') {
        const parts = splitTopLevelComma(m[2]).map(p => p.trim());
        if (parts.length >= 1 && parts.length <= 3 && parts.every(p => p !== '')) {
            const fromExpr = parts.length === 1 ? '0' : parts[0];
            const toRaw = parts.length === 1 ? parts[0] : parts[1];
            const byExpr = parts.length === 3 ? parts[2] : '1';
            const toExpr = rangeStopToBlockTo(toRaw);
            const body = parseBlockSequence(lines, idx + 1, indent + 1);
            const stmt = body.xml ? `<statement name="DO">${body.xml}</statement>` : '';
            const xml = `<block type="controls_for"><field name="VAR">${escapeXml(m[1])}</field><value name="FROM">${parseExpr(fromExpr)}</value><value name="TO">${parseExpr(toExpr)}</value><value name="BY">${parseExpr(byExpr)}</value>${stmt}</block>`;
            return { xml, nextIdx: body.nextIdx };
        }
    }

    // for x in t: — цикл по елементах (loop_each). range(...) і for _ лишаються своїми блоками.
    if ((m = text.match(/^for\s+([A-Za-z_]\w*)\s+in\s+(.+):$/)) && m[1] !== '_' && !/^range\(/.test(m[2].trim())) {
        const body = parseBlockSequence(lines, idx + 1, indent + 1);
        const stmt = body.xml ? `<statement name="DO">${body.xml}</statement>` : '';
        const xml = `<block type="loop_each"><field name="VAR">${escapeXml(m[1])}</field><value name="LIST">${parseExpr(m[2].trim())}</value>${stmt}</block>`;
        return { xml, nextIdx: body.nextIdx };
    }
    if (/^for _ in range\(.+\):$/.test(text)) return parseForRepeat(lines, idx, indent);
    if (/^while\s+.+:$/.test(text)) return parseWhile(lines, idx, indent);
    if (/^if\s+.+:$/.test(text)) return parseIfChain(lines, idx, indent);
    if (isRouteHandlerAt(lines, idx, indent)) return parseRouteHandler(lines, idx, indent);
    if (/^def\s+\w+\s*\(.*\):$/.test(text)) return parseDef(lines, idx, indent);

    // return <вираз> — блок py_return (значення — вхідна комірка)
    const retM = text.match(/^return\s+(.+)$/);
    if (retM) return { xml: `<block type="py_return"><value name="VALUE">${parseExpr(retM[1].trim())}</value></block>`, nextIdx: idx + 1 };
    // from модуль import назви → py_from_import (пункт 4)
    const fromM = text.match(/^from\s+([A-Za-z_][\w.]*)\s+import\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)$/);
    if (fromM) return { xml: `<block type="py_from_import"><field name="MODULE">${escapeXml(fromM[1])}</field><field name="NAMES">${escapeXml(fromM[2].trim())}</field></block>`, nextIdx: idx + 1 };
    // import X — блок py_import (після точних import turtle/random/math вище)
    const impM = text.match(/^import\s+([A-Za-z_][\w.]*)$/);
    // Лише модулі зі списку IMPORT_MODULES; інші імпорти лишаються сирими рядками (без вільного тексту)
    if (impM && IMPORT_MODULES.includes(impM[1])) return { xml: `<block type="py_import"><field name="MODULE">${escapeXml(impM[1])}</field></block>`, nextIdx: idx + 1 };
    // obj.method(args) як оператор — блок py_method_call (аргументи текстом)
    const callM = text.match(/^([A-Za-z_][\w.]*)\.([A-Za-z_]\w*)\((.*)\)$/);
    if (callM) return { xml: `<block type="py_method_call"><field name="OBJ">${escapeXml(callM[1])}</field><field name="METHOD">${escapeXml(callM[2])}</field><field name="ARGS">${escapeXml(callM[3].trim())}</field></block>`, nextIdx: idx + 1 };

    // try: ... except X: → блок py_try (лише коли є except з дозволеним винятком або без імені)
    if (text === 'try:') {
        const body = parseBlockSequence(lines, idx + 1, indent + 1);
        const ex = lines[body.nextIdx];
        const m = ex && ex.indent === indent && ex.text.match(/^except(?:\s+(\w+)(?:\s+as\s+(\w+))?)?\s*:$/);
        const name = m ? (m[1] || '') : null;
        const asName = m ? (m[2] || '') : '';
        if (m && (name === '' || TRY_EXCEPTIONS.includes(name))) {
            const handler = parseBlockSequence(lines, body.nextIdx + 1, indent + 1);
            const xml = `<block type="py_try"><field name="EXC">${escapeXml(name)}</field><field name="AS">${escapeXml(asName)}</field>` +
                (body.xml ? `<statement name="TRY">${body.xml}</statement>` : '') +
                (handler.xml ? `<statement name="EXCEPT">${handler.xml}</statement>` : '') + '</block>';
            return { xml, nextIdx: handler.nextIdx };
        }
    }
    if (text.endsWith(':')) return parseRawCompound(lines, idx, indent);
    return { xml: rawLineXml(text), nextIdx: idx + 1 };
}

// ================= AST-РОЗБІР (альфа) =================
// Межі інструкцій, їхні відступи, else/elif і заголовки if/while/for беремо з дерева
// Python, яке дає вбудований Skulpt (Sk.parse + Sk.astFromParse). Текст кожної інструкції
// далі розпізнають ті самі функції, що й раніше. Якщо AST недоступний, код не
// розбирається або містить конструкції, яких AST-шлях ще не охоплює, повертаємо null, і
// працює старий шлях tokenizeLines.
let skConfiguredForParse = false;
function parsePythonAst(code) {
    if (typeof Sk === 'undefined' || !Sk.parse || !Sk.astFromParse) return null;
    try {
        if (!skConfiguredForParse) {
            Sk.configure({ read: builtinRead, output: function () {} });
            skConfiguredForParse = true;
        }
        const parsed = Sk.parse('<stdin>', code);
        return Sk.astFromParse(parsed.cst, '<stdin>', parsed.flags);
    } catch {
        return null;
    }
}

// Збирає інструкції в порядку коду. Повертає false, якщо трапилась конструкція,
// якої AST-шлях не підтримує (try, def, class, with, декоратори тощо).
function collectAstStatements(nodes, out) {
    for (const n of nodes) {
        const keys = Object.keys(n);
        if (!keys.includes('body')) {
            out.push({ node: n, kind: 'simple' });
            continue;
        }
        if (keys.some(k => k === 'handlers' || k === 'finalbody' || k === 'name' || k === 'items' || k === 'decorator_list')) return false;
        let kind;
        if (keys.includes('target') && keys.includes('iter')) kind = 'for';
        else if (keys.includes('test')) kind = 'test';          // if/elif або while — розрізняємо за рядком
        else return false;
        out.push({ node: n, kind });
        if (!collectAstStatements(n.body, out)) return false;
        if (n.orelse && n.orelse.length && !collectAstStatements(n.orelse, out)) return false;
    }
    return true;
}

function physIndent(line) {
    return (line.match(/^[ \t]*/)[0]).replace(/\t/g, '    ').length;
}
function isBlankOrComment(line) {
    const t = line.trim();
    return t === '' || t.startsWith('#');
}

// Повертає масив {indent, text} (як tokenizeLines) або null для старого шляху.
function tokenizeAst(code) {
    const mod = parsePythonAst(code);
    if (!mod) return null;
    const stmts = [];
    if (!collectAstStatements(mod.body, stmts)) return null;
    const phys = String(code).replace(/\r\n?/g, '\n').split('\n');
    const startLines = new Set();
    for (const s of stmts) {
        const ln = s.node.lineno;
        if (!ln || startLines.has(ln)) return null;         // кілька інструкцій в одному рядку
        startLines.add(ln);
    }
    const items = [];
    const allFixes = [];
    for (const s of stmts) {
        const n = s.node;
        const start = n.lineno;
        const ind = physIndent(phys[start - 1] || '');
        let end = start;
        if (s.kind === 'simple') {
            // Межа — наступна інструкція з AST (рядки багаторядкових рядків можуть мати відступ 0).
            // Заголовки else/elif/except/finally не належать інструкції, зупиняємось на них.
            const nextStart = [...startLines].filter(x => x > start).sort((a, b) => a - b)[0] || (phys.length + 1);
            for (let i = start + 1; i < nextStart; i++) {
                const l = phys[i - 1];
                if (physIndent(l) <= ind && /^\s*(else|elif|except|finally)\b/.test(l)) break;
                if (!isBlankOrComment(l)) end = i;
            }
        } else {
            const bodyStart = n.body[0] && n.body[0].lineno;
            if (!bodyStart || bodyStart <= start) return null;
            end = bodyStart - 1;
            while (end > start && isBlankOrComment(phys[end - 1])) end--;
        }
        const sliceText = phys.slice(start - 1, end).map(l => {
            let k = 0;
            while (k < ind && (l[k] === ' ' || l[k] === '\t')) k++;
            return l.slice(k);
        }).join('\n');
        // Багаторядковий рядок (потрійні лапки) зберігаємо дослівно: розбір по рядках
        // прибрав би знак «#» всередині рядка.
        if (end > start && /("""|''')/.test(sliceText)) {
            items.push({ line: start, indent: ind, text: sliceText.trim(), verbatim: true });
        } else {
            const toks = tokenizeLines(sliceText, true);
            if (!toks.length) return null;
            allFixes.push(...(toks.autoFixes || []));
            items.push({ line: start, indent: ind, text: toks.map(t => t.text).join(' ') });
        }

        // else: окремого вузла в AST немає — шукаємо рядок else перед першою інструкцією
        if (s.kind !== 'simple' && n.orelse && n.orelse.length) {
            const first = n.orelse[0];
            const isElif = /^\s*elif\b/.test(phys[first.lineno - 1] || '');
            if (!isElif) {
                let elseLn = null;
                for (let i = first.lineno - 1; i >= start; i--) {
                    if (/^\s*else\s*:/.test(phys[i - 1] || '')) { elseLn = i; break; }
                }
                if (!elseLn) return null;
                items.push({ line: elseLn, indent: ind, text: 'else:' });
            }
        }
    }
    items.sort((a, b) => a.line - b.line);
    const stack = [0];
    const out = [];
    for (const it of items) {
        while (stack.length > 1 && it.indent < stack[stack.length - 1]) stack.pop();
        if (it.indent > stack[stack.length - 1]) stack.push(it.indent);
        out.push({ indent: stack.length - 1, text: it.text, line: it.line });
    }
    if (allFixes.length && typeof window.reportCodeAutoFixes === 'function') {
        window.reportCodeAutoFixes(Array.from(new Set(allFixes)));
    }
    return out;
}

// ---- Коментарі → поле comment блока ----
// Повертає [{line, text}] — повнорядкові й кінцеві коментарі (поза рядковими літералами та потрійними лапками).
function extractComments(code) {
    const out = [];
    const phys = String(code).replace(/\t/g, '    ').split('\n').map(l => l.replace(/\r$/, ''));
    let inTriple = null;
    for (let i = 0; i < phys.length; i++) {
        const line = phys[i];
        if (inTriple) {
            if (line.includes(inTriple)) inTriple = null;
            continue;
        }
        const code0 = stripInlineComment(line);
        const rest = line.slice(code0.length);
        const m = rest.match(/^#\s?(.*)$/);
        if (m) out.push({ line: i + 1, text: m[1].replace(/\s+$/, '') });
        // початок багаторядкового рядка (непарна кількість потрійних лапок)
        const dq = (code0.match(/"""/g) || []).length % 2 === 1;
        const sq = (code0.match(/'''/g) || []).length % 2 === 1;
        if (dq) inTriple = '"""'; else if (sq) inTriple = "'''";
    }
    return out;
}
function xmlWithComment(xml, text) {
    if (!xml || !text) return xml;
    return xml.replace(/^<block\b[^>]*>/, m => m + '<comment pinned="false" h="80" w="200">' + escapeXml(text) + '</comment>');
}

function hasStartComment(code) {
    const first = String(code).split('\n').map(l => l.trim()).find(l => l !== '');
    if (!first || first[0] !== '#') return false;
    const text = first.replace(/^#\s*/, '').trim().toLowerCase();
    const names = new Set();
    try { Object.values(window.UPY_LOCALES || {}).forEach(d => d && d.flag_start_comment && names.add(String(d.flag_start_comment).toLowerCase())); } catch (_) { /* без локалей */ }
    if (typeof t === 'function') names.add(String(t('flag_start_comment')).toLowerCase());
    return names.has(text);
}
function pythonToBlocklyXml(code) {
    UpyHooks.emit('parseStart', code);   // скидання контексту імпорту
    window.__parseFallbacks = 0;
    const lines = tokenizeAst(code) || tokenizeLines(code);
    // БАГФІКС: раніше брали лише xml від parseBlockSequence(lines, 0, 0), а
    // nextIdx ігнорували — усе після першого рядка з "неочікуваним" відступом
    // мовчки зникало з блоків. Тепер обходимо ВЕСЬ код до кінця.
    const blockXmls = [];
    window.__pendingComments = extractComments(code);
    // Єдиний коментар, що стає блоком, — «Старт програми» (будь-якою мовою) першим рядком; решта коментарів ігнорується
    if (hasStartComment(code) && Blockly.Blocks && Blockly.Blocks['flag_start']) {
        blockXmls.push('<block type="flag_start"></block>');
        const firstNo = String(code).split('\n').findIndex(l => l.trim() !== '') + 1;
        window.__pendingComments = window.__pendingComments.filter(c => c.line !== firstNo);   // «Старт програми» — це блок, а не коментар
    }
    let idx = 0;
    while (idx < lines.length) {
        const result = parseOneStatement(lines, idx, lines[idx].indent);
        if (result.xmls) blockXmls.push(...result.xmls);
        else blockXmls.push(result.xml);
        idx = result.nextIdx > idx ? result.nextIdx : idx + 1;
    }
    // Коментарі після останньої інструкції: прикріплюємо до останнього верхнього блока, щоб не губились
    const tail = window.__pendingComments.splice(0).map(c => c.text).join('\n');
    if (tail && blockXmls.length) {
        const li = blockXmls.length - 1;
        blockXmls[li] = blockXmls[li].replace(/^(<block\b[^>]*>)(?:<comment[^>]*>([^<]*)<\/comment>)?/, (m, open, old) => open + '<comment pinned="false" h="80" w="200">' + (old ? old + '\n' : '') + escapeXml(tail) + '</comment>');
    }
    return `<xml xmlns="https://developers.google.com/blockly/xml">${chainBlocks(blockXmls)}</xml>`;
}

// Поелементна синхронізація коду з блоками: перебудовуються лише інструкції, що змінились.
// Решта блоків лишаються тими самими об'єктами (той самий id, те саме місце на полотні).
function statementUnits(ws) {
    const units = [];
    for (const top of ws.getTopBlocks(true)) {
        let b = top;
        while (b) {
            const fn = PY[b.type];
            const r = fn ? fn(b) : '';
            units.push({ block: b, code: (window.__commentPrefix ? window.__commentPrefix(b) : '') + (Array.isArray(r) ? r[0] : r) });
            b = b.getNextBlock();
        }
    }
    return units;
}

function splitCodeLines(s) {
    const a = s.split('\n');
    if (a.length && a[a.length - 1] === '') a.pop();
    return a;
}

// Вставляє код між сусідніми інструкціями (prevBlock / nextBlock; null — край програми).
function insertSegment(ws, segment, prevBlock, nextBlock, origXY) {
    const before = new Set(ws.getTopBlocks(false));
    Blockly.Xml.domToWorkspace(xmlTextToDom(pythonToBlocklyXml(segment + '\n')), ws);
    const tops = ws.getTopBlocks(false).filter(b => !before.has(b));
    if (tops.length === 0) return false;
    const lastOf = b => { let x = b; while (x.getNextBlock()) x = x.getNextBlock(); return x; };
    for (let k = 1; k < tops.length; k++) lastOf(tops[k - 1]).nextConnection.connect(tops[k].previousConnection);
    const head = tops[0];
    if (prevBlock) {
        prevBlock.nextConnection.connect(head.previousConnection);
    } else if (nextBlock) {
        lastOf(head).nextConnection.connect(nextBlock.previousConnection);
    } else if (origXY && head.getRelativeToSurfaceXY) {
        const cur = head.getRelativeToSurfaceXY();
        head.moveBy(origXY.x - cur.x, origXY.y - cur.y);
    }
    return true;
}

// Повертає true, якщо синхронізовано поелементно; false — потрібна повна перебудова.
function syncIncremental(ws, newCode) {
    const units = statementUnits(ws);
    const oldLines = splitCodeLines(units.map(u => u.code).join(''));
    const newLines = splitCodeLines(newCode);
    if (oldLines.join('\n') === newLines.join('\n')) return true;
    const ranges = [];
    let pos = 0;
    for (const u of units) {
        const n = splitCodeLines(u.code).length;
        ranges.push({ a: pos, b: pos + n });
        pos += n;
    }
    let P = 0;
    while (P < oldLines.length && P < newLines.length && oldLines[P] === newLines[P]) P++;
    let S = 0;
    while (S < oldLines.length - P && S < newLines.length - P &&
           oldLines[oldLines.length - 1 - S] === newLines[newLines.length - 1 - S]) S++;
    const oldEnd = oldLines.length - S;
    const affected = [];
    for (let i = 0; i < units.length; i++) {
        if (ranges[i].b > P && ranges[i].a < oldEnd) affected.push(i);
    }
    // Чиста вставка на межі інструкцій: сусідні інструкції не чіпаємо, додаємо лише нові
    if (affected.length === 0) {
        if (oldEnd !== P) return false;
        const k = ranges.findIndex(r => r.a === P);
        const prevBlock = k === -1 ? (units.length ? units[units.length - 1].block : null)
                                   : (k > 0 ? units[k - 1].block : null);
        const nextBlock = k === -1 ? null : units[k].block;
        const segment = newLines.slice(P, newLines.length - S).join('\n');
        return segment === '' ? true : insertSegment(ws, segment, prevBlock, nextBlock, null);
    }
    // Зміна існуючих інструкцій: перебудовуємо лише їх
    const first = affected[0], last = affected[affected.length - 1];
    const A = ranges[first].a, B = ranges[last].b;
    const newEnd = newLines.length - (oldLines.length - B);
    if (newEnd < A) return false;
    const segment = newLines.slice(A, newEnd).join('\n');
    const prevBlock = first > 0 ? units[first - 1].block : null;
    const nextBlock = last + 1 < units.length ? units[last + 1].block : null;
    const origXY = units[first].block.getRelativeToSurfaceXY ? units[first].block.getRelativeToSurfaceXY() : null;
    // dispose(true) зшиває ланцюжок: prev і next лишаються з'єднаними
    for (const i of affected) units[i].block.dispose(true);
    return segment === '' ? true : insertSegment(ws, segment, prevBlock, nextBlock, origXY);
}

// Черга синхронізації: виклики (Enter, кнопка Sync, завантаження) виконуються по черзі,
// тож наступна синхронізація бачить результат попередньої і не стирає/не дублює полотно.
let syncQueue = Promise.resolve();
function applyCodeToBlocks(code, force) {
    syncQueue = syncQueue.then(() => applyCodeToBlocksNow(code, !!force)).catch(e => console.warn('Sync queue error:', e));
    return syncQueue;
}

async function applyCodeToBlocksNow(code, force) {
    if (code === lastSyncedCode) return;
    try {
        // Спершу вмикаємо модулі, потім формуємо XML: інакше розпізнавачі нового модуля не спрацюють (подвійний парсинг)
        if (window.ensureLibrariesForCode) await window.ensureLibrariesForCode(code);
        const modulesBefore = JSON.stringify(window.UPY_EXTENSIONS_ENABLED || {});
        if (window.ensureModulesForXmlText) await window.ensureModulesForXmlText(pythonToBlocklyXml(code));
        const modulesChanged = modulesBefore !== JSON.stringify(window.UPY_EXTENSIONS_ENABLED || {});
        const generatedXml = pythonToBlocklyXml(code);
        // Код блоків уже такий самий, як у редакторі — нічого не перебудовуємо (блоки не міняються після Enter)
        const blocksCode = window.__workspaceToPython ? window.__workspaceToPython(workspace) : null;
        if (!force && !modulesChanged && blocksCode === code) {
            lastSyncedCode = code;
            setStatus(t('status_blocks_updated'), 'ready');
            return;
        }
        // FIX: суворо вимикаємо автоматичний refreshCode() на час змін (див. коментар біля addChangeListener)
        suppressAutoRefresh = true;
        suppressFunctionFieldSync = true; // FIX: див. коментар біля registerFunctionBlockWatcher() у blocks-turtle.js
        try {
            let done = false;
            try {
                done = (force || modulesChanged) ? false : syncIncremental(workspace, code);   // після зміни модулів — повна перебудова
            } catch (e) {
                console.warn('Incremental sync failed, full rebuild:', e);
                done = false;
            }
            if (!done) {
                workspace.clear();
                Blockly.Xml.domToWorkspace(xmlTextToDom(generatedXml), workspace);
            }
        } finally {
            suppressAutoRefresh = false;
            suppressFunctionFieldSync = false;
        }
        if (window.__syncFunctionFields) window.__syncFunctionFields();
        refreshCode();
        setStatus(window.__parseFallbacks > 0 ? tf('status_blocks_partial', { n: window.__parseFallbacks }) : t('status_blocks_updated'), 'ready');
    } catch (e) {
        console.warn('Code→Blocks sync failed:', e);
        setStatus(t('status_sync_error'), 'error');
    }
}


// Повторний розбір коду з панелі Python під поточну плату (викликається при зміні MCU-плати)
window.reparseCode = function reparseCode() {
    const el = document.getElementById('code');
    if (!el) return Promise.resolve();
    return applyCodeToBlocks(el.value, true);
};
