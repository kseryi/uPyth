import turtle
import random
t = turtle.Turtle()
t.speed(0)
t.pensize(2)
for i in range(150):
    t.forward(10)
    t.left(random.choice([0, 90, 180, 270]))
