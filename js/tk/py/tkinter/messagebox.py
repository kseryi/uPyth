import _upytk as _tk

ERROR = 'error'; INFO = 'info'; QUESTION = 'question'; WARNING = 'warning'
ABORTRETRYIGNORE = 'abortretryignore'; OK = 'ok'; OKCANCEL = 'okcancel'; RETRYCANCEL = 'retrycancel'
YESNO = 'yes' + 'no'; YESNOCANCEL = 'yesnocancel'
ABORT = 'abort'; RETRY = 'retry'; IGNORE = 'ignore'; CANCEL = 'cancel'; YES = 'yes'; NO = 'no'


def _show(kind, title, message, options):
    if message is None and 'message' in options:
        message = options['message']
    return _tk.dialog(kind, '' if title is None else str(title), '' if message is None else str(message))


def showinfo(title=None, message=None, **options):
    return _show('showinfo', title, message, options)


def showwarning(title=None, message=None, **options):
    return _show('showwarning', title, message, options)


def showerror(title=None, message=None, **options):
    return _show('showerror', title, message, options)


def askquestion(title=None, message=None, **options):
    return _show('askquestion', title, message, options)


def askokcancel(title=None, message=None, **options):
    return _show('askokcancel', title, message, options)


def askyesno(title=None, message=None, **options):
    return _show('askyesno', title, message, options)


def askyesnocancel(title=None, message=None, **options):
    return _show('askyesnocancel', title, message, options)


def askretrycancel(title=None, message=None, **options):
    return _show('askretrycancel', title, message, options)
