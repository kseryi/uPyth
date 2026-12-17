# A thermometer

The micro:bit has a temperature sensor. It sits inside the processor, so it measures the temperature of the chip itself.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

Every second we will scroll the temperature in degrees Celsius across the display.

**Task conditions:**

- read the temperature with `temperature()`;
- store it in a variable;
- scroll the value across the display and wait a second.

## The idea

`temperature()` returns an integer — degrees Celsius. We put the result in the variable `temp`, and `display.scroll(temp)` scrolls the number across the screen. The sensor is in the chip, which warms up a little while working, so readings are usually a few degrees higher than the air temperature. That is enough for learning; for precise measurements an external sensor is used.

## Program

```python
from microbit import *
while True:
    temp = temperature()
    display.scroll(temp)
    sleep(1000)
```

## Code walkthrough

- `temperature()` — current chip temperature, °C.
- `temp = …` — stores the number in a variable.
- `display.scroll(temp)` — scrolls the number across the display.
- `sleep(1000)` — a 1-second pause between measurements.

## Why this way

- **A variable.** It lets us use the value several times (show, compare) without measuring again.
- **A 1 s pause.** Temperature changes slowly — more frequent measurements give nothing.
- **Scrolling.** A two-digit number does not fit on a 5×5 display.

## Common mistakes

- **`temperature` without parentheses.** It is not a call, the number is not read.
- **Expecting the accuracy of a household thermometer.** The sensor is in the chip, readings are a few degrees too high.
- **Too short a pause.** New numbers start scrolling while the previous ones have not finished.
- **Joining text and a number with `+`.** That needs a string, so first convert the number to text (`str(temp)`).

## Experiments

- Hold the board in your hands for a minute. How did the readings change?
- Put the board near a window or blow on it. Did the sensor react?
- Change the pause to 5000 ms.

## Tasks

- **Task 1. One digit.** Use `display.show(temp)` instead of `scroll`. What changed?
- **Task 2. Warm or cold.** Show `Image.HAPPY` if the temperature is ≥ 22 and `Image.SAD` if lower.
- **Task 3. On a button.** Show the temperature only when A is pressed.
- **Task 4. Correction.** Subtract 3 degrees from the readings to get closer to the air temperature.
- **Task 5 (harder). An alarm.** If the temperature is above 30, flash `Image.HEART` and scroll nothing.

## Summary

`temperature()` returns the chip temperature in °C. It is handy to store the value in a variable and show it with `display.scroll`.
