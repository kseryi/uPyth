import tkinter as _tkm
from tkinter import *
import _upytk as _tk

_COMMON = ('class_', 'cursor', 'style', 'takefocus')


class Style(object):
    def __init__(self, master=None):
        pass

    def theme_use(self, name=None):
        return 'default'

    def theme_names(self):
        return ('default', 'clam', 'alt', 'classic', 'vista')

    def configure(self, *a, **k):
        pass

    def map(self, *a, **k):
        pass

    def lookup(self, *a, **k):
        return ''


class Widget(_tkm.BaseWidget):
    _ttk = True

    def _apply(self, opts, initial):
        opts = dict(opts)
        opts.pop('padding', None)
        opts.pop('style', None)
        if 'default' in opts and not initial:
            opts.pop('default')
        _tkm.Misc._apply(self, opts, initial)

    def state(self, statespec=None):
        if statespec is None:
            return ()
        if isinstance(statespec, str):
            statespec = [statespec]
        for s in statespec:
            if s == 'disabled':
                self.configure(state='disabled')
            elif s == '!disabled':
                self.configure(state='normal')
        return ()

    def instate(self, statespec, callback=None, *args):
        return self.cget('state') == 'disabled' if 'disabled' in statespec else self.cget('state') != 'disabled'


class Label(Widget, _tkm.Label):
    _valid = ('anchor', 'background', 'bg', 'borderwidth', 'bd', 'compound', 'font', 'foreground', 'fg', 'image', 'justify', 'padding',
              'relief', 'state', 'text', 'textvariable', 'underline', 'width', 'wraplength') + _COMMON


class Button(Widget, _tkm.Button):
    _valid = ('command', 'compound', 'default', 'image', 'padding', 'state', 'text', 'textvariable', 'underline', 'width') + _COMMON


class Checkbutton(Widget, _tkm.Checkbutton):
    _valid = ('command', 'compound', 'image', 'offvalue', 'onvalue', 'padding', 'state', 'text', 'textvariable', 'underline', 'variable',
              'width') + _COMMON


class Radiobutton(Widget, _tkm.Radiobutton):
    _valid = ('command', 'compound', 'image', 'padding', 'state', 'text', 'textvariable', 'underline', 'value', 'variable', 'width') + _COMMON


class Entry(Widget, _tkm.Entry):
    _valid = ('background', 'exportselection', 'font', 'foreground', 'invalidcommand', 'justify', 'show', 'state', 'textvariable',
              'validate', 'validatecommand', 'width', 'xscrollcommand') + _COMMON


class Combobox(Widget, _tkm.Entry):
    _kind = 'combobox'
    _valid = Entry._valid + ('height', 'postcommand', 'values')

    def current(self, newindex=None):
        r = _tk.wcall(self._id, 'current', [newindex])
        return r

    def set(self, value):
        _tk.wcall(self._id, 'delete', [0, 'end'])
        _tk.wcall(self._id, 'insert', [0, str(value)])

    def _fire_command(self, ev):
        pass


class Spinbox(Widget, _tkm.Spinbox):
    _valid = Entry._valid + ('command', 'from', 'increment', 'to', 'values', 'wrap', 'format')


class Frame(Widget, _tkm.Frame):
    _valid = ('borderwidth', 'bd', 'height', 'padding', 'relief', 'width') + _COMMON


class LabelFrame(Widget, _tkm.LabelFrame):
    _valid = ('borderwidth', 'bd', 'height', 'labelanchor', 'labelwidget', 'padding', 'relief', 'text', 'underline', 'width') + _COMMON


Labelframe = LabelFrame


class Separator(Widget, _tkm.Frame):
    _valid = ('orient',) + _COMMON

    def __init__(self, master=None, **kw):
        orient = kw.pop('orient', 'horizontal')
        _tkm.Frame.__init__(self, master, **{k: v for k, v in kw.items() if k in ('cursor',)})
        self._orient = orient
        self.configure_sep()

    def configure_sep(self):
        _tk.configure(self._id, {'bg': '#a0a0a0', 'width': 1 if self._orient == 'vertical' else 0, 'height': 1 if self._orient == 'horizontal' else 0}, False)

    def configure(self, **kw):
        if 'orient' in kw:
            self._orient = kw['orient']
            self.configure_sep()


