# Датчик температури й вологості DHT11 для micro:bit (один дротовий протокол, будь-який пін)
import microbit
from microbit import *
from utime import ticks_us, sleep_us, sleep_ms


def _pin(p):
    # Піни можна задавати об'єктом (pin8) або номером (8)
    return getattr(microbit, 'pin%d' % p) if isinstance(p, int) else p


class DHT11:
    def __init__(self, pin):
        self.pin = _pin(pin)
        self._t = -1
        self._h = -1
        self.pin.write_digital(1)

    def _wait(self, level, limit=200):
        # чекає, поки на піні з'явиться потрібний рівень; повертає тривалість очікування (мкс) або -1
        start = ticks_us()
        while self.pin.read_digital() != level:
            if ticks_us() - start > limit:
                return -1
        return ticks_us() - start

    def measure(self):
        # True — вимір вдався; False — немає відповіді або не збігається контрольна сума
        pin = self.pin
        pin.write_digital(1)
        sleep_ms(50)
        pin.write_digital(0)
        sleep_ms(20)
        pin.write_digital(1)
        pin.read_digital()
        if self._wait(0) < 0 or self._wait(1) < 0 or self._wait(0) < 0:
            return False
        bits = []
        for _ in range(40):
            if self._wait(1) < 0:
                return False
            rise = ticks_us()
            if self._wait(0) < 0:
                return False
            bits.append(1 if ticks_us() - rise > 50 else 0)
        data = []
        for i in range(5):
            v = 0
            for j in range(8):
                v = (v << 1) | bits[i * 8 + j]
            data.append(v)
        if (data[0] + data[1] + data[2] + data[3]) & 255 != data[4]:
            return False
        self._h = data[0]
        self._t = data[2]
        return True

    def temperature(self):
        # остання виміряна температура, °C (-1, якщо вимірів ще не було)
        return self._t

    def humidity(self):
        # остання виміряна вологість, % (-1, якщо вимірів ще не було)
        return self._h
