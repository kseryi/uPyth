# Hide and show: pack_forget

A widget does not have to be destroyed to vanish: it can be **hidden** and later put back. This lesson also introduces **Frame** — a “box” for a group of widgets.

## What we will build

A window with two buttons “Сховати” (Hide) and “Показати” (Show) and a label “Секретне повідомлення!” (A secret message!). The first button removes the label from the window, the second brings it back.

![A label with the “Сховати” and “Показати” buttons](assets/shot1.png)

**The task:**

- hide the label without destroying it;
- bring the label back to the same place below the buttons;
- the buttons must stand side by side, in one row.

## The idea: hiding, restoring and grouping

**Hide and restore.** When we call `pack(...)`, the widget gets into the window. The `pack_forget()` method (“forget the placement”) removes it from the window, but the object itself stays in memory, like a book taken off a shelf but not thrown away. A new `pack(...)` puts it back. The placement options (`pady`, `side`…) must be given again, because the window has “forgotten” the old ones.

```python
lbl.pack_forget()   # hide
lbl.pack(pady=20)   # show
```

This is not the same as `destroy()`: a destroyed widget cannot be brought back, while a hidden one can be shown as many times as you like.

**Frame — a box for a group.** A Frame is an invisible rectangle that can hold other widgets. To put a widget inside, we create it not from `root` but from the frame: `tk.Button(btn_frame, ...)`. The frame itself is placed in the window like any widget. Why is it needed? The `pack` manager stacks widgets in a column, but we want two buttons **in a row**. So we put the buttons into a separate box, give them `side="left"` (press to the left edge, so the next one stands to the right of the previous), and place the box in the window with one `pack`.

## Program

```python
import tkinter as tk
def hide_text():
    lbl.pack_forget()
def show_text():
    lbl.pack(pady=20)
root = tk.Tk()
root.title("Сховати / Показати")
root.geometry("300x200")
btn_frame = tk.Frame(root)
btn_frame.pack(pady=10)
tk.Button(btn_frame, text="Сховати", command=hide_text).pack(side="left", padx=5)
tk.Button(btn_frame, text="Показати", command=show_text).pack(side="left", padx=5)
lbl = tk.Label(root, text="Секретне повідомлення!", font=("Arial", 14), fg="purple")
lbl.pack(pady=20)
root.mainloop()
```

After pressing “Сховати” the label disappears:

![The label is hidden](assets/shot2.png)

## Code walkthrough

- `def hide_text():` and `def show_text():` — two functions: one hides the label, the other shows it.
- `btn_frame = tk.Frame(root)` — we create a box for the buttons; `btn_frame.pack(pady=10)` places it in the window.
- `tk.Button(btn_frame, ...)` — the first argument is not `root` but `btn_frame`: the button will lie inside the box.
- `side="left"` — buttons in one frame line up in a row; `padx=5` adds a gap between them.
- `lbl.pack_forget()` — the label disappears, the space is free.
- `lbl.pack(pady=20)` — the label returns. Since it was placed last, it comes back below the buttons.
- The label `lbl` is kept in a variable because both functions must be able to “reach” it.

## Why this way

- **We hide instead of destroying.** The label can be restored without being created again, with the same text and colour.
- **A frame for the buttons.** Without it the buttons would stand one under another. A frame lets us have a “row” inside a “column”.
- **Two separate `pack` calls.** The first (while building the window) places the widgets for the first time, the second (in a function) brings the hidden one back.

## Common mistakes

- **Forgot the options when restoring: `lbl.pack()`.** The label appears, but without the `pady=20` gap: the window does not remember the old options.
- **Wrote `lbl.pack_forget` without parentheses.** Nothing happens: the function is not called, only its name is mentioned.
- **Created the buttons from `root` instead of `btn_frame`.** They stand in a column, not a row, or appear in the wrong place.
- **Called `show_text()` before `lbl = ...`.** You get `NameError: name 'lbl' is not defined`: the label does not exist yet.

## Experiments

- When restoring, change `pady=20` to `pady=60`. How did the label's position change?
- In the buttons replace `side="left"` with `side="right"`. In what order do the buttons stand now?
- Comment out (put `#` at the start of) the line `lbl.pack(pady=20)` after the label is created. What do you see at start-up? Does the “Показати” button bring the label?
- Press “Показати” twice in a row while the label is already visible. Does a second label appear?

## Tasks

- **Task 1. Two labels.** Add a second label and make the buttons hide and show **both** labels at once. Hint: each function needs a call for each label.
- **Task 2. A runaway button.** Create a button “Зникни” (Vanish) that hides **itself** when pressed. Hint: the button must be in a variable (`btn = tk.Button(...)`, with `btn.pack(...)` on a separate line), and the handler calls `btn.pack_forget()`.
- **Task 3. Your own spacing.** Make the label come back with another colour and a bigger gap: in `show_text` add `lbl.config(fg="red")` and change `pady`. Compare the window before and after.
- **Task 4. One button.** Make a single “Показати/Сховати” button that works as a switch: if the label is visible it hides it, otherwise it shows it. Hint: `lbl.winfo_ismapped()` returns `True` when the label is visible now; check it in an `if`/`else`.
- **Task 5 (harder). Three panels.** Create three buttons “Про нас” (About), “Контакти” (Contacts), “Ціни” (Prices). Under them only one panel with the matching label must be shown, and the others hidden. Hint: make three `Frame`s with a label inside and collect them in a list `panels`; the function `show_panel(panel)` first hides all the panels in a loop (`pack_forget`), then shows the needed one; create the buttons in a loop and pass the panel through `lambda p=panel: show_panel(p)` (this way each button remembers its own panel).

## Summary

`pack_forget()` hides a widget without destroying it, and a new `pack(...)` brings it back (with new placement options). A `Frame` is a box that lets us group widgets and, for example, put them in one row.
