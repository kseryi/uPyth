# Hello, micro:bit

The **BBC micro:bit** is a small board with a 25-LED display, two buttons and sensors. We write programs for it in MicroPython and then upload them to the board.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

We will show a greeting and then make a heart "beat": a big and a small heart replace each other.

**Task conditions:**

- enable the board features with `from microbit import *`;
- scroll the text "Hello!" once;
- in an endless loop show the big heart, wait half a second, show the small heart and wait again.

## The idea

The micro:bit display is a 5×5 grid. `display.scroll("Hello!")` moves text across the screen from right to left and **waits** until it finishes. Ready-made pictures live in the `Image` set: `Image.HEART` is a heart, `Image.HEART_SMALL` a smaller one. `display.show(...)` shows a picture and **keeps** it on the screen. For the change to be visible you need a pause between pictures: `sleep(500)` waits 500 milliseconds. `while True` repeats everything inside forever — the board runs as long as it has power.

**How to run it.** Flash the board once (the "Flash (.hex)" button on the board panel), then press **"Upload current code"**. The ▶ button in the browser only shows a note: the program runs on the board itself.

## Program

```python
from microbit import *
display.scroll("Hello!")
while True:
    display.show(Image.HEART)
    sleep(500)
    display.show(Image.HEART_SMALL)
    sleep(500)
```

## Code walkthrough

- `from microbit import *` — brings in the display, buttons, sensors and `sleep`. Without this line the board does not know what `display` is.
- `display.scroll("Hello!")` — scrolling text, runs once.
- `while True:` — an endless loop; everything indented belongs to it.
- `display.show(Image.HEART)` — shows a ready-made picture.
- `sleep(500)` — a pause of 500 ms (half a second).

## Why this way

- **The pause is required.** Without `sleep` the board would switch pictures in a hundredth of a second and you would only see a blurry flicker.
- **Scroll before the loop.** The greeting is needed once, so it goes before `while True`.
- **`show`, not `scroll`.** `show` keeps a picture on screen, `scroll` is meant for text.

## Common mistakes

- **Forgot `from microbit import *`.** The board reports `NameError: name 'display' isn't defined`.
- **No indentation under `while True:`.** The program is not saved correctly or the commands run only once.
- **Wrote `Image.Heart`.** Picture names are in capitals: `Image.HEART`.
- **No pause between pictures.** The screen looks faintly lit instead of showing a beating heart.

## Experiments

- Change the pause to 200, then to 1500. How does the "pulse" change?
- Replace `Image.HEART` with `Image.HAPPY`, `Image.SAD`, `Image.DIAMOND`.
- Add `delay=60` to `display.scroll` (in the block — "delay"). What happens to the text?

## Tasks

- **Task 1. Your name.** Scroll your own name on the display.
- **Task 2. Fast pulse.** Make the heart beat twice as fast.
- **Task 3. Another pair.** Alternate `Image.HAPPY` and `Image.SAD` with a 1-second pause.
- **Task 4. Three pictures.** Show a heart, a diamond and a square (`Image.SQUARE`) in turn with a 300 ms pause.
- **Task 5 (harder). Countdown.** Show the digits 3, 2, 1 with a one-second pause between them, then scroll "GO!". Hint: `display.show(3)` shows a number.

## Summary

A micro:bit program starts with `from microbit import *`. The display is controlled through `display`: `scroll` scrolls text, `show` shows a picture or a digit, and `sleep` gives you time to see them.
