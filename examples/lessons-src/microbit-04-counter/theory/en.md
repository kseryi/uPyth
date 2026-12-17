# A press counter

A program often has to **remember** something: the score in a game, the number of people who passed. Variables exist for that.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

We will make a counter: every press of A increases the number on the display by 1, and B resets it to zero.

**Task conditions:**

- create a variable `count` and show it;
- when A is pressed, add 1 to the variable and show the new value;
- when B is pressed, reset the variable to 0.

## The idea

A **variable** is a "named box" holding a value. `count = 0` puts zero into the box. The line `count = (count + 1)` reads: "take what is in the box, add 1 and put it back". To count each press **once** we use `button_a.was_pressed()`: it answers "yes" if the button was pressed **since the previous check**, even if it has already been released. `is_pressed` would answer "yes" many times in a row while a finger is on the button — the counter would "run away".

## Program

```python
from microbit import *
count = 0
display.show(count)
while True:
    if button_a.was_pressed():
        count = (count + 1)
        display.show(count)
    if button_b.was_pressed():
        count = 0
        display.show(count)
    sleep(50)
```

## Code walkthrough

- `count = 0` — creates a variable with a starting value.
- `display.show(count)` — shows the number (a two-digit number scrolls).
- `button_a.was_pressed()` — was there a press since the last check.
- `count = (count + 1)` — increases the value by 1.
- `count = 0` in the B block — the reset.

## Why this way

- **`was_pressed`, not `is_pressed`.** We need the event "pressed", not the state "held".
- **Show the number right after the change.** Then the screen always matches the variable.
- **Two separate `if`s.** The buttons are independent, so each has its own check.

## Common mistakes

- **Wrote `count + 1` without assignment.** The value is computed but stored nowhere — the counter stands still.
- **`count = 1` instead of `count = count + 1`.** The counter always shows 1.
- **Created the variable inside the loop.** It becomes zero again on every turn.
- **A two-digit number slides across the screen.** That is normal: the display fits only one digit.

## Experiments

- Replace `was_pressed` with `is_pressed` and watch the counter "run".
- Change the step: `count + 5`.
- Remove the second `display.show` after the reset. What is on screen after pressing B?

## Tasks

- **Task 1. Counting down.** Let button B decrease the counter by 1.
- **Task 2. Start from 10.** Start counting from 10 and reset to 10.
- **Task 3. Step 2.** Let every press add 2.
- **Task 4. Game score.** Let A give player one 1 point, B give player two; show player one's score.
- **Task 5 (harder). Not below zero.** Make B decrease the counter but never let the number go below zero. Hint: the condition `if count > 0`.

## Summary

A variable keeps a value between turns of the loop. `was_pressed` catches each separate press, and `count = (count + 1)` changes the stored number.
