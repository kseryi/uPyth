import turtle
import random
t = turtle.Turtle()
t.speed(0)
t.penup()
for i in range(40):
    x = random.randint(-150, 150)
    y = random.randint(-150, 150)
    t.goto(x, y)
    t.dot(12)
