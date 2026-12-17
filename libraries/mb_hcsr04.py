# Ультразвуковий датчик відстані HC-SR04 для micro:bit (trigger і echo — будь-які піни)
import microbit
from microbit import *
from utime import ticks_us, sleep_us


def _pin(p):
    # Піни можна задавати об'єктом (pin8) або номером (8)
    return getattr(microbit, 'pin%d' % p) if isinstance(p, int) else p


class HCSR04:
    def __init__(self, trigger, echo, timeout_us=30000):
        trigger = _pin(trigger)
        echo = _pin(echo)
        self.trigger = trigger
        self.echo = echo
        self.timeout_us = timeout_us
        trigger.write_digital(0)

    def distance_cm(self):
        # -1: немає луни (поза зоною або не підключено), -2: луна завелика
        self.trigger.write_digital(1)
        sleep_us(10)
        self.trigger.write_digital(0)
        start = ticks_us()
        while self.echo.read_digital() == 0:
            if ticks_us() - start > self.timeout_us:
                return -1
        rise = ticks_us()
        while self.echo.read_digital() == 1:
            if ticks_us() - rise > self.timeout_us:
                return -2
        return int((ticks_us() - rise) / 58)
