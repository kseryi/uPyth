import turtle
t = turtle.Turtle()
sides = 6
size = 60
for i in range(sides):
    t.forward(size)
    t.left((360 / sides))
