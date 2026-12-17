# A softly glowing LED

So far we switched things on and off. But an LED can glow **weaker or stronger**. A pin can do this using pulse-width modulation (PWM).

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

An external LED on pin P0 smoothly brightens to the maximum and fades just as smoothly, over and over.

**Task conditions:**

- give P0 an analogue value `level`;
- increase it in steps until it reaches the maximum;
- then decrease it back to zero.

## The idea

`pin0.write_analog(level)` takes a number from **0** to **1023**: the bigger it is, the longer the pin supplies voltage in each cycle and the brighter the LED looks. The variable `step` sets the direction: `64` — brightness grows, `-64` — it falls. When `level` reaches 960 we set `step = -64`; at zero — `64` again. The board does not accept values above 1023 and raises an error, so the check is made **before** adding the step.

**Wiring.** Connect the long LED leg (+) through a 220 Ω resistor to P0 and the short leg (−) to GND. Two crocodile clips to the big pads of the board are the easiest way.

## Program

```python
from microbit import *
level = 0
step = 64
while True:
    pin0.write_analog(level)
    if (level >= 960):
        step = -64
    elif (level <= 0):
        step = 64
    level = (level + step)
    sleep(100)
```

## Code walkthrough

- `level = 0` — starting brightness, `step = 64` — the change step.
- `pin0.write_analog(level)` — sets the brightness.
- `if level >= 960 … elif level <= 0` — turning around at the limits.
- `level = (level + step)` — the next value.
- `sleep(100)` — the speed of change.

## Why this way

- **The resistor.** Without it the LED (and the board) can be damaged.
- **Turning around before adding.** Then the value never exceeds 1023.
- **Step 64.** 1024 / 64 = 16 levels — smooth enough, and the numbers stay within limits.

## Common mistakes

- **The LED is the wrong way round.** It does not light; connect the long leg to P0.
- **No resistor.** The LED will overheat.
- **A value above 1023.** `ValueError` — change the turn-around conditions.
- **Used `write_digital`.** It gives only 0 or 1 — no smoothness.

## Experiments

- Change the pause to 20 ms — the "breathing" becomes faster.
- Change the step to 32 — transitions become even smoother.
- Connect the LED to P1 and change the pin in the program.

## Tasks

- **Task 1. Slow breathing.** Increase the pause to 300 ms.
- **Task 2. Another pin.** Move the LED to P1.
- **Task 3. A maximum.** Keep the brightness at half (512) at most.
- **Task 4. A button.** Let the LED "breathe" only while A is pressed.
- **Task 5 (harder). A dimmer.** Control brightness by tilting: convert `accelerometer.get_x()` into a number 0…1023 (limit the range).

## Summary

`write_analog(0…1023)` controls brightness through PWM. A step variable and boundary checks give a smooth change up and down.
