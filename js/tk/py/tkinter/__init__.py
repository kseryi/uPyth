# uPyth: tkinter emulation for Skulpt. Windows are drawn by js/tk/tk-engine.js.
import _upytk as _tk

TkVersion = 8.6
TclVersion = 8.6
class TclError(Exception):
    pass


_tk.seterror(TclError)
NO = FALSE = OFF = 0
YES = TRUE = ON = 1
N = 'n'; S = 's'; W = 'w'; E = 'e'
NW = 'nw'; SW = 'sw'; NE = 'ne'; SE = 'se'
NS = 'ns'; EW = 'ew'; NSEW = 'nsew'; CENTER = 'center'
NONE = 'none'; X = 'x'; Y = 'y'; BOTH = 'both'
LEFT = 'left'; TOP = 'top'; RIGHT = 'right'; BOTTOM = 'bottom'
RAISED = 'raised'; SUNKEN = 'sunken'; FLAT = 'flat'; RIDGE = 'ridge'; GROOVE = 'groove'; SOLID = 'solid'
HORIZONTAL = 'horizontal'; VERTICAL = 'vertical'
NUMERIC = 'numeric'; CHAR = 'char'; WORD = 'word'
BASELINE = 'baseline'; INSIDE = 'inside'; OUTSIDE = 'outside'
SEL = 'sel'; SEL_FIRST = 'sel.first'; SEL_LAST = 'sel.last'
END = 'end'; INSERT = 'insert'; CURRENT = 'current'; ANCHOR = 'anchor'; ALL = 'all'
NORMAL = 'normal'; DISABLED = 'disabled'; ACTIVE = 'active'; HIDDEN = 'hidden'
CASCADE = 'cascade'; CHECKBUTTON = 'checkbutton'; COMMAND = 'command'; RADIOBUTTON = 'radiobutton'; SEPARATOR = 'separator'
SINGLE = 'single'; BROWSE = 'browse'; MULTIPLE = 'multiple'; EXTENDED = 'extended'
DOTBOX = 'dotbox'; UNDERLINE = 'underline'
PIESLICE = 'pieslice'; CHORD = 'chord'; ARC = 'arc'; FIRST = 'first'; LAST = 'last'; BUTT = 'butt'; PROJECTING = 'projecting'
ROUND = 'round'; BEVEL = 'bevel'; MITER = 'miter'
MOVETO = 'moveto'; SCROLL = 'scroll'; UNITS = 'units'; PAGES = 'pages'

_default_root = None
_callbacks = {}      # token -> (func, args)
_traces = {}         # variable name -> list of (mode, callback)
_widgets = {}        # id -> widget
_counter = [0]


def _next():
    _counter[0] += 1
    return _counter[0]


def _dispatch(ev):
    kind = ev['kind']
    if kind == 'command':
        w = _widgets.get(ev['id'])
        if w is not None:
            w._fire_command(ev)
    elif kind == 'bind':
        _fire_bind(ev)
    elif kind == 'after':
        item = _callbacks.pop(ev['token'], None)
        if item is not None:
            item[0](*item[1])
    elif kind == 'trace':
        for item in list(_traces.get(ev['name'], [])):
            item[1](ev['name'], '', 'write')
    elif kind == 'protocol':
        w = _widgets.get(ev['id'])
        if w is not None:
            f = w._protocols.get(ev['name'])
            if f is not None:
                f()
    elif kind == 'scrollview':
        w = _widgets.get(ev['id'])
        if w is not None:
            f = getattr(w, '_' + ev['which'] + 'scrollcommand', None)
            if f:
                f(ev['first'], ev['last'])
    elif kind == 'sbcmd':
        w = _widgets.get(ev['id'])
        if w is not None and w._cmd:
            w._cmd(*ev['args'])
    elif kind == 'textchanged':
        pass
    elif kind == 'menucmd':
        w = _widgets.get(ev['id'])
        if w is not None:
            w._fire_entry(ev['eid'])
    elif kind == 'destroyed':
        _widgets.pop(ev['id'], None)


class Event(object):
    def __init__(self, d, widget):
        self.type = d.get('type', '')
        self.widget = widget
        self.x = d.get('x', 0)
        self.y = d.get('y', 0)
        self.x_root = d.get('x_root', 0)
        self.y_root = d.get('y_root', 0)
        self.num = d.get('num', '??')
        self.char = d.get('char', '??')
        self.keysym = d.get('keysym', '??')
        self.keycode = d.get('keycode', '??')
        self.delta = d.get('delta', 0)
        self.state = d.get('state', 0)
        self.width = d.get('width', 0)
        self.height = d.get('height', 0)

    def __repr__(self):
        return '<%s event>' % self.type


def _fire_bind(ev):
    if ev['id'] == -1:
        funcs = _all_binds.get(ev['seq'], [])
        w = _widgets.get(ev.get('widget'))
    else:
        w = _widgets.get(ev['id'])
        if w is None:
            return
        funcs = w._binds.get(ev['seq'], [])
        w = _widgets.get(ev.get('widget'), w)
    e = Event(ev['ev'], w)
    for f in list(funcs):
        r = f(e)
        if r == 'break':
            break


_all_binds = {}


# ---------------------------------------------------------------- variables
class Variable(object):
    _default = ''

    def __init__(self, master=None, value=None, name=None):
        if name is None:
            name = 'PY_VAR%d' % _next()
        self._name = name
        self._master = master
        if value is None:
            value = self._default
        _tk.varset(name, value)

    def __str__(self):
        return self._name

    def set(self, value):
        _tk.varset(self._name, value)

    initialize = set

    def get(self):
        return _tk.varget(self._name)

    def trace_add(self, mode, callback):
        _traces.setdefault(self._name, []).append((mode, callback))
        return 'trace%d' % len(_traces[self._name])

    def trace_remove(self, mode, cbname):
        lst = _traces.get(self._name, [])
        try:
            i = int(str(cbname)[5:]) - 1
            if 0 <= i < len(lst):
                lst.pop(i)
        except ValueError:
            pass

    def trace(self, mode, callback):
        return self.trace_add(mode, callback)

    trace_variable = trace


class StringVar(Variable):
    _default = ''

    def get(self):
        return str(_tk.varget(self._name))


class IntVar(Variable):
    _default = 0

    def get(self):
        v = _tk.varget(self._name)
        try:
            return int(v)
        except (ValueError, TypeError):
            try:
                return int(float(v))
            except (ValueError, TypeError):
                raise TclError('expected integer but got "%s"' % v)


class DoubleVar(Variable):
    _default = 0.0

    def get(self):
        v = _tk.varget(self._name)
        try:
            return float(v)
        except (ValueError, TypeError):
            raise TclError('expected floating-point number but got "%s"' % v)


class BooleanVar(Variable):
    _default = False

    def set(self, value):
        _tk.varset(self._name, 1 if value else 0)

    def get(self):
        v = _tk.varget(self._name)
        if str(v).lower() in ('1', 'true', 'yes', 'on'):
            return True
        if str(v).lower() in ('0', 'false', 'no', 'off', ''):
            return False
        raise TclError('expected boolean value but got "%s"' % v)


