import turtle
t = turtle.Turtle()
t.pensize(4)
for i in range(8):
    if ((i % 2) == 0):
        t.pencolor("red")
    else:
        t.pencolor("blue")
    t.forward(60)
    t.left(45)
