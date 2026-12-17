# Conditions in a window: nested if

A button handler can **make decisions**. Here the program reads an age and answers differently: “minor”, “adult” or “senior”. To do this one condition is put inside another — this is a **nested condition**.

## What we will build

A window “Age check” with a field for the age and a “Check” button. After a click a small window with a message appears: “You are a minor” (under 18), “You are an adult” (18 to 64) or “You are a senior” (65 and over).

![The age check window](assets/shot1.png)

**The task:**

- read the age from the input field and turn it into a number;
- tell three age groups apart: under 18, 18 to 64, 65 and over;
- show the answer in a separate message window.

## The idea: comparing a number and a nested condition

An input field always returns a **string**, even if we typed digits. “30 < 65” can only be compared with numbers, so the text is converted with `int(...)`:

```python
age = int(entry1.get())
```

The `if` condition checks a statement and runs the indented block only when it is true. The `else` branch runs otherwise. And inside `else` we can put one more condition — it will be checked **only when** the outer one said “no”:

```python
if age < 18:
    ...              # under 18
else:
    if age < 65:
        ...          # 18 to 64
    else:
        ...          # 65 and over
```

It is like a sieve: first we sift out the youngest, then from those left — the middle ones, and what remains are seniors. Python does not require the parentheses in `if (age < 18):`, but uPyth blocks include them, so you will see them in the code.

For the message we use the window `messagebox.showinfo(title, text)`. It is imported with `from tkinter import messagebox`; such windows are covered in more detail in lesson 15.

## Program

```python
import tkinter as tk
from tkinter import messagebox

def check_age():
    age = int(entry1.get())
    if (age < 18):
        messagebox.showinfo("Result", "You are a minor")
    else:
        if (age < 65):
            messagebox.showinfo("Result", "You are an adult")
        else:
            messagebox.showinfo("Result", "You are a senior")

root = tk.Tk()
root.title("Age check")
root.geometry("300x200")

label1 = tk.Label(root, text="Enter your age:")
label1.pack(pady=10)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
btn = tk.Button(root, text="Check", command=check_age)
btn.pack(pady=10)

root.mainloop()
```

The result for age 30:

![The result for age 30](assets/shot2.png)

## Code walkthrough

- `from tkinter import messagebox` — imports the module with ready-made message windows.
- `int(entry1.get())` — the text from the field becomes a whole number.
- `if (age < 18):` — the first check: is the age less than 18.
- `else:` — “otherwise”, i.e. the age is 18 or more.
- The nested `if (age < 65):` separates adults from seniors; it runs only in the `else` branch.
- `messagebox.showinfo("Result", "...")` — a window with a title, a text and an OK button.
- Indentation (4 spaces per level) shows what belongs to what: what lies inside `else` is nested.

## Why this way

- **A nested condition instead of two separate ones.** The second check “automatically” knows the age is already 18 or more, so we need not write `age >= 18 and age < 65`.
- **Order matters.** We start with the smallest threshold; every next check relies on the earlier ones having failed.
- **One handler function.** All the logic is in `check_age`, and the button only calls it — as in the earlier lessons.

## Common mistakes

- **Forgot `int(...)`.** You get `TypeError: '<' not supported between instances of 'str' and 'int'` — a string cannot be compared with a number.
- **Typed something that is not a number (letters or an empty field).** You get a `ValueError` and the program “crashes”. How to fix it — in lesson 13.
- **Wrong indentation.** If `else` is at a different indentation level than its `if`, you get an `IndentationError` or the condition works not as planned.
- **`=` instead of `==`/`<`.** A single `=` is an assignment, not a comparison; Python reports a syntax error.

## Experiments

- Type the ages 17, 18, 64, 65. What is the result at each border?
- Change the threshold `65` to `60`. For which ages is it “senior” now?
- Replace `age < 18` with `age <= 18`. What changed for age 18?
- Type a word instead of a number. What does the console show?

## Tasks

- **Task 1. Cinema.** Ticket price: under 6 — “Безкоштовно”, under 18 — “50 грн”, otherwise — “100 грн”. Change the message texts.
- **Task 2. Age group in Ukrainian.** Translate all messages and the window title into Ukrainian: “Неповнолітній”, “Дорослий”, “Старший”.
- **Task 3. Can you vote?** A new program: if the age is 18 or more — “Можна голосувати”, otherwise — how many years are left until 18. Hint: put `18 - age` into the message with an f-string.
- **Task 4. Three levels.** Add one more nested condition: from 100 years — “Довгожитель”. Try to decide on your own where to put it.
- **Task 5 (harder). Grade.** Create a “Score → grade” program: a field for a number from 0 to 100 and a button. Result: under 40 — “незадовільно”, under 60 — “задовільно”, under 80 — “добре”, otherwise — “відмінно”. Hint: four levels are three nested `if`s; instead of `else` + `if` you can use `elif`.

## Summary

`if / else` give a program a choice, and a nested condition tells apart more than two options: the inner check runs only inside the branch of the outer one. The age from the field must be converted to a number with `int()`.