# ---------------------------------------------------------------- shared behaviour
_STD = ('background', 'bg', 'foreground', 'fg', 'font', 'borderwidth', 'bd', 'relief', 'cursor', 'highlightthickness',
        'highlightbackground', 'highlightcolor', 'takefocus', 'padx', 'pady', 'width', 'height', 'state', 'anchor',
        'justify', 'wraplength', 'text', 'textvariable', 'command', 'image', 'compound', 'underline', 'bitmap',
        'activebackground', 'activeforeground', 'disabledforeground', 'overrelief', 'repeatdelay', 'repeatinterval')


def _conv(key, v):
    if isinstance(v, Variable):
        return str(v)
    if key == 'font':
        if isinstance(v, tuple):
            return list(v)
        if hasattr(v, '_fname'):
            return v._fname
    if isinstance(v, tuple):
        return list(v)
    return v


class Misc(object):
    _protocols = {}

    # ---- configuration
    def configure(self, cnf=None, **kw):
        opts = {}
        if cnf:
            opts.update(cnf)
        opts.update(kw)
        if not opts:
            return {}
        self._apply(opts, False)

    config = configure

    def _apply(self, opts, initial):
        js = {}
        for k in opts:
            v = opts[k]
            key = k
            if key == 'from_':
                key = 'from'
            if key == 'class_':
                continue
            if key not in self._valid and key != 'from':
                raise TclError('unknown option "-%s"' % k)
            if key == 'command':
                self._cmd = v
                js['command'] = 1 if v else 0
                continue
            if key == 'xscrollcommand' or key == 'yscrollcommand':
                setattr(self, '_' + key, v)
                js[key] = 1 if v else 0
                continue
            if key == 'image':
                js[key] = v._id if hasattr(v, '_id') else v
                continue
            if key == 'textvariable' or key == 'variable':
                if v is not None and not isinstance(v, Variable):
                    raise TclError('invalid variable')
            js[key] = _conv(key, v)
        _tk.configure(self._id, js, initial)

    def cget(self, key):
        if key == 'from_':
            key = 'from'
        if key == 'command':
            return self._cmd
        if key not in self._valid and key != 'from':
            raise TclError('unknown option "-%s"' % key)
        return _tk.cget(self._id, key)

    __getitem__ = cget

    def __setitem__(self, key, value):
        self.configure({key: value})

    def keys(self):
        return sorted(self._valid)

    def _fire_command(self, ev):
        c = getattr(self, '_cmd', None)
        if c:
            if 'value' in ev:
                c(ev['value'])
            else:
                c()

    # ---- geometry managers
    def _mopts(self, cnf, kw):
        d = {}
        if cnf:
            d.update(cnf)
        d.update(kw)
        if 'in_' in d:
            d.pop('in_')
        for k in ('before', 'after'):
            if k in d and d[k] is not None:
                d[k] = d[k]._id
        if 'in' in d:
            d.pop('in')
        for k in d:
            if isinstance(d[k], tuple):
                d[k] = list(d[k])
        return d

    def pack_configure(self, cnf=None, **kw):
        _tk.manage(self._id, 'pack', self._mopts(cnf, kw))

    pack = configure_pack = pack_configure

    def pack_forget(self):
        _tk.forget(self._id)

    forget = pack_forget

    def grid_configure(self, cnf=None, **kw):
        _tk.manage(self._id, 'grid', self._mopts(cnf, kw))

    grid = grid_configure

    def grid_forget(self):
        _tk.forget(self._id)

    def grid_remove(self):
        _tk.gridremove(self._id)

    def _mgr_info(self, mgr):
        r = _tk.wcall(self._id, '__mgrinfo', [])
        if r['mgr'] != mgr:
            return {}
        d = dict(r['mo'])
        d['in'] = _widgets.get(r['parent'])
        return d

    def grid_info(self):
        d = self._mgr_info('grid')
        if not d:
            return {}
        out = {'in': d['in'], 'column': d.get('column', 0), 'row': d.get('row', 0), 'columnspan': d.get('columnspan', 1),
               'rowspan': d.get('rowspan', 1), 'ipadx': d.get('ipadx', 0), 'ipady': d.get('ipady', 0),
               'padx': d.get('padx', 0), 'pady': d.get('pady', 0), 'sticky': d.get('sticky') or ''}
        return out

    def pack_info(self):
        d = self._mgr_info('pack')
        if not d:
            return {}
        return {'in': d['in'], 'anchor': d.get('anchor', 'center'), 'expand': 1 if d.get('expand') else 0,
                'fill': d.get('fill', 'none'), 'ipadx': d.get('ipadx', 0), 'ipady': d.get('ipady', 0),
                'padx': d.get('padx', 0), 'pady': d.get('pady', 0), 'side': d.get('side', 'top')}

    def place_info(self):
        d = self._mgr_info('place')
        if not d:
            return {}
        d.setdefault('anchor', 'nw')
        return d

    def _slaves(self, mgr):
        out = []
        for c in _tk.wcall(self._id, '__slaves', []):
            if mgr is None or c['mgr'] == mgr:
                w = _widgets.get(c['id'])
                if w is not None:
                    out.append(w)
        return out

    def pack_slaves(self):
        return self._slaves('pack')

    def grid_slaves(self, row=None, column=None):
        return [w for w in self._slaves('grid')
                if (row is None or w.grid_info().get('row') == row) and (column is None or w.grid_info().get('column') == column)]

    def place_slaves(self):
        return self._slaves('place')

    def slaves(self):
        return self._slaves(None)

    def place_configure(self, cnf=None, **kw):
        _tk.manage(self._id, 'place', self._mopts(cnf, kw))

    place = place_configure

    def place_forget(self):
        _tk.forget(self._id)

    def pack_propagate(self, flag=True):
        _tk.propagate(self._id, bool(flag))

    propagate = pack_propagate
    grid_propagate = pack_propagate

    def _gconf(self, kind, index, cnf, kw):
        d = {}
        if cnf:
            d.update(cnf)
        d.update(kw)
        if not isinstance(index, (list, tuple)):
            index = [index]
        _tk.gridconf(self._id, kind, list(index), d)

    def rowconfigure(self, index, cnf=None, **kw):
        self._gconf('row', index, cnf, kw)

    def columnconfigure(self, index, cnf=None, **kw):
        self._gconf('col', index, cnf, kw)

    grid_rowconfigure = rowconfigure
    grid_columnconfigure = columnconfigure

    # ---- events
    def bind(self, sequence=None, func=None, add=None):
        if sequence is None:
            return list(self._binds)
        if func is None:
            return
        if not add:
            self._binds[sequence] = []
        self._binds.setdefault(sequence, []).append(func)
        _tk.bind(self._id, sequence)
        return sequence

    def unbind(self, sequence, funcid=None):
        self._binds.pop(sequence, None)
        _tk.unbind(self._id, sequence)

    def bind_all(self, sequence=None, func=None, add=None):
        if func is None:
            return
        if not add:
            _all_binds[sequence] = []
        _all_binds.setdefault(sequence, []).append(func)
        _tk.bindall(sequence, True)

    def unbind_all(self, sequence):
        _all_binds.pop(sequence, None)
        _tk.bindall(sequence, False)

    bind_class = bind_all

    def event_generate(self, sequence, **kw):
        if sequence.startswith('<<') and sequence.endswith('>>'):
            # virtual events are delivered synchronously, like in real Tk
            e = Event({'type': 'VirtualEvent'}, self)
            chain = [self]
            top = self.winfo_toplevel()
            if top is not self:
                chain.append(top)
            for t in chain:
                for f in list(t._binds.get(sequence, [])):
                    if f(e) == 'break':
                        return
            for f in list(_all_binds.get(sequence, [])):
                if f(e) == 'break':
                    return
            return
        _tk.generate(self._id, sequence, kw)

    # ---- after
    def after(self, ms, func=None, *args):
        if func is None:
            _tk.sleep(ms)
            return None
        token = 'after#%d' % _next()
        _callbacks[token] = (func, args)
        _tk.after(ms, token)
        return token

    def after_idle(self, func, *args):
        return self.after(0, func, *args)

    def after_cancel(self, token):
        if token in _callbacks:
            del _callbacks[token]
            _tk.aftercancel(token)

    # ---- misc
    def focus_set(self):
        _tk.wcall(self._id, 'focus', [])

    focus = focus_force = focus_set

    def update(self):
        _tk.update()

    def update_idletasks(self):
        _tk.update()

    def destroy(self):
        _tk.destroy(self._id)
        if self.master is not None and self._id in getattr(self.master, 'children', {}):
            pass

    def quit(self):
        _tk.quit()

    def mainloop(self, n=0):
        _tk.mainloop()

    def winfo_children(self):
        return [w for w in _widgets.values() if getattr(w, 'master', None) is self]

    def winfo_toplevel(self):
        w = self
        while w.master is not None:
            w = w.master
        return w

    def _winfo(self, what):
        return _tk.win(self._id, 'winfo', what)

    def winfo_width(self): return self._winfo('width')
    def winfo_height(self): return self._winfo('height')
    def winfo_reqwidth(self): return self._winfo('reqwidth')
    def winfo_reqheight(self): return self._winfo('reqheight')
    def winfo_x(self): return self._winfo('x')
    def winfo_rootx(self): return self._winfo('rootx')
    def winfo_rooty(self): return self._winfo('rooty')
    def winfo_y(self): return self._winfo('y')
    def winfo_screenwidth(self): return self._winfo('screenwidth')
    def winfo_screenheight(self): return self._winfo('screenheight')
    def winfo_exists(self): return self._winfo('exists')
    def winfo_ismapped(self): return self._winfo('ismapped')
    def winfo_class(self): return self._winfo('class')
    def winfo_id(self): return self._id

    def lift(self, *a): pass
    def lower(self, *a): pass
    tkraise = lift
    def grab_set(self): pass
    def grab_release(self): pass
    def option_add(self, *a, **k): pass
    def clipboard_clear(self, **k): pass
    def clipboard_append(self, s, **k): pass

    def __str__(self):
        return '.w%d' % self._id


