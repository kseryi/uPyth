# Random dots

The `random` module provides random numbers.

- `import random` — load the module;
- `random.randint(-150, 150)` — a random integer from −150 to 150 inclusive.

## How the program works

On each pass of the loop a new pair `(x, y)` is picked, the turtle jumps there with the pen up and puts a dot `dot(12)`.

## Tasks

1. Make the dots bigger and draw 100 of them.
2. Limit the area to a 100 × 100 square.
3. Give each dot a random size: `random.randint(5, 20)`.
