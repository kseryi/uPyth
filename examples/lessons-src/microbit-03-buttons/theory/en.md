# Buttons A and B

On the front of the board there are two buttons: **A** (left) and **B** (right). They let a person "talk" to the program.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

While A is held — a smiling face on the display; while B — a sad one; if nothing is pressed — a blank screen.

**Task conditions:**

- check the buttons in a loop;
- show a picture for each button;
- when no button is pressed — clear the screen.

## The idea

`button_a.is_pressed()` answers "yes" (`True`) while the button is held and "no" (`False`) once it is released. We use the result in an `if` condition. The `if … elif … else` chain checks the options in turn: the first one that turns out true runs, the rest are skipped. `else` runs when no option matched. The `while True` loop keeps asking "what is happening with the buttons now?" — this is how the program watches them all the time. A short `sleep(50)` reduces the load and does not bother a person at all.

## Program

```python
from microbit import *
while True:
    if button_a.is_pressed():
        display.show(Image.HAPPY)
    elif button_b.is_pressed():
        display.show(Image.SAD)
    else:
        display.clear()
    sleep(50)
```

## Code walkthrough

- `button_a.is_pressed()` — is button A held right now.
- `if … elif … else` — choosing one of three options.
- `display.show(Image.HAPPY)` — a smiling face, `Image.SAD` — a sad one.
- `display.clear()` — turns all the LEDs off.

## Why this way

- **`elif`, not a second `if`.** If both buttons are pressed only the first condition fires, and the program will not flip between two pictures.
- **Checking in a loop.** The board does not "wait" for a button by itself: you have to ask all the time.
- **`else` with `clear`.** Without it the last face would stay on the screen after the button is released.

## Common mistakes

- **Forgot the parentheses: `button_a.is_pressed`.** It is not a call, the condition is always "true" and the picture never goes out.
- **A single `=` instead of `==` in comparisons.** `=` assigns, `==` compares.
- **No indentation under `if`.** The commands run always, not on the condition.
- **Too short a press.** With a long pause in the loop a quick press can be missed — `is_pressed` only checks the current moment.

## Experiments

- Remove `sleep(50)` — does the program behave differently?
- Replace `elif` with a second `if`. Press both buttons together.
- Replace `is_pressed` with `was_pressed`. What changes with the pictures?

## Tasks

- **Task 1. Arrows.** On A show `Image.ARROW_W`, on B — `Image.ARROW_E`.
- **Task 2. Both buttons.** Add a condition: when A and B are pressed together, show `Image.HEART`.
- **Task 3. Letters.** On A show the letter "A", on B — "B" (`display.show("A")`).
- **Task 4. Traffic light.** On A — one dot at the top, on B — one dot in the middle, otherwise — one at the bottom.
- **Task 5 (harder). A lock.** Invent a combination: the program shows `Image.YES` only when A and B are pressed together, otherwise `Image.NO`.

## Summary

`button_a.is_pressed()` checks whether a button is held. The `if / elif / else` chain picks one action, and the `while True` loop makes the check continuous.
