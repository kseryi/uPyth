import turtle
t = turtle.Turtle()
def square(size):
    for i in range(4):
        t.forward(size)
        t.left(90)
t.speed(0)
t.fillcolor("black")
for row in range(8):
    for col in range(8):
        t.penup()
        t.goto(((col * 30) - 120), ((row * 30) - 120))
        t.pendown()
        if (((row + col) % 2) == 0):
            t.begin_fill()
            square(30)
            t.end_fill()
        else:
            square(30)
