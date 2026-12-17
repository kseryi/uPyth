# Radiobuttons

A **Radiobutton** is a group of buttons from which you can choose **only one**, like on a radio: press one and the previous one “pops out”. All buttons of the group share one common variable.

## What we will build

A window “Traffic light” with three radiobuttons “Red”, “Yellow”, “Green” and a “Show” button. After a click on “Show” a window with a hint for the driver appears: “Stop!”, “Get ready” or “Go!”.

![A window with three colour radiobuttons and a Show button](assets/shot1.png)

**The task:**

- the user can choose **only one** colour of the three;
- red is chosen at the start;
- the “Show” button shows the message that matches the chosen colour.

## The idea: the group’s shared variable

How does a Radiobutton “know” that only one button is chosen? All buttons of the group are tied to **one** `tk.StringVar`. This is a special tkinter variable: when it changes, the buttons update their look by themselves. Every button has its own `value`. When the user picks a button, its `value` is written into the shared variable, and the rest of the group switches off automatically:

```python
radio_var = tk.StringVar(value="red")        # "red" is chosen at the start
tk.Radiobutton(root, text="Red", variable=radio_var, value="red")
```

The choice can be read with `get()`: `color = radio_var.get()`. Then an `if … elif … else` condition picks the action. `elif` (“else if”) adds another check without a nested `if`; and `else` catches everything that is left.

A radiobutton also has the `command` parameter — the function is called **at the moment of choosing**, so the “Show” button is not required. For the text colour of a `Label` we use the `fg` parameter:

```python
def update_color():
    lbl.config(fg=color_var.get())
tk.Radiobutton(root, text="Червоний", variable=color_var,
               value="red", command=update_color).pack()
```

Here `value="red"` is a ready colour name, so it can be passed straight to `fg`.

## Program

```python
import tkinter as tk
from tkinter import messagebox

root = tk.Tk()
root.title("Traffic light")
root.geometry("300x250")

radio_var = tk.StringVar(value="red")
radio_1 = tk.Radiobutton(root, text="Red", variable=radio_var, value="red")
radio_1.pack(pady=5)
radio_2 = tk.Radiobutton(root, text="Yellow", variable=radio_var, value="yellow")
radio_2.pack(pady=5)
radio_3 = tk.Radiobutton(root, text="Green", variable=radio_var, value="green")
radio_3.pack(pady=5)

def choose():
    color = radio_var.get()
    if (color == "red"):
        messagebox.showinfo("Color", "Stop!")
    elif (color == "yellow"):
        messagebox.showinfo("Color", "Get ready")
    else:
        messagebox.showinfo("Color", "Go!")

btn = tk.Button(root, text="Show", command=choose)
btn.pack(pady=10)

root.mainloop()
```

The result for the red signal:

![The red signal](assets/shot2.png)

## Code walkthrough

- `tk.StringVar(value="red")` — the shared variable; red is chosen at the start.
- `variable=radio_var` — all three buttons have **the same** variable, so only one can be chosen.
- `value="yellow"` — what is written into the variable if this button is chosen.
- `radio_var.get()` — which value is chosen now (a string).
- `if / elif / else` — three answers; `else` catches everything else (green).
- `messagebox.showinfo(...)` — the window with the answer (as in the earlier lessons).

## Why this way

- **One variable per group.** This is the “connection” of the buttons: without a shared variable they would work separately and several could be “on”.
- **Values are strings.** Easier to compare and pass on than remembering button numbers.
- **`elif` instead of nested `if`s.** Three options read as an equal list, not as a staircase of indentation.

## Common mistakes

- **Every button has its own variable.** Then they do not switch each other off, and it looks as if several are chosen.
- **Equal `value`s on different buttons.** One is chosen — both “light up”.
- **`StringVar` is created before `tk.Tk()`.** You get an error: the window must exist first.
- **Comparing with a different value: `if color == "Red":`.** Case matters: the variable holds `"red"`, so the condition never fires and `else` always runs.

## Experiments

- Change `value="red"` in `StringVar` to `"green"`. What is chosen at the start?
- Give two buttons the same `value="yellow"`. What happens when you choose one of them?
- Give two buttons different `variable`s. How many buttons can be chosen at once now?
- Add `command=choose` to every radiobutton. Is the “Show” button still needed?

## Tasks

- **Task 1. Initial choice.** Make “Yellow” the initial choice and check that “Show” immediately shows “Get ready”.
- **Task 2. Seasons.** Create four radiobuttons “Зима”, “Весна”, “Літо”, “Осінь” and a message for each (for example “Час кататися на лижах!”).
- **Task 3. Instant reaction.** Remove the “Show” button and add `command` to the radiobuttons so that the message appears right at the choice.
- **Task 4. Text colour.** Create a label and three radiobuttons “Червоний”, “Синій”, “Зелений” that immediately change the label’s text colour (the `fg` parameter).
- **Task 5 (harder). Rock-paper-scissors.** The user picks “Камінь”, “Ножиці” or “Папір” with radiobuttons and presses “Грати”, and the computer picks its option at random (`random.choice([...])`). The label shows both choices and the result: “Перемога”, “Нічия” or “Поразка”. Hint: build the conditions from three comparisons, for example “rock beats scissors”.

## Summary

A Radiobutton is a group of buttons with one shared `StringVar`: only one can be chosen, and its `value` goes into the variable. The choice is read with `get()`, and `if / elif / else` picks the action.
