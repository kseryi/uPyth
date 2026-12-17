# The final calculator

We bring everything we have learned into one project: a grid of buttons, a loop with `lambda`, `eval`, protection from errors, styling. This is the **summary of the whole tkinter course**: a program you are not ashamed to show your friends.

## What we will build

A dark calculator “Калькулятор Pro”: the field at the top, a 5×4 grid of buttons with brackets, a decimal point and a “←” button, coloured groups of buttons (digits grey, operations orange, “=” green, “C” red). The field can be changed only with the buttons.

![The dark calculator with an expression](assets/shot1.png)

**The task:**

- all buttons are created from one list `keys`, and their colour depends on the kind;
- there are buttons “C” (clear), “←” (erase a character), “=” (calculate), brackets and a point;
- you cannot type into the field from the keyboard, and an error does not “break” the program.

## The idea: a locked field and colours by the kind of button

New in this lesson:

- `state="readonly"` — the user cannot type in the field from the keyboard, only click buttons. The program can still change the field, but for a moment it must be “unlocked”: `state="normal"`. So as not to repeat this in every button, the three lines “unlock — write — lock” are hidden in one function `update_entry(text)`;
- **button colours** are chosen by `make_key` with an `if / elif` chain on the button text. The `in` operator checks “the text is among these signs”: `text in "+-*/"` is true for any of the four signs, and `text in "()"` for the brackets;
- one **colour scheme**: a dark window, grey digits, orange operations, a green “=” and a red “C”.

```python
entry.config(state="normal")
entry.insert(tk.END, "7")
entry.config(state="readonly")
```

The last character of a string is dropped by the slice `current[:-1]` — “everything except the last character”. And `ipady=10` in `grid` makes the field taller.

## Program

```python
import tkinter as tk

def update_entry(new_text):
    entry.config(state="normal")
    entry.delete(0, tk.END)
    entry.insert(0, new_text)
    entry.config(state="readonly")

def add_symbol(sym):
    current = entry.get()
    if current.startswith("Помилка"):
        current = ""
    update_entry(current + str(sym))

def backspace():
    current = entry.get()
    if current.startswith("Помилка"):
        update_entry("")
    else:
        update_entry(current[:-1])

def calculate():
    expr = entry.get()
    if (expr != ""):
        try:
            update_entry(str(eval(expr)))
        except Exception:
            update_entry("Помилка")

def make_key(text, r, c):
    color = "#4a4a4a"
    cmd = lambda: add_symbol(text)
    if (text == "C"):
        color = "#d9534f"
        cmd = lambda: update_entry("")
    elif (text == "="):
        color = "#5cb85c"
        cmd = calculate
    elif (text == "←"):
        color = "#f0ad4e"
        cmd = backspace
    elif (text in "()"):
        color = "#3a3a3a"
    elif (text in "+-*/"):
        color = "#ff9500"
    tk.Button(root, text=text, width=5, height=2, font=("Arial", 14, "bold"), bg=color, fg="white", activebackground="#666666", bd=0, command=cmd).grid(row=r, column=c, padx=4, pady=4)

root = tk.Tk()
root.title("Калькулятор Pro")
root.config(bg="#1e1e1e")
root.resizable(False, False)

entry = tk.Entry(root, font=("Arial", 22, "bold"), justify="right", state="readonly", readonlybackground="#2d2d2d", fg="white", bd=0)
entry.grid(row=0, column=0, columnspan=4, sticky="we", padx=10, pady=15, ipady=10)

keys = ["C", "(", ")", "←", "7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "=", "+"]
for i in range(len(keys)):
    make_key(keys[i], i // 4 + 1, i % 4)

root.mainloop()
```

The result of `10*2`:

![The result 20](assets/shot2.png)

## Code walkthrough

- `state="readonly"` + `readonlybackground` — a read-only field with a dark background.
- `update_entry(new_text)` — the only place where the field is unlocked, changed and locked again.
- `add_symbol` — if the field holds an error message it removes it first; then it appends the symbol.
- `backspace` — `current[:-1]` cuts off the last character; an error message is erased completely.
- `calculate` checks that the field is not empty and catches all exceptions — the calculator does not crash.
- `make_key` starts from a “standard” colour and action (`color = "#4a4a4a"`, `lambda: add_symbol(text)`), and then `if / elif` overrides them for the special buttons.
- `activebackground` — the button colour at the moment of the press; `bd=0` — removes the border so the buttons look “flat”.
- `keys = ["C", "(", …]` and `i // 4 + 1`, `i % 4` — a 5×4 layout from one list.
- `root.resizable(False, False)` — the window cannot be stretched.

## Why this way

- **One “gate” for changing the field.** All changes go through `update_entry`, so the “unlocking” is done in exactly one place.
- **Colours are data too.** A button’s colour is determined by an `if / elif` chain in one place, not by a dozen separate lines with buttons.
- **A default value + exceptions.** We first set the standard colour and action, and override the special cases: there is no need to describe an `else` for every branch.
- **Simpler than in the previous lesson.** There are no nested `try` blocks here, just a simple check for an empty field and one `except Exception` — enough for our calculator.

## Common mistakes

- **Forgot `state="normal"` before `insert`.** Nothing changes in a locked field: the buttons “do not work”.
- **Forgot to restore `state="readonly"`.** The user can type in the field from the keyboard again, and letters and junk appear.
- **`text in "+-*/"` for an empty text.** An empty string “is” in any string (`"" in "abc"` is true), so buttons with an empty caption would end up in the wrong branch.
- **The order of `elif`s.** If a general check is placed before a specific one, the specific one never fires.

## Experiments

- Remove `update_entry` and try to append a digit directly with `entry.insert(...)`. What happens?
- Change the operations colour `"#ff9500"` to `"#00aaff"`.
- Type `5/0`, then press a digit. What happened to the message?
- Change `bd=0` to `bd=3`. How did the buttons change?

## Tasks

- **Task 1. A light theme.** Make a light theme: a light background for the window and the field, dark digits, and change the colours in the function `make_key`.
- **Task 2. An “x²” button.** Add a button that squares the number in the field: one more symbol in `keys`, one more `elif` in `make_key` and a new function `square()` that calls `update_entry`.
- **Task 3. A “±” sign.** Add a button that flips the sign of a number: if the field has `5` it becomes `-5`, and `-5` becomes `5`. Hint: `value = eval(entry.get())` and `update_entry(str(-value))`.
- **Task 4. History.** Add a `Label` under the field that shows the previous expression: in `calculate` before calculating write `history.config(text=expr + " =")`.
- **Task 5 (harder). Keyboard input.** Allow typing digits and signs from the keyboard too: `root.bind("<Key>", on_key)`, where `on_key(event)` checks `event.char in "0123456789+-*/.()"` and calls `add_symbol(event.char)`; the `Return` key must call `calculate`. The field stays `readonly` — the program changes it itself.

## Summary

The final calculator combines almost everything in the course: a grid, a loop, `lambda`, `eval`, `try/except`, colours and a locked field. Helper functions (`update_entry`, `make_key`) keep the code short and clear — this is exactly how code generated by an AI looks, and now you can read and change it.
