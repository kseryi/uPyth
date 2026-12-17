from microbit import *
while True:
    x = accelerometer.get_x()
    y = accelerometer.get_y()
    display.clear()
    if (x > 300):
        display.set_pixel(4, 2, 9)
    elif (x < -300):
        display.set_pixel(0, 2, 9)
    elif (y > 300):
        display.set_pixel(2, 4, 9)
    elif (y < -300):
        display.set_pixel(2, 0, 9)
    else:
        display.set_pixel(2, 2, 9)
    sleep(100)
