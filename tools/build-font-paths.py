# Генерує js/fonts/liberation-paths.js: контури гліфів Liberation Sans (звичайне і жирне накреслення) для SVG «криві».
# Запуск: python3 tools/build-font-paths.py
import json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

REG = '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'
BOLD = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
UNICODES = (list(range(0x20, 0x7F)) + list(range(0xA0, 0x100)) + list(range(0x400, 0x460)) +
            [0x401, 0x451, 0x404, 0x454, 0x406, 0x456, 0x407, 0x457, 0x490, 0x491, 0x2013, 0x2014,
             0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x20AC, 0x2116, 0x00AB, 0x00BB, 0x2022])

def table(path):
    font = TTFont(path)
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    hmtx = font['hmtx']
    out = {}
    for cp in UNICODES:
        name = cmap.get(cp)
        if name is None:
            continue
        pen = SVGPathPen(gs, ntos=lambda v: str(int(round(v))))
        gs[name].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))   # y вниз, базова лінія — 0
        out[str(cp)] = [pen.getCommands(), hmtx[name][0]]       # ключ — код символу
    upm = font['head'].unitsPerEm
    os2 = font['OS/2']
    return {'upm': upm, 'asc': font['hhea'].ascent, 'desc': font['hhea'].descent,
            'xh': getattr(os2, 'sxHeight', upm // 2), 'g': out}

data = {'regular': table(REG), 'bold': table(BOLD)}
js = ("/* liberation-paths.js — контури гліфів Liberation Sans (звичайне і жирне накреслення; генерує tools/build-font-paths.py).\n"
      " * Ліцензія шрифту: SIL Open Font License 1.1 (js/fonts/LICENSE-LiberationSans.txt). */\n"
      "(function (root) {\n    const T = " + json.dumps(data, separators=(',', ':')) + ";\n"
      "    root.UPY_GLYPHS = T.regular;\n    root.UPY_GLYPHS_BOLD = T.bold;\n})(globalThis);\n")
open('js/fonts/liberation-paths.js', 'w', encoding='utf-8').write(js)
print('regular:', len(data['regular']['g']), 'bold:', len(data['bold']['g']), 'bytes:', len(js.encode('utf-8')))
