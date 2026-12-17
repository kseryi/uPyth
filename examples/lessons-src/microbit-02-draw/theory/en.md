# Drawing on the 5×5 display

There are many ready-made pictures, but the most fun is creating your own. The micro:bit display has 25 LEDs and each can be lit with a brightness from 0 to 9.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

We will draw a smiling and a sad face and make them replace each other — a simple animation.

**Task conditions:**

- make two pictures of your own, 5×5;
- show them in turn with a 0.8-second pause;
- repeat the animation forever.

## The idea

In MicroPython a picture is a text of five rows of five digits separated by colons: `Image("00000:09090:00000:90009:09990")`. Every digit is the LED **brightness**: `0` is off, `9` is brightest. The first row is the top row of the display. The "5×5 picture" block in uPyth lets you click cells instead of typing digits: you draw with the mouse and the code appears by itself.

An animation is just several pictures quickly replacing each other. Here there are two ("frames"), and the pause `sleep(800)` lets each one stay on screen.

## Program

```python
from microbit import *
while True:
    display.show(Image("00000:09090:00000:90009:09990"))
    sleep(800)
    display.show(Image("00000:09090:00000:09990:90009"))
    sleep(800)
```

## Code walkthrough

- `Image("00000:09090:…")` — a picture of five rows of five digits.
- `display.show(picture)` — shows it on the display.
- `sleep(800)` — waits 0.8 seconds before the next frame.
- In the loop the two frames follow each other, so the face "changes its mood".

## Why this way

- **Rows of digits.** This way the board gets the whole picture as one value and you do not need to switch 25 LEDs on one by one.
- **Brightness 9, not 1.** `1` is barely visible, `9` is full; other digits give half-tones.
- **A pause between frames.** It sets the animation speed: the shorter the pause, the faster the "cartoon".

## Common mistakes

- **Not five rows, or not five digits in a row.** The board answers with a `ValueError` about the image string.
- **Forgot a colon between rows.** The picture cannot be built.
- **All digits are `1`.** The screen is almost dark — use `9` for bright dots.
- **Mixed up rows and columns.** The first row is the top row of LEDs.

## Experiments

- Replace some `9`s with `4` — you get half-tones.
- Change the pause to 300 ms. Does it look like a cartoon now?
- Add a third frame — a face with closed eyes.

## Tasks

- **Task 1. Your letter.** Draw the first letter of your name.
- **Task 2. A cross.** Draw a diagonal cross from corner to corner.
- **Task 3. Blinking.** Draw a face with open and closed eyes and make it blink.
- **Task 4. A frame.** Draw a square frame along the screen edge and then a small square in the centre; alternate them.
- **Task 5 (harder). Running light.** Make five frames, each with only one pixel lit in the middle row (left to right).

## Summary

`Image("row:row:…")` defines your own 5×5 picture with brightness 0–9. Several pictures with pauses between them make an animation.
