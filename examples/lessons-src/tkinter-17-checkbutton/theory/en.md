# The Checkbutton

A **Checkbutton** is a little square that can be switched on or off, for example “I agree”. In this lesson we learn to read the state of a checkbutton and react to it with a condition.

## What we will build

A window “Checkbutton” with a checkbutton “I agree” and a button “Check”. After pressing the button a message appears: “You agreed” if the checkbutton is on, and “You did not agree” if it is not.

![A window with the checkbutton I agree and the button Check](assets/shot1.png)

**The task:**

- the program finds out the state of the checkbutton (on or off) **at the click** of the button;
- for “yes” and for “no” we show different messages;
- the checkbutton must be connected to a variable.

## The idea: a checkbutton and the IntVar variable

A checkbutton is an element with two states, like a light switch: on or off. But the program does not take the state “in its hands” from the widget itself. For this there is a special variable, **IntVar** — a “box” for an integer, which is “plugged” into the checkbutton with the `variable` parameter. When the user ticks or unticks the box, tkinter itself puts `1` (on) or `0` (off) into the variable.

We read the value from the box with `get()` and check it with a **condition**:

```python
check_var = tk.IntVar()
if (check_var.get() == 1):
    print("Увімкнено")
```

Notice that the condition has a **double** `==` — that is comparison. A single `=` is assignment.

For several checkbuttons each needs **its own** variable, otherwise they would “share” one box and switch together. Instead of `IntVar` it is handy to use `BooleanVar`: its `get()` gives `True` or `False`, so the condition can be written without comparing to 1. We collect the chosen items into a **list** with the `append` method, and `", ".join(list)` glues the items together with commas:

```python
var_cheese = tk.BooleanVar()
chosen = []
if var_cheese.get():
    chosen.append("Сир")
text = ", ".join(chosen)
```

To make the checkbuttons line up on the left edge, add `anchor="w"` to `pack` (west — to the left).

## Program

```python
import tkinter as tk
from tkinter import messagebox
def check():
    if (check_var.get() == 1):
        messagebox.showinfo("Result", "You agreed")
    else:
        messagebox.showinfo("Result", "You did not agree")
root = tk.Tk()
root.title("Checkbutton")
root.geometry("300x200")
check_var = tk.IntVar()
check_btn = tk.Checkbutton(root, text="I agree", variable=check_var)
check_btn.pack(pady=10)
btn = tk.Button(root, text="Check", command=check)
btn.pack(pady=10)
root.mainloop()
```

The result when the checkbutton is on:

![The result: the user agreed](assets/shot2.png)

## Code walkthrough

- `def check():` — the function the “Check” button will call.
- `check_var = tk.IntVar()` — creates the variable for the checkbutton's state. We create it before the checkbutton.
- `tk.Checkbutton(root, text="I agree", variable=check_var)` — a checkbutton with a caption; `variable=check_var` connects it to the variable.
- `check_var.get() == 1` — checks whether the checkbutton is on.
- `if … else` — two branches: one message for “yes”, another for “no”.
- `check_btn.pack(pady=10)` — a separate placing line; `btn = tk.Button(..., command=check)` — the button that starts the check.

## Why this way

- **A separate variable for the state.** The widget only draws the square, while the choice is remembered by the variable, which can be reached from any function.
- **Checking at the moment of the click.** The user may change the choice meanwhile, so we read `get()` exactly when we need to act.
- **`if … else`.** A checkbutton has only two states, so two branches are enough.

## Common mistakes

- **Did not give `variable=check_var`.** The checkbutton works visually, but the variable always gives `0`, and the message is always “You did not agree”.
- **One variable for two checkbuttons.** They switch on and off together. Each needs its own variable.
- **`if check_var.get() = 1:` with a single `=`.** This is a `SyntaxError`: comparison is written `==`.
- **Forgot `get()`: `if check_var == 1:`.** The condition is never true, because the “box” object itself is compared with a number, not its content.
- **Created `IntVar()` before `tk.Tk()`.** An error appears, because tkinter variables can be created only after the main window.

## Experiments

- Add the parameter `fg="darkgreen"` to the checkbutton. What changed?
- Replace `IntVar` with `BooleanVar` and write the condition as `if check_var.get():`.
- Show the number from the variable in the message: `str(check_var.get())`.
- Add a second checkbutton with its own variable and check both.
- Add `anchor="w"` to the checkbutton's `pack` and see how it moves.

## Tasks

- **Task 1. Permission.** Make a checkbutton “Хочу отримувати новини” (I want news) and the messages “Дякуємо, підписано” (Thanks, subscribed) or “Підписку не оформлено” (No subscription).
- **Task 2. A summary.** In the message show the number from the variable (0 or 1) in addition to the text.
- **Task 3. Two checkbuttons.** Add a second checkbutton “Мені є 18 років” (I am 18) and a button that checks both: the message “Усе гаразд” (All is fine) only when **both** are on. Hint: the condition `if a.get() and b.get():`.
- **Task 4. Pizza.** Create three ingredient checkbuttons (cheese, mushrooms, bacon) and a button “Замовити” (Order) that prints the list of chosen ingredients into a label. If nothing is chosen — “Ви нічого не обрали” (You chose nothing). Hint: a list `chosen = []`, `chosen.append(...)`, `", ".join(chosen)`; test an empty list with `len(chosen) == 0`.
- **Task 5 (harder). The price of a pizza.** The base costs 100 UAH, cheese adds 20, mushrooms 15, bacon 30. The button “Порахувати” (Calculate) prints “До сплати: N грн” (To pay: N UAH) into a label, depending on the chosen ingredients. Hint: a variable `total = 100` inside the function, to which the price of an ingredient is added in each `if`.

## Summary

A checkbutton is connected to a variable with `variable=`, and its state is read with `get()`: for `IntVar` it is `1` or `0`, for `BooleanVar` — `True` or `False`. The `if … else` condition decides what to do, and with several checkbuttons each needs its own variable.
