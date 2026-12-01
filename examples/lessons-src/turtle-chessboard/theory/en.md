# A chessboard

An 8 × 8 board is 8 rows of 8 cells: two nested loops.

## Cell coordinates

Cell `(row, col)` starts at `(col * 30 - 120, row * 30 - 120)`. The minus 120 moves the board near the centre of the screen.

## Alternation

Cells with an even `row + col` are filled black and the others stay empty. The colour alternates in rows and in columns.

## Tasks

1. Make the board 10 × 10.
2. Fill the white cells with grey.
3. Make the cell 40 and fix the offset.
