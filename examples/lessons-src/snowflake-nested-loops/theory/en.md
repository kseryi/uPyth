# Snowflake of parallelograms

In this lesson we draw a snowflake made of six identical **parallelograms**. Each petal has angles of 60° and 120°, and all petals are arranged in a circle.

## Nested loops

The program has two loops, one inside the other:

- The **outer loop** `for i in range(6)` repeats drawing a petal 6 times.
- The **inner loop** `for j in range(2)` draws two pairs of sides: a long and a short one.

The inner loop runs inside every pass of the outer loop, so there are 6 × 2 = 12 pairs of sides in total.

## Angles of a parallelogram

In a parallelogram, opposite angles are equal and neighbouring angles add up to 180°. So our angles alternate: 60°, 120°, 60°, 120°. All four add up to 360°.

## Filling

- `begin_fill()` tells the turtle: "remember the outline I am about to draw".
- `end_fill()` fills the drawn outline with the fill colour.

We put filling inside the outer loop, so each petal is filled separately.

## Turning around the circle

After each petal the turtle turns by 60°. Six turns of 60° make 360° — a full circle.

## Tasks

1. Change the side lengths (80 and 40) and see how the petal changes.
2. Make 8 petals, then 12. What turn is needed then?
3. Change the line colour and the fill colour.
