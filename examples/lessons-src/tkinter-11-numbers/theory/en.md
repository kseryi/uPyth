# Numbers in fields: float and a sum

Everything the user types into an `Entry` is **text**. To add numbers instead of gluing words together, we convert the text to a number and catch “not a number” with `try/except`.

## What we will build

A window “Додавання” (Addition): two fields, a button “Додати” and a label “Сума: 0”. We type two numbers and press the button — the label shows the sum in green. If a field contains letters instead of a number, the label turns red and asks for correct numbers.

![The sum of two numbers](assets/shot1.png)

**The task:**

- take the numbers from two `Entry` fields and convert them to fractional numbers (`float`);
- wrong input must not stop the program: a red message appears instead;
- both the result and the error message are shown in the same label `lbl`.

## The idea: text and a number are different things

To a computer, `"12"` and `12` are completely different. The first is a **string**: two characters “1” and “2”, just like the letters of a word. The second is a **number** that can be calculated with. An analogy: the number on a player’s shirt is just a tag, while the number of goals is a quantity. Shirt numbers can only be compared; goals can be added.

That is why the plus behaves differently:

```python
"12" + "30"   # "1230" — the strings were glued together
12 + 30       # 42 — the numbers were added
```

The method `entry1.get()` always returns a string. To get a number, we wrap it in a conversion function:

- `int(text)` — a whole number (`"7"` → `7`);
- `float(text)` — a fractional number with a **dot** (`"7.5"` → `7.5`). A `float` result is always fractional, so `12 + 30` gives `42.0`.

What if the field contains letters? `float("abc")` cannot do the conversion and raises a `ValueError` (“wrong value”). Without protection the program would stop. The `try / except` construct protects it: Python **tries** the code in `try`; if a `ValueError` happens there, it jumps straight to the `except` block and skips the rest of `try`.

```python
try:
    a = float(entry1.get())
except ValueError:
    lbl.config(text="Enter a number!")
```

`try/except` is covered in detail in lesson 13. One more tool: in an f-string a format can be given after a colon. `:.2f` means “a fractional number with two digits after the point”: `f"{x:.2f}"`.

## Program

```python
import tkinter as tk

def add_numbers():
    try:
        a = float(entry1.get())
        b = float(entry2.get())
        lbl.config(text=f"Сума: {a + b}", fg="darkgreen")
    except ValueError:
        lbl.config(text="Введіть коректні числа!", fg="red")

root = tk.Tk()
root.title("Додавання")
root.geometry("300x230")

entry1 = tk.Entry(root, font=("Arial", 12))
entry1.pack(pady=10)
entry2 = tk.Entry(root, font=("Arial", 12))
entry2.pack(pady=10)

tk.Button(root, text="Додати", command=add_numbers).pack(pady=10)

lbl = tk.Label(root, text="Сума: 0", font=("Arial", 14))
lbl.pack(pady=10)

root.mainloop()
```

If the first field contains letters and the second the number 7:

![Letters instead of a number](assets/shot2.png)

## Code walkthrough

- `def add_numbers():` — the button handler. It runs only after a press, so the fields `entry1`, `entry2` and the label `lbl`, created further down, already exist by then.
- `try:` — “try to run everything indented below”.
- `a = float(entry1.get())` — take the text of the first field and convert it to a number; `b` is the same for the second field.
- `lbl.config(text=f"Сума: {a + b}", fg="darkgreen")` — inside `{ }` of an f-string we may write an expression: here `a + b` adds numbers, not strings. We also set the green colour.
- `except ValueError:` — this block runs only if `try` raised a `ValueError` (at least one field is not a number).
- `lbl.config(text="Введіть коректні числа!", fg="red")` — a red message in the same label.
- `tk.Entry(root, font=("Arial", 12))` — an input field with a larger font; `pady=10` is the space above and below.
- `command=add_numbers` — **without parentheses**: we give the button the function itself, not its result.
- `tk.Label(root, text="Сума: 0", ...)` — the label is stored in `lbl` so the function can change it.
- `root.mainloop()` — shows the window and waits for the user.

## Why this way

- **Both conversions in one `try`.** If the first field is wrong, the second one and the output of the sum are never reached.
- **`float`, not `int`.** Then both `7` and `7.5` are accepted; `int("7.5")` would also fail.
- **The colour is set in both branches.** Green on success, red on error — otherwise after the first error the label would stay red even when the next sum is correct.
- **`except ValueError`, not a bare `except`.** We catch only the error we expect; real programming mistakes are not hidden.

## Common mistakes

- **Forgot `float(...)`.** With `entry1.get() + entry2.get()` you get glued strings instead of a sum: `12` and `30` give `1230`.
- **A comma instead of a dot.** `2,5` is not a number for Python, so the red message appears. The fractional part is separated by a dot.
- **An empty field.** `float("")` also raises `ValueError`, so the program says “Введіть коректні числа!”. That is normal.
- **`float(entry1)` without `.get()`.** You pass the field itself, not its text, and get an error of another kind — `except ValueError` will not catch it.
- **Division by zero.** If you add a “÷” operation, `a / 0` raises `ZeroDivisionError`, which is not a `ValueError`. This is covered in lesson 13.

## Experiments

- Enter `12` and `30`, then `2.5` and `4`. Why is the first result `42.0` and not `42`?
- Enter `2,5` and `1`. What does the label show? Replace the comma with a dot.
- Leave one field empty and press “Додати”.
- Replace `{a + b}` with `{a + b:.2f}` and enter `1` and `2`. How did the output change?
- Replace both `float` with `int` and enter `2.5`. What happens now?

## Tasks

- **Task 1. Square of a number.** One field, a button and a label with the result. The square of a number is `num ** 2`. If letters are typed, the label must say “Введіть число”.
- **Task 2. The average.** Two fields and a button. Show `(a + b) / 2` with two digits after the point (`:.2f`).
- **Task 3. Difference and product.** Add two buttons to the lesson program: “Відняти” and “Помножити”. Hint: for each operation write its own function modelled on `add_numbers`, changing only the sign; the label `lbl` is shared.
- **Task 4. Currency converter.** The user enters an amount in hryvnias, and the program shows the equivalent in dollars and euros in one label at the rates 41.5 and 45.0: “USD: 24.10   EUR: 22.22”. Hint: the amount in dollars is hryvnias / 41.5; round with `{usd:.2f}`.
- **Task 5 (harder). Body mass index.** Two fields: weight in kilograms and height in centimetres. The body mass index is the weight divided by the square of the height in **metres**. Show it with one digit after the point (`:.1f`), and a red message on bad input. Hint: first convert centimetres to metres (`m = cm / 100`), then `kg / (m * m)`.

## Summary

Everything `Entry` returns is a string, so before calculating we convert it to a number with `float` or `int`. Code that may raise `ValueError` goes into `try`, and the error message goes into `except`.
