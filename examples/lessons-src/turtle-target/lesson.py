import turtle
t = turtle.Turtle()
t.speed(0)
for i in range(5):
    r = (100 - (i * 20))
    if ((i % 2) == 0):
        t.fillcolor("red")
    else:
        t.fillcolor("white")
    t.penup()
    t.goto(0, (0 - r))
    t.pendown()
    t.begin_fill()
    t.circle(r)
    t.end_fill()
