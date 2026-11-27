import turtle
t = turtle.Turtle()
t.speed(0)
for r in range(20, 101, 20):
    t.penup()
    t.goto(0, (0 - r))
    t.pendown()
    t.circle(r)
