import turtle
t = turtle.Turtle()
def square(size):
    for i in range(4):
        t.forward(size)
        t.left(90)
for i in range(5):
    square(30)
    t.penup()
    t.forward(50)
    t.pendown()
