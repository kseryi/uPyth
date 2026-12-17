# A button and its handler

A **Button** runs code when it is pressed. That code is a separate function called a **handler**.

## What we will build

A window with the label “Press the button” and a button “Click me”. After every press two lines appear in the console.

![A window with a label and a button](assets/shot1.png)

**The task:**

- create a button with the `tk.Button` class and place it in the window;
- write a handler function that prints two lines to the console;
- link the button to the handler with the `command` parameter.

## The idea: an event and a handler

So far our programs ran “top to bottom” and finished. A window program is different: after `mainloop()` it **waits for events** — a button press, a click, a key. We cannot predict when an event happens, so the code that must run in response is written **in advance** in a function, and we tell the button: “when pressed, call this function”. Such functions are called **event handlers**, and the principle is “don't call us, we'll call you” (like a phone number you leave with a service: they call when it is needed).

First we write the function, then pass it to the button with the `command` parameter. Note: the function name goes **without parentheses**, because we are not calling it now, only telling the button what to call later.

```python
def on_click():
    print("Hi")

btn = tk.Button(root, text="OK", command=on_click)
```

The difference between `on_click` and `on_click()` is like the difference between a business card with a number and the call itself: `on_click` means “here is the number”, `on_click()` means “call right now”.

A button is styled just like a label: `bg` and `fg` are colours, `font` is the font. The size is given in **text characters and lines**, not in pixels: `width=15` is 15 characters wide, `height=2` is 2 lines tall.

```python
btn = tk.Button(root, text="Start", bg="green", fg="white",
                width=15, height=2, font=("Arial", 12, "bold"))
```

## Program

```python
import tkinter as tk

def on_click():
    print("Button was clicked")
    print("Hello from the handler")

root = tk.Tk()
root.title("Button")
root.geometry("300x200")

label1 = tk.Label(root, text="Press the button")
label1.pack(pady=10)

btn = tk.Button(root, text="Click me", command=on_click)
btn.pack(pady=10)

root.mainloop()
```

After each press the console shows:

![Console after pressing the button](assets/console1_en.svg)

## Code walkthrough

- `def on_click():` — the handler function; it may contain any code. Its body runs only when the button is pressed, not when the program starts.
- `print(…)` — prints a line to the console on **every** press; two `print` calls give two lines per press.
- `tk.Button(root, text="Click me", command=on_click)` — a button in the window `root` with a caption; `command=on_click` links it to the function (no parentheses!).
- `btn.pack(pady=10)` — places the button under the label with padding.
- The function is defined **before** the button, otherwise Python would not know the name when it reaches `command=on_click`.

## Why this way

- **Code in a function, not just in the program.** Then it runs not at once but in response to an event, and as many times as the button is pressed.
- **No parentheses in `command`.** The button needs the function itself to call it later; with parentheses it would run once while the button is being created.
- **A separate function for each action.** A large program is easy to read: the “Save” button → the function `save`, the “Open” button → the function `open_file`.

## Common mistakes

- **`command=on_click()` with parentheses.** The messages are printed once at start-up, and nothing happens when the button is pressed.
- **The function is defined after the button.** Python reports `NameError: name 'on_click' is not defined`.
- **Forgot the indent in the function body.** An `IndentationError` — the lines inside `def` must be shifted to the right.
- **Forgot `root.mainloop()`.** The window vanishes at once and there is nothing to press.

## Experiments

- Change the message in `print` and the button text.
- Add one more `print` to the handler. How many lines appear per press?
- Add `bg="green"`, `fg="white"`, `width=15`, `height=2` to the button.
- Deliberately write `command=on_click()` and see what changes. Then restore it.
- Change the `pady` of the button to 40. Where did the button move?

## Tasks

- **Task 1. Your own text.** Change the message in `print` and the button text.
- **Task 2. Three lines.** Add one more `print` to the handler.
- **Task 3. A styled button.** Create a button with the text “Старт”, a green background, white letters, 15 characters wide and 2 lines tall.
- **Task 4. Two buttons.** Create a second button with a different handler function that prints a different message.
- **Task 5 (harder). A remote of three buttons.** Make a window with the label “Оберіть фразу” and three buttons of the same width and different colours: “Привіт”, “Як справи”, “Бувай”. Each button calls **its own** function that prints the matching phrase to the console. Hint: you need three functions and three `command` values without parentheses.

## Summary

A `tk.Button` calls the handler function passed in `command` without parentheses. The handler runs every time the user presses the button.
