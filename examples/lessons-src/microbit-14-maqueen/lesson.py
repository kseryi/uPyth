from microbit import *
from maqueen import Maqueen
robot = Maqueen()
while True:
    d = robot.ultrasound_measure()
    if (d > 15):
        robot.motor_left(60, 0)
        robot.motor_right(60, 0)
    else:
        robot.motor_left(0, 0)
        robot.motor_right(0, 0)
    sleep(100)
