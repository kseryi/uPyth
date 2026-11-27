import turtle
t = turtle.Turtle()
t.speed(0)
size = 5
for i in range(40):
    t.forward(size)
    t.left(90)
    size = size + 5
