import network
import urequests
import time
import dht
import machine
NAME = "kitchen"
sta = network.WLAN(network.STA_IF)
sta.active(True)
sta.ifconfig(("192.168.1.51", "255.255.255.0", "192.168.1.1", "8.8.8.8"))
sta.connect("МОЯ_МЕРЕЖА", "ПАРОЛЬ")
while (not sta.isconnected()):
    time.sleep(0.5)
sensor = dht.DHT11(machine.Pin(2))
while True:
    try:
        sensor.measure()
        t = sensor.temperature()
        h = sensor.humidity()
        url = "".join(["http://192.168.1.50/push?v=", NAME, ",", str(t), ",", str(h)])
        r = urequests.get(url)
        r.close()
    except Exception as e:
        print("error:", e)
    time.sleep(10)
