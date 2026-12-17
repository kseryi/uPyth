# Keyestudio 4WD Mecanum Robot V2 для micro:bit. Протокол — з розширення MakeCode pxt-mecanum-robot-V2:
# драйвер моторів STC15 на I2C 0x30 (регістри 1..8 — моторні канали A/B, 9 і 10 — світлодіоди),
# лінія P3/P4/P10, ультразвук P15 (trig) / P16 (echo), серво P14.
from microbit import *
from utime import ticks_us, sleep_us

_ADDR = 0x30
# колесо: 0 — верхнє ліве, 1 — нижнє ліве, 2 — верхнє праве, 3 — нижнє праве
_REG = (3, 7, 1, 5)


class MecanumCar:
    def __init__(self):
        display.off()  # P3, P4, P10 спільні з матрицею світлодіодів
        pin15.write_digital(0)
        self.stop()

    def _w(self, reg, val):
        i2c.write(_ADDR, bytes([reg, val]))

    def motor(self, wheel, direction, speed):
        # direction: 0 — вперед, 1 — назад; speed: 0..100 %
        if speed < 0:
            speed = 0
        if speed > 100:
            speed = 100
        v = speed * 255 // 100
        a = _REG[wheel]
        if direction == 0:
            self._w(a, 0)
            self._w(a + 1, v)
        else:
            self._w(a, v)
            self._w(a + 1, 0)

    def stop(self):
        for r in range(1, 9):
            self._w(r, 0)

    def _drive(self, ul, ll, ur, lr, speed):
        self.motor(0, ul, speed)
        self.motor(1, ll, speed)
        self.motor(2, ur, speed)
        self.motor(3, lr, speed)

    def forward(self, speed=50):
        self._drive(0, 0, 0, 0, speed)

    def back(self, speed=50):
        self._drive(1, 1, 1, 1, speed)

    def turn_left(self, speed=50):
        self._drive(1, 1, 0, 0, speed)

    def turn_right(self, speed=50):
        self._drive(0, 0, 1, 1, speed)

    def strafe_left(self, speed=50):
        self._drive(1, 0, 0, 1, speed)

    def strafe_right(self, speed=50):
        self._drive(0, 1, 1, 0, speed)

    def led_left(self, on):
        self._w(9, 255 if on else 0)

    def led_right(self, on):
        self._w(10, 255 if on else 0)

    def servo(self, angle):
        # серво на P14: 0..180 градусів
        if angle < 0:
            angle = 0
        if angle > 180:
            angle = 180
        pin14.set_analog_period(20)
        pin14.write_analog(int((600 + 1800 * angle // 180) * 1023 / 20000))

    def line_left(self):
        return pin3.read_digital()

    def line_center(self):
        return pin4.read_digital()

    def line_right(self):
        return pin10.read_digital()

    def distance(self):
        # см; -1 — немає луни, -2 — луна завелика
        pin15.write_digital(0)
        sleep_us(2)
        pin15.write_digital(1)
        sleep_us(10)
        pin15.write_digital(0)
        start = ticks_us()
        while pin16.read_digital() == 0:
            if ticks_us() - start > 30000:
                return -1
        rise = ticks_us()
        while pin16.read_digital() == 1:
            if ticks_us() - rise > 30000:
                return -2
        return int((ticks_us() - rise) / 58)
