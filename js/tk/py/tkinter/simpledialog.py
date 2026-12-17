import _upytk as _tk


def askstring(title, prompt, **kw):
    return _tk.dialog('askstring', str(title), str(prompt), kw.get('initialvalue', ''))


def askinteger(title, prompt, **kw):
    v = _tk.dialog('askinteger', str(title), str(prompt), kw.get('initialvalue', ''))
    if v is None:
        return None
    try:
        return int(v)
    except ValueError:
        return None


def askfloat(title, prompt, **kw):
    v = _tk.dialog('askfloat', str(title), str(prompt), kw.get('initialvalue', ''))
    if v is None:
        return None
    try:
        return float(v)
    except ValueError:
        return None
