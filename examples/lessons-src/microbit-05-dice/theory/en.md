# An electronic die

The board has an accelerometer — a motion sensor. It feels tilts, jolts and even a shake. We will use this to roll a die.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

The board shows a diamond. When you shake it, a random number from 1 to 6 appears on the display.

**Task conditions:**

- import the `random` module;
- wait for the "shake" gesture;
- show a random number from 1 to 6.

## The idea

The accelerometer recognises **gestures** — ready-made board movements: `"shake"`, `"face up"`, `"face down"`, `"left"`, `"right"`, `"up"`, `"down"` and others. `accelerometer.was_gesture("shake")` returns "yes" if there was a shake since the previous check. The number for the die comes from `random.randint(1, 6)` — a random integer from 1 to 6 **including both ends**. The `random` module must be imported with `import random`.

## Program

```python
from microbit import *
import random
display.show(Image.DIAMOND)
while True:
    if accelerometer.was_gesture("shake"):
        display.show(random.randint(1, 6))
    sleep(100)
```

## Code walkthrough

- `import random` — brings in the random number generator.
- `display.show(Image.DIAMOND)` — the starting picture "ready to roll".
- `accelerometer.was_gesture("shake")` — was the board shaken.
- `random.randint(1, 6)` — a random number 1…6.
- `display.show(number)` — shows it.

## Why this way

- **A gesture, not coordinates.** "Shake" is a ready-recognised movement, and we do not have to analyse accelerometer numbers ourselves.
- **`was_gesture`.** It remembers the gesture between checks, so a 100 ms pause does not lose it.
- **The bounds `1, 6`.** `randint` includes both ends, so a six can come up too.

## Common mistakes

- **Wrote `randint(0, 6)`.** A zero appears, which a die does not have.
- **Forgot `import random`.** Error `NameError: name 'random' isn't defined`.
- **Misspelt the gesture: `"shaked"`.** The board reports that the gesture is unknown.
- **Too gentle a shake.** Shake harder.

## Experiments

- Change the end of the range to 20 and roll a "twenty-sided die". What happens with two-digit numbers?
- Replace the gesture with `"face down"` — the die rolls when the board is turned over.
- Add a sound `music.play(music.JUMP_UP)` after showing the number (V1 needs a buzzer).

## Tasks

- **Task 1. A coin.** Show `Image.YES` or `Image.NO` at random (`random.randint(0, 1)` and `if`).
- **Task 2. A D10 die.** Make a ten-sided die from 1 to 10.
- **Task 3. Another gesture.** Roll the die when the board is turned screen-down.
- **Task 4. A die on a button.** Roll the die with button A instead of a shake.
- **Task 5 (harder). A magic ball.** On a shake show one of three random answers: `Image.YES`, `Image.NO`, `Image.CONFUSED`.

## Summary

The accelerometer recognises gestures, and `random.randint(a, b)` gives a random integer from a to b inclusive. Together they make an electronic die.
