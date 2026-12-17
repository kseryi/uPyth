from microbit import *
import radio
radio.on()
radio.config(group=7)
while True:
    if button_a.was_pressed():
        radio.send("hi")
    message = radio.receive()
    if (message == "hi"):
        display.show(Image.HEART)
        sleep(1000)
        display.clear()
    sleep(50)
