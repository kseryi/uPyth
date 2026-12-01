import webserver
import urequests
import time
webserver.static_ip("192.168.1.50", "255.255.255.0", "192.168.1.1", "8.8.8.8")
webserver.connect("МОЯ_МЕРЕЖА", "ПАРОЛЬ")
def relay(v):
    r = urequests.get("".join(["http://192.168.1.53/", v]))
    answer = r.text
    r.close()
    return answer
webserver.route("relay", relay)
webserver.start("index.htm")
while True:
    webserver.poll()
    time.sleep(0.01)
