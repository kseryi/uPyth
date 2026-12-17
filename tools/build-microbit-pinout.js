// Збирає assets/pinouts/microbit.svg: малюнок плати (assets/boards/microbit.svg), повернутий краєм до підписів,
// і таблиця виводів краю плати: номер контакту, назва (P0…P20, GND, 3V3) і призначення.
// Дані — з офіційної схеми micro:bit (виводи 0–22 на краю). Запуск: node tools/build-microbit-pinout.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

const ART_W = 2047.2447, ART_H = 1651.8249;   // viewBox малюнка плати
const S = 0.5;                                  // масштаб малюнка у схемі
const BOARD_X = 24, BOARD_Y = 28;               // лівий верхній кут повернутого малюнка

// Контакти краю: x — центр контакту в координатах малюнка (зліва направо), edge — номер на краю (undefined для великих кілець)
const C = {
    analog: ['ANALOG IN', '#15803d'], touch: ['TOUCH', '#0e7490'], led: n => ['LED Col ' + n, '#7c3aed'],
    btnA: ['BUTTON A', '#b45309'], btnB: ['BUTTON B', '#b45309'], sda: ['I2C SDA', '#8c1030'], scl: ['I2C SCL', '#8c1030'],
    mosi: ['SPI MOSI', '#1d3fd6'], miso: ['SPI MISO', '#1d3fd6'], sck: ['SPI SCK', '#1d3fd6'], reserved: ['Reserved: accessibility', '#e11d48'],
};
const PIN = '#0f8c96', GND = '#1f2937', V33 = '#d92121';
const CONTACTS = [
    { x: 44, edge: 3, name: 'P3', col: PIN, f: [C.analog, C.led(1)] },
    { x: 180, big: true, name: 'P0', col: PIN, f: [C.analog, C.touch] },
    { x: 307, edge: 4, name: 'P4', col: PIN, f: [C.analog, C.led(2)] },
    { x: 355, edge: 5, name: 'P5', col: PIN, f: [C.btnA] },
    { x: 405, edge: 6, name: 'P6', col: PIN, f: [C.led(9)] },
    { x: 455, edge: 7, name: 'P7', col: PIN, f: [C.led(8)] },
    { x: 582, big: true, name: 'P1', col: PIN, f: [C.analog, C.touch] },
    { x: 708, edge: 8, name: 'P8', col: PIN, f: [] },
    { x: 755, edge: 9, name: 'P9', col: PIN, f: [C.led(7)] },
    { x: 806, edge: 10, name: 'P10', col: PIN, f: [C.analog, C.led(3)] },
    { x: 855, edge: 11, name: 'P11', col: PIN, f: [C.btnB] },
    { x: 903, edge: 12, name: 'P12', col: PIN, f: [C.reserved] },
    { x: 1034, big: true, name: 'P2', col: PIN, f: [C.analog, C.touch] },
    { x: 1157, edge: 13, name: 'P13', col: PIN, f: [C.sck] },
    { x: 1206, edge: 14, name: 'P14', col: PIN, f: [C.miso] },
    { x: 1255, edge: 15, name: 'P15', col: PIN, f: [C.mosi] },
    { x: 1305, edge: 16, name: 'P16', col: PIN, f: [] },
    { x: 1353, edge: 17, name: '+3V3', col: V33, f: [] },
    { x: 1484, big: true, name: '+3V3', col: V33, f: [] },
    { x: 1607, edge: 18, name: '+3V3', col: V33, f: [] },
    { x: 1657, edge: 19, name: 'P19', col: PIN, f: [C.scl] },
    { x: 1706, edge: 20, name: 'P20', col: PIN, f: [C.sda] },
    { x: 1756, edge: 21, name: 'GND', col: GND, f: [] },
    { x: 1883, big: true, name: 'GND', col: GND, f: [] },
    { x: 2017, edge: 22, name: 'GND', col: GND, f: [] },
];

