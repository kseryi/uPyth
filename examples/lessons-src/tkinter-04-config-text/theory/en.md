# Changing a label: config

So far the window did not change after it started. But a program can **update** widgets: change text, colours, sizes — while it runs, in response to the user.

## What we will build

A window with the label “Очікування...” (Waiting...) and a button “Запустити” (Start). After the press the label changes to “Програма працює!” (The program is running!).

![The label “Очікування...” and a button](assets/shot1.png)

**The task:**

- create the label **in a variable** so it can be changed;
- change the text inside the button's handler function;
- the label's font must stay the same after the change.

## The idea: changing a widget after it is created

A widget in the window is not a “picture” but an **object** with a set of properties (text, colour, font…). Properties can be changed at any time, like sticking a new label on a jar: the jar is the same, the caption is different.

Every widget has a `config` method (from *configure*): you list the properties to change. The names are the same as at creation (`text`, `fg`, `bg`, `font`…). Properties that `config` does not mention stay as they were.

```python
lbl.config(text="A new value")
```

For a handler to “reach” the label, the label must be created **in a variable** (`lbl = tk.Label(...)`). The handler runs after the window is created, so `lbl` exists by then. Together with lesson 3 this gives the main scheme of window programs: **event → function → change a widget**.

The current value of a property can also be read like a dictionary item: `btn["text"]` is the current text of a button, `lbl["fg"]` is the text colour of a label. A property can be changed in two ways: `btn.config(text="Ok")` or `btn["text"] = "Ok"`.

## Program

```python
import tkinter as tk

def start_program():
    lbl.config(text="Програма працює!")

root = tk.Tk()
root.title("Зміна напису")
root.geometry("300x200")

lbl = tk.Label(root, text="Очікування...", font=("Arial", 14))
lbl.pack(pady=20)

btn = tk.Button(root, text="Запустити", command=start_program)
btn.pack(pady=10)

root.mainloop()
```

After pressing the button the text has changed:

![After pressing, the text has changed](assets/shot2.png)

## Code walkthrough

- `lbl = tk.Label(…)` — we keep the label in a variable so we can change it later. A separate line `lbl.pack(...)` puts it in the window.
- `command=start_program` — the button calls the function (no parentheses!).
- `lbl.config(text="Програма працює!")` — replaces the label text; other properties (the font) stay.
- The function `start_program` is written before the label is created, but it uses `lbl` only at the moment of the click — by then it exists. Python looks up the name `lbl` only when the function **runs**, not when it is defined.

## Why this way

- **We change the existing label instead of creating a new one.** If a new `Label` were created each time, they would pile up in the window one under another.
- **`config` changes only the named properties.** So we need not repeat the font, colour and padding.
- **The variable `lbl` is the label's “handle”.** Without it the handler would not know which widget to change.

## Common mistakes

- **Wrote `lbl = tk.Label(...).pack()`.** `lbl` holds `None`, and `lbl.config(...)` gives `AttributeError: 'NoneType' object has no attribute 'config'`. Creating and `pack` are separate lines.
- **A typo in the property name: `lbl.config(txt="…")`.** The error is `TclError: unknown option "-txt"`.
- **Calling the function before the label exists.** If `start_program()` is called before `lbl` is created, you get `NameError: name 'lbl' is not defined`.
- **`command=start_program()` with parentheses.** The text changes at once on start-up, and the button does nothing.

## Experiments

- Add `fg="red"` to `config` as well. What changed and what did not?
- Change the label font in `config`: `font=("Arial", 24, "bold")`.
- Add a second button “Скинути” that restores the text “Очікування...”.
- Read a property: add `print(lbl["text"])` to the handler before the text change and after it.

## Tasks

- **Task 1. Restore the text.** Add a second button that returns the label text to “Очікування...”.
- **Task 2. Label colour.** Make the label turn red (`fg`) on the press, and black again when the text is restored.
- **Task 3. Changing a button colour on click.** Create a button “Зміни мене” that paints its own background orange and makes its text white when pressed. Hint: the button must be in a variable, and the handler calls `btn.config(...)`.
- **Task 4. A switch on the button itself.** Write a function that changes the button's own text from “Увімкнути” to “Вимкнути” (and back on the next click). Hint: the current button text is `btn["text"]`; compare it in an `if` and change it with `btn.config(text=…)`.
- **Task 5 (harder). A traffic light.** Make the label “Червоний” in red and a button “Далі”. Each press switches the label round a circle: “Червоний” → “Жовтий” (orange colour) → “Зелений” (green colour) → “Червоний” again. Hint: compare `lbl["text"]` in `if` / `elif` / `else` (`elif` is an extra check between `if` and `else`).

## Summary

The `config` method changes a widget's properties while the program runs, and the variable the widget is stored in gives access to it. This way a button's handler can change a label, and the button itself.