class Scale(Widget, _tkm.Scale):
    _valid = ('command', 'from', 'length', 'orient', 'state', 'to', 'value', 'variable') + _COMMON

    def get(self, x=None, y=None):
        return float(_tk.wcall(self._id, 'get', []))


class Progressbar(Widget, _tkm.Scale):
    _valid = ('length', 'maximum', 'mode', 'orient', 'phase', 'value', 'variable') + _COMMON

    def __init__(self, master=None, **kw):
        _tkm.BaseWidget.__init__(self, master, None, **{})
        self._max = kw.get('maximum', 100)
        self._val = kw.get('value', 0)
        self._len = kw.get('length', 100)
        self._push(kw.get('orient', 'horizontal'))

    def _push(self, orient='horizontal'):
        _tk.configure(self._id, {'orient': orient, 'from': 0, 'to': self._max, 'length': self._len, 'showvalue': False, 'width': 14,
                                 'sliderlength': 0, 'resolution': 0.01, 'state': 'disabled'}, False)
        _tk.wcall(self._id, 'set', [self._val])

    def configure(self, **kw):
        if 'value' in kw:
            self._val = kw['value']
        if 'maximum' in kw:
            self._max = kw['maximum']
        self._push()

    config = configure

    def __setitem__(self, k, v):
        self.configure(**{k: v})

    def step(self, amount=1.0):
        self._val += amount
        self._push()

    def start(self, interval=None):
        pass

    def stop(self):
        pass


Scrollbar = _tkm.Scrollbar
PanedWindow = _tkm.PanedWindow
Panedwindow = _tkm.PanedWindow
Menubutton = _tkm.Menubutton
OptionMenu = _tkm.OptionMenu


class Sizegrip(Widget, _tkm.Frame):
    _valid = Frame._valid


