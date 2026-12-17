from microbit import *
import mb_servo
servo1 = mb_servo.Servo(pin1)
while True:
    if button_a.is_pressed():
        servo1.angle(0)
    if button_b.is_pressed():
        servo1.angle(180)
    sleep(100)
