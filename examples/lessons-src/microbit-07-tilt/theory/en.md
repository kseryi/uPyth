# Tilt: a dot follows the board

Besides gestures the accelerometer tells **how much** the board is tilted. The commands are `get_x()`, `get_y()` and `get_z()`.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

One dot is lit on the display. Tilt the board — the dot moves in that direction.

**Task conditions:**

- read the tilt along x and y;
- turn the old pixel off and the needed one on;
- at rest the dot stays in the centre.

## The idea

`accelerometer.get_x()` returns a number from about −2000 to 2000 (milli-g). When the board lies flat the values are near zero. Tilting right gives a positive `x`, left — negative. The same applies to `y`. We compare the numbers with a threshold of 300: smaller deviations count as "flat". Then `display.set_pixel(x, y, 9)` turns a pixel on: the first number is the column 0…4, the second the row 0…4, the third the brightness 0…9. Before each frame `display.clear()` puts out the previous dot.

## Program

```python
from microbit import *
while True:
    x = accelerometer.get_x()
    y = accelerometer.get_y()
    display.clear()
    if (x > 300):
        display.set_pixel(4, 2, 9)
    elif (x < -300):
        display.set_pixel(0, 2, 9)
    elif (y > 300):
        display.set_pixel(2, 4, 9)
    elif (y < -300):
        display.set_pixel(2, 0, 9)
    else:
        display.set_pixel(2, 2, 9)
    sleep(100)
```

## Code walkthrough

- `x = accelerometer.get_x()`, `y = …` — read the tilt.
- `display.clear()` — erase the previous frame.
- `if x > 300 … elif x < -300 … elif y > 300 … elif y < -300 … else` — choose the dot position.
- `display.set_pixel(4, 2, 9)` — the rightmost pixel of the middle row.
- `sleep(100)` — 10 frames per second.

## Why this way

- **Threshold 300.** A hand never holds the board perfectly flat; without a threshold the dot would tremble.
- **`clear` before drawing.** Otherwise dots would pile up on the screen.
- **`elif`.** We show only one dot, so the first matching condition ends the choice.

## Common mistakes

- **Forgot `display.clear()`.** The screen fills with dots.
- **A pixel outside 0…4.** The board raises an error about invalid coordinates.
- **Wrong direction.** If the dot moves the opposite way along y, swap the signs in the comparisons.
- **Too small a threshold.** The dot jumps even at a barely noticeable tilt.

## Experiments

- Change the threshold to 100, then to 600.
- Print `display.scroll(x)` to see the live accelerometer numbers.
- Change the dot brightness from 9 to 3.

## Tasks

- **Task 1. Inverted motion.** Make the dot move the opposite way.
- **Task 2. Corner dots.** Add conditions so that tilting into a corner lights a corner dot.
- **Task 3. A level.** If the board lies flat show `Image.YES`, otherwise `Image.NO`.
- **Task 4. Brightness.** Let the centre dot have brightness 4 and the edge dots 9.
- **Task 5 (harder). Smooth motion.** Instead of thresholds convert `x` to a column 0…4 with a formula using division (for example `(x + 1000) // 400`) and limit the result to 0…4.

## Summary

`get_x()` and `get_y()` return the board tilt. Comparing with a threshold and `set_pixel` let you steer light by movement.