class Wm(object):
    def title(self, string=None):
        return _tk.win(self._id, 'title', string)

    wm_title = title

    def geometry(self, newGeometry=None):
        return _tk.win(self._id, 'geometry', newGeometry)

    wm_geometry = geometry

    def resizable(self, width=None, height=None):
        if width is None:
            return (True, True)
        _tk.win(self._id, 'resizable', [bool(width), bool(height)])

    wm_resizable = resizable

    def protocol(self, name=None, func=None):
        if func is not None:
            self._protocols[name] = func
            _tk.win(self._id, 'protocol', [name, True])

    wm_protocol = protocol

    def minsize(self, width=None, height=None): pass
    def maxsize(self, width=None, height=None): pass
    def iconbitmap(self, *a, **k): pass
    def iconphoto(self, *a, **k): pass
    def attributes(self, *a, **k): pass
    wm_attributes = attributes
    def withdraw(self): pass
    def deiconify(self): pass
    def iconify(self): pass
    def state(self, newstate=None): return 'normal'
    def overrideredirect(self, flag=None): pass
    def transient(self, master=None): pass
    def focus_force(self): pass

    def configure(self, cnf=None, **kw):
        opts = {}
        if cnf:
            opts.update(cnf)
        opts.update(kw)
        js = {}
        for k in opts:
            if k in ('bg', 'background', 'bd', 'borderwidth', 'relief', 'cursor', 'padx', 'pady', 'highlightthickness', 'width', 'height', 'menu', 'takefocus', 'class_'):
                if k == 'menu':
                    m = opts[k]
                    js[k] = m._id if m else ''
                elif k != 'class_':
                    js[k] = _conv(k, opts[k])
            else:
                raise TclError('unknown option "-%s"' % k)
        if js:
            _tk.configure(self._id, js, False)

    config = configure


_VALID_TK = ('background', 'bg', 'borderwidth', 'bd', 'relief', 'cursor', 'padx', 'pady', 'highlightthickness', 'width', 'height',
             'menu', 'takefocus', 'class', 'highlightbackground', 'highlightcolor')


class BaseWidget(Misc):
    _kind = 'frame'
    _valid = _STD

    def __init__(self, master=None, cnf=None, **kw):
        global _default_root
        if master is None:
            if _default_root is None:
                _default_root = Tk()
            master = _default_root
        self.master = master
        self._cmd = None
        self._binds = {}
        self._protocols = {}
        opts = {}
        if cnf:
            opts.update(cnf)
        opts.update(kw)
        for k in opts:
            kk = 'from' if k == 'from_' else k
            if kk not in self._valid and k != 'class_':
                raise TclError('unknown option "-%s"' % k)
        self._id = _tk.create(self._kind, master._id, {'_ttk': True} if getattr(self, '_ttk', False) else {})
        _widgets[self._id] = self
        self._apply(opts, True)

    def destroy(self):
        _tk.destroy(self._id)


class Widget(BaseWidget):
    pass


class Tk(Misc, Wm):
    _kind = 'tk'
    _valid = _VALID_TK

    def __init__(self, screenName=None, baseName=None, className='Tk', useTk=True, sync=False, use=None):
        global _default_root
        self.master = None
        self._cmd = None
        self._binds = {}
        self._protocols = {}
        self._id = _tk.create('tk', None, {})
        _widgets[self._id] = self
        if _default_root is None:
            _default_root = self

    def destroy(self):
        global _default_root
        _tk.destroy(self._id)
        if _default_root is self:
            _default_root = None

    def report_callback_exception(self, exc, val, tb):
        pass

    configure = Wm.configure
    config = Wm.configure


