# Loops in a handler: for and while

A button handler can do not just one action but **repeat** it many times. In this lesson one button prints a **multiplication table** (a `for` loop), and the other a **countdown** (a `while` loop) for the number from the field.

## What we will build

A window “Loops” with a field for a number and two buttons: “Multiplication table” and “Countdown”. Both buttons take the number from the field and print the result to the **console** (the program’s output area below the window).

![A window with a field and two buttons](assets/shot1.png)

**The task:**

- the “Multiplication table” button prints the multiplication table of the entered number by 1…10;
- the “Countdown” button counts from the entered number down to 1 and finally prints “Go!”;
- each button has its own handler function.

## The idea: two kinds of loops

A **`for` loop** repeats its body a given number of times. The expression `range(1, 11)` gives the numbers from 1 **to 10** (the end 11 is not included), and the variable `i` becomes each of them in turn:

```python
for i in range(1, 11):
    print(n, "x", i, "=", n * i)
```

A **`while` loop** repeats its body as long as the condition is true. We do not know in advance how many times, so inside the loop must bring the end closer by itself — here decreasing `n`. If it does not, the condition is always true and the loop **never ends**:

```python
n = 3
while (n > 0):
    print(n)
    n = (n - 1)
print("Go!")      # runs after the loop
```

When to choose: `for` — when we know how many repeats (10 table rows); `while` — when we repeat “until something changes” (a countdown to zero).

## Program

```python
import tkinter as tk

def print_table():
    n = int(entry1.get())
    for i in range(1, 11):
        print("{} x {} = {}".format(n, i, (n * i)))

def count_down():
    n = int(entry1.get())
    while (n > 0):
        print(n)
        n = (n - 1)
    print("Go!")

root = tk.Tk()
root.title("Loops")
root.geometry("300x250")

label1 = tk.Label(root, text="Enter a number:")
label1.pack(pady=10)
entry1 = tk.Entry(root)
entry1.pack(pady=5)
btn1 = tk.Button(root, text="Multiplication table", command=print_table)
btn1.pack(pady=10)
btn2 = tk.Button(root, text="Countdown", command=count_down)
btn2.pack(pady=5)

root.mainloop()
```

For the number 3 the “Multiplication table” button prints to the console:

![The multiplication table of 3](assets/console1_en.svg)

The “Countdown” button for the number 3:

![The countdown from 3](assets/console2_en.svg)

## Code walkthrough

- `n = int(entry1.get())` — we convert the number from the field from text to an integer.
- `for i in range(1, 11):` — ten repeats, `i` changes from 1 to 10.
- `"{} x {} = {}".format(n, i, (n * i))` — puts three values into the string: the number, the multiplier and the product.
- `while (n > 0):` — we repeat while `n` is greater than zero.
- `n = (n - 1)` — decreases the counter by 1; without this line the loop would be endless.
- `print("Go!")` — has no indentation relative to `while`, so it runs once after the loop.
- Two buttons — two functions: each has its own handler.

## Why this way

- **The number is read inside the function.** The user may change the field after the window starts; we need the value “at the moment of the click”.
- **`for` for the table, `while` for the countdown.** The number of table rows is known in advance (10), and the countdown lasts “until we reach zero”.
- **Output to the console.** For many lines `print` is simpler than a label, which holds little text.

## Common mistakes

- **Forgot `n = (n - 1)` in `while`.** The loop is endless: the window stops responding and the program has to be stopped.
- **`range(1, 10)` instead of `range(1, 11)`.** The table ends at 9: the end number in `range` is not included.
- **`print("Go!")` indented inside `while`.** “Go!” is printed after every number instead of once at the end.
- **Letters or nothing in the field.** `int()` gives `ValueError`; you can protect against it with `try/except` (lesson 13).

## Experiments

- Type 7 and run both buttons. Do the results match your expectations?
- Change `range(1, 11)` to `range(1, 21)`. What changed?
- Type 0 or a negative number in “Countdown”. What is printed? Why?
- Replace `n = (n - 1)` with `n = (n - 2)`. How does the countdown change?

## Tasks

- **Task 1. Squares.** Add a button “Squares” that prints the numbers from 1 to n and their squares.
- **Task 2. Even numbers.** Print only the even numbers from 1 to n. Hint: `if (i % 2) == 0:` inside `for`.
- **Task 3. Sum.** Compute the sum of the numbers from 1 to n and print it to the console. Hint: a variable `total = 0` before the loop and `total = (total + i)` inside.
- **Task 4. The result in the window.** Instead of the console show the sum in a label: create `lbl` and update it with `lbl.config(text=...)`.
- **Task 5 (harder). Factorial.** Add a button “Factorial” that computes n! (the product of the numbers from 1 to n) and shows the result in a label. Hint: start with `result = 1` and multiply: `result = (result * i)`. For n = 5 you should get 120.

## Summary

`for` repeats an action a given number of times, and `while` — as long as the condition is true, so something that is checked must change inside it. Any loops can be run inside a button handler.
