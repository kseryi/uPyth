# A snowman

Three circles: large, medium and small. The radii are in the list `sizes`.

## How the circles stack

After a circle the turtle is at the bottom of that circle again. To get to its top we go up one diameter, that is `2 * r`:

1. `penup()` — lift the pen;
2. `left(90)`, `forward(2 * r)`, `right(90)` — move up;
3. `pendown()` — lower the pen.

## Tasks

1. Add eyes (`dot`) and a carrot nose.
2. Add a fourth shape — a hat.
3. Draw the snowman against a blue sky: background colour `bgcolor`.