class Toplevel(BaseWidget, Wm):
    _kind = 'toplevel'
    _valid = _VALID_TK

    def __init__(self, master=None, cnf=None, **kw):
        BaseWidget.__init__(self, master, cnf, **kw)

    configure = Wm.configure
    config = Wm.configure


class Frame(BaseWidget):
    _kind = 'frame'
    _valid = ('background', 'bg', 'borderwidth', 'bd', 'relief', 'cursor', 'height', 'width', 'highlightthickness',
              'highlightbackground', 'highlightcolor', 'padx', 'pady', 'takefocus', 'class_', 'container', 'colormap', 'visual')


class LabelFrame(BaseWidget):
    _kind = 'labelframe'
    _valid = ('background', 'bg', 'borderwidth', 'bd', 'relief', 'cursor', 'height', 'width', 'highlightthickness', 'highlightbackground',
              'highlightcolor', 'padx', 'pady', 'takefocus', 'text', 'font', 'foreground', 'fg', 'labelanchor', 'labelwidget', 'class_')

    def __init__(self, master=None, cnf=None, **kw):
        BaseWidget.__init__(self, master, cnf, **kw)


class Label(BaseWidget):
    _kind = 'label'
    _valid = ('activebackground', 'activeforeground', 'anchor', 'background', 'bg', 'bitmap', 'borderwidth', 'bd', 'compound', 'cursor',
              'disabledforeground', 'font', 'foreground', 'fg', 'height', 'highlightbackground', 'highlightcolor', 'highlightthickness',
              'image', 'justify', 'padx', 'pady', 'relief', 'state', 'takefocus', 'text', 'textvariable', 'underline', 'width', 'wraplength')


class Button(BaseWidget):
    _kind = 'button'
    _valid = ('activebackground', 'activeforeground', 'anchor', 'background', 'bg', 'bitmap', 'borderwidth', 'bd', 'command', 'compound',
              'cursor', 'default', 'disabledforeground', 'font', 'foreground', 'fg', 'height', 'highlightbackground', 'highlightcolor',
              'highlightthickness', 'image', 'justify', 'overrelief', 'padx', 'pady', 'relief', 'repeatdelay', 'repeatinterval', 'state',
              'takefocus', 'text', 'textvariable', 'underline', 'width', 'wraplength')

    def invoke(self):
        self._fire_command({})

    def flash(self):
        pass


class Checkbutton(BaseWidget):
    _kind = 'checkbutton'
    _valid = ('activebackground', 'activeforeground', 'anchor', 'background', 'bg', 'bitmap', 'borderwidth', 'bd', 'command', 'compound',
              'cursor', 'disabledforeground', 'font', 'foreground', 'fg', 'height', 'highlightbackground', 'highlightcolor',
              'highlightthickness', 'image', 'indicatoron', 'justify', 'offvalue', 'onvalue', 'overrelief', 'padx', 'pady', 'relief',
              'selectcolor', 'selectimage', 'state', 'takefocus', 'text', 'textvariable', 'tristateimage', 'tristatevalue', 'underline',
              'variable', 'width', 'wraplength')

    def invoke(self):
        _tk.invoke(self._id)

    def select(self):
        v = self.cget('variable')
        if v is not None:
            _tk.varset(str(v), self.cget('onvalue'))

    def deselect(self):
        v = self.cget('variable')
        if v is not None:
            _tk.varset(str(v), self.cget('offvalue'))

    def toggle(self):
        _tk.invoke(self._id)


class Radiobutton(BaseWidget):
    _kind = 'radiobutton'
    _valid = Checkbutton._valid + ('value',)

    def invoke(self):
        _tk.invoke(self._id)

    def select(self):
        _tk.varset(str(self.cget('variable')), self.cget('value'))

    def deselect(self):
        pass


class Entry(BaseWidget):
    _kind = 'entry'
    _valid = ('background', 'bg', 'borderwidth', 'bd', 'cursor', 'disabledbackground', 'disabledforeground', 'exportselection', 'font',
              'foreground', 'fg', 'highlightbackground', 'highlightcolor', 'highlightthickness', 'insertbackground', 'insertborderwidth',
              'insertofftime', 'insertontime', 'insertwidth', 'invalidcommand', 'justify', 'readonlybackground', 'relief',
              'selectbackground', 'selectborderwidth', 'selectforeground', 'show', 'state', 'takefocus', 'textvariable', 'validate',
              'validatecommand', 'vcmd', 'width', 'xscrollcommand', 'text')

    def get(self):
        return _tk.wcall(self._id, 'get', [])

    def insert(self, index, string):
        _tk.wcall(self._id, 'insert', [index, str(string)])

    def delete(self, first, last=None):
        _tk.wcall(self._id, 'delete', [first, last])

    def icursor(self, index):
        pass

    def select_range(self, start, end):
        _tk.wcall(self._id, 'select_range', [start, end])

    selection_range = select_range

    def select_clear(self):
        pass

    selection_clear = select_clear

    def index(self, index):
        return len(self.get()) if index == 'end' else int(index)

    def xview(self, *a):
        pass


class Spinbox(Entry):
    _kind = 'spinbox'
    _valid = Entry._valid + ('buttonbackground', 'command', 'from', 'increment', 'to', 'values', 'wrap', 'format', 'repeatdelay',
                             'repeatinterval', 'buttoncursor')


class Scale(BaseWidget):
    _kind = 'scale'
    _valid = ('activebackground', 'background', 'bg', 'bigincrement', 'borderwidth', 'bd', 'command', 'cursor', 'digits', 'font',
              'foreground', 'fg', 'from', 'highlightbackground', 'highlightcolor', 'highlightthickness', 'label', 'length', 'orient',
              'relief', 'repeatdelay', 'repeatinterval', 'resolution', 'showvalue', 'sliderlength', 'sliderrelief', 'state',
              'takefocus', 'tickinterval', 'to', 'troughcolor', 'variable', 'width')

    def get(self):
        v = _tk.wcall(self._id, 'get', [])
        res = self.cget('resolution')
        if res == int(res) and v == int(v):
            return int(v)
        return float(v)

    def set(self, value):
        _tk.wcall(self._id, 'set', [value])


