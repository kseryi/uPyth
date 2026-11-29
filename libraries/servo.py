# servo.py — керування сервоприводами через machine.PWM.
# Працює на Raspberry Pi Pico / Pico W, ESP32 і ESP8266 (різні версії MicroPython).
# Власна бібліотека проєкту uPyth (ліцензія MIT, як і весь проєкт).
#
#   import servo
#   s = servo.Servo(15)          # позиційний сервопривід (SG90, MG90S...) на піні 15
#   s.angle(90)                  # повернути на 90 градусів (0..180)
#   s.pulse_us(1500)             # або задати імпульс напряму, мікросекунди
#   s.off()                      # відпустити (прибрати сигнал)
#
#   w = servo.ContinuousServo(14)   # серво безперервного обертання
#   w.speed(50)                     # швидкість -100..100 (знак — напрям), 0 — стоп
#   w.stop()
#
# Сервопривід очікує імпульс 20 мс (50 Гц), довжина імпульсу задає положення:
#   позиційний:  500..2500 мкс  =  0..180 градусів  (1500 мкс — середина, 90 градусів)
#   безперервний: 1000 мкс — повна швидкість в один бік,
#                 1500 мкс — зупинка, 2000 мкс — повна швидкість в інший бік.
# Якщо серво безперервного обертання "повзе" при speed(0), підберіть stop_us (1450..1550).

from machine import Pin, PWM

__version__ = '1.0.0'


class _PwmServo:
    def __init__(self, pin, freq=50):
        self._pin = pin
        self._freq = freq
        self._period_us = 1000000 // freq
        self._pwm = None
        self._open()

    def _open(self):
        self._pwm = PWM(Pin(self._pin))
        self._pwm.freq(self._freq)

    def pulse_us(self, us):
        """Імпульс заданої довжини (мікросекунди)."""
        if self._pwm is None:
            self._open()
        us = int(us)
        pwm = self._pwm
        if hasattr(pwm, 'duty_ns'):            # Pico, новий ESP32
            pwm.duty_ns(us * 1000)
        elif hasattr(pwm, 'duty_u16'):         # частина збірок ESP32
            pwm.duty_u16(us * 65535 // self._period_us)
        else:                                  # ESP8266: duty 0..1023
            pwm.duty(us * 1023 // self._period_us)

    def off(self):
        """Прибрати сигнал: сервопривід перестає утримувати положення."""
        if self._pwm is not None:
            self._pwm.deinit()
            self._pwm = None


class Servo(_PwmServo):
    """Позиційний сервопривід: повертає вал на заданий кут."""

    def __init__(self, pin, min_us=500, max_us=2500, max_angle=180, freq=50):
        self.min_us = min_us
        self.max_us = max_us
        self.max_angle = max_angle
        self._angle = None
        _PwmServo.__init__(self, pin, freq)

    def angle(self, deg=None):
        """angle(90) — повернути на кут; angle() — останній заданий кут."""
        if deg is None:
            return self._angle
        if deg < 0:
            deg = 0
        elif deg > self.max_angle:
            deg = self.max_angle
        self._angle = deg
        self.pulse_us(self.min_us + (self.max_us - self.min_us) * deg / self.max_angle)


class ContinuousServo(_PwmServo):
    """Серво безперервного обертання: керується швидкістю, а не кутом."""

    def __init__(self, pin, stop_us=1500, min_us=1000, max_us=2000, freq=50):
        self.stop_us = stop_us
        self.min_us = min_us
        self.max_us = max_us
        _PwmServo.__init__(self, pin, freq)
        self.stop()

    def speed(self, value):
        """speed(-100..100): додатне — в один бік, від'ємне — в інший, 0 — стоп."""
        if value > 100:
            value = 100
        elif value < -100:
            value = -100
        if value == 0:
            self.pulse_us(self.stop_us)
        elif value > 0:
            self.pulse_us(self.stop_us + (self.max_us - self.stop_us) * value / 100)
        else:
            self.pulse_us(self.stop_us + (self.stop_us - self.min_us) * value / 100)

    def stop(self):
        """Зупинити обертання (імпульс stop_us)."""
        self.pulse_us(self.stop_us)
