# Concentric circles

`t.circle(r)` draws a circle of radius `r`. The circle's centre is to the left of the turtle, so the turtle sits at the bottom of the circle.

## A shared centre

To keep the centre fixed we move the turtle to `(0, -r)` before each circle:

- `t.goto(x, y)` — go to a point; `0 - r` means "minus r";
- `range(20, 101, 20)` — numbers from 20 to 100 in steps of 20.

## Tasks

1. Change the step and the `range` limits.
2. Give every circle a different colour.
3. Add a dot at the centre: `t.dot(8)`.
