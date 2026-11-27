import network
import urequests
import time
import machine
import onewire
import ds18x20
NAME = "garage"
sta = network.WLAN(network.STA_IF)
sta.active(True)
sta.ifconfig(("192.168.1.52", "255.255.255.0", "192.168.1.1", "8.8.8.8"))
sta.connect("МОЯ_МЕРЕЖА", "ПАРОЛЬ")
while (not sta.isconnected()):
    time.sleep(0.5)
ds = ds18x20.DS18X20(onewire.OneWire(machine.Pin(2)))
roms = ds.scan()
while True:
    try:
        ds.convert_temp()
        time.sleep_ms(750)
        t = ds.read_temp(roms[0])
        url = "".join(["http://192.168.1.50/push?v=", NAME, ",", str(round(t)), ",-"])
        r = urequests.get(url)
        r.close()
    except Exception as e:
        print("error:", e)
    time.sleep(10)
