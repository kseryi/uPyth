# =====================================================================
# waveshareMD.py — моторний шар для плати Waveshare Pico Motor Driver.
# =====================================================================
# Нижній шар — pca9685.py (драйвер мікросхеми, MIT). Цей файл знає розводку
# плати: які канали PCA9685 керують кожним мотором і напрямком.
#
# Розводка (канал ШІМ, IN1, IN2):
#   A -> 0, 1, 2     B -> 3, 4, 5
#   C -> 6, 7, 8     D -> 9, 10, 11
#
# Напрямок: IN1=повний, IN2=вимкнено — вперед; навпаки — назад; обидва вимкнені — стоп.
# Швидкість: від -100 до 100; знак задає напрямок, модуль — швидкість ШІМ.
# Код написано заново; розводка каналів — факт про плату.
# =====================================================================

from pca9685 import PCA9685

FULL = 4095
MOTORS = {
    'A': (0, 1, 2),
    'B': (3, 4, 5),
    'C': (6, 7, 8),
    'D': (9, 10, 11),
}


class MotorDriver:
    def __init__(self, i2c, address=0x40, freq=1000):
        self.pca = PCA9685(i2c, address)
        self.pca.freq(freq)

    def _channels(self, name):
        if name not in MOTORS:
            raise ValueError("Unknown motor: %s (use A, B, C or D)" % name)
        return MOTORS[name]

    def motor(self, name, speed):
        """Мотор name: speed від -100 (назад) до 100 (вперед)."""
        if not -100 <= speed <= 100:
            raise ValueError("Speed out of range: %s (use -100..100)" % speed)
        pwm_ch, in1, in2 = self._channels(name)
        if speed == 0:
            self.stop(name)
            return
        self.pca.duty(in1, FULL if speed > 0 else 0)
        self.pca.duty(in2, 0 if speed > 0 else FULL)
        self.pca.duty(pwm_ch, abs(speed) * FULL // 100)

    def stop(self, name):
        """Зупинити мотор: ШІМ і обидва напрямки вимкнені."""
        pwm_ch, in1, in2 = self._channels(name)
        self.pca.duty(pwm_ch, 0)
        self.pca.duty(in1, 0)
        self.pca.duty(in2, 0)

    def stop_all(self):
        for name in MOTORS:
            self.stop(name)
