# LCD 1602 display

A character LCD 1602 with an I2C backpack shows two lines of 16 characters.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

A caption in the first line and a seconds counter in the second.

**Task conditions:**

- create a display at address 0x27;
- print a caption in row 0;
- increase a counter every second and print it in row 1.

## The idea

The display connects over I2C: SDA — P20, SCL — P19, power 5 V and GND. The address `0x27` (some modules use `0x3F`) is a variable in the code — change it in the block. `lcd.text("…", column, row)` writes text at a position.

## Program

```python
from microbit import *
import mb_lcd1602
lcd = mb_lcd1602.LCD(0x27, 16, 2)
lcd.text("Hello, micro:bit", 0, 0)
n = 0
while True:
    n = n + 1
    lcd.text(str(n), 0, 1)
    sleep(1000)
```

## Code walkthrough

- `import mb_lcd1602` — the library.
- `LCD(0x27, 16, 2)` — address, columns, rows.
- `lcd.text(str(n), 0, 1)` — a number in the second row.

## Why this way

- **Address and size are variables.** The same code works with different modules.

## Common mistakes

- **Blank screen.** Adjust the contrast with the potentiometer on the backpack and check the address.
- **Digits left over.** When the number gets shorter, clear the display.

## Experiments

- Change the address to 0x3F.
- Print the caption in the second row.

## Tasks

- **Task 1.** Your name in the first row.
- **Task 2.** A counter on button A.
- **Task 3.** Switch the backlight off.
- **Task 4.** Show the temperature.
- **Task 5 (harder).** A mm:ss clock.

## Summary

The LCD library prints text at a chosen position.
