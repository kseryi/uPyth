# A calculator that does not “crash”: ZeroDivisionError and SyntaxError

Try `5/0` or `5++` in the calculator. Without protection the program “crashes” with an error in the console, and the buttons stop working properly — for the user this is a disaster. In this lesson we teach the calculator to answer a wrong expression **politely**.

## What we will build

A “Безпечний калькулятор” (Safe calculator) — the same calculator as in lesson 25, but for `5/0` the field shows “Помилка: ділення на 0”, and for any other broken expression (for example `5++`) just “Помилка”. After an error the next button press clears the message and lets you go on.

![Division by zero — “Помилка”](assets/shot1.png)

**The task:**

- division by zero shows a separate message “Помилка: ділення на 0”;
- any other error in the expression shows “Помилка”;
- after an error message the next digit is not appended to the text “Помилка…” but erases it.

## The idea: exceptions and nested `try`

An error in Python is an **exception** with a name: division by zero is `ZeroDivisionError`, an unparsable expression is `SyntaxError`, an unknown name is `NameError`. A `try` block tries to run code, and `except` catches the named exceptions and runs a fallback plan (see lesson 13).

`try` blocks can be **nested**. The inner one catches a specific error (division by zero), and the outer `except Exception` any other (“Exception” is the general name for almost all errors). If the inner `except` fits, it runs and the outer one is skipped:

```python
try:
    try:
        result = eval(entry.get())
        …
    except ZeroDivisionError:
        entry.insert(0, "Помилка: ділення на 0")
except Exception:
    entry.insert(0, "Помилка")
```

The second new tool is the string method `startswith("Помилка")`: it returns `True` if the text **begins** with this word. Thanks to it `add_symbol` understands that the field holds an error message, and clears the field before inserting a digit.

Now after a failed expression the program keeps working, and the field shows an error message.

## Program

```python
import tkinter as tk

def add_symbol(sym):
    if entry.get().startswith("Помилка"):
        entry.delete(0, tk.END)
    entry.insert(tk.END, str(sym))

def clear():
    entry.delete(0, tk.END)

def calculate():
    try:
        try:
            result = eval(entry.get())
            entry.delete(0, tk.END)
            entry.insert(0, str(result))
        except ZeroDivisionError:
            entry.delete(0, tk.END)
            entry.insert(0, "Помилка: ділення на 0")
    except Exception:
        entry.delete(0, tk.END)
        entry.insert(0, "Помилка")

def make_key(text, r, c):
    if (text == "="):
        cmd = calculate
    elif (text == "C"):
        cmd = clear
    else:
        cmd = lambda: add_symbol(text)
    tk.Button(root, text=text, width=5, height=2, font=("Arial", 14), command=cmd).grid(row=r, column=c, padx=3, pady=3)

root = tk.Tk()
root.title("Безпечний калькулятор")

entry = tk.Entry(root, font=("Arial", 18), justify="right")
entry.grid(row=0, column=0, columnspan=4, sticky="we", padx=5, pady=10)

keys = ["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "C", "0", "=", "+"]
for i in range(len(keys)):
    make_key(keys[i], i // 4 + 1, i % 4)

root.mainloop()
```

## Code walkthrough

- `try:` (outer) — insurance against **any** surprise during the calculation.
- `try:` (inner) — the code that can fail: evaluating `eval(entry.get())`.
- The inner `except ZeroDivisionError:` — an “expected” error: division by 0.
- The outer `except Exception:` — any other error (for example `5++`, an empty field).
- `entry.delete(0, tk.END)` + `entry.insert(0, "…")` — erases the field and writes the message.
- `startswith("Помилка")` — if the field holds a message, the next press erases it first.
- `make_key` and `keys` — the same as in lesson 25.

## Why this way

- **A specific error first, then a general one.** For division by zero we can give the exact reason, for the rest only the general “Помилка”.
- **An error becomes data, not a crash.** The message is simply written into the field, so the program keeps working and the user sees what happened.
- **Clearing on the next press.** Otherwise a digit would be appended to “Помилка…” and the calculator would become “dirty”.

## Common mistakes

- **`except Exception` stands before `except ZeroDivisionError` in the same `try`.** The first `except` “eats” all errors and the division-by-zero message is never shown. Put specific exceptions before general ones.
- **A bare `except:` with no type.** It catches everything, including what should not be caught (for example a program interruption). It is better to always name the type.
- **Forgot to clear the field in `except`.** The message is appended to the expression: “5/0Помилка”.
- **`startswith` with a different case.** `startswith("помилка")` will not find “Помилка”: case matters.

## Experiments

- Type `5/0`, then press a digit. What happened to the message?
- Type `5++` and `=`. What is the message?
- Press `=` on an empty field. Does the calculator survive?
- Swap the inner and outer `except` (put `Exception` in the inner block). What does `5/0` show now?

## Tasks

- **Task 1. Your own message.** Replace the error texts with your own: “Ділити на нуль не можна” and “Неправильний вираз”.
- **Task 2. An empty field.** If the field is empty, do nothing (a new condition `if entry.get() != "":`) — or show “Введіть вираз”.
- **Task 3. A separate exception.** Add one more inner `except SyntaxError:` with the message “Помилка у виразі”. Test it with `5++`.
- **Task 4. A red message.** Make the error text red: in `except` call `entry.config(fg="red")`, and in `add_symbol` after clearing return `entry.config(fg="black")`.
- **Task 5 (harder). An error counter.** Add a `Label` “Помилок: 0” under the field that grows with each error. Hint: a variable `errors = 0` outside the functions, the word `global errors` in `calculate`, and in every `except` — `errors = errors + 1` and `lbl.config(text="Помилок: " + str(errors))`.

## Summary

`try/except` makes a calculator robust: an error turns into a message instead of a crash. Nested `try` blocks let us handle a specific error first and the rest with a general `except Exception`. The `startswith` method helps to tell that the field holds error text now.
