import _upytk as _tk

NORMAL = 'normal'; ROMAN = 'roman'; BOLD = 'bold'; ITALIC = 'italic'
_n = [0]


class Font(object):
    def __init__(self, root=None, font=None, name=None, exists=False, **options):
        if name is None:
            _n[0] += 1
            name = 'font%d' % _n[0]
        self._fname = name
        spec = {'family': 'TkDefaultFont', 'size': 9, 'weight': 'normal', 'slant': 'roman', 'underline': False, 'overstrike': False}
        if font is not None:
            if isinstance(font, (tuple, list)):
                spec['family'] = font[0]
                if len(font) > 1:
                    spec['size'] = font[1]
                for p in font[2:]:
                    if p in ('bold', 'normal'):
                        spec['weight'] = p
                    if p in ('italic', 'roman'):
                        spec['slant'] = p
        spec.update(options)
        self._spec = spec
        _tk.fontdefine(name, spec)

    def __str__(self):
        return self._fname

    def actual(self, option=None, displayof=None):
        if option is not None:
            return self._spec.get(option)
        return dict(self._spec)

    def cget(self, option):
        return self._spec[option]

    __getitem__ = cget

    def config(self, **options):
        self._spec.update(options)
        _tk.fontdefine(self._fname, self._spec)

    configure = config

    def copy(self):
        return Font(name=None, **self._spec)

    def measure(self, text, displayof=None):
        return _tk.fontmeasure(self._spec, str(text))

    def metrics(self, *options, **kw):
        m = _tk.fontmetrics(self._spec)
        if options:
            return m[options[0]]
        return m


def families(root=None, displayof=None):
    return ('Arial', 'Courier New', 'Segoe UI', 'Times New Roman', 'Verdana', 'Tahoma', 'Consolas')


def names(root=None):
    return ('TkDefaultFont', 'TkFixedFont', 'TkTextFont')


def nametofont(name, root=None):
    f = Font(name=name)
    return f
