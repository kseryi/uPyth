"""Тести waveshareMD.py на фейковій шині I2C (CPython).

Перевіряємо логіку напрямку, від'ємної швидкості, зупинки і розводку каналів.
Фізична плата цим не перевіряється — це окремий крок.
"""
import os
import struct
import sys
import time
import unittest

LIB = os.path.join(os.path.dirname(__file__), '..', '..', 'libraries')
sys.path.insert(0, os.path.abspath(LIB))

# Невеликі підміни для MicroPython-модулів, яких немає в CPython
sys.modules['ustruct'] = struct
if not hasattr(time, 'sleep_us'):
    time.sleep_us = lambda us: None

import waveshareMD  # noqa: E402
from pca9685 import PCA9685  # noqa: E402


class FakeI2C:
    """Пам'ять регістрів 256 байт, як у мікросхеми."""

    def __init__(self):
        self.mem = bytearray(256)
        # Після увімкнення PCA9685 усі канали вимкнені: біт 4 у LEDn_OFF_H (0x09 + 4*n)
        for ch in range(16):
            self.mem[0x09 + 4 * ch] = 0x10

    def writeto_mem(self, addr, reg, data):
        for i, b in enumerate(data):
            self.mem[(reg + i) & 0xFF] = b

    def readfrom_mem(self, addr, reg, n):
        return bytes(self.mem[reg:reg + n])


def channel(i2c, idx):
    """Повертає (on, off) каналу, як їх читає мікросхема."""
    return struct.unpack('<HH', i2c.readfrom_mem(0x40, 0x06 + 4 * idx, 4))


def level(i2c, idx):
    """Стан каналу як цифровий рівень: 'full', 'off' або ШІМ-значення."""
    on, off = channel(i2c, idx)
    if (on, off) == (4096, 0):
        return 'full'
    if (on, off) == (0, 4096):
        return 'off'
    return off


class MotorDriverTests(unittest.TestCase):
    def setUp(self):
        self.i2c = FakeI2C()
        self.md = waveshareMD.MotorDriver(self.i2c)

    def test_forward_sets_in1_full_in2_off(self):
        self.md.motor('A', 100)
        self.assertEqual(level(self.i2c, 1), 'full')
        self.assertEqual(level(self.i2c, 2), 'off')
        self.assertEqual(level(self.i2c, 0), 'full')

    def test_backward_sets_in1_off_in2_full(self):
        self.md.motor('A', -100)
        self.assertEqual(level(self.i2c, 1), 'off')
        self.assertEqual(level(self.i2c, 2), 'full')

    def test_negative_speed_uses_absolute_pwm(self):
        self.md.motor('B', -50)
        self.assertEqual(level(self.i2c, 3), 50 * 4095 // 100)

    def test_speed_zero_stops_motor(self):
        self.md.motor('C', 80)
        self.md.motor('C', 0)
        self.assertEqual(level(self.i2c, 6), 'off')
        self.assertEqual(level(self.i2c, 7), 'off')
        self.assertEqual(level(self.i2c, 8), 'off')

    def test_speed_out_of_range_raises(self):
        with self.assertRaises(ValueError):
            self.md.motor('A', 101)
        with self.assertRaises(ValueError):
            self.md.motor('A', -101)

    def test_unknown_motor_raises(self):
        with self.assertRaises(ValueError):
            self.md.motor('E', 10)
        with self.assertRaises(ValueError):
            self.md.stop('Z')

    def test_stop_clears_pwm_and_both_directions(self):
        self.md.motor('D', -70)
        self.md.stop('D')
        for idx in (9, 10, 11):
            self.assertEqual(level(self.i2c, idx), 'off')

    def test_stop_all_stops_every_motor(self):
        for name, speed in (('A', 60), ('B', -40), ('C', 90), ('D', 10)):
            self.md.motor(name, speed)
        self.md.stop_all()
        for idx in range(12):
            self.assertEqual(level(self.i2c, idx), 'off', idx)

    def test_motors_do_not_touch_each_other(self):
        self.md.motor('A', 100)
        for idx in (3, 4, 5, 6, 7, 8, 9, 10, 11):
            self.assertEqual(level(self.i2c, idx), 'off', idx)

    def test_channel_map_matches_board(self):
        self.assertEqual(waveshareMD.MOTORS['A'], (0, 1, 2))
        self.assertEqual(waveshareMD.MOTORS['B'], (3, 4, 5))
        self.assertEqual(waveshareMD.MOTORS['C'], (6, 7, 8))
        self.assertEqual(waveshareMD.MOTORS['D'], (9, 10, 11))

    def test_default_prescale_for_1khz(self):
        # Драйвер Adafruit пише prescale = round(25МГц / (4096 * 1000 Гц)) = 6,
        # реальна частота близько 1017 Гц. Перевіряємо записане значення.
        self.assertEqual(self.i2c.mem[0xFE], 6)


if __name__ == '__main__':
    unittest.main()
