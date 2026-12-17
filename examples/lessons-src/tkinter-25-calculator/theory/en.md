# Operation buttons and “=”: a mini calculator

The keyboard can already type digits. Let us add the signs `+ - * /`, the `=` button that calculates the expression, and `C` that clears the field. This gives the first real calculator.

## What we will build

A window “Міні-калькулятор” (Mini calculator): an input field and a 4×4 grid of buttons: digits, four arithmetic operations, `C` and `=`. We type an expression, for example `7+3*2`, press `=` — and `13` appears in the field.

![The calculator with an expression](assets/shot1.png)

**The task:**

- a 4×4 layout from one list of buttons (`keys`), without sixteen separate lines;
- digits and signs are appended to the field, `C` clears it, `=` calculates the expression;
- the order of operations must be correct (multiplication before addition).

## The idea: `eval` and a layout from a list

**Calculating an expression.** The function `eval(string)` runs the text as a Python expression: `eval("7+3*2")` gives `13`, with the right order of operations, since Python itself works it out. This is the shortest path to a calculator.

> ⚠️ `eval` runs **any** Python code. In a teaching program where the user types only digits and signs this is acceptable, but in real projects `eval` on user data is dangerous. In the next lessons we limit it: we protect against errors and forbid typing arbitrary text.

**A layout from a list.** There are many buttons, so their texts are written in one list `keys`, and the row and column are calculated from the number `i`: the row is `i // 4 + 1` (the whole part of the division; “+1” because row 0 is the input field), the column is `i % 4` (the remainder). For example, button number 6: row `6 // 4 + 1 = 2`, column `6 % 4 = 2`. The function `make_key` chooses what the button will do:

```python
for i in range(len(keys)):
    make_key(keys[i], i // 4 + 1, i % 4)

def make_key(text, r, c):
    if text == "=":
        cmd = calculate
    elif text == "C":
        cmd = clear
    else:
        cmd = lambda: add_symbol(text)
```

In this code `lambda: add_symbol(text)` in `make_key` “remembers” its own `text` just as `make_digit` did in lesson 24. In blocks these are separate blocks “evaluate expression” (`eval`) and “action: call …” (`lambda`).

## Program

```python
import tkinter as tk

def add_symbol(sym):
    entry.insert(tk.END, str(sym))

def clear():
    entry.delete(0, tk.END)

def calculate():
    result = eval(entry.get())
    entry.delete(0, tk.END)
    entry.insert(0, str(result))

def make_key(text, r, c):
    if (text == "="):
        cmd = calculate
    elif (text == "C"):
        cmd = clear
    else:
        cmd = lambda: add_symbol(text)
    tk.Button(root, text=text, width=5, height=2, font=("Arial", 14), command=cmd).grid(row=r, column=c, padx=3, pady=3)

root = tk.Tk()
root.title("Міні-калькулятор")

entry = tk.Entry(root, font=("Arial", 18), justify="right")
entry.grid(row=0, column=0, columnspan=4, sticky="we", padx=5, pady=10)

keys = ["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "C", "0", "=", "+"]
for i in range(len(keys)):
    make_key(keys[i], i // 4 + 1, i % 4)

root.mainloop()
```

The calculation result:

![The calculation result](assets/shot2.png)

## Code walkthrough

- `keys = ["7", "8", …]` — the texts of all buttons in a row, 4 per row.
- `i // 4 + 1` and `i % 4` — the row and the column of the button with the number `i`.
- `make_key(text, r, c)` — creates one button and chooses its action by the text (`if / elif / else`).
- `cmd = calculate` / `clear` / `lambda: add_symbol(text)` — different actions for different buttons; `cmd` is then passed to `command=cmd`.
- `eval(entry.get())` — calculates the expression from the field.
- `entry.delete(0, tk.END)` + `entry.insert(0, str(result))` — replaces the content of the field with the result.
- `clear()` — clears the whole field.
- The parentheses around `(text == "=")` are uPyth block style; Python does not require them.

## Why this way

- **One list instead of sixteen buttons.** To change the layout we edit only `keys`.
- **The position is calculated from the index.** There is no need to write `row` and `column` by hand for every button.
- **A shared function `make_key`.** All buttons are created the same way; only `cmd` differs.

## Common mistakes

- **An empty field + `=`.** `eval("")` gives `SyntaxError` and red text appears in the console. We will solve this in lesson 26.
- **`5/0`.** You get a `ZeroDivisionError`. Also the topic of the next lesson.
- **A zero at the start of a number: `007`.** In `eval` this is a `SyntaxError` — Python does not allow leading zeros.
- **The buttons’ rows start at 0.** Then the first key lands where the input field is: `+ 1` is needed.

## Experiments

- Type `2+3*4`. What do you get — `20` or `14`? Why?
- Type `10/4` and `10//4`. How do the results differ? (There is no `//` button — add it to `keys`.)
- Change the order of buttons in `keys`. Does the layout change? And the behaviour of the buttons?
- Remove `entry.delete(0, tk.END)` in `calculate`. What is in the field after `=`?

## Tasks

- **Task 1. Power and brackets.** Add the buttons “**” (power), “(” and “)”. There are now 20 buttons, so the layout becomes 5×4. Check `2**10` and `(2+3)*4`. Hint: add the symbols to `keys`; nothing else needs to change.
- **Task 2. A decimal point.** Add a “.” button and check `2.5*2`.
- **Task 3. Backspace.** Add a “←” button that erases only the last character. Hint: a new function `backspace()` with `entry.delete(len(entry.get()) - 1)` and one more `elif` in `make_key`.
- **Task 4. Square.** Add a button “x²” that does not add a symbol to the expression but **calculates** the square of the number in the field and writes the result back. Hint: the function `square()` takes `value = eval(entry.get())` and writes `value * value` to the field.
- **Task 5 (harder). Root, percent, reciprocal.** Add three more “smart” buttons: “√” (square root: `value ** 0.5`), “%” (the number in the field divided by 100) and “1/x” (one divided by the number). Each is a separate function modelled on `square()`. What happens with “1/x” for zero?

## Summary

A calculator consists of a field, a list of buttons `keys` and three kinds of actions: append a symbol, clear, calculate. `eval` calculates an expression from a string, and the layout is computed from the button number with `//` and `%`.
