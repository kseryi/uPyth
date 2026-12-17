from microbit import *
import mecanum_v2
car = mecanum_v2.MecanumCar()
car.forward(50)
sleep(1000)
car.strafe_left(50)
sleep(1000)
car.turn_right(50)
sleep(1000)
car.stop()
