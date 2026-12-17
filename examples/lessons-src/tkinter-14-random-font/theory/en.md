# A random number and font size

Games, draws, password generators — all are about **randomness**. In this lesson we plug the `random` module into a program and build a virtual die whose number is visible from far away.

## What we will build

A window “Кубик” (Dice): a big red question mark “?” and a button “Кинути кубик” (Roll the die). After every press, a random number from 1 to 6 appears in place of the question mark.

![The die before the roll](assets/shot1.png)

**The task:**

- the number must be **random** and only from 1 to 6 (inclusive);
- show the number in a label in a big bold font and give it an expressive colour;
- every press of the button gives a new roll.

## The idea: the random module and the font

Python can do a lot, but not everything is built in from the start: some abilities are collected in **modules** — separate “toolboxes”. To get the tools out of a box, we import it with an `import` line at the top of the program. We have done this already: `import tkinter as tk`. Now we add `import random`.

The function we need most often is `random.randint(a, b)` — a random **integer** from `a` to `b`, with **both ends included**. It is like a real die: `randint(1, 6)` can give 1, 2, 3, 4, 5 or 6, but never 0 or 7.

```python
import random
num = random.randint(1, 6)
```

A related function is `random.choice(list)`: it picks **one random item** from a list, for example `random.choice(["Орел", "Решка"])`.

Next: a `Label` accepts only a **string**, while `randint` returns a number. So we convert the number to text with `str`: `str(5)` gives `"5"`.

Finally, to make the number visible from far away, we enlarge the font. The `font` parameter is a **tuple** of three values: the font name, the size and the style: `font=("Arial", 40, "bold")`. Size 40 means very large letters, and `"bold"` makes them thick.

## Program

```python
import tkinter as tk
import random
def roll_dice():
    num = random.randint(1, 6)
    lbl.config(text=str(num))
root = tk.Tk()
root.title("Кубик")
root.geometry("250x200")
lbl = tk.Label(root, text="?", font=("Arial", 40, "bold"), fg="darkred")
lbl.pack(pady=20)
tk.Button(root, text="Кинути кубик", font=("Arial", 12), command=roll_dice).pack(pady=10)
root.mainloop()
```

After pressing “Кинути кубик”:

![A number has come up](assets/shot2.png)

## Code walkthrough

- `import random` — plugs in the random-number module. Without this line Python does not know what `random` is and raises `NameError`.
- `def roll_dice():` — the function the button will call.
- `num = random.randint(1, 6)` — rolling the die: a number from 1 to 6 goes into the variable `num`.
- `lbl.config(text=str(num))` — number → string → new label text. The other label properties (big font, colour) do not change.
- `lbl = tk.Label(root, text="?", font=("Arial", 40, "bold"), fg="darkred")` — a label with a question mark; the big font and the `fg` colour make the number stand out. The label is in the variable `lbl` so the function can change it.
- `tk.Button(..., font=("Arial", 12), command=roll_dice).pack(pady=10)` — we do not store the button in a variable: we never need to change it. `command=roll_dice` has no parentheses, so the function runs only on a click.

## Why this way

- **`randint` instead of our own formulas.** The ready function already knows how to make random numbers; we only give the limits.
- **One label that changes.** We do not create a new `Label` for each roll but change the same one with `config`.
- **The number is kept apart from the text.** First we get the number `num`, then convert it to a string. While it is still a number, it can be compared or added to another one.

## Common mistakes

- **Forgot `import random`.** The program fails with `NameError: name 'random' is not defined`.
- **`randint(1, 6)` without `random.` in front.** The same `NameError`: the function lives inside the module, so it is called as `random.randint(...)`.
- **Wrote `text="num"` in quotes.** The label always shows the word “num”, not the number: in quotes it is plain text. A variable is written without quotes: `text=str(num)`.
- **Expecting 0 or 7.** The limits of `randint` are inclusive: `randint(1, 6)` never gives 0 or 7, and 6 comes up as often as 1.
- **`command=roll_dice()` with parentheses.** The die is rolled once at start-up and the button does nothing afterwards.

## Experiments

- Change `randint(1, 6)` to `randint(1, 20)`. Does the number still fit in the label at font size 40?
- Change the font size to 20, then to 80. What happens to the window?
- Change `fg="darkred"` to `"blue"` or `"darkgreen"`.
- Instead of a number show “Орел” or “Решка” with `random.choice(["Орел", "Решка"])` (then `str` is not needed: it is already a string).
- Press the button 10 times in a row and count how many times a six came up.

## Tasks

- **Task 1. A 20-sided die.** Make a die that gives numbers from 1 to 20. Change the window title and the button text.
- **Task 2. A coin.** Make “heads or tails”: the label shows “Орел” or “Решка” at random. Hint: `random.choice(["Орел", "Решка"])`.
- **Task 3. A random colour.** On every press change not only the number but also the label colour, chosen at random from three: `"red"`, `"blue"`, `"green"`. Hint: `lbl.config(text=..., fg=random.choice([...]))`.
- **Task 4. Changing the font size.** Create a label and two buttons “А+” and “А−” that increase or decrease the font size on every press (step 2, limits from 8 to 36). Hint: keep the size in a variable `size` outside the functions, write `global size` inside them, and pass `font=("Arial", size)` to `config`. Check the limits with an `if`.
- **Task 5 (harder). Two dice.** Roll two dice at once and show text like “3 + 5 = 8”. If both show the same number, add the word “Дубль!” (Double!) to the text and make the label red, otherwise black. Hint: keep the rolls in two variables `a` and `b` and build the text with `f"{a} + {b} = {a + b}"`.

## Summary

The `random` module is plugged in with `import random`, and `random.randint(a, b)` gives a random integer with both limits included. Before showing a number in a `Label` we convert it to a string with `str`, and the font is set by a tuple `font=("Arial", 40, "bold")`.
