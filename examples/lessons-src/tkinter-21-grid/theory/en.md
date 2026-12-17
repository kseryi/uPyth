# The grid manager: a phone keypad

So far we placed widgets with `pack` — one under another. But a keypad, a table or a form has **rows and columns**, and for them there is the **grid** layout manager.

## What we will build

A window “Сітка кнопок” with nine buttons 1–9 arranged in three rows of three, like the keypad of a phone.

![A 3×3 grid of buttons](assets/shot1.png)

**Conditions of the task:**

- place the buttons into a 3×3 grid with the `grid` method;
- create the buttons with **nested loops**, not with nine separate lines;
- the digits must go in order: 1, 2, 3 in the first row, 4, 5, 6 in the second, 7, 8, 9 in the third.

## The idea: rows and columns

**How `grid` differs from `pack`.** `pack` simply stacks widgets one after another, and we do not think about the widget's “place”. `grid` is like a sheet of squared paper, the seats in a cinema or a chessboard: every widget gets an **address** — a row number and a column number:

```python
btn.grid(row=0, column=2)
```

Numbering starts from **zero**: the first row is `row=0`, the first column is `column=0`. So `row=0, column=2` is the top row, the third button from the left. The size of the grid is found automatically: as many rows and columns as you used. Empty rows or columns take no space.

**Extra `grid` parameters:**

- `padx`, `pady` — spacing around the widget (horizontally and vertically);
- `columnspan=3` — the widget occupies **several columns** at once (like merged cells in a table);
- `sticky="we"` — stretch the widget between the left (west) and right (east) edges of its cell.

Our program does not use the last two yet, but they will be useful in the next lessons.

> Inside one window (or one frame) do not mix `pack` and `grid`: each manager tries to arrange everything its own way, and they get in each other's way.

**Nested loops.** A grid is convenient to build with two loops, one inside the other: the outer loop walks over the rows, the inner one over the columns. It is like reading a book: line by line, and inside a line word by word. The body of the inner loop runs 3 × 3 = 9 times:

```python
for r in range(3):
    for c in range(3):
        print(r, c)
```

It prints the pairs `0 0`, `0 1`, `0 2`, then `1 0`, `1 1`, `1 2` and so on. We substitute exactly these pairs into `row` and `column`. The counter `num` grows by 1 after each button and gives it its digit.

## Program

```python
import tkinter as tk
root = tk.Tk()
root.title("Сітка кнопок")
num = 1
for r in range(3):
    for c in range(3):
        btn = tk.Button(root, text=str(num), width=6, height=3, font=("Arial", 14))
        btn.grid(row=r, column=c, padx=3, pady=3)
        num = num + 1
root.mainloop()
```

For each of the nine buttons the program works out its address in the grid and its digit. One call of `grid` puts the button in place.

## Code walkthrough

- `num = 1` — the digit of the first button. The variable `num` lives outside the loops and accumulates the count.
- `for r in range(3):` — the outer loop: `r` equals 0, 1, 2 — the row number.
- `for c in range(3):` — the inner loop: for **every** row `c` runs through 0, 1, 2 — the column number.
- `tk.Button(root, text=str(num), width=6, height=3, font=("Arial", 14))` — a button with a digit. `str(num)` turns the number into text because `text` must be a string. `width=6` and `height=3` are the size in **characters** and **text lines**, not in pixels.
- `btn.grid(row=r, column=c, padx=3, pady=3)` — put the button into the cell `(r, c)` and leave small gaps around it.
- `num = num + 1` — the next button gets the next digit.
- On every round the variable `btn` receives a new button, but the previous ones do not disappear: the window itself remembers all its widgets. The variable is needed only for a moment, to call `grid`.

How the values change (a table for the first steps):

| `r` | `c` | `num` | where the button is |
|---|---|---|---|
| 0 | 0 | 1 | top left corner |
| 0 | 1 | 2 | top, middle |
| 0 | 2 | 3 | top right corner |
| 1 | 0 | 4 | second row, left |

## Why this way

- **Loops instead of nine lines.** To turn the grid into 4×4 it is enough to change the numbers in `range`; the rest of the code stays the same.
- **The address comes from the loop counters.** `r` and `c` themselves become the row and column numbers — nothing has to be calculated by hand.
- **The counter `num` is separate from `r` and `c`.** The digits go on in a row 1…9, while `r` and `c` return to 0 on every round. (A digit can also be calculated by the formula `r * 3 + c + 1`; the counter is simply easier to read.)
- **One `grid` call per button.** Creating a button and placing it is convenient to split into two lines: the button in the variable `btn`, then `btn.grid(...)`.

## Common mistakes

- **Mixed `pack` and `grid` in one window.** Some widgets do not appear, and sometimes the program reports that `grid` cannot be used where widgets are already managed by `pack`. Choose one manager per container.
- **Wrote `btn = tk.Button(...).grid(...)`.** The variable `btn` gets `None` instead of a button. Creating and `grid` are separate lines.
- **Forgot `num = num + 1`.** All nine buttons show the digit 1.
- **Put `num = 1` inside the loop.** The counter is reset every time, so all buttons are labelled “1” again.
- **Called `grid()` without `row` and `column`.** All buttons pile up in one column, because each one goes to the next free row.
- **Think that `range(3)` gives 1, 2, 3.** It actually gives 0, 1, 2 — which is why the row addresses start from zero.

## Experiments

- Change `range(3)` in the outer loop to `range(4)`. How many rows are there now, and which digits are on the new buttons?
- Swap `row=r, column=c` for `row=c, column=r`. How are the digits arranged now?
- Change `padx=3, pady=3` to `padx=20, pady=0`. What happened to the gaps between the buttons?
- Remove `width=6, height=3`. What size are the buttons now?
- Change `num = 1` to `num = 10`. Which digits are on the buttons?

## Tasks

- **Task 1. The bottom row.** Under the grid add a fourth row of buttons “*”, “0”, “#”, like on a real phone keypad. Hint: after the loops create three more buttons and put them at `row=3`, `column=0`, `1` and `2`.
- **Task 2. Another size.** Change the program so that there are 5 rows and 2 columns with digits 1–10. What exactly has to be changed in the program? Is anything left that does not need changing?
- **Task 3. A wide button.** Above the grid add one wide button “Виклик” (“Call”) across all three columns. Hint: the parameters `columnspan=3, sticky="we"`; since row 0 is now occupied by the wide button, the digit buttons must start from row 1: `row=r + 1`.
- **Task 4. A chessboard.** Make a 4×4 grid of buttons without digits that alternate two colours: white and gray, like the squares of a chessboard. Hint: the colour depends on `(r + c) % 2` (remainder 0 — one colour, 1 — the other); choose it with `if / else` and set the colour with the `bg` parameter.
- **Task 5 (harder). A snake.** Number the buttons like a “snake”: in the first row the digits 1, 2, 3 go from left to right, in the second row 4, 5, 6 go from right to left (so from left to right you see 6, 5, 4), in the third row again from left to right (7, 8, 9). Hint: now calculate the digit by a formula instead of a counter: in even rows (`r % 2 == 0`) it is `r * 3 + c + 1`, in odd rows it is `r * 3 + (2 - c) + 1`.

## Summary

The method `grid(row=…, column=…)` puts a widget into a cell of the grid; rows and columns are counted from zero. Nested `for` loops supply the addresses for all the cells, and a counter supplies the labels on the buttons.
