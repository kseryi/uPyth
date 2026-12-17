from microbit import *
while True:
    temp = temperature()
    display.scroll(temp)
    sleep(1000)
