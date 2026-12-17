# Ultrasonic distance sensor

The HC-SR04 sensor "sees" obstacles with sound: it sends a pulse and measures how long the echo takes to return.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

If something is closer than 20 cm, the display shows a cross; otherwise a tick.

**Task conditions:**

- create the sensor: trig on P8, echo on P12;
- measure the distance into `d`;
- show Image.NO if `d < 20`.

## The idea

`sonar.distance_cm()` returns the distance in cm. With no echo it returns `-1`, and `-2` if the echo is too long; both are below 20, so the display shows a cross.

## Program

```python
from microbit import *
import mb_hcsr04
sonar = mb_hcsr04.HCSR04(pin8, pin12)
while True:
    d = sonar.distance_cm()
    if (d < 20):
        display.show(Image.NO)
    else:
        display.show(Image.YES)
    sleep(200)
```

## Code walkthrough

- `mb_hcsr04.HCSR04(pin8, pin12)` — trig and echo.
- `d = sonar.distance_cm()` — a measurement.
- `if d < 20` — an obstacle is close.
- `sleep(200)` — five measurements per second.

## Why this way

- **Pauses.** The sensor needs a few tens of milliseconds between measurements.

## Common mistakes

- **5 V supply.** HC-SR04 is meant for 5 V; accuracy is worse on 3V.
- **Trig and echo swapped.** The value is always -1.

## Experiments

- Change the threshold to 10 and 40 cm.
- Show the number: `display.scroll(d)`.

## Tasks

- **Task 1.** A 30 cm threshold.
- **Task 2.** Other pins.
- **Task 3.** Beep when close.
- **Task 4.** Show the distance as a number.
- **Task 5 (harder).** A parking sensor: the closer, the faster the beeps.

## Summary

The Ultrasonic library measures distance: `distance_cm()`.