class Listbox(BaseWidget):
    _kind = 'listbox'
    _valid = ('activestyle', 'background', 'bg', 'borderwidth', 'bd', 'cursor', 'disabledforeground', 'exportselection', 'font',
              'foreground', 'fg', 'height', 'highlightbackground', 'highlightcolor', 'highlightthickness', 'justify', 'listvariable',
              'relief', 'selectbackground', 'selectborderwidth', 'selectforeground', 'selectmode', 'setgrid', 'state', 'takefocus',
              'width', 'xscrollcommand', 'yscrollcommand')

    def insert(self, index, *elements):
        _tk.wcall(self._id, 'insert', [index] + [str(e) for e in elements])

    def delete(self, first, last=None):
        _tk.wcall(self._id, 'delete', [first, last])

    def get(self, first, last=None):
        r = _tk.wcall(self._id, 'get', [first, last])
        if last is not None:
            return tuple(r)
        return r

    def size(self):
        return _tk.wcall(self._id, 'size', [])

    def curselection(self):
        return tuple(_tk.wcall(self._id, 'curselection', []))

    def selection_set(self, first, last=None):
        _tk.wcall(self._id, 'selection_set', [first, last])

    select_set = selection_set

    def selection_clear(self, first=None, last=None):
        _tk.wcall(self._id, 'selection_clear', [])

    select_clear = selection_clear

    def see(self, index):
        _tk.wcall(self._id, 'see', [index])

    def activate(self, index):
        pass

    def yview(self, *args):
        r = _tk.wcall(self._id, 'yview', list(args))
        if not args:
            return tuple(r)

    def yview_moveto(self, fraction):
        _tk.wcall(self._id, 'yview', ['moveto', fraction])

    def yview_scroll(self, number, what):
        _tk.wcall(self._id, 'yview', ['scroll', number, what])

    def xview(self, *args):
        if not args:
            return (0.0, 1.0)


class Text(BaseWidget):
    _kind = 'text'
    _valid = ('autoseparators', 'background', 'bg', 'borderwidth', 'bd', 'cursor', 'exportselection', 'font', 'foreground', 'fg',
              'height', 'highlightbackground', 'highlightcolor', 'highlightthickness', 'insertbackground', 'padx', 'pady', 'relief',
              'selectbackground', 'selectforeground', 'spacing1', 'spacing2', 'spacing3', 'state', 'tabs', 'takefocus', 'undo',
              'width', 'wrap', 'xscrollcommand', 'yscrollcommand', 'insertwidth', 'maxundo', 'inactiveselectbackground',
              'blockcursor', 'endline', 'inactiveselectforeground', 'insertborderwidth', 'insertofftime', 'insertontime',
              'insertunfocussed', 'selectborderwidth', 'setgrid', 'startline', 'tabstyle', 'insertbackground')

    def _t(self, method, *args):
        return _tk.wcall(self._id, method, [str(a) if isinstance(a, float) else a for a in args])

    def get(self, index1, index2=None):
        return self._t('get', str(index1), None if index2 is None else str(index2))

    def insert(self, index, chars, *args):
        parts = [str(chars)]
        rest = list(args)
        if rest:
            parts.append(_tags_arg(rest[0]))
            rest = rest[1:]
        else:
            parts.append(None)
        while rest:
            parts.append(str(rest[0]))
            parts.append(_tags_arg(rest[1]) if len(rest) > 1 else None)
            rest = rest[2:]
        return self._t('insert', str(index), *parts)

    def delete(self, index1, index2=None):
        self._t('delete', str(index1), None if index2 is None else str(index2))

    def replace(self, index1, index2, chars, *args):
        self._t('replace', str(index1), str(index2), str(chars), _tags_arg(args[0]) if args else None)

    def index(self, index):
        return self._t('index', str(index))

    def see(self, index):
        self._t('see', str(index))

    def compare(self, index1, op, index2):
        return self._t('compare', str(index1), op, str(index2))

    def search(self, pattern, index, stopindex=None, forwards=None, backwards=None, exact=None, regexp=None, nocase=None,
               count=None, elide=None):
        o = {'backwards': bool(backwards), 'regexp': bool(regexp), 'nocase': bool(nocase)}
        r = self._t('search', pattern, str(index), None if stopindex is None else str(stopindex), o)
        if not r:
            return ''
        if count is not None:
            count.set(r['count'])
        return r['index']

    def count(self, index1, index2, *args):
        r = self._t('count', str(index1), str(index2), *[str(a) for a in args])
        return tuple(r) if len(r) != 1 else (r[0],)

    # ---- tags
    def tag_configure(self, tagName, cnf=None, **kw):
        d = {}
        if cnf:
            d.update(cnf)
        d.update(kw)
        out = {}
        for k, v in d.items():
            if k == 'font':
                v = _font_spec(v)
            out[k] = v
        self._t('tag_configure', tagName, out)

    tag_config = tag_configure

    def tag_cget(self, tagName, option):
        return self._t('tag_cget', tagName, option)

    def tag_add(self, tagName, index1, *args):
        self._t('tag_add', tagName, str(index1), *[None if a is None else str(a) for a in args])

    def tag_remove(self, tagName, index1, index2=None):
        self._t('tag_remove', tagName, str(index1), None if index2 is None else str(index2))

    def tag_delete(self, *tagNames):
        self._t('tag_delete', *tagNames)

    def tag_ranges(self, tagName):
        return tuple(self._t('tag_ranges', tagName))

    def tag_names(self, index=None):
        return tuple(self._t('tag_names', None if index is None else str(index)))

    def tag_nextrange(self, tagName, index1, index2=None):
        return tuple(self._t('tag_nextrange', tagName, str(index1)))

    def tag_prevrange(self, tagName, index1, index2=None):
        return tuple(self._t('tag_prevrange', tagName, str(index1)))

    def tag_raise(self, tagName, aboveThis=None):
        self._t('tag_raise', tagName, aboveThis)

    def tag_lower(self, tagName, belowThis=None):
        self._t('tag_lower', tagName, belowThis)

    def tag_bind(self, tagName, sequence=None, func=None, add=None):
        if func is None or sequence is None:
            return
        key = 'item:%s:%s' % (tagName, sequence)
        if not add:
            self._binds[key] = []
        self._binds.setdefault(key, []).append(func)
        self._t('tag_bind', tagName, sequence, key)
        return key

    def tag_unbind(self, tagName, sequence, funcid=None):
        self._binds.pop('item:%s:%s' % (tagName, sequence), None)
        self._t('tag_unbind', tagName, sequence)

    # ---- marks
    def mark_set(self, markName, index):
        self._t('mark_set', markName, str(index))

    def mark_unset(self, *markNames):
        self._t('mark_unset', *markNames)

    def mark_names(self):
        return tuple(self._t('mark_names'))

    def mark_gravity(self, markName, direction=None):
        return self._t('mark_gravity', markName, direction)

    def mark_next(self, index):
        return self._t('mark_next', str(index))

    # ---- undo
    def edit_undo(self):
        self._t('edit_undo')

    def edit_redo(self):
        self._t('edit_redo')

    def edit_reset(self):
        self._t('edit_reset')

    def edit_separator(self):
        self._t('edit_separator')

    def edit_modified(self, arg=None):
        return self._t('edit_modified', arg)

    def window_create(self, index, cnf=None, **kw):
        self._t('window_create')

    def image_create(self, index, cnf=None, **kw):
        self._t('image_create')

    # ---- scrolling
    def yview(self, *args):
        r = self._t('yview', *args)
        if not args:
            return tuple(r)

    def yview_moveto(self, fraction):
        self._t('yview', 'moveto', fraction)

    def yview_scroll(self, number, what):
        self._t('yview', 'scroll', number, what)

    def xview(self, *args):
        if not args:
            return (0.0, 1.0)

    def xview_moveto(self, fraction):
        pass

    def xview_scroll(self, number, what):
        pass

    def focus_set(self):
        self._t('focus')


