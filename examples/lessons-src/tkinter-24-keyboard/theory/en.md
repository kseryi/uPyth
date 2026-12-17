# A virtual keyboard

We start assembling a **calculator**. The first step is a keyboard that types digits into the input field, like on a phone. We also see how a **function creates buttons**, so we do not write nine almost identical lines.

## What we will build

A window “Цифрова клавіатура” (Digit keyboard): an input field at the top and a 3×3 grid of buttons with the digits 1 to 9 below it. We press a button — and the digit is appended to the end of the field.

![Digits in the field after several clicks](assets/shot1.png)

**The task:**

- place the field and nine buttons in a **grid** (`grid`);
- each button appends **its own** digit to the field;
- create the buttons with **loops**, not with nine separate lines.

## The idea: a grid, inserting into a field and a button “factory” function

**The grid.** The `grid` manager puts elements into the cells of a table: `grid(row=0, column=0)`. The field is stretched across three columns: `columnspan=3, sticky="we"` (west–east — from the left to the right edge of the cell).

**Inserting into the field.** The method `entry.insert(position, text)` inserts text into the field. The position `tk.END` means “at the end” — that is how digits are appended one after another.

**A button factory.** Each button is created by a separate function `make_digit(num, r, c)`. Every call of the function has **its own** variable `num`, so `lambda: add_digit(num)` “remembers” exactly its own digit. If the `lambda` stood right in the loop, all buttons would share one variable and type the same last digit (just like in lesson 10, where we solved this with the parameter `f=fruit`). A factory function is a second, cleaner way to solve the same problem. In blocks the `lambda` is a separate block “action: call add_digit(…)”.

```python
def add_digit(digit):
    entry.insert(tk.END, str(digit))

def make_digit(num, r, c):
    tk.Button(root, text=str(num), command=lambda: add_digit(num)).grid(row=r, column=c)
```

## Program

```python
import tkinter as tk

def add_digit(digit):
    entry.insert(tk.END, str(digit))

def make_digit(num, r, c):
    tk.Button(root, text=str(num), width=5, height=2, font=("Arial", 14), command=lambda: add_digit(num)).grid(row=r, column=c, padx=3, pady=3)

root = tk.Tk()
root.title("Цифрова клавіатура")

entry = tk.Entry(root, font=("Arial", 18), justify="right")
entry.grid(row=0, column=0, columnspan=3, sticky="we", padx=5, pady=10)

num = 1
for r in range(1, 4):
    for c in range(3):
        make_digit(num, r, c)
        num = num + 1

root.mainloop()
```

## Code walkthrough

- `entry.grid(row=0, column=0, columnspan=3, sticky="we")` — the field at the top across the width of three columns.
- `justify="right"` — the text in the field is pressed to the right, like in a calculator.
- `num = 1` — the number of the digit that will be on the next button.
- `for r in range(1, 4):` — rows 1–3 (row 0 is taken by the field); the nested `for c in range(3):` — three columns in each.
- `make_digit(num, r, c)` — creates one button for the digit `num` in the cell `(r, c)`.
- `num = num + 1` — moves to the next digit. This is how the loops “walk through” 1, 2, 3, … 9.
- `lambda: add_digit(num)` — each button passes its own digit.
- `entry.insert(tk.END, …)` — appends a character at the end of the field.
- `padx`, `pady` — gaps between buttons; `width=5, height=2` — the size of a button.

## Why this way

- **Nested loops instead of nine lines.** The rows and columns of the grid themselves suggest two loops: the outer one over rows, the inner one over columns.
- **The `make_digit` factory.** It solves the “remembering” problem without tricks with default parameters and reads well both in code and in blocks.
- **One function `add_digit`.** All the logic of “what to do on a click” is in one place; to change the behaviour it is enough to fix it.

## Common mistakes

- **A `lambda` without a factory in the loop.** All buttons type `9`: the variable `num` is one for everybody, and by the time of the click it already equals the last value.
- **Mixed `pack` and `grid` in the same window.** You get a `TclError`: within one container only one layout manager can be used.
- **Position `0` instead of `tk.END`.** Every new digit is inserted at the beginning of the field, and after 1, 2, 3 we see “321” — backwards.
- **The buttons’ rows start at 0.** Then the buttons appear on top of the input field: row 0 is already taken.

## Experiments

- Change `range(1, 4)` to `range(1, 3)`. How many digits are left?
- Change `range(3)` to `range(4)`. What happens to the numbering and the grid?
- Remove `justify="right"`. How did the way digits are written change?
- Change `width=5, height=2` to `width=8, height=3`.

## Tasks

- **Task 1. Zero.** Add a button “0” in a fourth row, under the digit 8 (`row=4, column=1`). Hint: it is one more call `make_digit(0, 4, 1)` after the loops.
- **Task 2. Clear.** Add a button “C” that clears the whole field: `entry.delete(0, tk.END)`. It needs a separate function `clear`.
- **Task 3. Backspace.** Add a button “←” that erases only the last character. Hint: `entry.delete(len(entry.get()) - 1)`.
- **Task 4. A different colour.** Make the buttons coloured: the parameters `bg="lightblue"` and `fg="darkblue"` in `tk.Button`. Let the button with the digit 5 stand out with the colour `"gold"` — this needs a condition inside `make_digit`.
- **Task 5 (harder). A phone keypad.** Add a fourth row with the buttons “*”, “0”, “#” under the digits and a “Виклик” (Call) button that shows the dialled number in a message window. Hint: the symbols in the bottom row can be passed to `make_digit` as text (`make_digit("*", 4, 0)`), and “Виклик” is `messagebox.showinfo("Виклик", entry.get())`.

## Summary

The `grid` manager places buttons by rows and columns, `entry.insert(tk.END, …)` appends characters to the field, and the “factory” function `make_digit` creates each button with its own digit, so nested loops replace a dozen identical lines.
