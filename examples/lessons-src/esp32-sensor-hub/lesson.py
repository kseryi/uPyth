import webserver
import urequests
import time
data = {}
webserver.static_ip("192.168.1.50", "255.255.255.0", "192.168.1.1", "8.8.8.8")
webserver.connect("МОЯ_МЕРЕЖА", "ПАРОЛЬ")
def push(v):
    name, t, h = v.split(",")
    data[name] = (t, h, time.time())
    return "ok"
def all_data(v):
    now = time.time()
    return ";".join(",".join([k, t, h, str((now - ts))]) for k, (t, h, ts) in data.items())
def relay(v):
    r = urequests.get("".join(["http://192.168.1.53/", v]))
    answer = r.text
    r.close()
    return answer
webserver.route("push", push)
webserver.route("data", all_data)
webserver.route("relay", relay)
webserver.start("index.htm")
while True:
    webserver.poll()
    time.sleep(0.01)
