from microbit import *
import random
display.show(Image.DIAMOND)
while True:
    if accelerometer.was_gesture("shake"):
        display.show(random.randint(1, 6))
    sleep(100)
