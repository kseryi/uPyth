import turtle
t = turtle.Turtle()
t.fillcolor("khaki")
t.begin_fill()
for i in range(4):
    t.forward(80)
    t.left(90)
t.end_fill()
t.left(90)
t.forward(80)
t.right(90)
t.fillcolor("brown")
t.begin_fill()
for i in range(3):
    t.forward(80)
    t.left(120)
t.end_fill()
