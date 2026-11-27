import turtle
t = turtle.Turtle()
sizes = [40, 60, 80, 100]
t.pensize(3)
for s in sizes:
    t.forward(s)
    t.left(90)
