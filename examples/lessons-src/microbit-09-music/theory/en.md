# Music

The micro:bit can play melodies. The V2 has a built-in speaker; the V1 needs headphones or a buzzer connected to pin P0 and GND.

You need a BBC micro:bit (V1 or V2) and a USB cable. Connect the board with a USB cable and press **"Connect micro:bit"** once (Chrome or Edge) — pick the board in the browser dialog. Then press **"Upload code"**: the program and the built-in MicroPython firmware are built into a single image and flashed to the board.

## What we will build

On button A the board plays a ready-made melody, on B a short four-note phrase.

**Task conditions:**

- import the `music` module;
- on A play a built-in melody;
- on B play your own list of notes.

## The idea

The `music` module has ready melodies: `music.BIRTHDAY`, `music.NYAN`, `music.ODE`, `music.POWER_UP` and others. `music.play(melody)` plays it and waits for it to finish. Your own melody is written as a **list of notes**: `["C4:4", "E4:4"]`. A note name is a letter and an octave number (`C4` is "do" of the first octave), after the colon comes the duration in "ticks". The bigger the number, the longer the note. For a rest write `R:4`.

## Program

```python
from microbit import *
import music
while True:
    if button_a.was_pressed():
        music.play(music.BIRTHDAY)
    if button_b.was_pressed():
        music.play(["C4:4", "E4:4", "G4:4", "C5:8"])
    sleep(50)
```

## Code walkthrough

- `import music` — brings in the module.
- `music.play(music.BIRTHDAY)` — a ready melody.
- `music.play(["C4:4", "E4:4", "G4:4", "C5:8"])` — your own notes.
- `was_pressed` — each press starts the melody once.

## Why this way

- **`was_pressed`.** The melody is long, so we need to react to the event, not to holding.
- **A list of notes.** One call instead of four: the board keeps the rhythm itself.
- **`music.play` blocks the program.** While a melody plays the buttons are not checked.

## Common mistakes

- **Silence on V1.** Connect a speaker or headphones to P0 and GND.
- **A wrong note name (`H4`, `c4`).** Use the capital letters C D E F G A B and an octave number.
- **Forgot the quotes in notes.** Notes are strings.
- **Forgot `import music`.** A `NameError` appears.

## Experiments

- Try `music.NYAN`, `music.ODE`, `music.RINGTONE`.
- Change durations: `"C4:2"` and `"C4:8"`.
- Add a rest `"R:4"` between notes.

## Tasks

- **Task 1. A scale.** Play eight notes from C4 to C5.
- **Task 2. Three melodies.** Use A+B together for a third melody.
- **Task 3. Tempo.** Set the tempo (`music.set_tempo`) and compare the speed.
- **Task 4. Sound and picture.** Show `Image.MUSIC_QUAVER` while the melody plays.
- **Task 5 (harder). A piano.** Make A play note C4, B play E4 and both together G4.

## Summary

`music.play` plays a ready melody or a list of notes like `"C4:4"`. On the V1 an external speaker on P0 is needed for sound.
