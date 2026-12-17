# The messagebox window

Printing the result to the console is inconvenient: an ordinary user never sees it. In this lesson we learn to show the program's answers in ready-made pop-up windows — **messagebox** — and also to ask the user “Yes or No?”.

## What we will build

A window “Greeting” with the label “What is your name?”, a field for the name and a button “Greet”. After pressing the button a separate window appears with the greeting “Hello, …!”, where the entered name stands in place of the dots.

![A window with a name field and a Greet button](assets/shot1.png)

**The task:**

- take the name from an `Entry` field;
- show the greeting **in a pop-up window**, not in the console and not in a label;
- insert the name into the middle of a phrase, not just append it at the end.

## The idea: ready-made windows and filling in values

`tkinter` has ready-made windows for ordinary messages. They live in a separate submodule, so they are imported with their own line:

```python
from tkinter import messagebox
```

After that, a message window is shown by the call `showinfo(title, text)`. The first string goes into the window title, the second into its content. The window has an OK button, and until the user presses it, the program “waits”.

To put a variable inside a phrase we use the `format` method. In the text we put curly brackets `{}` — little “windows” — and `format` fills them with values one by one. An analogy: a form with blanks into which we write the needed words.

```python
name = "Іра"
"Hello, {}!".format(name)           # "Hello, Іра!"
"{} lives in {}".format("Іра", "Київ")   # two blanks — two values, in order
```

There is also a **question window**, `askyesno`. It shows two buttons, “Yes” and “No”, and **returns the answer**: `True` for “Yes” and `False` for “No”. So it can be placed right inside an `if` condition:

```python
def confirm_exit():
    if messagebox.askyesno("Підтвердження", "Ви точно хочете вийти?"):
        root.destroy()
```

The method `root.destroy()` closes the main window and ends the program. This is how a program “asks permission” before an important action.

## Program

```python
import tkinter as tk
from tkinter import messagebox
def greet():
    name = entry1.get()
    messagebox.showinfo("Greeting", "Hello, {}!".format(name))
root = tk.Tk()
root.title("Greeting")
root.geometry("300x200")
label1 = tk.Label(root, text="What is your name?")
label1.pack(pady=10)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
btn = tk.Button(root, text="Greet", command=greet)
btn.pack(pady=10)
root.mainloop()
```

After pressing “Greet” a window appears:

![A message window with the greeting](assets/shot2.png)

## Code walkthrough

- `from tkinter import messagebox` — plugs in the message windows. Without this line `messagebox` is an unknown name.
- `def greet():` — the function the button will call.
- `name = entry1.get()` — reads the entered name from the field (it is always a string).
- `"Hello, {}!".format(name)` — puts the name in place of `{}`.
- `messagebox.showinfo("Greeting", ...)` — shows a window with the title “Greeting”, the greeting text and an OK button.
- `entry1 = tk.Entry(root)` — we store the field in a variable so the function `greet` can read it.
- `command=greet` — no parentheses: the function runs on a click.

## Why this way

- **A separate window instead of the console.** The user sees the answer where they work and will not miss it.
- **`format` instead of gluing with pluses.** `"Hello, {}!".format(name)` reads like a ready phrase with a blank and does not make us think about spaces and quotes.
- **`askyesno` returns `True`/`False`.** This is handy: the answer goes straight into an `if`, and nothing needs decoding.

## Common mistakes

- **Forgot `from tkinter import messagebox`.** The program fails with `NameError: name 'messagebox' is not defined`.
- **Mixed up the order in `showinfo`.** The first string is the title, the second is the text. If you swap them, the long greeting ends up in the title and the window body shows only the word “Greeting”.
- **`command=greet()` with parentheses.** The window appears at once on start-up (with an empty name) and the button does nothing afterwards.
- **The number of `{}` differs from the number of values in `format`.** For `"{} lives in {}".format(name)` an `IndexError` appears: there is no value for the second blank.
- **Forgot the parentheses in `root.destroy`.** The line `root.destroy` without `()` does nothing: the window does not close.

## Experiments

- Change the greeting text to “Добрий день, {}!”.
- Change the first string of `showinfo`. What changed in the window?
- Press “Greet” with an empty field. What does the window say?
- Add a second blank to the text: `"Hello, {}! Length: {}".format(name, len(name))`.
- Replace `showinfo` with `askyesno` and `print` the answer to the console.

## Tasks

- **Task 1. A different greeting.** Change the text to “Добрий день, {}!” and the message window title to “Привітання”.
- **Task 2. Two values.** Add a second field “Місто” (City) and show both values in the message: “Іра з міста Київ”.
- **Task 3. An empty name.** If the field is empty, show the message “Введіть ім'я” (Enter a name) instead of the greeting. Hint: the condition `if name == "":` from the lesson about checking an empty field.
- **Task 4. Exit.** Add a button “Вихід” (Exit) that opens a dialog “Ви точно хочете вийти?” (Are you sure you want to exit?) with Yes/No. Only after the answer “Yes” should the window close.
- **Task 5 (harder). Name check.** After pressing “Greet” the program asks: “Вас звати …?” (Is your name …?) with `askyesno`. If the answer is “Yes”, it shows the greeting; if “No”, it clears the field. Hint: the field is cleared by `entry1.delete(0, "end")`; use `if / else` and combine it with the empty-field check from Task 3.

## Summary

`messagebox` windows show messages to the user: `showinfo` informs, `askyesno` asks and returns `True` or `False`. The `format` method puts the values of variables into the curly brackets `{}` in order, and `root.destroy()` closes the program.