def _tags_arg(t):
    if t is None:
        return None
    if isinstance(t, (list, tuple)):
        return ' '.join(str(x) for x in t)
    return str(t)


def _flat(args):
    out = []
    for a in args:
        if isinstance(a, (list, tuple)):
            out.extend(_flat(a))
        else:
            out.append(a)
    return out


def _cv_split(args, kw):
    """Split create_* arguments into coordinates and options (a cnf dict is accepted too)."""
    args = list(args)
    opts = {}
    if args and isinstance(args[-1], dict):
        opts.update(args.pop())
    opts.update(kw)
    coords = []
    for c in _flat(args):
        if isinstance(c, str):
            try:
                c = float(c)
            except ValueError:
                raise TclError('bad screen distance "%s"' % c)
        coords.append(c)
    for k in list(opts):
        v = opts[k]
        if isinstance(v, (list, tuple)) and k != 'dash' and k != 'arrowshape':
            opts[k] = ' '.join(str(x) for x in v) if k == 'tags' else list(v)
        elif isinstance(v, (list, tuple)):
            opts[k] = [x for x in v]
        if k == 'tags' and isinstance(v, (list, tuple)):
            opts[k] = ' '.join(str(x) for x in v)
        if k == 'font':
            opts[k] = _font_spec(v)
    return coords, opts


def _font_spec(f):
    if isinstance(f, (list, tuple)):
        return list(f)
    if hasattr(f, '_spec'):
        return f._spec()
    return f


class Canvas(BaseWidget):
    _kind = 'canvas'
    _valid = ('background', 'bg', 'borderwidth', 'bd', 'closeenough', 'confine', 'cursor', 'height', 'highlightbackground',
              'highlightcolor', 'highlightthickness', 'insertbackground', 'relief', 'scrollregion', 'selectbackground', 'state',
              'takefocus', 'width', 'xscrollcommand', 'yscrollcommand')

    def _cv(self, method, *args):
        return _tk.wcall(self._id, method, list(args))

    def _create(self, kind, args, kw):
        coords, opts = _cv_split(args, kw)
        return self._cv('create_' + kind, coords, opts)

    def create_line(self, *args, **kw):
        return self._create('line', args, kw)

    def create_rectangle(self, *args, **kw):
        return self._create('rectangle', args, kw)

    def create_oval(self, *args, **kw):
        return self._create('oval', args, kw)

    def create_arc(self, *args, **kw):
        return self._create('arc', args, kw)

    def create_polygon(self, *args, **kw):
        return self._create('polygon', args, kw)

    def create_text(self, *args, **kw):
        return self._create('text', args, kw)

    def create_image(self, *args, **kw):
        coords, opts = _cv_split(args, kw)
        img = opts.get('image')
        if img is not None and hasattr(img, '_id'):
            opts['image'] = img._id
        return self._cv('create_image', coords, opts)

    def create_window(self, *args, **kw):
        return self._cv('create_window')

    def delete(self, *tags):
        self._cv('delete', *[str(t) for t in tags])

    def move(self, tag, dx, dy):
        self._cv('move', str(tag), dx, dy)

    def moveto(self, tag, x='', y=''):
        self._cv('moveto', str(tag), x, y)

    def coords(self, tag, *args):
        c = _flat(args)
        r = self._cv('coords', str(tag), c)
        if c:
            return None
        return [float(v) for v in r]

    def itemconfigure(self, tag, cnf=None, **kw):
        d = {}
        if cnf:
            d.update(cnf)
        d.update(kw)
        _, opts = _cv_split([], d)
        if 'image' in opts and hasattr(opts['image'], '_id'):
            opts['image'] = opts['image']._id
        return self._cv('itemconfigure', str(tag), opts)

    itemconfig = itemconfigure

    def itemcget(self, tag, option):
        return self._cv('itemcget', str(tag), option)

    def type(self, tag):
        return self._cv('type', str(tag))

    def find_all(self):
        return tuple(self._cv('find_all'))

    def find_withtag(self, tag):
        return tuple(self._cv('find_withtag', str(tag)))

    def find_above(self, tag):
        return tuple(self._cv('find_above', str(tag)))

    def find_below(self, tag):
        return tuple(self._cv('find_below', str(tag)))

    def find_overlapping(self, x1, y1, x2, y2):
        return tuple(self._cv('find_overlapping', x1, y1, x2, y2))

    def find_enclosed(self, x1, y1, x2, y2):
        return tuple(self._cv('find_enclosed', x1, y1, x2, y2))

    def find_closest(self, x, y, halo=None, start=None):
        return tuple(self._cv('find_closest', x, y))

    def bbox(self, *tags):
        r = self._cv('bbox', *[str(t) for t in (tags or ('all',))])
        return tuple(r) if r is not None else None

    def addtag_withtag(self, newtag, tag):
        self._cv('addtag', str(newtag), str(tag))

    addtag = addtag_withtag

    def addtag_all(self, newtag):
        self._cv('addtag', str(newtag), 'all')

    def dtag(self, tag, delete=None):
        self._cv('dtag', str(tag), delete)

    def gettags(self, tag):
        return tuple(self._cv('gettags', str(tag)))

    def tag_raise(self, tag, above=None):
        self._cv('tag_raise', str(tag), above)

    lift = tkraise = tag_raise

    def tag_lower(self, tag, below=None):
        self._cv('tag_lower', str(tag), below)

    lower = tag_lower

    def scale(self, tag, xorigin, yorigin, xscale, yscale):
        self._cv('scale', str(tag), xorigin, yorigin, xscale, yscale)

    def tag_bind(self, tagOrId, sequence=None, func=None, add=None):
        if func is None or sequence is None:
            return
        key = 'item:%s:%s' % (tagOrId, sequence)
        if not add:
            self._binds[key] = []
        self._binds.setdefault(key, []).append(func)
        self._cv('tag_bind', str(tagOrId), sequence, key)
        return key

    def tag_unbind(self, tagOrId, sequence, funcid=None):
        self._binds.pop('item:%s:%s' % (tagOrId, sequence), None)
        self._cv('tag_unbind', str(tagOrId), sequence)

    def canvasx(self, screenx, gridspacing=None):
        return self._cv('canvasx', screenx)

    def canvasy(self, screeny, gridspacing=None):
        return self._cv('canvasy', screeny)

    def focus_set(self):
        self._cv('focus')

    def xview_moveto(self, fraction):
        pass

    def yview_moveto(self, fraction):
        pass

    def xview_scroll(self, number, what):
        pass

    def yview_scroll(self, number, what):
        pass

    def scan_mark(self, x, y):
        pass

    def scan_dragto(self, x, y, gain=10):
        pass

    def xview(self, *a):
        return (0.0, 1.0)

    def yview(self, *a):
        return (0.0, 1.0)


