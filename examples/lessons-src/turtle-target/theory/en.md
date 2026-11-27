# A target

The final lesson of the series: a loop, a variable, a condition, a fill and movement together.

## Drawing order

First we draw the largest circle, then the smaller ones, which cover the previous ones. The radius `r = 100 - i * 20` shrinks by 20 on each pass: 100, 80, 60, 40, 20.

## Colour

Even `i` are red, odd ones are white, so the rings alternate.

## Tasks

1. Add a yellow bull's-eye in the centre.
2. Draw 8 rings that shrink by 10.
3. Wrap the target in a function `target(rings, size)`.
