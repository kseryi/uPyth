# The Scale slider: an RGB mixer

A **Scale** slider is an “analogue” way to enter a number: you drag the handle and the value changes smoothly. It is ideal for colour, volume, brightness. In this lesson we build a colour mixer and learn how a computer writes a colour.

## What we will build

A window “RGB Міксер” with three sliders “Red”, “Green”, “Blue” (from 0 to 255) and a label with the colour code. We move the sliders — the window background changes at once, and the label shows a code like `#ff8000`.

![Three sliders at zero](assets/shot1.png)

**The task:**

- three sliders from 0 to 255 — one each for red, green and blue;
- on **every** move of any slider the window colour is updated;
- the label at the bottom shows the colour code in the format `#RRGGBB`.

## The idea: a slider and hexadecimal digits

**The slider.** The main `Scale` parameters: `from_` and `to` — the limits (`from_` has an underscore because `from` is a Python keyword), `orient="horizontal"` — the direction, `label` — a caption. The parameter `command` is called **on every move** and receives the slider’s current value. We do not need it (we read the sliders ourselves), so we write the parameter `val=None`. The current value is `scale.get()`, to set one — `scale.set(number)`.

**A colour as three numbers.** A screen mixes red, green and blue light; each component is a number from 0 (dark) to 255 (maximum). The `#RRGGBB` code is the same three numbers written in the **hexadecimal** system with two digits each. There are sixteen hexadecimal digits: `0123456789abcdef`. We divide a number 0–255 by 16 with no remainder — this is the first digit, and the remainder is the second: so 255 → `ff`, 128 → `80`.

```python
hexdigits = "0123456789abcdef"
red = hexdigits[r // 16] + hexdigits[r % 16]   # 255 → "ff"
```

Here `//` is integer division (255 // 16 = 15), `%` is the remainder (255 % 16 = 15), and `hexdigits[15]` is the sixteenth character of the string: `"f"`. This is what an AI usually generates as `f"#{r:02x}..."`; we spell it out by hand and see how it works.

## Program

```python
import tkinter as tk

hexdigits = "0123456789abcdef"

def update_rgb(val=None):
    r = scale_r.get()
    g = scale_g.get()
    b = scale_b.get()
    red = (hexdigits[(r // 16)] + hexdigits[(r % 16)])
    green = (hexdigits[(g // 16)] + hexdigits[(g % 16)])
    blue = (hexdigits[(b // 16)] + hexdigits[(b % 16)])
    root.config(bg=f"#{red}{green}{blue}")
    lbl.config(text=f"#{red}{green}{blue}")

root = tk.Tk()
root.title("RGB Міксер")
root.geometry("300x260")

scale_r = tk.Scale(root, from_=0, to=255, orient="horizontal", label="Red", command=update_rgb)
scale_r.pack(fill="x", padx=20)
scale_g = tk.Scale(root, from_=0, to=255, orient="horizontal", label="Green", command=update_rgb)
scale_g.pack(fill="x", padx=20)
scale_b = tk.Scale(root, from_=0, to=255, orient="horizontal", label="Blue", command=update_rgb)
scale_b.pack(fill="x", padx=20)
lbl = tk.Label(root, text="#000000", font=("Arial", 12, "bold"))
lbl.pack(pady=10)

root.mainloop()
```

The mixed colour:

![The mixed colour](assets/shot2.png)

## Code walkthrough

- `hexdigits = "0123456789abcdef"` — a string with all hexadecimal digits; the index of a character equals its numeric value.
- `tk.Scale(root, from_=0, to=255, orient="horizontal", …)` — a slider from 0 to 255.
- `command=update_rgb` — moving the slider calls the function at once.
- `def update_rgb(val=None):` — `val` receives the value from the slider, but we do not use it.
- `scale_r.get()` — the slider’s current value.
- `hexdigits[r // 16] + hexdigits[r % 16]` — two hexadecimal digits of the number `r`.
- `f"#{red}{green}{blue}"` — glues the colour code together; `root.config(bg=…)` paints the window.
- `fill="x", padx=20` — the slider stretches to the full width with side margins.

## Why this way

- **One function for three sliders.** The colour depends on all three values at once, so every slider calls the same `update_rgb`, which rereads everything.
- **A string-table instead of a formula.** `hexdigits[r // 16]` is easy to read and check, and it also converts into blocks.
- **Three variables `red`, `green`, `blue`.** The repetition looks alike, but every step is visible; in later lessons we remove repetition with functions.

## Common mistakes

- **The parameter is named `from` instead of `from_`.** You get a `SyntaxError`: `from` is a keyword.
- **The function has no parameter: `def update_rgb():`.** Moving a slider raises a `TypeError`, because `Scale` passes a value.
- **A colour code without `#` or with a different number of digits.** You get `TclError: bad color name`: a correct code has exactly six digits after `#`.
- **The slider is not in the window.** Forgot `pack` — the slider does not appear and the colour does not change.

## Experiments

- Set R = 255, G = 0, B = 0. What are the code and the colour?
- Set all three sliders to 255, then to 128. Which is grey and what is its code?
- Change `to=255` to `to=100`. How does the range change and can you get white?
- In `Scale` replace `orient="horizontal"` with `"vertical"`.

## Tasks

- **Task 1. Text colour.** Let the RGB values change not the window background but the label colour: `lbl.config(fg=…)`.
- **Task 2. A “White” button.** Add a button that sets all sliders to 255: `scale_r.set(255)` and so on.
- **Task 3. A “Random” button.** Add a button that sets the sliders to random numbers: `scale_r.set(random.randint(0, 255))` (do not forget `import random`).
- **Task 4. Brightness.** Add a fourth slider “Яскравість” from 0 to 100 that decreases R, G and B equally: the final value of a component is `r * brightness // 100`.
- **Task 5 (harder). Three numbers beside.** Add three labels that show the decimal values of R, G, B under the sliders, and a separate swatch (a `Frame` with the colour `bg`) of 100×50 that shows the mixed colour while the window background stays grey. Hint: `tk.Frame(root, width=100, height=50)`, change the colour with `swatch.config(bg=…)`.

## Summary

`Scale` lets you enter a number with a smooth move, and `command` calls a function on every change. A colour is three numbers 0–255; in the `#RRGGBB` code they are written as hexadecimal digits, which we get with `//`, `%` and the string `hexdigits`.
