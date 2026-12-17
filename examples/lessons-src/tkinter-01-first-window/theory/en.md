# The first window

So far our programs ran in the console. The **tkinter** library lets you build real **windows** with buttons and text fields. It is a standard part of Python, so there is nothing to install.

## What we will build

We will create an empty window of 300 by 200 pixels with its own title. The **▶ Run** button opens the window right in the “Execution” panel — it works like a real one: you can move and close it, and in the next lessons press buttons and type into fields.

![An empty window with a title](assets/shot1.png)

**The task:**

- import the `tkinter` module under the short name `tk`;
- create the main window and give it a title and a size;
- start the main loop so that the window does not vanish.

## The idea: a window as an object

A console program runs line by line and ends. A window lives differently: it must **appear** and then **wait** for the user. That is why every tkinter program has three steps: **import** the module, **create** the main window, **run** its main loop.

**Importing.** The tkinter module is a “toolbox”. So that we do not type the long `tkinter.` before every tool, we give it a short name when importing:

```python
import tkinter as tk
```

From now on everything from tkinter is written as `tk.Something`.

**Creating the window.** `tk.Tk()` means “make a new main window”. A window is an **object**: something like a remote control with settings buttons. To use the remote later, we put it into a variable (usually called `root`, because all other elements “grow” from it). We change settings with **methods** — commands written after a dot: `root.title(...)`, `root.geometry(...)`.

**The main loop.** `root.mainloop()` is an endless wait: the window watches whether the user clicks, presses a key or drags an edge. While the loop runs, the program is “alive”; when the window is closed the loop ends and the program continues to its end. Without `mainloop()` the window flashes and vanishes at once, because the program simply finishes.

**Size and colour.** The size is a string `"width x height"` in pixels. The background colour is changed by `config`, and `resizable` allows or forbids dragging the window edges: the first argument is for width, the second for height.

```python
root.config(bg="#f0f0f0")
root.resizable(False, False)
```

A colour is given by name (`"white"`, `"lightgray"`) or by a `#RRGGBB` code — three pairs of hexadecimal digits for red, green and blue. For example `#ff0000` is the maximum of red and none of green and blue, that is pure red.

## Program

```python
import tkinter as tk

root = tk.Tk()
root.title("My first window")
root.geometry("300x200")

root.mainloop()
```

## Code walkthrough

- `import tkinter as tk` — imports the module under the short name `tk`.
- `root = tk.Tk()` — creates the main window and stores it in `root`.
- `root.title("…")` — the text in the title bar. The string may be in any language.
- `root.geometry("300x200")` — window size: width × height in pixels. The letter between the numbers is a plain Latin `x`, with no spaces.
- `root.mainloop()` — starts the loop that waits for the user. Everything written **after** it runs only when the window is closed.

## Why this way

- **Three steps in this order.** The window (`Tk()`) must exist first, only then can it be configured, and the loop is started last, when everything is ready.
- **The variable `root`.** The window is one object we refer to many times (title, size, colour). The variable gives it a name.
- **The short `tk`.** This is the common abbreviation: in programs you see in textbooks or get from AI it is almost always `import tkinter as tk`.

## Common mistakes

- **Forgot `root.mainloop()`.** The window appears for a moment and disappears, and the program ends.
- **Wrote `tk.tk()` or `Tk` without `tk.`.** An `AttributeError` or `NameError` appears: in tkinter the class is called `Tk` with a capital letter, and it needs the `tk.` before it.
- **Wrote the size with spaces: `"300 x 200"`.** The window does not open, and the console shows `TclError: bad geometry specifier`.
- **Forgot the parentheses: `tk.Tk` instead of `tk.Tk()`.** No window is created, and the next lines fail, because `root` is not a window but just the name of a class.

## Experiments

- Change `title` to your own name and see where it appears.
- Set the size to `500x400` and compare with the original.
- Try `geometry("150x300")`. What happened to the title in such a narrow window?
- Before `mainloop()` add the line `root.config(bg="lightgray")`, then replace the colour with `#ff0000`.
- Close the window and add `print("Window closed")` after `mainloop()`. When exactly does it run?

## Tasks

- **Task 1. Your name.** Change the window title to your own name.
- **Task 2. A big window.** Set the size to `500x400` and compare it with the original window.
- **Task 3. A narrow window.** Try `geometry("150x300")` and explain what disappeared from the title.
- **Task 4. A start window.** Create a window of 450x350 pixels titled “Мій проєкт” with a light grey background (`#f0f0f0`) that cannot be resized.
- **Task 5 (harder). Night mode.** Make a 400x300 window titled “Нічний режим” with an almost black background `#1e1e1e`, which can be resized **only in height**, not in width. Then find the `#RRGGBB` codes for pure green and pure blue and check them. Hint: in `resizable`, `True` allows resizing and `False` forbids it.

## Summary

A tkinter program imports the module, creates the main window `Tk()`, configures it (`title`, `geometry`, `config`, `resizable`) and starts `mainloop()`, which keeps the window open and waits for the user.
