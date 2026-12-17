from microbit import *
count = 0
display.show(count)
while True:
    if button_a.was_pressed():
        count = (count + 1)
        display.show(count)
    if button_b.was_pressed():
        count = 0
        display.show(count)
    sleep(50)
