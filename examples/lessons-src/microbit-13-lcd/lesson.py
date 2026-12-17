from microbit import *
import mb_lcd1602
lcd = mb_lcd1602.LCD(0x27, 16, 2)
lcd.text("Hello, micro:bit", 0, 0)
n = 0
while True:
    n = n + 1
    lcd.text(str(n), 0, 1)
    sleep(1000)