class Notebook(Widget, _tkm.Frame):
    _valid = Frame._valid + ('padding',)

    def __init__(self, master=None, **kw):
        _tkm.Frame.__init__(self, master, **kw)
        self._tabs = []
        self._cur = None
        self._strip = _tkm.Frame(self)
        self._strip.grid(row=0, column=0, sticky='w')
        self.rowconfigure(1, weight=1)
        self.columnconfigure(0, weight=1)

    def _find(self, tab_id):
        if tab_id == 'current':
            return self._cur
        if tab_id == 'end':
            return len(self._tabs)
        if isinstance(tab_id, int):
            if tab_id < 0 or tab_id >= len(self._tabs):
                raise TclError('Slave index %d out of bounds' % tab_id)
            return tab_id
        for i, t in enumerate(self._tabs):
            if t['w'] is tab_id or str(t['w']) == str(tab_id):
                return i
        raise TclError('tab "%s" not found' % tab_id)

    def _paint(self):
        for i, t in enumerate(self._tabs):
            sel = (i == self._cur)
            dis = t['state'] == 'disabled'
            t['lab'].configure(bg='#ffffff' if sel else '#e1e1e1', fg='#808080' if dis else '#000000',
                               relief='raised' if sel else 'flat', pady=3 if sel else 2)

    def _fit(self):
        # like Tk: the notebook requests the size of its largest page
        w = 1
        h = 1
        for t in self._tabs:
            w = max(w, t['w'].winfo_reqwidth())
            h = max(h, t['w'].winfo_reqheight())
        self.columnconfigure(0, minsize=w)
        self.rowconfigure(1, minsize=h, weight=1)

    def add(self, child, **kw):
        self.insert('end', child, **kw)

    def insert(self, pos, child, **kw):
        text = kw.get('text', '')
        lab = _tkm.Label(self._strip, text=text, bd=1, padx=8, pady=2, bg='#e1e1e1')
        lab.pack(side='left', padx=(0, 1), anchor='s')
        t = {'w': child, 'text': text, 'state': kw.get('state', 'normal'), 'lab': lab, 'sticky': kw.get('sticky', 'nsew')}
        idx = len(self._tabs) if pos == 'end' else int(pos)
        self._tabs.insert(idx, t)
        child.grid(row=1, column=0, sticky=t['sticky'])
        child.grid_remove()
        lab.bind('<Button-1>', lambda e, tt=t: self._click(tt))
        if len(self._tabs) == 1:
            self.select(0)
        elif self._cur is not None and idx <= self._cur:
            self._cur += 1
        self._paint()
        self._fit()

    def _click(self, t):
        if t['state'] == 'normal':
            self.select(self._tabs.index(t))

    def select(self, tab_id=None):
        if tab_id is None:
            return self._tabs[self._cur]['w'] if self._cur is not None else ''
        i = self._find(tab_id)
        if i == self._cur:
            return
        if self._cur is not None and self._cur < len(self._tabs):
            self._tabs[self._cur]['w'].grid_remove()
        self._cur = i
        self._tabs[i]['w'].grid()
        self._paint()
        self._fit()
        self.event_generate('<<NotebookTabChanged>>')

    def tabs(self):
        return tuple(t['w'] for t in self._tabs)

    def index(self, tab_id):
        i = self._find(tab_id)
        return i

    def tab(self, tab_id, option=None, **kw):
        i = self._find(tab_id)
        t = self._tabs[i]
        if option is not None:
            return t.get(option, '')
        if not kw:
            return {'text': t['text'], 'state': t['state'], 'sticky': t['sticky']}
        if 'text' in kw:
            t['text'] = kw['text']
            t['lab'].configure(text=kw['text'])
        if 'state' in kw:
            t['state'] = kw['state']
        self._paint()

    def forget(self, tab_id):
        i = self._find(tab_id)
        t = self._tabs.pop(i)
        t['lab'].destroy()
        t['w'].grid_forget()
        if self._cur == i:
            self._cur = None
            if self._tabs:
                self.select(min(i, len(self._tabs) - 1))
        elif self._cur is not None and i < self._cur:
            self._cur -= 1
        self._paint()

    def hide(self, tab_id):
        self.tab(tab_id, state='hidden')

    def enable_traversal(self):
        pass


