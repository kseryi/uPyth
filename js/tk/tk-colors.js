// =====================================================================
// js/tk/tk-colors.js — кольори та шрифти Tk → CSS
// =====================================================================
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.UpyTkColors = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Імена CSS, що збігаються з X11 (Tk). Для решти — спеціальна обробка нижче.
    const CSS = ('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood ' +
        'cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen ' +
        'darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray ' +
        'darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia ' +
        'gainsboro ghostwhite gold goldenrod gray grey green greenyellow honeydew hotpink indianred indigo ivory khaki lavender ' +
        'lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey ' +
        'lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen ' +
        'magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen ' +
        'mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange ' +
        'orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple red ' +
        'rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow ' +
        'springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen').split(' ');
    const CSSSET = new Set(CSS);

    // X11, яких немає в CSS (або вони відрізняються).
    const X11 = {
        lightgoldenrod: '#eedd82', navyblue: '#000080', violetred: '#d02090', mediumforestgreen: '#6b8e23',
        // у X11 «green» = #00ff00, «gray/grey» = #bebebe, «maroon» = #b03060, «purple» = #a020f0
        green: '#00ff00', gray: '#bebebe', grey: '#bebebe', maroon: '#b03060', purple: '#a020f0',
    };
    // Системні кольори Windows у Tk
    const SYSTEM = {
        systembuttonface: '#f0f0f0', systembuttontext: '#000000', systemwindow: '#ffffff', systemwindowtext: '#000000',
        systemhighlight: '#0078d7', systemhighlighttext: '#ffffff', systemdisabledtext: '#6d6d6d', systemmenu: '#f0f0f0',
        systemmenutext: '#000000', systemscrollbar: '#c8c8c8', systemwindowframe: '#646464', systemactivecaption: '#99b4d1',
        system3ddarkshadow: '#696969', system3dlight: '#e3e3e3', systembuttonshadow: '#a0a0a0', systembuttonhighlight: '#ffffff',
    };

    function hex2(n) { return ('0' + Math.max(0, Math.min(255, Math.round(n))).toString(16)).slice(-2); }

    // Повертає CSS-колір або null, якщо Tk сказав би «unknown color name».
    function resolve(name) {
        if (name === undefined || name === null) return null;
        const raw = String(name).trim();
        if (raw === '') return 'transparent';
        if (/^#[0-9a-fA-F]{3}$|^#[0-9a-fA-F]{6}$|^#[0-9a-fA-F]{9}$|^#[0-9a-fA-F]{12}$/.test(raw)) {
            if (raw.length === 10 || raw.length === 13) {
                const d = (raw.length - 1) / 3;
                const p = [0, 1, 2].map(i => parseInt(raw.substr(1 + i * d, 2), 16));
                return '#' + p.map(hex2).join('');
            }
            return raw;
        }
        const k = raw.toLowerCase().replace(/\s+/g, '');
        if (SYSTEM[k]) return SYSTEM[k];
        const g = k.match(/^gr[ae]y(\d{1,3})$/);
        if (g) {
            const v = parseInt(g[1], 10);
            if (v > 100) return null;
            const c = hex2(Math.round(v * 255 / 100));
            return '#' + c + c + c;
        }
        if (X11[k]) return X11[k];
        if (CSSSET.has(k)) return k;
        // X11-варіанти 1–4 (red1…red4, lightblue3…)
        const v = k.match(/^([a-z]+)([1-4])$/);
        if (v && (CSSSET.has(v[1]) || X11[v[1]])) {
            const base = X11[v[1]] || v[1];
            const f = { 1: 1, 2: 0.932, 3: 0.804, 4: 0.545 }[v[2]];
            const rgb = baseRgb(base);
            if (rgb) return '#' + rgb.map(c => hex2(c * f)).join('');
        }
        return null;
    }

    function baseRgb(c) {
        if (c[0] === '#') return [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16));
        if (typeof document !== 'undefined' && document.createElement) {
            try {
                const el = document.createElement('span'); el.style.color = c;
                const s = el.style.color;
                const m = s && s.match(/\d+/g);
                if (m && m.length >= 3) return m.slice(0, 3).map(Number);
            } catch (e) { /* ignore */ }
        }
        return null;
    }

    // ---------------------------------------------------------- шрифти
    // Tk: ("Verdana", 18, "bold") | "Verdana 18 bold" | "{Times New Roman} 12 italic" | Font-об'єкт
    function parseFont(spec, named) {
        let parts;
        if (Array.isArray(spec)) parts = spec.slice();
        else if (typeof spec === 'string') {
            if (named && named[spec]) return Object.assign({}, named[spec]);
            parts = [];
            const re = /\{([^}]*)\}|(\S+)/g; let m;
            while ((m = re.exec(spec))) parts.push(m[1] !== undefined ? m[1] : m[2]);
        } else if (spec && typeof spec === 'object') {
            return Object.assign({ family: 'Segoe UI', size: 9, weight: 'normal', slant: 'roman', underline: false, overstrike: false }, spec);
        } else parts = [];
        const f = { family: 'TkDefaultFont', size: 9, weight: 'normal', slant: 'roman', underline: false, overstrike: false };
        if (parts.length) f.family = String(parts[0]);
        if (parts.length > 1 && parts[1] !== '' && !isNaN(Number(parts[1]))) f.size = Number(parts[1]);
        for (const p of parts.slice(2)) {
            const s = String(p).toLowerCase();
            if (s === 'bold') f.weight = 'bold';
            else if (s === 'italic') f.slant = 'italic';
            else if (s === 'underline') f.underline = true;
            else if (s === 'overstrike') f.overstrike = true;
        }
        return f;
    }

    const FAMILY_MAP = {
        tkdefaultfont: '"Segoe UI", system-ui, Arial, sans-serif', tkfixedfont: '"Courier New", Consolas, monospace',
        tktextfont: '"Segoe UI", system-ui, Arial, sans-serif', tkmenufont: '"Segoe UI", system-ui, Arial, sans-serif',
        tkheadingfont: '"Segoe UI", system-ui, Arial, sans-serif', tkcaptionfont: '"Segoe UI", system-ui, Arial, sans-serif',
        courier: '"Courier New", Courier, monospace', 'courier new': '"Courier New", Courier, monospace',
        helvetica: 'Helvetica, Arial, sans-serif', times: '"Times New Roman", Times, serif',
        'times new roman': '"Times New Roman", Times, serif', consolas: 'Consolas, "Courier New", monospace',
    };
    function cssFamily(family) {
        const k = String(family).toLowerCase();
        return FAMILY_MAP[k] || ('"' + String(family).replace(/"/g, '') + '", Arial, sans-serif');
    }
    // розмір: додатний — пункти (1pt = 96/72 px), від'ємний — пікселі
    function fontPx(f) { return f.size < 0 ? -f.size : Math.round(f.size * 96 / 72 * 100) / 100; }
    function fontCss(f) {
        return (f.slant === 'italic' ? 'italic ' : '') + (f.weight === 'bold' ? 'bold ' : '') + fontPx(f) + 'px ' + cssFamily(f.family);
    }

    return { resolve, parseFont, fontCss, fontPx, cssFamily, CSS_NAMES: CSS };
});
