import webserver
import time
last = "—"
webserver.static_ip("192.168.1.50", "255.255.255.0", "192.168.1.1", "8.8.8.8")
webserver.connect("МОЯ_МЕРЕЖА", "ПАРОЛЬ")
def push(v):
    global last
    last = v
    return "ok"
def get_last(v):
    return last
webserver.route("push", push)
webserver.route("last", get_last)
webserver.start("index.htm")
while True:
    webserver.poll()
    time.sleep(0.01)
