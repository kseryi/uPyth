# A calculator and try/except

The user can type anything, even letters. Then `int()` raises a **ValueError** and the program “crashes”. The **try/except** construct lets us catch the error and show a friendly message.

## What we will build

A window “Calculator” with two fields for numbers and an “Add” button. If two whole numbers are typed, a window shows “12 + 30 = 42”. If a field contains letters, a window with the error “Enter whole numbers” appears, and the program keeps working.

![A calculator with two fields](assets/shot1.png)

**The task:**

- read two numbers from two fields and add them;
- show the sum in a message window;
- do not “crash” on wrong input — explain what is wrong.

## The idea: catching errors

When Python cannot do an action (for example `int("abc")`), it “raises” an error and the program stops. But we can **foresee** such a failure. The code that can fail goes into a `try` block (“try it”). If all is well, the whole `try` runs and `except` is skipped. If an error of the given type occurs, execution jumps straight to `except`:

```python
try:
    a = int(entry1.get())
except ValueError:
    print("Це не число")
```

The error type is written after `except`. `ValueError` means “the value does not fit”: exactly what `int()` gives when the text does not look like a number. This `except` leaves other errors alone. Think of it as warning a guard that someone may try to come in “with letters instead of a number”; for that case the guard has an instruction.

One more new detail is `.format()`: in the string `"{} + {} = {}"` each `{}` is a place for a value, and `.format(a, b, total)` puts them in one after another.

## Program

```python
import tkinter as tk
from tkinter import messagebox

root = tk.Tk()
root.title("Calculator")
root.geometry("300x250")

label1 = tk.Label(root, text="First number:")
label1.pack(pady=5)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
label2 = tk.Label(root, text="Second number:")
label2.pack(pady=5)
entry2 = tk.Entry(root)
entry2.pack(pady=5)

def add_numbers():
    try:
        a = int(entry1.get())
        b = int(entry2.get())
        total = (a + b)
        messagebox.showinfo("Result", "{} + {} = {}".format(a, b, total))
    except ValueError:
        messagebox.showinfo("Error", "Enter whole numbers")

btn = tk.Button(root, text="Add", command=add_numbers)
btn.pack(pady=10)

root.mainloop()
```

The sum of 12 and 30:

![The sum of 12 and 30](assets/shot2.png)

If letters are typed:

![The error message](assets/shot3.png)

## Code walkthrough

- `try:` — “try to run” everything indented below.
- `a = int(entry1.get())` and `b = int(entry2.get())` — two numbers from two fields. If at least one is not a number, execution moves to `except`.
- `total = (a + b)` — the sum. The parentheses are extra for Python, but this is how uPyth writes arithmetic in blocks.
- `"{} + {} = {}".format(a, b, total)` — three values go into three pairs of curly braces.
- `except ValueError:` — works if at least one field is not a whole number.
- The function `add_numbers` is defined after the fields are created: it uses `entry1` and `entry2`, so they must exist before the first click.

## Why this way

- **We check “after the fact”.** Instead of inventing a check whether the text looks like a number, we simply try the action and handle the failure.
- **The error does not stop the program.** The window stays and the user can fix the input.
- **A specific error type.** `except ValueError` catches only the expected situation. Other errors (for example in our own program) are not “hidden” and remain visible.

## Common mistakes

- **Forgot `try`.** Typing letters raises `ValueError`, the console shows red error text, and the window stops reacting to the button.
- **`except` without indentation or without a colon.** You get a `SyntaxError` or an `IndentationError`.
- **Too much inside `try`.** The more code in `try`, the harder it is to see where the error happened. Keep only the action that can fail and what depends on it.
- **A decimal number `2.5` is typed.** `int("2.5")` also gives `ValueError`: a string with a dot is not a whole number. The program shows the error message.

## Experiments

- Type `5` and `abc`. Which window appears?
- Leave one field empty. Is that also a `ValueError`?
- Replace `ValueError` with `TypeError`. What happens now when you type letters?
- Replace `int` with `float`. Is `2.5` accepted now? How did the result change?

## Tasks

- **Task 1. Difference.** Add a button “Відняти” with a function `subtract_numbers` that works the same way but shows the difference.
- **Task 2. A friendly message.** Change the error text to Ukrainian: “Введіть цілі числа”.
- **Task 3. Decimal numbers.** Replace `int` with `float` and check that `2.5 + 1.5` works now.
- **Task 4. Division.** Add a button “Поділити”. Dividing by zero raises `ZeroDivisionError` — add a second block `except ZeroDivisionError:` with the message “Ділити на нуль не можна”.
- **Task 5 (harder). Which field is wrong.** Make the error message name the wrong field: “Перше поле не число” or “Друге поле не число”. Hint: use two nested `try`/`except`: one around `a = int(...)`, another around `b = int(...)`; if the first part fails, report it and leave the function with `return`.

## Summary

`try` attempts the risky code, and `except ValueError` catches a typical input error and lets the program go on. The string method `.format()` puts values into `{}`.
