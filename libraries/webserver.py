# webserver.py — Wi-Fi і веб-сервер для Raspberry Pi Pico W та ESP32 (власний код проєкту).
# Сторінка (index.htm) віддається на "/". GET /<ім'я>?v=<значення> викликає зареєстровану функцію
# з аргументом v (рядок). Функція повертає відповідь, яку бачить сторінка.
# Програма учня не блокується: start() відкриває сокет, poll() обробляє запити і повертає керування.
try:
    import network
except ImportError:          # інші інтерпретатори (тести)
    network = None
try:
    import socket
except ImportError:
    socket = None
import time
try:
    import gc
except ImportError:
    gc = None

_routes = {}
_page_name = "index.htm"
_listener = None


def route(name, fn=None):
    """Реєструє функцію для маршруту name. Можна як декоратор або з fn."""
    def register(f):
        _routes[name] = f
        return f
    if fn is not None:
        return register(fn)
    return register


def routes():
    """Список зареєстрованих маршрутів (для перевірок)."""
    return sorted(_routes.keys())


_static = None   # статична адреса (ip, маска, шлюз, DNS) або None — тоді DHCP (динамічна)


def static_ip(ip, mask="255.255.255.0", gateway=None, dns="8.8.8.8"):
    """Статична IP-адреса: застосовується при наступному connect(). Якщо шлюз не задано — адреса роутера (...1)."""
    global _static
    if gateway is None:
        gateway = ip.rsplit(".", 1)[0] + ".1"
    _static = (ip, mask, gateway, dns)


def dynamic_ip():
    """Динамічна IP-адреса: роутер видає адресу сам (DHCP). Так працює за замовчуванням."""
    global _static
    _static = None


_ap_ip = "192.168.4.1"   # адреса точки доступу (статична), задається через ap_ip()


def ap_ip(ip):
    """Адреса точки доступу, яку створює плата (за замовчуванням 192.168.4.1)."""
    global _ap_ip
    _ap_ip = ip


def create_network(ssid, password):
    """Створює власну Wi-Fi мережу (точку доступу). Телефон чи ноутбук підключаються до неї.
    Пароль — щонайменше 8 символів (WPA2). Повертає адресу точки доступу."""
    if len(password) < 8:
        raise ValueError("Wi-Fi: пароль має бути щонайменше 8 символів")
    ap = network.WLAN(network.AP_IF)
    ap.active(True)
    ap.ifconfig((_ap_ip, "255.255.255.0", _ap_ip, _ap_ip))
    ap.config(essid=ssid, password=password)
    ip = ap.ifconfig()[0]
    print("Wi-Fi network:", ssid, "IP:", ip)
    return ip


def connect(ssid, password, timeout=15):
    """Підключає плату до Wi-Fi. Повертає IP-адресу."""
    wlan = network.WLAN(network.STA_IF)
    wlan.active(True)
    if _static is not None:
        wlan.ifconfig(_static)
    if not wlan.isconnected():
        wlan.connect(ssid, password)
        start_time = time.time()
        while not wlan.isconnected():
            if time.time() - start_time > timeout:
                raise OSError("Wi-Fi: не вдалося підключитися")
            time.sleep(0.5)
    ip = wlan.ifconfig()[0]
    print("Wi-Fi connected, IP:", ip)
    return ip


def _read_page():
    with open(_page_name) as f:
        return f.read()


_CTYPES = {"css": "text/css", "htm": "text/html", "html": "text/html", "js": "application/javascript"}


def _static_file(name):
    """Файл з плати для сторінки (тільки css/html/js у корені). Повертає (тип, тіло) або None."""
    if not name or "/" in name or ".." in name or "." not in name:
        return None
    ctype = _CTYPES.get(name.rsplit(".", 1)[1])
    if ctype is None:
        return None
    try:
        with open(name) as f:
            return ctype, f.read()
    except OSError:
        return None


def handle(path):
    """Обробляє шлях запиту (з можливим ?v=значенням). Повертає (код, тип, тіло)."""
    name, _sep, query = path.partition("?")
    name = name.strip("/")
    value = ""
    for pair in query.split("&"):
        key, _eq, val = pair.partition("=")
        if key == "v":
            value = val.replace("%20", " ")
    if name in ("", "index.htm", "index.html"):
        try:
            return 200, "text/html", _read_page()
        except OSError:              # сторінки немає на платі — повідомляємо, сервер працює далі
            return 404, "text/plain", "index.htm not found on the board"
    fn = _routes.get(name)
    if fn is None:
        static = _static_file(name)          # style.css та інші файли сторінки з плати
        if static is not None:
            return 200, static[0], static[1]
        return 404, "text/plain", "not found"
    try:
        result = fn(value)
    except Exception as e:           # помилка в обробнику не валить сервер
        return 500, "text/plain", str(e)
    return 200, "text/plain", "" if result is None else str(result)


def stop():
    """Закриває попередній сокет сервера (після перезапуску програми модуль лишається в пам'яті)."""
    global _listener
    if _listener is not None:
        try:
            _listener.close()
        except OSError:
            pass
        _listener = None


_ADDR_IN_USE = (98, 112)   # EADDRINUSE на Linux і MicroPython (ESP32/Pico)


def start(page="index.htm", port=80):
    """Відкриває порт без блокування. Далі програма має викликати poll()."""
    global _page_name, _listener
    _page_name = page
    try:
        open(page).close()
    except OSError:
        print("WARNING: file", page, "not found on the board")
    stop()                                   # старий сокет з попереднього запуску
    addr = socket.getaddrinfo("0.0.0.0", port)[0][-1]
    s = None
    for attempt in range(3):
        s = socket.socket()
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            s.bind(addr)
            break
        except OSError as e:
            s.close()
            if not e.args or e.args[0] not in _ADDR_IN_USE or attempt == 2:
                if e.args and e.args[0] in _ADDR_IN_USE:
                    raise OSError("порт %d зайнятий: натисніть Reset на платі" % port)
                raise
            if gc is not None:
                gc.collect()
            time.sleep(1)
    s.listen(2)
    s.setblocking(False)
    _listener = s
    print("Web server on port", port)


def poll():
    """Обробляє один запит, якщо він є. Миттєво повертає керування."""
    if _listener is None:
        return False
    try:
        cl, _remote = _listener.accept()
    except OSError:                  # немає запитів
        return False
    try:
        cl.settimeout(1.0)
        request = cl.recv(1024).decode("utf-8", "ignore")
        line = request.split("\r\n", 1)[0]
        parts = line.split(" ")
        path = parts[1] if len(parts) > 1 else "/"
        print("request:", path)
        code, ctype, body = handle(path)
        data = body.encode("utf-8")
        header = ("HTTP/1.0 %d OK\r\nContent-Type: %s; charset=utf-8\r\n"
                  "Content-Length: %d\r\nAccess-Control-Allow-Origin: *\r\n\r\n") % (code, ctype, len(data))
        cl.send(header.encode("utf-8"))
        cl.send(data)
    except Exception as e:           # помилка одного запиту не зупиняє сервер
        print("request error:", e)
    finally:
        cl.close()
    return True


def serve(page="index.htm", port=80):
    """Старий режим: блокує програму і обслуговує запити (для простих прикладів)."""
    start(page, port)
    while True:
        if not poll():
            time.sleep(0.01)
