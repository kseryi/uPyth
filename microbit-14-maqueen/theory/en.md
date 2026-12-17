# Maqueen robot

Maqueen is an educational robot with two motors and an ultrasonic sensor. It is controlled with the `maqueen` library (kholm777/maqueen, MIT).

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

The robot drives forward until an obstacle is closer than 15 cm, then stops.

**Task conditions:**

- create the robot;
- measure the distance;
- drive when clear, otherwise stop.

## The idea

`robot.motor_left(speed, direction)` drives the left motor: direction `0` is forward, `1` backward; speed 0–255. `robot.ultrasound_measure()` returns the distance in cm. The library is embedded in the `.hex` automatically; the V1 memory limit is about 20 KB.

## Program

```python
from microbit import *
from maqueen import Maqueen
robot = Maqueen()
while True:
    d = robot.ultrasound_measure()
    if (d > 15):
        robot.motor_left(60, 0)
        robot.motor_right(60, 0)
    else:
        robot.motor_left(0, 0)
        robot.motor_right(0, 0)
    sleep(100)
```

## Code walkthrough

- `from maqueen import Maqueen` — the library.
- `robot = Maqueen()` — the robot.
- `motor_left/right(60, 0)` — drive.
- `(0, 0)` — stop.

## Why this way

- **Two sides.** Motors are controlled separately — this is how you turn.

## Common mistakes

- **Does not move.** Check the robot power switch.
- **Drives crooked.** Reduce one motor’s speed.

## Experiments

- Change the speed to 100.
- Change the threshold to 25 cm.

## Tasks

- **Task 1.** Turn around after stopping.
- **Task 2.** Switch on the headlights when stopped.
- **Task 3.** Avoid the obstacle: back up and sidestep.
- **Task 4.** Follow a line with the sensors.
- **Task 5 (harder).** A maze.

## Summary

The Maqueen library controls the robot’s motors and sensors.
