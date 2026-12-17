from microbit import *
import music
while True:
    if button_a.was_pressed():
        music.play(music.BIRTHDAY)
    if button_b.was_pressed():
        music.play(["C4:4", "E4:4", "G4:4", "C5:8"])
    sleep(50)