class Image(object):
    _kind = 'photo'

    def __init__(self, imgtype='photo', name=None, cnf=None, master=None, **kw):
        d = {}
        if cnf:
            d.update(cnf)
        d.update(kw)
        if d.get('file'):
            raise TclError('couldn\'t open "%s": no such file or directory' % d['file'])
        a = {}
        if d.get('data'):
            a['data'] = d['data'] if isinstance(d['data'], str) else str(d['data'])
        else:
            a['width'] = d.get('width', 0)
            a['height'] = d.get('height', 0)
        r = _tk.image('new', 0, a)
        self._id = r['id']
        self.name = 'pyimage%d' % self._id

    def __str__(self):
        return self.name

    def width(self):
        return _tk.image('size', self._id, {})[0]

    def height(self):
        return _tk.image('size', self._id, {})[1]

    def type(self):
        return 'photo'

    def configure(self, **kw):
        pass

    config = configure

    def blank(self):
        _tk.image('blank', self._id, {})

    def put(self, data, to=None):
        if isinstance(data, (list, tuple)):
            rows = data
            if rows and not isinstance(rows[0], (list, tuple)):
                rows = [rows]
            x0 = to[0] if to else 0
            y0 = to[1] if to else 0
            for j, row in enumerate(rows):
                for i, col in enumerate(row if isinstance(row, (list, tuple)) else str(row).split()):
                    _tk.image('put', self._id, {'color': col, 'x1': x0 + i, 'y1': y0 + j, 'x2': x0 + i + 1, 'y2': y0 + j + 1})
            return
        data = str(data).strip('{} ')
        if to:
            x1, y1 = to[0], to[1]
            x2 = to[2] if len(to) > 2 else x1 + 1
            y2 = to[3] if len(to) > 3 else y1 + 1
        else:
            x1, y1, x2, y2 = 0, 0, 1, 1
        _tk.image('put', self._id, {'color': data, 'x1': x1, 'y1': y1, 'x2': x2, 'y2': y2})

    def get(self, x, y):
        return tuple(_tk.image('get', self._id, {'x': x, 'y': y}))

    def copy(self):
        r = _tk.image('copy', self._id, {})
        n = PhotoImage.__new__(PhotoImage)
        n._id = r['id']
        n.name = 'pyimage%d' % n._id
        return n

    def _scaled(self, zx, zy):
        r = _tk.image('scale', self._id, {'zx': zx, 'zy': zy})
        n = PhotoImage.__new__(PhotoImage)
        n._id = r['id']
        n.name = 'pyimage%d' % n._id
        return n

    def zoom(self, x, y=''):
        y = x if y == '' else y
        return self._scaled(x, y)

    def subsample(self, x, y=''):
        y = x if y == '' else y
        return self._scaled(1.0 / x, 1.0 / y)


class PhotoImage(Image):
    def __init__(self, name=None, cnf=None, master=None, **kw):
        Image.__init__(self, 'photo', name, cnf, master, **kw)


class BitmapImage(Image):
    pass


class Menu(BaseWidget):
    _kind = 'menu'
    _valid = ('activebackground', 'activeborderwidth', 'activeforeground', 'background', 'bg', 'borderwidth', 'bd', 'cursor',
              'disabledforeground', 'font', 'foreground', 'fg', 'postcommand', 'relief', 'selectcolor', 'takefocus', 'tearoff',
              'tearoffcommand', 'title', 'type')

    def __init__(self, master=None, cnf=None, **kw):
        self._mcb = {}
        self._postcmd = None
        BaseWidget.__init__(self, master, cnf, **kw)

    def _apply(self, opts, initial=False):
        opts = dict(opts)
        self._postcmd = opts.pop('postcommand', self._postcmd)
        opts.pop('tearoffcommand', None)
        BaseWidget._apply(self, opts, initial)

    def _entry_opts(self, cnf, kw):
        d = {}
        if cnf:
            d.update(cnf)
        d.update(kw)
        out = {}
        cb = None
        for k, v in d.items():
            if k == 'command':
                cb = v
                out['command'] = 1 if v else 0
            elif k == 'menu':
                out['menu'] = v._id if hasattr(v, '_id') else v
            elif k == 'variable':
                out['variable'] = str(v)
            elif k == 'font':
                out['font'] = _font_spec(v)
            elif k == 'image' or k == 'bitmap':
                continue
            else:
                out[k] = v
        return out, cb

    def add(self, itemType, cnf=None, **kw):
        out, cb = self._entry_opts(cnf, kw)
        eid = _tk.wcall(self._id, 'add', [itemType, out])
        if cb:
            self._mcb[eid] = cb

    def insert(self, index, itemType, cnf=None, **kw):
        out, cb = self._entry_opts(cnf, kw)
        eid = _tk.wcall(self._id, 'insert', [str(index), itemType, out])
        if cb:
            self._mcb[eid] = cb

    def add_command(self, cnf=None, **kw):
        self.add('command', cnf, **kw)

    def add_cascade(self, cnf=None, **kw):
        self.add('cascade', cnf, **kw)

    def add_checkbutton(self, cnf=None, **kw):
        self.add('checkbutton', cnf, **kw)

    def add_radiobutton(self, cnf=None, **kw):
        self.add('radiobutton', cnf, **kw)

    def add_separator(self, cnf=None, **kw):
        self.add('separator', cnf, **kw)

    def insert_command(self, index, cnf=None, **kw):
        self.insert(index, 'command', cnf, **kw)

    def insert_cascade(self, index, cnf=None, **kw):
        self.insert(index, 'cascade', cnf, **kw)

    def insert_checkbutton(self, index, cnf=None, **kw):
        self.insert(index, 'checkbutton', cnf, **kw)

    def insert_radiobutton(self, index, cnf=None, **kw):
        self.insert(index, 'radiobutton', cnf, **kw)

    def insert_separator(self, index, cnf=None, **kw):
        self.insert(index, 'separator', cnf, **kw)

    def delete(self, index1, index2=None):
        r = _tk.wcall(self._id, 'delete', [str(index1), None if index2 is None else str(index2)])
        for eid in r:
            self._mcb.pop(eid, None)

    def entryconfigure(self, index, cnf=None, **kw):
        out, cb = self._entry_opts(cnf, kw)
        _tk.wcall(self._id, 'entryconfigure', [str(index), out])
        if cb is not None or 'command' in out:
            e = _tk.wcall(self._id, 'eid', [str(index)])
            if cb:
                self._mcb[e] = cb
            else:
                self._mcb.pop(e, None)

    entryconfig = entryconfigure

    def entrycget(self, index, option):
        return _tk.wcall(self._id, 'entrycget', [str(index), option])

    def index(self, index):
        return _tk.wcall(self._id, 'index', [str(index)])

    def type(self, index):
        return _tk.wcall(self._id, 'type', [str(index)])

    def invoke(self, index):
        eid = _tk.wcall(self._id, 'invoke', [str(index)])
        if eid is not None:
            self._fire_entry(eid)

    def post(self, x, y):
        if self._postcmd:
            self._postcmd()
        _tk.wcall(self._id, 'post', [x, y])

    def tk_popup(self, x, y, entry=''):
        if self._postcmd:
            self._postcmd()
        _tk.wcall(self._id, 'tk_popup', [x, y])

    def unpost(self):
        _tk.wcall(self._id, 'unpost', [])

    def activate(self, index):
        _tk.wcall(self._id, 'activate', [str(index)])

    def _fire_entry(self, eid):
        cb = self._mcb.get(eid)
        if cb:
            cb()


