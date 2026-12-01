import turtle
t = turtle.Turtle()
t.pencolor("blue")
t.fillcolor("lightblue")
for i in range(6):
    t.begin_fill()
    for j in range(2):
        t.forward(80)
        t.left(60)
        t.forward(40)
        t.left(120)
    t.end_fill()
    t.left(60)
