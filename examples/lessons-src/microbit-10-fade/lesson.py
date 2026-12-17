from microbit import *
level = 0
step = 64
while True:
    pin0.write_analog(level)
    if (level >= 960):
        step = -64
    elif (level <= 0):
        step = 64
    level = (level + step)
    sleep(100)
