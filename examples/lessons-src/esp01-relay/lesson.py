import webserver
import machine
import time
RELAY_PIN = 0
ON_LEVEL = 0
relay = machine.Pin(RELAY_PIN, machine.Pin.OUT)
relay.value(1 - ON_LEVEL)
def relay_on(v):
    relay.value(ON_LEVEL)
    return "on"
def relay_off(v):
    relay.value(1 - ON_LEVEL)
    return "off"
def relay_state(v):
    return ("on" if (relay.value() == ON_LEVEL) else "off")
webserver.static_ip("192.168.1.53", "255.255.255.0", "192.168.1.1", "8.8.8.8")
webserver.connect("МОЯ_МЕРЕЖА", "ПАРОЛЬ")
webserver.route("on", relay_on)
webserver.route("off", relay_off)
webserver.route("state", relay_state)
webserver.start("index.htm")
while True:
    webserver.poll()
    time.sleep(0.01)
