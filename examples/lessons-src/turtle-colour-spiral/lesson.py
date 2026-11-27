import turtle
t = turtle.Turtle()
t.speed(0)
t.pensize(2)
for i in range(70):
    if ((i % 3) == 0):
        t.pencolor("red")
    elif ((i % 3) == 1):
        t.pencolor("green")
    else:
        t.pencolor("blue")
    t.forward((i * 2))
    t.left(59)
