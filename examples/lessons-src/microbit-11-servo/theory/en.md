# A servo motor

A servo turns to a **given angle** rather than spinning continuously. micro:bit has a Servo library for it, which the editor embeds into the `.hex` automatically.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

Button A turns the servo to 0°, button B to 180°.

**Task conditions:**

- create a servo on pin P1;
- button A → 0°, button B → 180°.

## The idea

A servo is controlled by pulses on a pin. The block creates `Servo(pin1)` and `angle(90)` turns the shaft to 90°. Once `import mb_servo` appears in the code, the library goes into the `.hex` by itself. **Wiring:** red wire — 3V, brown — GND, yellow — P1.

## Program

```python
from microbit import *
import mb_servo
servo1 = mb_servo.Servo(pin1)
while True:
    if button_a.is_pressed():
        servo1.angle(0)
    if button_b.is_pressed():
        servo1.angle(180)
    sleep(100)
```

## Code walkthrough

- `import mb_servo` — loads the library.
- `servo1 = mb_servo.Servo(pin1)` — a servo on P1.
- `servo1.angle(0)` / `angle(180)` — the angle.
- `sleep(100)` — pause between button checks.

## Why this way

- **A separate library.** MicroPython for micro:bit has no standard Servo module — so the file is embedded in the firmware.
- **One import.** Writing `import mb_servo` is enough.

## Common mistakes

- **Power.** A servo on 3V may jitter — use a separate 4–6 V supply with a common GND.
- **Wrong pin.** The signal wire must go to P1, as in the program.

## Experiments

- Change the angles to 45 and 135.
- Add a third position — 90° when both buttons are pressed.

## Tasks

- **Task 1.** Turn to 90° when A is pressed.
- **Task 2.** Another pin: P2.
- **Task 3.** Switch the servo off (`off`) after turning.
- **Task 4.** Show the angle on the display.
- **Task 5 (harder).** Sweep smoothly from 0° to 180° in steps of 10°.

## Summary

The Servo library turns the shaft to the angle you need: `angle(0…180)`.
