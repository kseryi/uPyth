# Radio between two boards

The micro:bit has a radio module. Two boards can exchange short messages without wires and without Wi-Fi.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

Press A on one board — a heart appears on the other. The same program runs on both boards.

**Task conditions:**

- turn the radio on and choose a group;
- on button A send the message "hi";
- show a received "hi" as a heart.

## The idea

The radio must be **imported** (`import radio`) and **switched on** (`radio.on()`). Boards hear each other only in the same **group** — a number from 0 to 255: `radio.config(group=7)`. A message is text: `radio.send("hi")`. `radio.receive()` returns the received text or "nothing" (`None`) if there are no new messages. So we put the received value into the variable `message` and compare it with the expected text. The same code goes onto both boards — each can both send and receive.

**You need** two micro:bit boards. With one the program runs, but you will not see a reply.

## Program

```python
from microbit import *
import radio
radio.on()
radio.config(group=7)
while True:
    if button_a.was_pressed():
        radio.send("hi")
    message = radio.receive()
    if (message == "hi"):
        display.show(Image.HEART)
        sleep(1000)
        display.clear()
    sleep(50)
```

## Code walkthrough

- `import radio`, `radio.on()` — import and switch on.
- `radio.config(group=7)` — a shared group; the number is the same on both boards.
- `radio.send("hi")` — sends text.
- `message = radio.receive()` — reads what has been received.
- `if message == "hi"` — reacts only to the needed message.

## Why this way

- **The group.** It is a "channel": boards with different groups do not hear each other, so neighbouring desks do not interfere.
- **One code on both boards.** Simple and reliable: each board can play both roles.
- **Checking `message == "hi"`.** `receive()` often returns `None`, which cannot be treated as text.

## Common mistakes

- **Different groups on the boards.** Messages do not arrive.
- **Forgot `radio.on()`.** The radio is off and nothing is sent.
- **Boards too far apart or shielded.** The range is limited — start with a distance of a few metres.
- **Comparing `message` with a number.** The radio carries text, compare with a quoted string.

## Experiments

- Change the group on one board — the link should disappear.
- Send another word on button B (add a block).
- Increase the pause from 50 to 500 ms. Are messages lost?

## Tasks

- **Task 1. Your group.** Agree with a neighbour and pick a unique group.
- **Task 2. Two messages.** On A send "hi", on B "bye"; show different pictures on the receiver.
- **Task 3. An alarm.** Let shaking the board send the message "alarm".
- **Task 4. A reply.** When a board receives "hi", let it answer "ok".
- **Task 5 (harder). A walkie-talkie.** Transfer digits: on A increase a counter and send it as text `str(count)`, and the receiver shows the number.

## Summary

`radio.on()`, `radio.config(group=…)`, `radio.send(text)` and `radio.receive()` let boards exchange text. The boards must be in the same group.