class Menubutton(BaseWidget):
    _kind = 'button'
    _valid = ('activebackground', 'activeforeground', 'anchor', 'background', 'bg', 'bitmap', 'borderwidth', 'bd', 'compound',
              'cursor', 'direction', 'disabledforeground', 'font', 'foreground', 'fg', 'height', 'highlightbackground',
              'highlightcolor', 'highlightthickness', 'image', 'indicatoron', 'justify', 'menu', 'padx', 'pady', 'relief', 'state',
              'takefocus', 'text', 'textvariable', 'underline', 'width', 'wraplength')

    def __init__(self, master=None, cnf=None, **kw):
        self._menu = None
        BaseWidget.__init__(self, master, cnf, **kw)
        if self._menu is not None:
            pass

    def _apply(self, opts, initial=False):
        opts = dict(opts)
        if 'menu' in opts:
            self._menu = opts.pop('menu')
        if 'indicatoron' in opts:
            opts.pop('indicatoron')
        if 'direction' in opts:
            opts.pop('direction')
        BaseWidget._apply(self, opts, initial)

    def cget(self, key):
        if key == 'menu':
            return self._menu
        return BaseWidget.cget(self, key)

    def _fire_command(self, ev):
        m = self._menu
        if m is not None:
            m.post(self.winfo_rootx(), self.winfo_rooty() + self.winfo_height())


def OptionMenu(master, variable, value, *values, **kwargs):
    cb = kwargs.get('command')
    mb = Menubutton(master, textvariable=variable, relief='raised', anchor='w', padx=4)
    menu = Menu(mb, tearoff=0)
    mb._menu = menu
    mb.menu = menu
    mb.__dict__['widgetName'] = 'tk_optionMenu'
    for v in (value,) + values:
        if cb:
            menu.add_radiobutton(label=v, variable=variable, value=v, command=(lambda x=v: cb(x)))
        else:
            menu.add_radiobutton(label=v, variable=variable, value=v)
    return mb


class Message(BaseWidget):
    _kind = 'label'
    _valid = ('anchor', 'aspect', 'background', 'bg', 'borderwidth', 'bd', 'cursor', 'font', 'foreground', 'fg', 'highlightbackground',
              'highlightcolor', 'highlightthickness', 'justify', 'padx', 'pady', 'relief', 'takefocus', 'text', 'textvariable', 'width')

    def _apply(self, opts, initial=False):
        opts = dict(opts)
        w = opts.pop('width', None)
        opts.pop('aspect', None)
        if w is not None:
            opts['wraplength'] = w
        elif initial and 'wraplength' not in opts:
            n = len(str(opts.get('text', '')))
            opts['wraplength'] = max(60, int((n * 7 * 16 * 1.5) ** 0.5))
        opts.setdefault('justify', 'left')
        if 'wraplength' in opts:
            self._valid = self._valid + ('wraplength',)
        BaseWidget._apply(self, opts, initial)


class PanedWindow(Frame):
    _valid = Frame._valid + ('orient', 'sashwidth', 'sashrelief', 'sashpad', 'showhandle', 'handlesize', 'handlepad', 'opaqueresize', 'proxyrelief')

    def __init__(self, master=None, cnf=None, **kw):
        opts = {}
        if cnf:
            opts.update(cnf)
        opts.update(kw)
        self._orient = opts.pop('orient', 'horizontal')
        self._sashwidth = int(opts.pop('sashwidth', 5))
        for k in ('sashrelief', 'sashpad', 'showhandle', 'handlesize', 'handlepad', 'opaqueresize', 'proxyrelief'):
            opts.pop(k, None)
        Frame.__init__(self, master, opts)
        self._panes = []
        self._sashes = []

    def _hor(self):
        return self._orient != 'vertical'

    def add(self, child, **kw):
        if self._panes:
            sash = Frame(self, bg='#d9d9d9', cursor='sb_h_double_arrow' if self._hor() else 'sb_v_double_arrow',
                         width=self._sashwidth if self._hor() else 1, height=1 if self._hor() else self._sashwidth)
            self._sashes.append(sash)
            idx = len(self._panes) * 2 - 1
            if self._hor():
                sash.grid(row=0, column=idx, sticky='ns')
            else:
                sash.grid(row=idx, column=0, sticky='ew')
            sash.bind('<B1-Motion>', lambda e, i=len(self._sashes) - 1: self._drag(i, e))
        idx = len(self._panes) * 2
        self._panes.append(child)
        if self._hor():
            child.grid(row=0, column=idx, sticky='nsew')
            self.columnconfigure(idx, weight=1)
            self.rowconfigure(0, weight=1)
        else:
            child.grid(row=idx, column=0, sticky='nsew')
            self.rowconfigure(idx, weight=1)
            self.columnconfigure(0, weight=1)

    def _drag(self, i, e):
        left = self._panes[i]
        if self._hor():
            size = max(10, e.x_root - left.winfo_rootx())
            self.columnconfigure(i * 2, weight=0, minsize=size)
            left.grid_propagate(False)
            left.configure(width=size)
        else:
            size = max(10, e.y_root - left.winfo_rooty())
            self.rowconfigure(i * 2, weight=0, minsize=size)
            left.configure(height=size)

    def panes(self):
        return tuple(self._panes)

    def forget(self, child):
        if child in self._panes:
            self._panes.remove(child)
            child.grid_forget()

    remove = forget

    def paneconfigure(self, tagOrId, cnf=None, **kw):
        pass

    paneconfig = paneconfigure

    def sash_coord(self, index):
        s = self._sashes[index]
        return (s.winfo_x(), s.winfo_y())


class Scrollbar(BaseWidget):
    _kind = 'scrollbar'
    _valid = ('activebackground', 'background', 'bg', 'borderwidth', 'bd', 'command', 'cursor', 'highlightbackground', 'highlightcolor',
              'highlightthickness', 'jump', 'orient', 'relief', 'takefocus', 'troughcolor', 'width', 'elementborderwidth',
              'activerelief', 'repeatdelay', 'repeatinterval')

    def set(self, first, last):
        _tk.wcall(self._id, 'set', [float(first), float(last)])

    def get(self):
        return tuple(_tk.wcall(self._id, 'get', []))

    def activate(self, index=None):
        return None


def mainloop(n=0):
    _tk.mainloop()


_tk.setdispatch(_dispatch)

