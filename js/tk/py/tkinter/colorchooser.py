import _upytk as _tk


def askcolor(color=None, **kw):
    init = color if isinstance(color, str) and color.startswith('#') and len(color) == 7 else '#ffffff'
    v = _tk.dialog('askcolor', str(kw.get('title') or 'Color'), 'Choose a color', init)
    if not v:
        return (None, None)
    v = str(v)
    return ((int(v[1:3], 16), int(v[3:5], 16), int(v[5:7], 16)), v)
