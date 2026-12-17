# Label and pack

An empty window is boring. The simplest element is a **Label**, a piece of text. Here we learn how to create, place and style an element.

## What we will build

A 300 by 200 pixel window with two labels one under another: “Hello, tkinter!” and “This is a label”, with different spacing between them.

![A window with two labels](assets/shot1.png)

**The task:**

- create two labels with the `tk.Label` class in the window `root`;
- place each with `pack` and its own vertical padding `pady`;
- keep each label in its own variable.

## The idea: an element and its placement

The window is an empty room, and the elements (**widgets**) are furniture. For furniture to appear, it must be **made** and **put in place**. So an element is made in two steps: first **create** it, then **place** it in the window with `pack`.

```python
label1 = tk.Label(root, text="Hello")
label1.pack(pady=10)
```

**Creating.** In `tk.Label(root, text="Hello")` the first argument `root` says **which window** the label belongs to (the parent), then come named parameters: `text=...` is what is written. We store the result in a variable to refer to the label later.

**Placing.** Without `pack` the label exists but is **not visible** — like furniture left in a warehouse. `pack` puts the element into the window: each next element goes **top to bottom** under the previous one, in the order of the `pack` calls. The `pady` parameter adds **vertical padding** in pixels (*pad* is “padding”, *y* is the up-down axis) above and below the element; `padx` does the same horizontally.

**Styling.** A label's look is set by named parameters: `font` — the font (name, size, style), `fg` — text colour (*foreground*), `bg` — the label's own background (*background*), `padx` and `pady` in `Label` — **inner** padding.

```python
lbl = tk.Label(root, text="Hello", font=("Verdana", 18, "bold"),
               fg="darkblue", bg="lightyellow", padx=10, pady=10)
lbl.pack(pady=40)
```

The font is a **tuple** in round brackets: name, size, style. The style is `"bold"`, `"italic"` or `"bold italic"`; it can be omitted. Note that `pady` in `pack` is the space **around** the label (like the margin around a picture), while `pady` in `Label` is the space **inside** it (like the mat inside a frame).

## Program

```python
import tkinter as tk

root = tk.Tk()
root.title("Labels")
root.geometry("300x200")

label1 = tk.Label(root, text="Hello, tkinter!")
label1.pack(pady=10)

label2 = tk.Label(root, text="This is a label")
label2.pack(pady=20)

root.mainloop()
```

## Code walkthrough

- `tk.Label(root, text="…")` — creates a label in the window `root` with the given text.
- `label1 = …` — we store the result in a variable. The names `label1` and `label2` differ so we can tell the elements apart: if both were named the same, the second would overwrite the first.
- `label1.pack(pady=10)` — puts the label in the window; elements go **top to bottom** in the order of the `pack` calls.
- `pady=10` and `pady=20` — padding above and below: a bigger number means more space. The gap between the two labels is the bottom padding of the first plus the top padding of the second.
- `root.mainloop()` — as in lesson 1: runs the window.

## Why this way

- **Creating and placing are separate.** We can configure an element first and put it in the window whenever we want (in lesson 6 we will even hide it and bring it back).
- **A variable for every element.** If an element has to be changed later, we refer to it by name.
- **`pack` order = screen order.** This is the simplest layout rule: want a different order — swap the lines.

## Common mistakes

- **Forgot `.pack()`.** The label exists but is not in the window — the window looks empty.
- **Forgot `root` as the first argument: `tk.Label(text="Hello")`.** The label ends up “nowhere” or an error appears — the element does not know which window it belongs to.
- **Wrote `label1 = tk.Label(...).pack()`.** Then `label1` receives `None` (the result of `pack`), and any later use of `label1` fails. Creating and `pack` are separate lines when we need the label in a variable.
- **A font without brackets: `font="Verdana", 18`.** Python reports a syntax error: the `font` parameter must receive one tuple `("Verdana", 18)`.

## Experiments

- Change the `pady` of the second label to 40. How did the labels move apart?
- Swap the two `pack` blocks and check the result.
- Add a third label with the name of a city.
- Add `font=("Verdana", 18, "bold")`, `fg="darkblue"` and `bg="lightyellow"` to the first label.
- Replace `pady=10` with `padx=50` in `pack`. What changed?

## Tasks

- **Task 1. Three labels.** Add a third label with the name of your city.
- **Task 2. Padding.** Change `pady` to 40 and watch the labels move apart.
- **Task 3. Order.** Swap the two `pack` blocks and check the result.
- **Task 4. Text styling.** Add the heading “Вітаю у програмі!” to the window: Verdana 18 bold, dark blue text and a light yellow background for the label itself.
- **Task 5 (harder). A business card.** Make a 320x260 window with a light yellow background (`root.config(bg=...)`) and four labels: the name in large bold white text on a dark blue strip, the class, the city in italics and a motto in green. Hint: to make a label a wide strip, set `width=20` and `bg="darkblue"`; give the other labels the same background as the window.

## Summary

`tk.Label(root, text=...)` creates a label, `pack` puts it into the window top to bottom, and the parameters `font`, `fg`, `bg`, `padx`, `pady` control the look and the spacing.
