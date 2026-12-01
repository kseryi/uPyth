import turtle
t = turtle.Turtle()
def square(size):
    for i in range(4):
        t.forward(size)
        t.left(90)
square(40)
square(80)
square(120)
