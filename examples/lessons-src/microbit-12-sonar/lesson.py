from microbit import *
import mb_hcsr04
sonar = mb_hcsr04.HCSR04(pin8, pin12)
while True:
    d = sonar.distance_cm()
    if (d < 20):
        display.show(Image.NO)
    else:
        display.show(Image.YES)
    sleep(200)
