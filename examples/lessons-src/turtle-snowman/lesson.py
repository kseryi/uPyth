import turtle
t = turtle.Turtle()
sizes = [50, 35, 25]
t.fillcolor("white")
t.penup()
t.goto(0, -150)
t.pendown()
for r in sizes:
    t.begin_fill()
    t.circle(r)
    t.end_fill()
    t.penup()
    t.left(90)
    t.forward((2 * r))
    t.right(90)
    t.pendown()
