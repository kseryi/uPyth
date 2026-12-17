# One function, many buttons: lambda

Three buttons — three colours. Writing three almost identical functions is wasteful: it is better to have **one** function with a parameter, and each button passes its own colour to it. For that we need a small “wrapper” — `lambda`.

## What we will build

A window “Світлофор” (Traffic light) with three buttons: “Червоний” (Red), “Жовтий” (Yellow), “Зелений” (Green). We press a button and the background of the whole window takes that colour.

![Three traffic-light buttons](assets/shot1.png)

**The task:**

- write **one** function `change_bg(color)` that paints the window in the colour it is given;
- each button calls this function with **its own** colour;
- do not write a separate function for every colour.

## The idea: a function with a parameter and a delayed call

A **parameter** is an “empty slot” in a function that is filled when the function is called. The function `change_bg(color)` can paint the window in any colour: which one depends on what is put into the slot `color`. It is like a universal remote: one “Colour” button, but a different colour every time.

Now the main question: what should we write in `command`? Let us try the most obvious thing:

```python
command=change_bg("red")     # wrong!
```

The parentheses mean a **call**: Python runs `change_bg("red")` at once, while it is creating the button, and the window turns red before any click. The button then receives what the function returned — `None` — and nothing happens on a click.

We need a “ready-made call” that the button will run **later**, at the moment of the click. That is exactly **lambda** — a small function without a name:

```python
command=lambda: change_bg("red")
```

It reads: “when pressed, run `change_bg("red")`”. The `change_bg("red")` inside the `lambda` is not executed until the button is pressed. Compare: `command=change_bg` (no parentheses and no argument) is also a delayed call, but it cannot pass a colour. `lambda` solves exactly this problem: it “packs” the call together with its argument.

So each button has its own `lambda` with its own colour, while `change_bg(color)` is one for all.

A colour can be given by an English name (`"red"`, `"yellow"`, `"green"`, `"white"`, `"lightgray"`…) or by a code like `"#2b2b2b"`. A window background is changed by the `config` method we know from lesson 4: `root.config(bg=color)`.

## Program

```python
import tkinter as tk
def change_bg(color):
    root.config(bg=color)
root = tk.Tk()
root.title("Світлофор")
root.geometry("300x250")
tk.Button(root, text="Червоний", width=12, command=lambda: change_bg("red")).pack(pady=10)
tk.Button(root, text="Жовтий", width=12, command=lambda: change_bg("yellow")).pack(pady=10)
tk.Button(root, text="Зелений", width=12, command=lambda: change_bg("green")).pack(pady=10)
root.mainloop()
```

The traffic-light buttons — the result after pressing “Жовтий”:

![After pressing “Жовтий”](assets/shot2.png)

## Code walkthrough

- `def change_bg(color):` — one function; the colour arrives as a parameter.
- `root.config(bg=color)` — changes the window background to the colour passed in. The variable `root` is the window itself, so it can be changed through `config` too.
- `command=lambda: change_bg("red")` — a delayed call with the needed argument. The yellow button has `"yellow"` in it, the green one `"green"`.
- `width=12` — the same width for all three buttons (in characters).
- `tk.Button(...).pack(pady=10)` — the button is created and placed in one line. No variable is needed, because we never change the button later.

## Why this way

- **One function instead of three.** If we also needed purple, we would add just one line with a button and leave the function alone.
- **`lambda` is needed to delay the call.** Without it the function would run while the button is being created, not when it is pressed.
- **The colour is data, the action is shared.** What differs (the colour) is passed as a parameter; what is the same (changing the background) is written once.

## Common mistakes

- **`command=change_bg("red")` instead of a `lambda`.** The window turns red right after start-up and then the buttons do nothing: `command` received `None`.
- **Forgot the parameter in `def`: `def change_bg():`.** On a click you get a `TypeError`: the function expects no argument, but one was passed.
- **A typo in a colour name: `"grean"`.** You get `TclError: unknown color name "grean"`. Colour names must be written exactly.
- **`root.config(bg=color)` written without an indent under `def`.** Then it is not part of the function, and the window is painted at start-up instead of on a click.

## Experiments

- In the third button change `"green"` to `"#00cc66"`. What changed?
- Add a fourth button “Білий” (White) with the colour `"white"`. How many lines did you have to add?
- Remove `lambda:` from one button (leave `command=change_bg("red")`). What happens at start-up?
- Replace `root.config(bg=color)` with `print(color)`. What is printed to the console on clicks?

## Tasks

- **Task 1. Three more colours.** Add three more buttons with colours of your choice (`"orange"`, `"pink"`, `"purple"`…). You do not need to change the `change_bg` function.
- **Task 2. Reset.** Add a button “Скинути” (Reset) that restores a light grey background (`"lightgray"`). Hint: one more line with a button and a `lambda`.
- **Task 3. The colour name.** Add a label under the buttons that shows which colour is chosen, for example “Colour: red”. Hint: create the label in a variable `lbl`, and add a second line `lbl.config(text=...)` to `change_bg`.
- **Task 4. Two values.** Make the label show the colour name in **Ukrainian**: “Колір: жовтий”. Hint: the function takes two parameters — `set_color(color, name)`, and the `lambda` passes both: `lambda: set_color("yellow", "жовтий")`.
- **Task 5 (harder). Day and night.** Build a window with a label and two buttons “День” (Day) and “Ніч” (Night) standing at the sides. “День” makes the window background white and the label text black; “Ніч” makes the background dark grey (`"#2b2b2b"`) and the text white. Hint: a function `set_mode(bg, fg)` with two parameters; in `pack` use `side="left"` and `side="right"`; for the label change both `bg` and `fg`.

## Summary

`lambda` is a delayed call: the function runs not when the button is created but when it is pressed. Thanks to this, one function with a parameter serves many buttons, and each button passes its own value to it.
