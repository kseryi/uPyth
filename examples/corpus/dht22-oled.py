import machine
import time
import dht
import ssd1306
sensor = dht.DHT22(machine.Pin(4))
i2c = machine.I2C(0, scl=machine.Pin(22), sda=machine.Pin(21), freq=400000)
oled = ssd1306.SSD1306_I2C(128, 64, i2c)
while True:
    sensor.measure()
    temp = sensor.temperature()
    hum = sensor.humidity()
    oled.fill(0)
    oled.text("Temp: {} C".format(temp), 0, 10)
    oled.text("Hum: {} %".format(hum), 0, 30)
    oled.show()
    time.sleep(2)