const art = fs.readFileSync(path.join(root, 'assets/boards/microbit.svg'), 'utf8');
const inner = art.slice(art.indexOf('>', art.indexOf('<svg')) + 1, art.lastIndexOf('</svg>'))
    .replace(/<metadata[\s\S]*?<\/metadata>/, '').replace(/<desc[\s\S]*?<\/desc>/, '').replace(/<defs[^>]*>\s*<\/defs>/, '')
    .replace(/\s(?:inkscape|sodipodi):[\w-]+="[^"]*"/g, '').replace(/<(?:sodipodi|inkscape):[\s\S]*?\/>/g, '');

const boardW = ART_H * S, boardH = ART_W * S;   // після повороту на 90°
const edgeX = BOARD_X + boardW;                  // правий край повернутої плати (край зі контактами)
const LINE_X0 = edgeX - 14, LABEL_X = edgeX + 26;
const ROW_H = 21, CH = 7.9;
const W = Math.round(LABEL_X + 36 + 8 + 64 + 8 + 2 * 190 + 24);
const H = Math.round(BOARD_Y + boardH + 78);

const box = (x, y, w, fill, text) => `<rect x="${x}" y="${y - ROW_H / 2}" width="${w}" height="${ROW_H}" rx="3" fill="${fill}"/>` +
    `<text x="${x + w / 2}" y="${y}" class="t">${text}</text>`;
let out = '';
CONTACTS.forEach(c => {
    const y = BOARD_Y + (ART_W - c.x) * S;
    let x = LABEL_X;
    const kind = c.name === 'GND' ? 'gnd' : c.name === '+3V3' ? 'power' : 'gpio';
    const fns = c.f.map(fn => fn[0]).join(', ').replace(/&/g, '&amp;');
    out += `<g class="pin pin-${kind}" data-pin="${c.edge !== undefined ? c.edge : c.name}" data-name="${c.name}" data-functions="${fns}">`;
    out += `<line x1="${c.big ? edgeX - 6 : LINE_X0}" y1="${y}" x2="${LABEL_X}" y2="${y}" stroke="#6b7280" stroke-width="1.6"/>`;
    if (c.edge !== undefined) out += box(x, y, 36, '#6b7280', c.edge);
    x += 36 + 8;
    const nw = Math.max(46, c.name.length * CH + 18);
    out += box(x, y, nw, c.col, c.name);
    x += nw + 8;
    c.f.forEach(fn => {
        const w = Math.max(54, fn[0].length * CH + 18);
        out += box(x, y, w, fn[1], fn[0]);
        x += w + 8;
    });
    out += '</g>';
});
// Пояснення — у кольорових плашках з білим текстом (читається і на світлому, і на темному тлі вікна)
const legend = [
    ['#7c3aed', 'LED Col n: the pin is shared with the LED matrix, call display.off() before using it'],
    ['#0e7490', 'TOUCH: touch input, pin.is_touched()'],
];
let ly = BOARD_Y + boardH + 30;
legend.forEach(([col, text]) => {
    const w = Math.round(text.length * 7.1 + 22);
    out += box(BOARD_X, ly, w, col, text).replace('class="t"', 'class="t" text-anchor="middle"');
    ly += 28;
});
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="ttl">
<title id="ttl">BBC micro:bit · edge connector pinout (V1 / V2)</title>
<style>
.t { font: 700 12.5px Arial, Helvetica, sans-serif; fill: #fff; text-anchor: middle; dominant-baseline: central; }
</style>
<g transform="translate(${BOARD_X},${BOARD_Y}) scale(${S}) matrix(0 -1 1 0 0 ${ART_W})">${inner}</g>
${out}
</svg>
`;
fs.writeFileSync(path.join(root, 'assets/pinouts/microbit.svg'), svg);
console.log('OK assets/pinouts/microbit.svg', W + '×' + H, Math.round(svg.length / 1024) + ' КБ');
