# Серво для micro:bit (PWM 50 Гц). Лише програмний ШІМ micro:bit: період спільний для всіх пінів.
import microbit
from microbit import *


def _pin(p):
    # Пін можна задавати об'єктом (pin1) або номером (1)
    return getattr(microbit, 'pin%d' % p) if isinstance(p, int) else p


class Servo:
    def __init__(self, pin, min_us=600, max_us=2400):
        pin = _pin(pin)
        self.pin = pin
        self.min_us = min_us
        self.max_us = max_us
        pin.set_analog_period(20)

    def pulse_us(self, us):
        self.pin.write_analog(int(us * 1023 / 20000))

    def angle(self, deg):
        if deg < 0:
            deg = 0
        if deg > 180:
            deg = 180
        self.pulse_us(self.min_us + (self.max_us - self.min_us) * deg // 180)

    def off(self):
        self.pin.write_digital(0)
