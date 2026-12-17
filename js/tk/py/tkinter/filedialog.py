import _upytk as _tk


def _ask(kind, kw, prompt):
    title = kw.get('title') or prompt
    init = kw.get('initialfile') or kw.get('initialdir') or ''
    v = _tk.dialog(kind, str(title), prompt + ' (browser sandbox: type a path)', init)
    return '' if v is None else str(v)


def askopenfilename(**kw):
    return _ask('askopenfilename', kw, 'Open file')


def askopenfilenames(**kw):
    v = _ask('askopenfilenames', kw, 'Open files')
    return tuple(x for x in v.split() if x) if v else ()


def asksaveasfilename(**kw):
    v = _ask('asksaveasfilename', kw, 'Save as')
    if v and '.' not in v.split('/')[-1] and kw.get('defaultextension'):
        v += kw['defaultextension']
    return v


def askdirectory(**kw):
    return _ask('askdirectory', kw, 'Select directory')


def askopenfile(mode='r', **kw):
    name = askopenfilename(**kw)
    if not name:
        return None
    return open(name, mode)


def asksaveasfile(mode='w', **kw):
    name = asksaveasfilename(**kw)
    if not name:
        return None
    return open(name, mode)
