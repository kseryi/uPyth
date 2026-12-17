# Mecanum V2 robot

The Keyestudio Mecanum V2 robot has four mecanum wheels, so it can drive **sideways**. The `mecanum_v2` driver is written for the protocol of the kseryi/mecanum_robot_v2 repository.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

The robot drives forward, strafes left, turns right and stops.

**Task conditions:**

- create the robot;
- forward 1 s;
- strafe left 1 s;
- turn right 1 s, stop.

## The idea

The driver talks to the motor board over I2C (address 0x30). The methods `forward`, `back`, `turn_left`, `turn_right`, `strafe_left`, `strafe_right` take a speed of 0–100; `stop()` stops.

## Program

```python
from microbit import *
import mecanum_v2
car = mecanum_v2.MecanumCar()
car.forward(50)
sleep(1000)
car.strafe_left(50)
sleep(1000)
car.turn_right(50)
sleep(1000)
car.stop()
```

## Code walkthrough

- `import mecanum_v2` — the library.
- `car = mecanum_v2.MecanumCar()` — the robot.
- `car.strafe_left(50)` — sideways.
- `car.stop()` — stop.

## Why this way

- **Mecanum wheels.** Different combinations of wheel directions give motion in any direction.

## Common mistakes

- **Strafes the wrong way.** Wheel directions depend on assembly — swap left/right.
- **The micro:bit display is off.** The driver switches it off because the sensor pins are shared.

## Experiments

- Change the speed to 30.
- Change the durations of the moves.

## Tasks

- **Task 1.** Drive a square.
- **Task 2.** Switch on the headlights.
- **Task 3.** Servo to 90°.
- **Task 4.** Stop before an obstacle.
- **Task 5 (harder).** Follow a line.

## Summary

The Mecanum library controls the robot: drive, turn and strafe.
