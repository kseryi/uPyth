# Buttons in a loop: choosing a fruit

When there are many buttons, creating each one on its own line is long and boring. In this lesson we create buttons with a **loop** and find out how every button “remembers” what it should report to the program.

## What we will build

A window “Вибір фрукта” (Choose a fruit): four buttons with fruit names (“Яблуко”, “Банан”, “Ківі”, “Груша”) and a label at the bottom. When we press a button, the label shows what was chosen: “Ви обрали: Ківі”.

![A window with four fruit buttons](assets/shot1.png)

**The task:**

- keep the fruits in a **list** and create the buttons with a **`for` loop**;
- all buttons call **the same** function `show_fruit`;
- if we add a fifth fruit to the list, a fifth button must appear by itself, with no other changes to the code.

## The idea: a loop and the button’s “memory”

First, the loop. The list `fruits` holds the names, and `for fruit in fruits:` takes them one by one and creates one button on each step. As many fruits in the list — as many buttons.

Now the main question: how does a button know **which** fruit it belongs to? The `command` parameter takes a function without arguments, but we need to pass a name. For this we use `lambda` — a small unnamed function:

```python
command=lambda f=fruit: show_fruit(f)
```

Here `f=fruit` is the **remembering**: at the moment the button is created, the value of `fruit` is copied into `f` and stays there for good. If we simply wrote `lambda: show_fruit(fruit)`, then by the time of the click the variable `fruit` would already hold the last value of the list (“Груша”), and all four buttons would choose it.

## Program

```python
import tkinter as tk

def show_fruit(name):
    lbl.config(text=f"Ви обрали: {name}")

root = tk.Tk()
root.title("Вибір фрукта")
root.geometry("350x220")

fruits = ["Яблуко", "Банан", "Ківі", "Груша"]
for fruit in fruits:
    tk.Button(root, text=fruit, width=15, command=lambda f=fruit: show_fruit(f)).pack(pady=4)

lbl = tk.Label(root, text="Оберіть фрукт", font=("Arial", 12, "bold"), fg="darkgreen")
lbl.pack(pady=15)

root.mainloop()
```

The result after pressing “Ківі”:

![After pressing “Ківі”](assets/shot2.png)

## Code walkthrough

- `def show_fruit(name):` — one function for all buttons. It receives a name and writes it into the label with `lbl.config(text=...)`.
- `fruits = [...]` — the list of names. The number of buttons equals the length of the list.
- `for fruit in fruits:` — the loop: on each step the variable `fruit` equals the next name.
- `tk.Button(root, text=fruit, width=15, ...)` — a button labelled with this fruit; `width=15` makes all buttons the same width.
- `command=lambda f=fruit: show_fruit(f)` — on a click `show_fruit` is called with the button’s **own** fruit.
- `.pack(pady=4)` — places the button; `pady` is the space above and below.
- `lbl = tk.Label(...)` — the label is created **in a variable** so the function can change it. The function is called after the label exists, so `lbl` is already there.

## Why this way

- **Less repetition.** One line in the loop replaces four similar lines with buttons.
- **Easy to change.** We change only the list, and the button code stays the same.
- **One function instead of four.** All the logic (what to do after a choice) lives in one place.

## Common mistakes

- **Forgot `f=fruit`.** All buttons write “Ви обрали: Груша”. This is the classic lambda-in-a-loop trap.
- **Parentheses after `show_fruit` in `command`.** `command=show_fruit("Ківі")` calls the function immediately while the button is being created, not on click. The call has to be wrapped in `lambda`.
- **The label is created after `root.mainloop()`.** Everything after `mainloop` runs only after the window is closed.
- **The label is created later than the function needs it.** Create `lbl` before `mainloop` so that it exists at the first click.

## Experiments

- Add a fifth fruit `"Манго"` to the list. What changed in the program?
- Change `pady=4` to `pady=15`, then to `0`. How does the window change?
- Remove `f=fruit` from the `lambda` and press every button. Which name appears each time?
- Add `bg="lightyellow"` and `font=("Arial", 12)` to the button.

## Tasks

- **Task 1. Your own list.** Replace the fruits with animals (or objects, cities). Change the window title and the label text to match the topic.
- **Task 2. Buttons in a grid.** Place the buttons in two columns instead of one. Hint: use `grid(row=..., column=...)` instead of `pack`; the row and column can be calculated from the button number: `i // 2` and `i % 2` (the loop then becomes `for i in range(len(fruits))` and the name is `fruits[i]`).
- **Task 3. A choice counter.** Add a second label “Усього виборів: N” that grows by 1 on every press of any button. Hint: keep the counter in a variable `count` outside the function, and write `global count` in `show_fruit`.
- **Task 4. Colour buttons.** Make buttons “Червоний”, “Зелений”, “Синій”, “Жовтий” that change the **window background colour** (`root.config(bg=...)`). Keep the button captions in Ukrainian and the English colour names in a second list.
- **Task 5 (harder). A basket.** Turn the program into a “basket”: every press **adds** a fruit to the label “У кошику: Яблуко, Ківі, ...”, and a separate “Очистити” button empties the basket again. Hint: keep the basket string in a global variable `basket`; the “Очистити” button calls another function.

## Summary

A `for` loop over a list creates as many similar buttons as you need. To make every button pass its own value, the value is “remembered” in `lambda f=fruit: ...`. One shared function handles the presses of all buttons.
