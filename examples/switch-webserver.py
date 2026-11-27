import machine
import webserver
led1 = machine.Pin(2, machine.Pin.OUT)
led2 = machine.Pin(4, machine.Pin.OUT)
@webserver.route("led1")
def route_led1(v):
    led1.value(not led1.value())
    return "on" if led1.value() else "off"
@webserver.route("led2")
def route_led2(v):
    led2.value(not led2.value())
    return "on" if led2.value() else "off"
@webserver.route("switch_1")
def route_switch_1(v):
    led1.value(1 if v == "on" else 0)
    return v
webserver.connect("My_HomeW", "hornetf18")
webserver.start("index.htm", 80)
while True:
    webserver.poll()
