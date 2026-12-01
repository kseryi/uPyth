import turtle
t = turtle.Turtle()
def polygon(n, size):
    for i in range(n):
        t.forward(size)
        t.left((360 / n))
polygon(3, 50)
polygon(4, 50)
polygon(6, 50)
polygon(8, 50)