class Treeview(Widget, _tkm.Frame):
    _valid = Frame._valid + ('padding',)

    def __init__(self, master=None, **kw):
        cols = kw.pop('columns', ())
        self._show = kw.pop('show', 'tree headings')
        self._height = int(kw.pop('height', 10))
        self._selmode = kw.pop('selectmode', 'extended')
        kw.pop('displaycolumns', None)
        kw.pop('padding', None)
        self._xs = kw.pop('xscrollcommand', None)
        self._ys = kw.pop('yscrollcommand', None)
        _tkm.Frame.__init__(self, master, **kw)
        if isinstance(cols, str):
            cols = tuple(cols.split())
        self._cols = tuple(cols)
        self._head = {'#0': {'text': '', 'anchor': 'w', 'command': None}}
        self._colw = {'#0': {'width': 200, 'anchor': 'w', 'stretch': True, 'minwidth': 20}}
        for c in self._cols:
            self._head[c] = {'text': '', 'anchor': 'center', 'command': None}
            self._colw[c] = {'width': 200, 'anchor': 'w', 'stretch': True, 'minwidth': 20}
        self._items = {'': {'children': [], 'parent': None}}
        self._sel = []
        self._focus = ''
        self._off = 0
        self._auto = 0
        self._tagcfg = {}
        self._fwd = []
        self._headf = _tkm.Frame(self, bg='#f0f0f0')
        self._bodyf = _tkm.Frame(self, bg='#ffffff', bd=1, relief='solid')
        self._headf.grid(row=0, column=0, sticky='ew')
        self._bodyf.grid(row=1, column=0, sticky='nsew')
        self.columnconfigure(0, weight=1)
        self.rowconfigure(1, weight=1)
        self._rows = []
        self._render()

    # --- configuration
    def configure(self, cnf=None, **kw):
        d = {}
        if cnf:
            d.update(cnf)
        d.update(kw)
        if 'height' in d:
            self._height = int(d.pop('height'))
        if 'show' in d:
            self._show = d.pop('show')
        if 'selectmode' in d:
            self._selmode = d.pop('selectmode')
        if 'yscrollcommand' in d:
            self._ys = d.pop('yscrollcommand')
        if 'xscrollcommand' in d:
            self._xs = d.pop('xscrollcommand')
        if 'columns' in d:
            cols = d.pop('columns')
            self._cols = tuple(cols.split()) if isinstance(cols, str) else tuple(cols)
            for c in self._cols:
                self._head.setdefault(c, {'text': '', 'anchor': 'center', 'command': None})
                self._colw.setdefault(c, {'width': 200, 'anchor': 'w', 'stretch': True, 'minwidth': 20})
        d.pop('displaycolumns', None)
        if d:
            _tkm.Frame.configure(self, **d)
        self._render()

    config = configure

    def heading(self, column, option=None, **kw):
        col = self._col(column)
        h = self._head[col]
        if option is not None:
            return h.get(option, '')
        if not kw:
            return dict(h)
        for k in ('text', 'anchor', 'command'):
            if k in kw:
                h[k] = kw[k]
        self._render()

    def column(self, column, option=None, **kw):
        col = self._col(column)
        c = self._colw[col]
        if option is not None:
            return c.get(option)
        if not kw:
            return dict(c)
        for k in ('width', 'anchor', 'stretch', 'minwidth'):
            if k in kw:
                c[k] = kw[k]
        self._render()

    def _col(self, column):
        if isinstance(column, int):
            return '#0' if column == 0 else self._cols[column - 1]
        if column == '#0' or column in self._cols:
            return column
        if isinstance(column, str) and column.startswith('#'):
            n = int(column[1:])
            return '#0' if n == 0 else self._cols[n - 1]
        raise TclError('Invalid column index %s' % column)

    # --- items
    def insert(self, parent, index, iid=None, **kw):
        if parent not in self._items:
            raise TclError('Item %s not found' % parent)
        if iid is None:
            self._auto += 1
            iid = 'I%03X' % self._auto
        elif iid in self._items:
            raise TclError('Item %s already exists' % iid)
        vals = kw.get('values', ())
        if isinstance(vals, str):
            vals = tuple(vals.split())
        self._items[iid] = {'children': [], 'parent': parent, 'text': kw.get('text', ''), 'values': list(vals),
                            'open': bool(kw.get('open', False)), 'tags': tuple(kw.get('tags', ()) if not isinstance(kw.get('tags', ()), str) else (kw['tags'],))}
        ch = self._items[parent]['children']
        if index == 'end' or index >= len(ch):
            ch.append(iid)
        else:
            ch.insert(max(0, int(index)), iid)
        self._render()
        return iid

    def _drop(self, iid):
        for c in list(self._items[iid]['children']):
            self._drop(c)
        del self._items[iid]
        if iid in self._sel:
            self._sel.remove(iid)

    def delete(self, *items):
        for iid in items:
            if iid not in self._items:
                raise TclError('Item %s not found' % iid)
            p = self._items[iid]['parent']
            self._items[p]['children'].remove(iid)
            self._drop(iid)
        self._render()

    def detach(self, *items):
        self.delete(*items)

    def get_children(self, item=''):
        return tuple(self._items[item]['children'])

    def set_children(self, item, *newchildren):
        pass

    def parent(self, item):
        return self._items[item]['parent'] or ''

    def exists(self, item):
        return item in self._items and item != ''

    def index(self, item):
        p = self._items[item]['parent']
        return self._items[p]['children'].index(item)

    def next(self, item):
        p = self._items[item]['parent']
        ch = self._items[p]['children']
        i = ch.index(item)
        return ch[i + 1] if i + 1 < len(ch) else ''

    def prev(self, item):
        p = self._items[item]['parent']
        ch = self._items[p]['children']
        i = ch.index(item)
        return ch[i - 1] if i > 0 else ''

    def move(self, item, parent, index):
        old = self._items[item]['parent']
        self._items[old]['children'].remove(item)
        ch = self._items[parent]['children']
        if index == 'end' or index >= len(ch):
            ch.append(item)
        else:
            ch.insert(int(index), item)
        self._items[item]['parent'] = parent
        self._render()

    reattach = move

    def item(self, item, option=None, **kw):
        if item not in self._items or item == '':
            raise TclError('Item %s not found' % item)
        it = self._items[item]
        if option is not None:
            v = it.get(option, '')
            return tuple(v) if option == 'values' else v
        if not kw:
            return {'text': it['text'], 'image': '', 'values': tuple(it['values']), 'open': it['open'], 'tags': it['tags']}
        for k, v in kw.items():
            if k == 'values':
                it['values'] = list(v) if not isinstance(v, str) else v.split()
            elif k == 'tags':
                it['tags'] = (v,) if isinstance(v, str) else tuple(v)
            elif k in ('text', 'open'):
                it[k] = v
        self._render()

    def set(self, item, column=None, value=None):
        it = self._items[item]
        if column is None:
            d = {}
            for i, c in enumerate(self._cols):
                d[c] = it['values'][i] if i < len(it['values']) else ''
            return d
        c = self._col(column)
        i = self._cols.index(c)
        while len(it['values']) <= i:
            it['values'].append('')
        if value is None:
            return it['values'][i]
        it['values'][i] = value
        self._render()

    def tag_configure(self, tagname, **kw):
        self._tagcfg.setdefault(tagname, {}).update(kw)
        self._render()

    def tag_has(self, tagname, item=None):
        if item is None:
            return tuple(i for i, d in self._items.items() if i != '' and tagname in d['tags'])
        return tagname in self._items[item]['tags']

    # --- selection / focus
    def selection(self):
        return tuple(self._sel)

    def selection_set(self, *items):
        if len(items) == 1 and isinstance(items[0], (list, tuple)):
            items = tuple(items[0])
        self._sel = [i for i in items if i in self._items]
        self._changed()

    def selection_add(self, *items):
        for i in items:
            if i in self._items and i not in self._sel:
                self._sel.append(i)
        self._changed()

    def selection_remove(self, *items):
        self._sel = [i for i in self._sel if i not in items]
        self._changed()

    def selection_toggle(self, *items):
        for i in items:
            if i in self._sel:
                self._sel.remove(i)
            else:
                self._sel.append(i)
        self._changed()

    def focus(self, item=None):
        if item is None:
            return self._focus
        self._focus = item

    def see(self, item):
        vis = self._visible_list()
        ids = [v[0] for v in vis]
        p = self._items[item]['parent']
        while p:
            self._items[p]['open'] = True
            p = self._items[p]['parent']
        vis = self._visible_list()
        ids = [v[0] for v in vis]
        if item in ids:
            i = ids.index(item)
            if i < self._off:
                self._off = i
            elif i >= self._off + self._height:
                self._off = i - self._height + 1
        self._render()

    def identify_row(self, y):
        return getattr(self, '_clicked', '')

    def identify_region(self, x, y):
        return 'cell'

    def identify_column(self, x):
        return '#0'

    def identify(self, component, x, y):
        return getattr(self, '_clicked', '')

    def bbox(self, item, column=None):
        return ''

    def yview(self, *args):
        n = len(self._visible_list())
        if not args:
            return (self._off / max(1, n), min(1.0, (self._off + self._height) / max(1, n)))
        if args[0] == 'moveto':
            self._off = int(float(args[1]) * n)
        elif args[0] == 'scroll':
            step = self._height if args[2] == 'pages' else 1
            self._off += int(args[1]) * step
        self._off = max(0, min(self._off, max(0, n - self._height)))
        self._render()

    def yview_moveto(self, f):
        self.yview('moveto', f)

    def yview_scroll(self, n, what):
        self.yview('scroll', n, what)

    def xview(self, *args):
        return (0.0, 1.0)

    def bind(self, sequence=None, func=None, add=None):
        if sequence and not sequence.startswith('<<') and func is not None:
            self._fwd.append((sequence, func))
            self._render()
        return _tkm.Frame.bind(self, sequence, func, add)

    # --- rendering
    def _visible_list(self):
        out = []

        def walk(parent, depth):
            for c in self._items[parent]['children']:
                out.append((c, depth))
                if self._items[c]['open']:
                    walk(c, depth + 1)
        walk('', 0)
        return out

    def _changed(self):
        self._render()
        self.event_generate('<<TreeviewSelect>>')

    def _click(self, iid, e):
        self._clicked = iid
        self._focus = iid
        ctrl = bool(e.state & 4) if hasattr(e, 'state') and isinstance(e.state, int) else False
        if self._selmode == 'none':
            return
        if self._selmode == 'extended' and ctrl:
            self.selection_toggle(iid)
        else:
            self._sel = [iid]
            self._changed()

    def _toggle(self, iid):
        self._items[iid]['open'] = not self._items[iid]['open']
        self._render()
        self.event_generate('<<TreeviewOpen>>' if self._items[iid]['open'] else '<<TreeviewClose>>')

    def _render(self):
        if not hasattr(self, '_rows'):
            return
        for w in self._headf.winfo_children():
            w.destroy()
        for w in self._bodyf.winfo_children():
            w.destroy()
        show_tree = 'tree' in self._show
        show_head = 'headings' in self._show
        cols = (['#0'] if show_tree else []) + list(self._cols)
        if show_head:
            for i, c in enumerate(cols):
                h = self._head[c]
                wpx = self._colw[c]['width']
                lab = _tkm.Label(self._headf, text=h['text'], width=max(1, int(wpx / 7)), anchor=h['anchor'] if h['anchor'] in ('w', 'e', 'center') else 'center',
                                 bg='#f0f0f0', relief='groove', bd=1, padx=2, pady=2)
                lab.grid(row=0, column=i, sticky='ew')
                if h['command']:
                    lab.bind('<Button-1>', lambda e, cmd=h['command']: cmd())
        vis = self._visible_list()
        self._off = max(0, min(self._off, max(0, len(vis) - self._height)))
        shown = vis[self._off:self._off + self._height]
        for r, (iid, depth) in enumerate(shown):
            it = self._items[iid]
            sel = iid in self._sel
            bg = '#0078d7' if sel else '#ffffff'
            fg = '#ffffff' if sel else '#000000'
            for t in it['tags']:
                cfg = self._tagcfg.get(t, {})
                if not sel and 'background' in cfg:
                    bg = cfg['background']
                if not sel and 'foreground' in cfg:
                    fg = cfg['foreground']
            for i, c in enumerate(cols):
                wpx = self._colw[c]['width']
                if c == '#0':
                    mark = ''
                    if it['children']:
                        mark = '▾ ' if it['open'] else '▸ '
                    text = '    ' * depth + mark + str(it['text'])
                else:
                    k = self._cols.index(c)
                    text = str(it['values'][k]) if k < len(it['values']) else ''
                anc = self._colw[c]['anchor']
                lab = _tkm.Label(self._bodyf, text=text, width=max(1, int(wpx / 7)), anchor=anc if anc in ('w', 'e', 'center') else 'w',
                                 bg=bg, fg=fg, padx=2, pady=1)
                lab.grid(row=r, column=i, sticky='ew')
                lab.bind('<Button-1>', lambda e, ii=iid: self._click(ii, e))
                if c == '#0' and it['children']:
                    lab.bind('<Double-Button-1>', lambda e, ii=iid: self._toggle(ii))
                for seq, fn in self._fwd:
                    lab.bind(seq, fn, add='+')
        if self._ys:
            n = max(1, len(vis))
            self._ys(self._off / n, min(1.0, (self._off + self._height) / n))
